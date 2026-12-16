// Browser bridge server lokal untuk ekstensi companion (port upstream
// browser_bridge.rs, adaptasi ringkas): HTTP GET /health + WebSocket /ws
// di 127.0.0.1, auth token pairing, log pesan terbatas, broadcast ke klien.
use futures_util::{SinkExt, StreamExt};
use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use tokio::sync::broadcast;

#[derive(Default)]
pub struct BrowserBridge {
  running: AtomicBool,
  port: Mutex<u16>,
  clients: Mutex<usize>,
  log: Mutex<Vec<String>>,
  tx: Mutex<Option<broadcast::Sender<String>>>,
  stop: Mutex<Option<tokio::sync::oneshot::Sender<()>>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserBridgeStatus {
  pub running: bool,
  pub port: u16,
  pub clients: usize,
  pub log: Vec<String>,
}

impl BrowserBridge {
  pub fn status(&self) -> BrowserBridgeStatus {
    BrowserBridgeStatus {
      running: self.running.load(Ordering::SeqCst),
      port: *self.port.lock().unwrap(),
      clients: *self.clients.lock().unwrap(),
      log: self.log.lock().unwrap().clone(),
    }
  }
  fn push_log(&self, line: String) {
    let mut log = self.log.lock().unwrap();
    log.push(line);
    if log.len() > 100 {
      let excess = log.len() - 100;
      log.drain(0..excess);
    }
  }
  pub fn broadcast(&self, json: String) -> Result<usize, String> {
    let tx = self.tx.lock().unwrap().clone().ok_or("bridge belum berjalan")?;
    Ok(tx.send(json).unwrap_or(0))
  }
  pub async fn stop(&self) -> BrowserBridgeStatus {
    if let Some(stop) = self.stop.lock().unwrap().take() {
      let _ = stop.send(());
    }
    self.running.store(false, Ordering::SeqCst);
    *self.tx.lock().unwrap() = None;
    self.status()
  }
  pub async fn start(self: &Arc<Self>, port: u16, token: String) -> Result<BrowserBridgeStatus, String> {
    if token.trim().len() < 16 {
      return Err("token pairing terlalu pendek".into());
    }
    if self.running.load(Ordering::SeqCst) {
      return Ok(self.status());
    }
    let listener = TcpListener::bind(("127.0.0.1", port))
      .await
      .map_err(|e| format!("gagal bind 127.0.0.1:{port}: {e}"))?;
    let (tx, _) = broadcast::channel::<String>(64);
    *self.tx.lock().unwrap() = Some(tx.clone());
    *self.port.lock().unwrap() = port;
    self.running.store(true, Ordering::SeqCst);
    let (stop_tx, mut stop_rx) = tokio::sync::oneshot::channel::<()>();
    *self.stop.lock().unwrap() = Some(stop_tx);
    let bridge = Arc::clone(self);
    tokio::spawn(async move {
      loop {
        tokio::select! {
          _ = &mut stop_rx => break,
          accepted = listener.accept() => {
            let Ok((mut stream, _)) = accepted else { continue };
            let bridge = Arc::clone(&bridge);
            let tx = tx.clone();
            let token = token.clone();
            tokio::spawn(async move {
              // Probe ekstensi: GET /health dijawab HTTP biasa.
              let mut peek = [0u8; 64];
              let n = stream.peek(&mut peek).await.unwrap_or(0);
              let head = String::from_utf8_lossy(&peek[..n]).to_string();
              if head.starts_with("GET /health") {
                let _ = stream.read(&mut [0u8; 1024]).await;
                let body = "{\"ok\":true,\"app\":\"Switch Quickly\",\"bridge\":\"browser\"}";
                let resp = format!("HTTP/1.1 200 OK\r\ncontent-type: application/json\r\naccess-control-allow-origin: *\r\ncontent-length: {}\r\n\r\n{}",
                  body.len(), body);
                let _ = stream.write_all(resp.as_bytes()).await;
                return;
              }
              let Ok(ws) = tokio_tungstenite::accept_async(stream).await else { return };
              *bridge.clients.lock().unwrap() += 1;
              let (mut sink, mut source) = ws.split();
              let mut rx = tx.subscribe();
              let mut authed = false;
              loop {
                tokio::select! {
                  msg = source.next() => {
                    let Some(Ok(msg)) = msg else { break };
                    if msg.is_close() { break; }
                    let text = msg.to_text().unwrap_or("").to_string();
                    if text.is_empty() { continue; }
                    let value: serde_json::Value = serde_json::from_str(&text).unwrap_or_default();
                    let kind = value.get("type").and_then(|v| v.as_str()).unwrap_or("");
                    if !authed {
                      if kind == "auth" && value.get("token").and_then(|v| v.as_str()) == Some(token.as_str()) {
                        authed = true;
                        bridge.push_log("ekstensi terautentikasi".into());
                        let _ = sink.send(tokio_tungstenite::tungstenite::Message::Text(
                          "{\"type\":\"auth_ok\",\"app\":\"Switch Quickly\"}".into())).await;
                      } else {
                        let _ = sink.send(tokio_tungstenite::tungstenite::Message::Text(
                          "{\"type\":\"auth_error\",\"message\":\"token tidak valid\"}".into())).await;
                        break;
                      }
                      continue;
                    }
                    bridge.push_log(format!("{kind}: {}", &text[..text.len().min(300)]));
                    let reply = match kind {
                      "ping" => Some("{\"type\":\"pong\"}".to_string()),
                      "request_snapshot" => Some("{\"type\":\"accounts_list\",\"accounts\":[]}".to_string()),
                      _ => None,
                    };
                    if let Some(reply) = reply {
                      let _ = sink.send(tokio_tungstenite::tungstenite::Message::Text(reply.into())).await;
                    }
                  }
                  out = rx.recv() => {
                    if authed {
                      if let Ok(out) = out {
                        let _ = sink.send(tokio_tungstenite::tungstenite::Message::Text(out.into())).await;
                      }
                    }
                  }
                }
              }
              { let mut c = bridge.clients.lock().unwrap(); *c = c.saturating_sub(1); }
            });
          }
        }
      }
      bridge.running.store(false, Ordering::SeqCst);
    });
    Ok(self.status())
  }
}
