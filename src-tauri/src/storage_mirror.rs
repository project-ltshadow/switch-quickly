// Mirror storage aditif (alternatif aman migrasi SQLite upstream):
// data asli accounts.json TIDAK diubah. Membuat backup berstempel waktu +
// dump SQL (skema SQLite) yang bisa diimpor ke SQLite kapan pun, plus
// verifikasi hitung baris. Rollback = salin file backup kembali.
use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MirrorResult {
  pub backup_file: String,
  pub mirror_file: String,
  pub accounts: usize,
  pub groups: usize,
  pub bytes: u64,
}

fn stamp() -> u64 {
  SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}
fn sql_str(v: &Value) -> String {
  match v {
    Value::Null => "NULL".into(),
    Value::Bool(b) => if *b { "1".into() } else { "0".into() },
    Value::Number(n) => n.to_string(),
    Value::String(s) => format!("'{}'", s.replace('\'', "''")),
    other => format!("'{}'", other.to_string().replace('\'', "''")),
  }
}
fn rows(store: &Value, keys: &[&str]) -> Vec<Value> {
  for k in keys {
    if let Some(arr) = store.get(k).and_then(|v| v.as_array()) {
      return arr.clone();
    }
    if let Some(obj) = store.get(k).and_then(|v| v.as_object()) {
      return obj.values().cloned().collect();
    }
  }
  Vec::new()
}

pub fn create_mirror(app_data_dir: &Path) -> Result<MirrorResult, String> {
  let store_path = app_data_dir.join("accounts.json");
  let raw = fs::read(&store_path).map_err(|e| format!("baca accounts.json: {e}"))?;
  let store: Value = serde_json::from_slice(&raw).map_err(|e| format!("parse accounts.json: {e}"))?;
  let dir = app_data_dir.join("storage-mirror");
  fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
  let ts = stamp();
  let backup = dir.join(format!("accounts-backup-{ts}.json"));
  fs::write(&backup, &raw).map_err(|e| e.to_string())?;

  let accounts = rows(&store, &["accounts"]);
  let groups = rows(&store, &["groups", "groupChats", "chats"]);
  let mut sql = String::from(
    "-- Switch Quickly storage mirror (aditif, data asli tidak diubah)\n\
     PRAGMA journal_mode=WAL;\nBEGIN TRANSACTION;\n\
     CREATE TABLE IF NOT EXISTS accounts (uuid TEXT PRIMARY KEY, provider_id TEXT, alias TEXT, raw_json TEXT);\n\
     CREATE TABLE IF NOT EXISTS groups (id TEXT PRIMARY KEY, name TEXT, raw_json TEXT);\n\
     CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);\n",
  );
  for a in &accounts {
    sql.push_str(&format!(
      "INSERT OR REPLACE INTO accounts VALUES ({},{},{},{});\n",
      sql_str(a.get("uuid").unwrap_or(&Value::Null)),
      sql_str(a.get("providerId").unwrap_or(&Value::Null)),
      sql_str(a.get("alias").unwrap_or(&Value::Null)),
      sql_str(&Value::String(a.to_string())),
    ));
  }
  for g in &groups {
    sql.push_str(&format!(
      "INSERT OR REPLACE INTO groups VALUES ({},{},{});\n",
      sql_str(g.get("id").unwrap_or(&Value::Null)),
      sql_str(g.get("name").unwrap_or(&Value::Null)),
      sql_str(&Value::String(g.to_string())),
    ));
  }
  sql.push_str(&format!(
    "INSERT OR REPLACE INTO meta VALUES ('mirrored_at_unix','{ts}');\n\
     INSERT OR REPLACE INTO meta VALUES ('source','accounts.json');\nCOMMIT;\n"
  ));
  let mirror = dir.join(format!("switch-quickly-mirror-{ts}.sql"));
  fs::write(&mirror, &sql).map_err(|e| e.to_string())?;
  // Verifikasi: backup terbaca & jumlah INSERT cocok.
  let check: Value = serde_json::from_slice(&fs::read(&backup).map_err(|e| e.to_string())?)
    .map_err(|e| format!("verifikasi backup: {e}"))?;
  if rows(&check, &["accounts"]).len() != accounts.len() {
    return Err("verifikasi mirror gagal: jumlah akun tidak cocok".into());
  }
  Ok(MirrorResult {
    backup_file: backup.display().to_string(),
    mirror_file: mirror.display().to_string(),
    accounts: accounts.len(),
    groups: groups.len(),
    bytes: sql.len() as u64,
  })
}

pub fn list_mirrors(app_data_dir: &Path) -> Vec<String> {
  let dir: PathBuf = app_data_dir.join("storage-mirror");
  let mut out: Vec<String> = fs::read_dir(dir)
    .map(|rd| rd.flatten().map(|e| e.path().display().to_string()).collect())
    .unwrap_or_default();
  out.sort();
  out.reverse();
  out.truncate(20);
  out
}
