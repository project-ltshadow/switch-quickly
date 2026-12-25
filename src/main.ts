import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { escapeHtml, getLanguage, setLanguage, t, tHtml } from "./i18n";
import "./styles.css";
import {
  BUILTIN_SKILLS,
  DEV_TOOLS,
  PROMPT_LIBRARY,
  SKILL_CATEGORIES,
  countOpenTasks,
  loadGroupTasks,
  loadOwnSkills,
  newLocalId,
  runDevTool,
  saveGroupTasks,
  saveOwnSkills,
  type DevToolId,
  type GroupTask,
  type SkillCategory,
  type TaskStatus,
} from "./features061";
import {
  adaptivePollMs,
  bridgeFetch,
  dedupeBridgeMessages,
  planBridgeForward,
  recordBridgeForward,
  bridgePost,
  estimateTokens,
  exportContentStock,
  importContentStock,
  loadBridgeConfig,
  loadBridgeMessages,
  loadContentStock,
  loadDockPrefs,
  saveDockPrefs,
  loadGroupPolls,
  parseAgentVotes,
  saveBridgeConfig,
  saveBridgeMessages,
  saveContentStock,
  saveGroupPolls,
  type BridgeConfig,
  type BridgeMessage,
  type ContentStockItem,
  type GroupPoll,
} from "./features062";
import { checkPublicIp, loadIpHistory, type IpCheckResult } from "./features063";
import { loadVmessProfiles, parseVmessVlessLinks, patchVmessProfile, removeVmessProfile, upsertVmessProfile } from "./features077";
import {
  accKey078, collectApprovals078, leakTest078, loadPinned078, radar078,
  searchAccounts078, sleepIdleAccounts078, togglePinned078, trimMemory078, wakeAllAccounts078,
} from "./features078";
import {
  compareZone, deviceTimezone, gmtOffsetLabel, loadLastVpnEgress, loadLockedZone,
  recordVpnEgress, saveLockedZone, setZoneLockEnabled, zoneFromIpCheck, zoneLockEnabled,
} from "./features072";
import { initFeatures070, openPanel070 } from "./features070";
import { panelHelpHtml } from "./panelHelp";
import { initFeatures071, openPanel071 } from "./features071";
import {
  biometricEnabled073, biometricUnlock073, bubbleStatusText073,
  checkQuota073, filterSleeping073, initFeatures073, loadPrefs073, sleepingMemberIds073,
  neutralizeAutoMentions073, openPanel073, syncVpnGateNative073, downloadFolderPrefs073, sanitizeDownloadSubfolder073,
} from "./features073";
import {
  MAX_TG_BOTS,
  buildTgTurnPrompt,
  emptyTgBot,
  loadTgMultiBotConfig,
  readyTgBots,
  saveTgMultiBotConfig,
  telegramFetchHuman,
  telegramSendAsBot,
  tgTurnEstimate,
  tgTurnOrder,
  type TgDiscussionBot,
  type TgMultiBotConfig,
} from "./features065";
import type {
  AccountKey,
  AccountRecord,
  AiReplyNotificationPayload,
  CommunityQrInfo,
  CueDirectChatRecord,
  CustomProviderRecord,
  DirectChatTopic,
  DirectUploadAttachment,
  DownloadNoticeEvent,
  ExternalAgentKind,
  ExternalAgentRecord,
  ExportSyncBundleResponse,
  GroupChatMessage,
  GroupChatRecord,
  GroupMemberRole,
  GroupSharedSkill,
  GroupWorkflowMode,
  ImportSyncBundleResponse,
  InstallUpdateOutcome,
  LanSyncShareInfo,
  ManagerSnapshot,
  NotificationClickTarget,
  PromptTemplate,
  ProviderId,
  ProviderInfo,
  ProxyPool,
  ProxyTestResult,
  QuotaDetail,
  ScanQrResult,
  SiteAdaptersSnapshot,
  SubscriptionNode,
  SyncImportSummary,
  ThemeMode,
  UpdateCheckResult,
  UpdateProgressEvent,
  WebDavPushResult,
  WebDavTestResult,
} from "./types";


// Backend (Rust/native) status, quota and error strings are produced in
// Chinese. Translate known exact strings and numeric patterns for display;
// unknown server text passes through unchanged.
const BACKEND_FRAGMENTS = [
  "AI 对话已停止", "群聊",
  "未找到对应的", "仅账号管理页可以", "文件已被移动或删除", "存在 UUID 归属冲突",
  "请先完成归属裁决", "该账号暂无可复制的", "尚未开放应用内嵌", "暂不支持原生协议",
  "请先登录", "不能为空", "不能超过", "系统浏览器",
  "原生协议", "应用内嵌", "授权成功", "授权失败",
  "认证失败", "执行超时", "请重新选择", "无效的",
  "有效的", "该账号", "该服务", "该成员",
  "未找到", "不存在", "已失效", "正在打开",
  "当前平台", "代理池", "请输入", "请填写",
  "请检查", "未返回", "有效回复", "所选",
  "名称", "成员", "资料", "标识",
  "记录", "服务", "入口", "授权",
  "认证", "回调", "单聊", "浏览器",
  "导入", "导出", "复制", "取消",
  "成功", "个字",
  "当前操作需要授权或交互确认", "登录态已失效", "登录已过期", "会话已失效",
  "用户登录态无效", "会话无效", "认证失效", "网络请求失败", "响应内容过大",
  "任务状态异常", "小豆（豆包）", "请重新登录", "请稍后重试", "切换 WebView 兜底",
  "回退 WebView", "请求失败", "连接失败", "解析失败", "初始化失败", "发送失败",
  "读取失败", "下载失败", "上传失败", "校验失败", "返回 HTTP", "请稍后",
  "请重试", "请切回", "网页端", "不支持", "仅允许", "豆包", "暂未", "暂无",
  "获取", "拉取", "提交", "审批", "会话", "登录", "账号", "额度", "积分",
  "剩余", "已使用", "已用", "重置", "有效期", "周期", "当前", "总可用",
  "额外", "免费", "订阅", "赠送", "套餐", "上限", "每日", "每月", "每周",
  "分钟", "小时", "处理", "无效", "缺少", "无法", "错误", "异常", "已过期",
  "失败", "超时", "未登录", "正在连接下载服务器...", "正在下载更新包...",
  "正在校验更新包完整性...", "正在解压新版本应用...", "正在启动安装程序...",
  "更新已就绪，正在重启应用...", "完整性", "新版本", "服务器", "进行中",
  "更新", "下载", "安装", "校验", "解压", "重启", "正在", "连接", "应用",
  "目录", "文件", "数据", "响应", "内容", "地址", "链接", "配置", "信息",
  "版本", "检查", "创建", "打开", "保存", "写入", "扫描", "调用", "启动",
  "退出", "完成", "替换", "手动", "权限", "主机", "任务", "尚未", "任何",
  "发布", "仓库", "已有", "源", "包", "天", "秒", "约", "后",
] as const;

function localizeBackendText(raw: string | null | undefined): string {
  if (!raw) return "";
  const text = raw.trim();
  if (!text || getLanguage() === "zh-CN") return raw;
  if (!/[\u4e00-\u9fff]/.test(text)) return raw;
  const exact = t(text);
  if (exact !== text) return exact;
  const patterns: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
    [/^缺少\s*(.+?)\s*登录 Cookie$/, (m) => t("缺少 {0} 登录 Cookie", localizeBackendText(m[1]))],
    [/^约\s*(\d+)\s*分钟后重置$/, (m) => t("约 {0} 分钟后重置", m[1])],
    [/^约(\d+)小时(\d+)分\s*后重置$/, (m) => t("约{0}小时{1}分 后重置", m[1], m[2])],
    [/^约\s*(\d+)\s*小时后重置$/, (m) => t("约 {0} 小时后重置", m[1])],
    [/^约\s*(\d+)\s*天后重置$/, (m) => t("约 {0} 天后重置", m[1])],
    [/^今天\s*(.+?)\s*重置$/, (m) => t("今天 {0} 重置", m[1])],
    [/^明天\s*(.+?)\s*重置$/, (m) => t("明天 {0} 重置", m[1])],
    [/^(?:每周限额将在|周限额重置时间[:：]?|将在)\s*(.+?)\s*(?:重置)?$/, (m) => t("将在 {0} 重置", localizeBackendText(m[1]))],
    [/^(\d+)年(\d+)月(\d+)日(.*)$/, (m) => `${t("{0}年{1}月{2}日", m[1], m[2], m[3])}${localizeBackendText(m[4])}`],
    [/^剩余额度\s*(.+)$/, (m) => t("剩余额度 {0}", m[1])],
    [/^(\d+)月(\d+)日(.*)$/, (m) => `${t("{0}月{1}日", m[1], m[2])}${localizeBackendText(m[3])}`],
    [/^已使用\s*([\d.]+)%$/, (m) => t("已使用 {0}%", m[1])],
    [/^已用\s*([\d.]+)%$/, (m) => t("已用 {0}%", m[1])],
    [/^已用\s*(.+?)\s*\/\s*(.+)$/, (m) => t("已用 {0} / {1}", m[1], m[2])],
    [/^余\s*(.+?)\/(.+?)\s*积分$/, (m) => t("余 {0}/{1} 积分", m[1], m[2])],
    [/^剩余\s*(.+?)\s*积分$/, (m) => t("剩余 {0} 积分", m[1])],
    [/^余\s*(.+?)\s*积分$/, (m) => t("余 {0} 积分", m[1])],
    [/^总可用\s*(.+?)\s*积分$/, (m) => t("总可用 {0} 积分", m[1])],
    [/^([\d.]+)%（剩余\s*(.+?)）$/, (m) => t("{0}%（剩余 {1}）", m[1], m[2])],
    [/^剩余\s*(.+)$/, (m) => t("剩余 {0}", m[1])],
    [/^余\s*(.+)$/, (m) => t("余 {0}", m[1])],
    [/^有效期至\s*(.+)$/, (m) => t("有效期至 {0}", m[1])],
    [/^当前\s*(.+?)\s*\/\s*(.+)$/, (m) => t("当前 {0} / {1}", m[1], m[2])],
    [/^周期[:：]\s*(.+)$/, (m) => t("周期: {0}", m[1])],
    [/^(.+?)\s*·\s*每日$/, (m) => `${localizeBackendText(m[1])} · ${t("每日")}`],
    [/^(.+?)\s*·\s*每月$/, (m) => `${localizeBackendText(m[1])} · ${t("每月")}`],
    [/^(.+?)\s*积分$/, (m) => t("{0} 积分", m[1])],
    [/^(.+?)额度$/, (m) => t("{0}额度", localizeBackendText(m[1]))],
  ];
  for (const [re, fn] of patterns) {
    const m = text.match(re);
    if (m) return fn(m);
  }
  let out = text;
  for (const frag of BACKEND_FRAGMENTS) {
    if (out.includes(frag)) out = out.split(frag).join(` ${t(frag)} `);
  }
  return out.replace(/，/g, ", ").replace(/。/g, ". ").replace(/\s+/g, " ").replace(/\s+([,.:;!?%)\]])/g, "$1").replace(/([(\[])\s+/g, "$1").trim();
}

function localizeStageLabel(label: string | null | undefined): string {
  if (!label) return "";
  // New labels are stored in Indonesian; map legacy Chinese labels for display.
  if (label === "方案初稿") return t("方案初稿");
  if (label === "综合定稿") return t("综合定稿");
  if (label === "交叉评审") return t("交叉评审");
  return label;
}

function localizeProviderName(name: string | null | undefined): string {
  if (!name) return "";
  return localizeBackendText(name);
}

function localizeAlias(alias: string): string {
  return alias === "已登录账号" ? t("已登录账号") : alias;
}

type AccountDraft = {
  draft: string;
  proxyDraft: string;
  proxyViaRelayDraft?: boolean;
  proxyPoolIdDraft: string;
  proxyPoolNodeIdDraft: string;
  timezoneDraft: string;
  webviewThemeDraft?: string;
  cookieDraft?: string;
  cookieImporting?: boolean;
  error?: string;
  saving?: boolean;
  proxyTesting?: boolean;
  proxyTestResult?: ProxyTestResult | null;
  confirmClear?: boolean;
  lightweightChat?: boolean;
};

const TIMEZONE_PRESETS: Array<{ label: string; value: string }> = [
  { label: "跟随系统", value: "" },
  { label: "纽约", value: "America/New_York" },
  { label: "洛杉矶", value: "America/Los_Angeles" },
  { label: "伦敦", value: "Europe/London" },
  { label: "东京", value: "Asia/Tokyo" },
  { label: "新加坡", value: "Asia/Singapore" },
  { label: "上海", value: "Asia/Shanghai" },
  { label: "UTC", value: "UTC" },
];

type ProxyPoolNodeTestResult = {
  nodeId?: string;
  proxy: string;
  ok: boolean;
  latencyMs: number;
  message: string;
};

type ProxyPoolSubLatency = {
  ok: boolean;
  latencyMs: number;
  message: string;
};

type AccountProxyHealthResult = {
  providerId: ProviderId;
  uuid: string;
  configured: boolean;
  ok: boolean;
  latencyMs: number | null;
  message: string;
  routeLabel?: string;
};

const proxyHealthMap = new Map<string, AccountProxyHealthResult>();
let proxyHealthInFlight = false;

function proxyHealthKey(providerId: ProviderId, uuid: string): string {
  return `${providerId}:${uuid}`;
}

function resolvePoolNodeDisplayName(pool: ProxyPool, nodeId: string | null | undefined): string | null {
  const clean = (nodeId ?? "").trim();
  if (!clean) return null;
  if (clean.startsWith("manual:")) {
    return clean.slice("manual:".length);
  }
  const found = (pool.subscriptionNodes ?? []).find((n) => n.enabled && n.id === clean);
  return found ? found.name : null;
}

function resolveAccountPoolSummary(
  snapshot: ManagerSnapshot,
  acc: AccountRecord
): { poolName: string; pinnedNodeName: string | null } | null {
  if (!acc.proxyPoolId) return null;
  const pool = (snapshot.proxyPools ?? []).find((pl) => pl.id === acc.proxyPoolId);
  if (!pool) return null;
  return {
    poolName: pool.name,
    pinnedNodeName: resolvePoolNodeDisplayName(pool, acc.proxyPoolNodeId),
  };
}

function resolveProxyPoolTestProviderId(
  selected: AccountKey[],
  fallback: ProviderId,
  isSubTab: boolean,
  providers: ProviderInfo[]
): ProviderId {
  if (selected.length > 0) {
    const overseas = selected.find((a) => a.providerId !== "xiaodou");
    return overseas ? overseas.providerId : selected[0].providerId;
  }
  if (isSubTab && fallback === "xiaodou") {
    const overseasProvider = providers.find((p) => p.id !== "xiaodou");
    return overseasProvider ? overseasProvider.id : fallback;
  }
  return fallback;
}

async function refreshProxyHealth(providerId: ProviderId): Promise<void> {
  if (proxyHealthInFlight) return;
  proxyHealthInFlight = true;
  try {
    const list = await invoke<AccountProxyHealthResult[]>("check_accounts_proxy_health", {
      providerId,
    });
    for (const item of list) {
      proxyHealthMap.set(proxyHealthKey(item.providerId, item.uuid), item);
    }
    if (modal.kind === "none") {
      rerenderPreservingScroll();
    }
  } catch {
  } finally {
    proxyHealthInFlight = false;
  }
}

const ICON_PROXY_STATUS = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M2.3 8h11.4"/><path d="M8 2a8.6 8.6 0 0 1 2.4 6A8.6 8.6 0 0 1 8 14a8.6 8.6 0 0 1-2.4-6A8.6 8.6 0 0 1 8 2z"/></svg>`;

type ModalMode =
  | { kind: "none" }
  | ({ kind: "add"; providerId: ProviderId } & AccountDraft)
  | ({ kind: "rename"; account: AccountRecord } & AccountDraft)
  | { kind: "remove"; account: AccountRecord }
  | {
      kind: "proxy-pool";
      poolId: string | null;
      nameDraft: string;
      proxiesDraft: string;
      timezoneDraft: string;
      bypassTunDraft: boolean;
      selectedAccounts: AccountKey[];
      sourceTab: "sub" | "manual";
      subUrlDraft: string;
      subFilterDraft: string;
      subNodes: SubscriptionNode[];
      subFetching?: boolean;
      subError?: string;
      subTestMap?: Record<string, ProxyPoolSubLatency>;
      testing?: boolean;
      testResults?: ProxyPoolNodeTestResult[];
      saving?: boolean;
      error?: string;
      relayEnabledDraft: boolean;
      relayPoolIdDraft: string;
      relayNodeIdDraft: string;
      relayManualUrlDraft: string;
      relayBypassTunDraft: boolean;
      relaySaving?: boolean;
      relayError?: string;
      relaySavedMsg?: string;
    }
  | {
      kind: "group";
      group?: GroupChatRecord;
      nameDraft: string;
      selectedMembers: AccountKey[];
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "group-knowledge";
      group: GroupChatRecord;
      tab: "context" | "skills" | "roles" | "adapters";
      contextDraft: string;
      skillsDraft: GroupSharedSkill[];
      rolesDraft: GroupMemberRole[];
      skillNameDraft: string;
      skillDescDraft: string;
      skillContentDraft: string;
      editingSkillId: string | null;
      adaptersSnap?: SiteAdaptersSnapshot | null;
      adaptersJsonDraft: string;
      adaptersLoaded?: boolean;
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "external-agents";
      editingId: string | null;
      formKind: ExternalAgentKind;
      nameDraft: string;
      baseUrlDraft: string;
      apiKeyDraft: string;
      modelDraft: string;
      commandDraft: string;
      argsDraft: string;
      workdirDraft: string;
      error?: string;
      saving?: boolean;
    }
  | { kind: "delete-group"; group: GroupChatRecord }
  | {
      kind: "ai-chat";
      groupId: string;
      topicDraft: string;
      hops: number;
      quotaSaver: boolean;
      rolePreset: "none" | "debate" | "creative" | "analyst" | "voting" | "moderator" | "meeting" | "codereview";
      summary: boolean;
      delaySecs: number;
      scheduleEnabled: boolean;
      scheduleTime: string;
      presetShareVisible?: boolean;
      presetShareDraft?: string;
      skillName?: string;
      skillInstruction?: string;
      error?: string;
      sending?: boolean;
    }
  | {
      kind: "settings";
      minimizeToTray: boolean;
      globalShortcut: string;
      autoApprove: boolean;
      autoApproveUnknown: boolean;
      isolateSameProxyKeepAlive: boolean;
      silentSyncIntervalMins: number;
      enableProtocolTransport: boolean;
      uiZoomPercent: number;
      replyNotificationEnabled: boolean;
      replySoundEnabled: boolean;
      replySoundPreset: string;
      replySoundVolume: number;
      replySoundCustomName: string | null;
      replySoundCustomDataUrl: string | null;
      clearReplySoundCustom: boolean;
      notifyOnlyWhenBackground: boolean;
      webviewTheme: string;
      quotaNotificationEnabled: boolean;
      quotaNotificationThreshold: number;
      backupReminderEnabled: boolean;
      backupReminderIntervalDays: number;
      pinStage?: PinStage;
      pinDraft?: string;
      pinFirst?: string;
      pinError?: string;
      pinMessage?: string;
      pinBusy?: boolean;
      pinAutoLock?: boolean;
      vpnEnabled: boolean;
      vpnMode: string;
      vpnPoolId: string;
      vpnNodeId: string;
      vpnManualUrl: string;
      vpnAutoConnect: boolean;
      vpnKillSwitch: boolean;
      vpnBusy?: boolean;
      vpnMessage?: string;
      wgStatus?: WireGuardStatus | null;
      wgConfigDraft?: string;
      wgNameDraft?: string;
      wgBusy?: boolean;
      wgMessage?: string;
      wgAutoConnect?: boolean;
      error?: string;
      saving?: boolean;
    }
  | {
      kind: "sync";
      tab: "lan" | "webdav" | "file";
      includeProxy: boolean;
      selectedAccountKeys: string[];
      accountPickerExpanded: boolean;
      relayEnabled: boolean;
      relayUrlDraft: string;
      lanSharePassDraft: string;
      lanShareInfo?: LanSyncShareInfo | null;
      lanShareBusy?: boolean;
      lanPullAddrDraft: string;
      lanPullPassDraft: string;
      lanPullBusy?: boolean;
      lanScanBusy?: boolean;
      webdavUrlDraft: string;
      webdavUserDraft: string;
      webdavPassDraft: string;
      webdavFilenameDraft: string;
      webdavSyncPassDraft: string;
      webdavAutoEnabled: boolean;
      webdavAutoPullStartup: boolean;
      webdavAutoIntervalMins: number;
      webdavAutoIncludeProxy: boolean;
      webdavTestBusy?: boolean;
      webdavPushBusy?: boolean;
      webdavPullBusy?: boolean;
      webdavAutoSaving?: boolean;
      webdavHint?: string;
      fileExportPassDraft: string;
      fileExportResult?: ExportSyncBundleResponse | null;
      fileExportBusy?: boolean;
      fileImportJsonDraft: string;
      fileImportFileName?: string;
      fileImportPassDraft: string;
      fileImportBusy?: boolean;
      importSummary?: SyncImportSummary | null;
      copyHint?: string;
      error?: string;
    }
  | { kind: "update" }
  | { kind: "about" }
  | { kind: "community"; loading: boolean; data: CommunityQrInfo | null; error?: string }
  | { kind: "cue-auth"; providerId?: ProviderId; uuid: string }
  | {
      kind: "custom-provider";
      nameDraft: string;
      shortNameDraft: string;
      entryUrlDraft: string;
      allowedHostsDraft: string;
      saving?: boolean;
      error?: string;
    }
  | {
      kind: "prompt-templates";
      editingId: string | null;
      shortcutDraft: string;
      titleDraft: string;
      contentDraft: string;
      saving?: boolean;
      error?: string;
    }
  | {
      kind: "quota-stats";
      checking?: boolean;
      error?: string;
      lastCheckedAt?: number;
    }
  | {
      kind: "health";
      checking?: boolean;
      error?: string;
      lastCheckedAt?: number;
    }
  | {
      kind: "task-board";
      groupId: string;
      titleDraft: string;
      assigneeKey: string;
      sendingTaskId?: string;
      error?: string;
    }
  | {
      kind: "skill-center";
      category: SkillCategory | "mine";
      groupId: string;
      editingId: string | null;
      nameDraft: string;
      descDraft: string;
      contentDraft: string;
      categoryDraft: SkillCategory;
      transferMemberKey: string;
      shareDraft: string;
      error?: string;
    }
  | {
      kind: "dev-tools";
      tool: DevToolId;
      inputDraft: string;
      output: string;
      error?: string;
      busy?: boolean;
    }
  | {
      kind: "poll";
      groupId: string;
      questionDraft: string;
      optionsDraft: string;
      error?: string;
      sending?: boolean;
    }
  | {
      kind: "content-stock";
      searchDraft: string;
      editingId: string | null;
      titleDraft: string;
      bodyDraft: string;
      tagsDraft: string;
      shareDraft: string;
      error?: string;
    }
  | {
      kind: "bridge";
      cfg: BridgeConfig;
      messages: BridgeMessage[];
      members: string[];
      sendDraft: string;
      groupId: string;
      busy?: boolean;
      error?: string;
      notice?: string;
      idleRounds: number;
      tutorialOpen?: boolean;
      confirmEst?: number; // two-step confirm when estimate over threshold
      batchPending?: boolean;
      multiBot: TgMultiBotConfig; // Telegram multi-bot discussion panel
    }
  | { kind: "hub-radar"; search: string; message?: string }
  | { kind: "download-settings"; message?: string; hasTree?: boolean; subfolderDraft?: string }
  | {
      kind: "dashboard";
      providerFilter: string;
      statusFilter: "all" | "alerts" | "available";
      refreshingAll?: boolean;
    };

let directTopicsOpen = false;
let bridgePollTimer: number | undefined;
let bridgeBatchTimer: number | undefined;
// Telegram multi-bot discussion runtime (global so closing the modal does
// not kill a running discussion; the app itself must stay open).
let tgDiscussion = {
  running: false,
  stop: false,
  turn: 0,
  totalEst: 0,
  log: [] as string[],
};
let tgSessionSeq = 0;
// ---- Bridge otomatis global: poll/auto-forward/multi-bot tetap jalan saat panel tertutup ----
let bridgeAutoBusy = false;
let bridgeAutoTimer: number | undefined;
let bridgeAutoBatchTimer: number | undefined;
let bridgeAutoIdle = 0;
let bridgeConfirmNotifiedKey = "";
function bridgeConfigured(cfg: BridgeConfig): boolean {
  return cfg.mode === "telegram"
    ? Boolean(cfg.telegramBotToken.trim() && cfg.telegramChatId.trim())
    : Boolean(cfg.supabaseUrl.trim() && cfg.supabaseAnonKey.trim());
}
async function bridgeAutoForwardGlobal(): Promise<void> {
  const cfg = loadBridgeConfig();
  if (!cfg.autoForward || !snapshot) return;
  const group = snapshot.groupChats.find((g) => g.id === cfg.groupId)
    ?? snapshot.groupChats.find((g) => g.id === snapshot!.activeGroupId)
    ?? snapshot.groupChats[0];
  if (!group) return;
  const messages = loadBridgeMessages();
  const aliases = group.members.map((m) => resolveMemberMeta(snapshot!, m).alias);
  const plan0 = planBridgeForward(messages, cfg, aliases);
  let targets = group.members;
  if (cfg.mentionOnly && plan0.mentionedAliases.length) {
    targets = group.members.filter((m) => plan0.mentionedAliases.includes(resolveMemberMeta(snapshot!, m).alias));
  }
  const plan = planBridgeForward(messages, cfg, aliases, Date.now(), Math.max(1, targets.length));
  if (plan.blocked !== "none" || !plan.delta.length) return;
  if (cfg.confirmOverTokens > 0 && plan.estTokens > cfg.confirmOverTokens) {
    // Auto-forward tidak melewati ambang konfirmasi: tahan, beri tahu sekali per batch.
    const key = plan.delta.map((m) => m.id).join(",");
    if (key !== bridgeConfirmNotifiedKey) {
      bridgeConfirmNotifiedKey = key;
      showQuotaToast(t("Bridge: batch sekitar {0} Token melewati ambang konfirmasi, buka panel Bridge untuk meneruskan", plan.estTokens));
    }
    return;
  }
  const names = targets.map((m) => resolveMemberMeta(snapshot!, m).alias).join(" ");
  const limit = cfg.tokenSaver ? `\n${t("请简短回复（{0} 字以内），不要复述上下文。", cfg.replyMaxWords)}` : "";
  const content = `${names}\n${t("外部群聊新消息：")}\n${neutralizeAutoMentions073(plan.context, aliases)}${limit}`;
  const ok = await callCommand("send_group_message", {
    groupId: group.id, content, targetMembers: targets, autoChannels: null, autoContent: true,
  });
  if (ok) {
    const freshCfg = loadBridgeConfig();
    recordBridgeForward(freshCfg, plan.delta, Date.now(), Math.max(1, targets.length));
    saveBridgeConfig(freshCfg);
  }
}
function scheduleBridgeAutoBatch(): void {
  if (bridgeAutoBatchTimer) window.clearTimeout(bridgeAutoBatchTimer);
  const cfg = loadBridgeConfig();
  bridgeAutoBatchTimer = window.setTimeout(() => {
    bridgeAutoBatchTimer = undefined;
    if (bridgeAutoBusy) { scheduleBridgeAutoBatch(); return; } // batch tidak hilang saat busy
    void bridgeAutoForwardGlobal();
  }, Math.max(5, cfg.batchWindowSecs) * 1000);
}
async function bridgeAutoTick(): Promise<void> {
  const cfg = loadBridgeConfig();
  const scheduleNext = () => {
    if (bridgeAutoTimer) window.clearTimeout(bridgeAutoTimer);
    bridgeAutoTimer = window.setTimeout(() => void bridgeAutoTick(), adaptivePollMs(bridgeAutoIdle));
  };
  if (!cfg.autoPoll || !bridgeConfigured(cfg) || bridgeAutoBusy || modal.kind === "bridge") {
    scheduleNext(); return;
  }
  bridgeAutoBusy = true;
  try {
    const res = await bridgeFetch(cfg);
    saveBridgeConfig(cfg);
    const deduped = dedupeBridgeMessages(loadBridgeMessages(), res.messages);
    saveBridgeMessages(deduped.merged);
    bridgeAutoIdle = res.changed ? 0 : bridgeAutoIdle + 1;
    if (deduped.fresh.length && cfg.autoForward) scheduleBridgeAutoBatch();
    const humanSeed = deduped.fresh.filter((m) => !m.isBot).slice(-1)[0];
    if (humanSeed && cfg.mode === "telegram" && !tgDiscussion.running) {
      const mb = loadTgMultiBotConfig();
      if (mb.autoStartOnHuman && !mb.processedHumanIds.includes(humanSeed.id)) {
        const started = await startTgDiscussionGlobal(humanSeed.text, humanSeed.sender);
        if (started) { // seed hanya ditandai setelah diskusi benar-benar mulai
          const freshMb = loadTgMultiBotConfig();
          freshMb.processedHumanIds = [...freshMb.processedHumanIds, humanSeed.id].slice(-200);
          saveTgMultiBotConfig(freshMb);
        }
      }
    }
  } catch { bridgeAutoIdle += 1; }
  finally { bridgeAutoBusy = false; scheduleNext(); }
}
function startBridgeAutoRuntime(): void {
  if (bridgeAutoTimer !== undefined) return;
  bridgeAutoTimer = window.setTimeout(() => void bridgeAutoTick(), 3000);
}
/** Diskusi multi-bot dari runtime global (tanpa panel). Return true bila benar-benar mulai. */
async function startTgDiscussionGlobal(seedText: string, seedSender: string | null): Promise<boolean> {
  if (tgDiscussion.running || !snapshot) return false;
  const cfg = loadBridgeConfig();
  const mb = loadTgMultiBotConfig();
  if (!mb.chatId.trim()) mb.chatId = cfg.telegramChatId;
  const group = snapshot.groupChats.find((g) => g.id === cfg.groupId)
    ?? snapshot.groupChats.find((g) => g.id === snapshot!.activeGroupId)
    ?? snapshot.groupChats[0];
  const bots = readyTgBots(mb);
  if (!group || bots.length < 2 || !mb.chatId.trim()) return false;
  const memberOf = (bot: TgDiscussionBot) =>
    group.members.find((m) => `${m.providerId}:${m.uuid}` === bot.memberKey);
  const usable = bots.filter((b) => memberOf(b));
  if (usable.length < 2) return false;
  const aliasOf = (bot: TgDiscussionBot) => {
    const member = memberOf(bot);
    return member ? resolveMemberMeta(snapshot!, member).alias : bot.name;
  };
  const order = tgTurnOrder(usable, seedText, aliasOf);
  const topic = seedSender ? `${seedSender}: ${seedText}` : seedText;
  const sessionId = ++tgSessionSeq;
  tgDiscussion = { running: true, stop: false, turn: 0, totalEst: 0, log: [] };
  let lastSpeaker: string | null = seedSender;
  let lastText: string | null = seedSender ? seedText : null;
  let completed = 0;
  void (async () => {
    try {
      for (let hop = 0; hop < mb.hopLimit && !tgDiscussion.stop; hop += 1) {
        const hourAgo = Date.now() - 3600_000;
        cfg.replyLog = cfg.replyLog.filter((ts) => ts > hourAgo);
        if (cfg.tokenSaver && cfg.replyLog.length >= Math.max(1, cfg.maxRepliesPerHour)) break;
        const bot = order[hop % order.length];
        const member = memberOf(bot);
        if (!member) continue;
        tgDiscussion.turn = hop + 1;
        const prompt = buildTgTurnPrompt({
          alias: aliasOf(bot), topic, lastSpeaker, lastText,
          maxWords: cfg.replyMaxWords,
          labels: {
            header: t("[Telegram 多机器人讨论]"), topic: t("主题："),
            lastTurn: t("上一轮发言"),
            instruction: t("请以你的身份回应上一轮观点（第一轮则先发表看法），{0} 字以内，不要 @ 任何人，不要复述上下文。"),
          },
        });
        tgDiscussion.totalEst += tgTurnEstimate(prompt);
        const sentAt = Date.now();
        const beforeIds = new Set(
          (snapshot?.groupChats.find((g) => g.id === group.id)?.messages ?? []).map((m) => m.id));
        const ok = await callCommand("send_group_message", {
          groupId: group.id, content: prompt, targetMembers: [member], autoChannels: null, autoContent: true,
        });
        if (!ok) continue;
        cfg.replyLog = [...cfg.replyLog, Date.now()].slice(-200);
        saveBridgeConfig(cfg);
        const reply = await waitTgReplyGlobal(group.id, member, beforeIds, prompt, sentAt);
        if (tgDiscussion.stop || "fail" in reply) continue;
        const dedupeKey = `${sessionId}:${group.id}:${bot.id}:${reply.id}`;
        if (!mb.postedReplyIds.includes(dedupeKey)) {
          await telegramSendAsBot(bot.token, mb.chatId, reply.text);
          mb.postedReplyIds = [...mb.postedReplyIds, dedupeKey].slice(-200);
          saveTgMultiBotConfig(mb);
        }
        completed += 1;
        lastSpeaker = bot.name;
        lastText = reply.text;
        if (hop + 1 < mb.hopLimit && mb.delaySecs > 0) {
          await new Promise((r) => window.setTimeout(r, mb.delaySecs * 1000));
        }
      }
    } catch { /* log di panel bila terbuka */ }
    finally {
      tgDiscussion.running = false;
      tgDiscussion.stop = false;
      if (modal.kind === "bridge") render();
    }
  })();
  return true;
}
async function waitTgReplyGlobal(
  groupId: string, member: AccountKey, beforeIds: Set<string>, prompt: string, sentAt: number
): Promise<{ text: string; id: string } | { fail: string }> {
  const deadline = Date.now() + 240_000;
  while (Date.now() < deadline && !tgDiscussion.stop) {
    const group = snapshot?.groupChats.find((g) => g.id === groupId);
    // Guard bajak: balasan harus sesudah pesan prompt kita sendiri, bukan balasan manual lain.
    const promptIdx = group ? group.messages.findIndex((m) =>
      m.role === "user" && !beforeIds.has(m.id) && m.createdAtMs >= sentAt - 5000
      && (m.content === prompt || m.content.includes(prompt.slice(0, 60)))) : -1;
    if (group && promptIdx >= 0) {
      const msg = group.messages.slice(promptIdx + 1).find((m) =>
        m.role === "assistant" && m.sender && sameAccountKey(m.sender, member)
        && !beforeIds.has(m.id)
        && (m.status === "done" || m.status === "error" || m.status === "needs_auth"));
      if (msg) {
        if (msg.status === "done" && msg.content.trim()) return { text: msg.content.trim(), id: msg.id };
        return { fail: msg.status === "needs_auth" ? t("需要重新登录") : t("回复出错") };
      }
    }
    await new Promise((r) => window.setTimeout(r, 1500));
  }
  return { fail: t("等待回复超时") };
}
let pendingScrollMessageId: string | null = null;
let dashboardProviderFilter = "all";
let dashboardStatusFilter: "all" | "alerts" | "available" = "all";
let dashboardRefreshingAll = false;

const UNREAD_STORAGE_KEY = "maam_unread_counts_v1";
let unreadCountsMap: Record<string, number> = loadUnreadCountsMap();

function loadUnreadCountsMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(UNREAD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const out: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === "number" && v > 0) {
            out[k] = Math.floor(v);
          }
        }
        return out;
      }
    }
  } catch {
  }
  return {};
}

function saveUnreadCountsMap(): void {
  try {
    localStorage.setItem(UNREAD_STORAGE_KEY, JSON.stringify(unreadCountsMap));
  } catch {
  }
}

function unreadKeyForGroup(groupId: string): string {
  return `group:${groupId}`;
}

function unreadKeyForAccount(providerId: string, uuid: string): string {
  return `acc:${providerId}:${uuid}`;
}

function getUnreadCount(key: string): number {
  return unreadCountsMap[key] ?? 0;
}

function totalUnreadCount(): number {
  let sum = 0;
  for (const v of Object.values(unreadCountsMap)) {
    sum += v;
  }
  return sum;
}

function clearUnreadForTarget(key: string): boolean {
  if (!unreadCountsMap[key]) return false;
  delete unreadCountsMap[key];
  saveUnreadCountsMap();
  return true;
}

function incrementUnreadForTarget(key: string): void {
  unreadCountsMap[key] = (unreadCountsMap[key] ?? 0) + 1;
  saveUnreadCountsMap();
}

function clearUnreadForActiveSelection(state: ManagerSnapshot | null): boolean {
  if (!state) return false;
  if (viewMode === "groups" && state.activeGroupId) {
    return clearUnreadForTarget(unreadKeyForGroup(state.activeGroupId));
  }
  if (viewMode === "provider" && state.activeAccount) {
    return clearUnreadForTarget(
      unreadKeyForAccount(state.activeAccount.providerId, state.activeAccount.uuid)
    );
  }
  return false;
}

function renderUnreadBadgeHtml(count: number, cls = "wx-unread-badge"): string {
  if (count <= 0) return "";
  return `<span class="${cls}">${count > 99 ? "99+" : count}</span>`;
}

let cueStageBusy = false;
let cueTokenDraft = "";
let cueStageError = "";
let cueShowTokenPaste = false;
let cueDirectSending = false;
let dotCallbackDraft = "";
let dotShowManualPaste = false;
type XiaodouQrState = {
  uuid: string;
  token: string;
  qrDataUrl: string;
  status: "loading" | "new" | "scanned" | "confirmed" | "expired" | "refused" | "error";
  message?: string;
};
let xiaodouQrState: XiaodouQrState | null = null;
let xiaodouQrPollTimer: number | null = null;
let xiaodouQrPollingInflight = false;
let xiaodouCookieDraft = "";
let xiaodouLoginTab: "sms" | "qr" | "cookie" = "sms";
let xiaodouSmsHint = "";

function clearXiaodouAuthDrafts(): void {
  stopXiaodouQrPolling();
  xiaodouQrState = null;
  xiaodouCookieDraft = "";
  xiaodouSmsHint = "";
}

function stopXiaodouQrPolling(): void {
  if (xiaodouQrPollTimer !== null) {
    window.clearInterval(xiaodouQrPollTimer);
    xiaodouQrPollTimer = null;
  }
  xiaodouQrPollingInflight = false;
}

async function loadXiaodouQrCode(uuid: string): Promise<void> {
  stopXiaodouQrPolling();
  xiaodouQrState = {
    uuid,
    token: "",
    qrDataUrl: "",
    status: "loading",
  };
  rerenderPreservingScroll();
  try {
    const res = await invoke<{ token: string; qrDataUrl: string; expireTime: number }>(
      "start_xiaodou_qr_login",
      { uuid }
    );
    if (xiaodouQrState?.uuid !== uuid) return;
    xiaodouQrState = {
      uuid,
      token: res.token,
      qrDataUrl: res.qrDataUrl,
      status: "new",
    };
    rerenderPreservingScroll();
  } catch (err) {
    if (xiaodouQrState?.uuid !== uuid) return;
    xiaodouQrState = {
      uuid,
      token: "",
      qrDataUrl: "",
      status: "error",
      message: String(err),
    };
    rerenderPreservingScroll();
  }
}

function ensureXiaodouQrLifecycle(
  target:
    | {
        providerId: ProviderId;
        uuid: string;
        account?: AccountRecord;
      }
    | null
): void {
  const needsQr = Boolean(
    target &&
      target.providerId === "xiaodou" &&
      target.account &&
      target.account.authState !== "authenticated" &&
      xiaodouLoginTab === "qr"
  );
  if (!needsQr || !target) {
    stopXiaodouQrPolling();
    return;
  }
  const uuid = target.uuid;
  if (!xiaodouQrState || xiaodouQrState.uuid !== uuid) {
    void loadXiaodouQrCode(uuid);
    return;
  }
  if (xiaodouQrState.status !== "new" && xiaodouQrState.status !== "scanned") {
    stopXiaodouQrPolling();
    return;
  }
  if (xiaodouQrPollTimer !== null) {
    return;
  }
  xiaodouQrPollTimer = window.setInterval(async () => {
    if (
      xiaodouQrPollingInflight ||
      !xiaodouQrState ||
      xiaodouQrState.uuid !== uuid ||
      !xiaodouQrState.token ||
      (xiaodouQrState.status !== "new" && xiaodouQrState.status !== "scanned")
    ) {
      return;
    }
    xiaodouQrPollingInflight = true;
    const tok = xiaodouQrState.token;
    try {
      const res = await invoke<{
        status: "new" | "scanned" | "confirmed" | "expired" | "refused" | "error";
        message?: string | null;
        snapshot?: ManagerSnapshot | null;
      }>("poll_xiaodou_qr_login", { uuid, token: tok });
      if (!xiaodouQrState || xiaodouQrState.uuid !== uuid || xiaodouQrState.token !== tok) {
        return;
      }
      if (res.status === "confirmed") {
        clearXiaodouAuthDrafts();
        cueStageError = "";
        if (res.snapshot) {
          snapshot = res.snapshot;
        }
        rerenderPreservingScroll();
        return;
      }
      const changed =
        xiaodouQrState.status !== res.status ||
        (xiaodouQrState.message ?? "") !== (res.message ?? "");
      xiaodouQrState.status = res.status;
      if (res.message !== undefined) {
        xiaodouQrState.message = res.message ?? undefined;
      }
      if (res.status === "expired" || res.status === "refused" || res.status === "error") {
        stopXiaodouQrPolling();
      }
      if (changed) {
        rerenderPreservingScroll();
      }
    } catch (err) {
      stopXiaodouQrPolling();
      if (xiaodouQrState && xiaodouQrState.uuid === uuid) {
        xiaodouQrState.status = "error";
        xiaodouQrState.message = String(err);
        rerenderPreservingScroll();
      }
    } finally {
      xiaodouQrPollingInflight = false;
    }
  }, 2000);
}
let harkStageBusy = false;
let harkStageError = "";
let directSearchOpen = false;
let directSearchQuery = "";
let groupSearchOpen = false;
let groupSearchQuery = "";
type DirectDraftAttachment = {
  name: string;
  mimeType: string;
  size: number;
  isBinary: boolean;
  textContent?: string;
  dataBase64?: string;
  previewDataUrl?: string;
};
const cueDirectDrafts: Record<string, string> = {};
const directAttachedFiles: Record<string, DirectDraftAttachment[]> = {};

type ProviderLogoSpec = { src: string; fullBleed: boolean; monoDark?: boolean };

const PROVIDER_LOGOS: Record<string, ProviderLogoSpec> = {
  muse: { src: "/logos/muse.png", fullBleed: true },
  hark: { src: "/logos/hark.svg", fullBleed: false, monoDark: true },
  cue: { src: "/logos/cue.png", fullBleed: true },
  xiaodou: { src: "/logos/xiaodou.png", fullBleed: true },
  dot: { src: "/logos/dot.png", fullBleed: false },
};

const GROUP_SKILL_PRESETS: Array<Omit<GroupSharedSkill, "id" | "enabled">> = [
  {
    name: "极致简洁中文",
    description: "约束各成员直接给结论和关键点，禁止寒暄和铺垫。",
    content: "统一使用简体中文回复；直接给结论、关键依据和可执行方案，禁止客套和冗余铺垫。",
  },
  {
    name: "架构与风险评审",
    description: "从稳定性、边界情况、安全性和性能四个维度输出意见。",
    content: "分析技术方案时优先检查边界情况、并发竞争、权限安全与资源占用，明确指出取舍与潜在风险。",
  },
  {
    name: "交叉事实核查",
    description: "要求先指出前序发言或前提中的漏洞，再补充新结论。",
    content: "若共享上下文或前序成员发言存在矛盾、假设漏洞或遗漏，请先指出修正，再给出补充判断。",
  },
];

const EXTERNAL_AGENT_PRESETS: Array<{
  label: string;
  kind: ExternalAgentKind;
  name: string;
  baseUrl: string;
  model: string;
  command: string;
  args: string;
}> = [
  {
    label: "OpenAI",
    kind: "openai_api",
    name: "GPT-4o",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o",
    command: "",
    args: "",
  },
  {
    label: "DeepSeek",
    kind: "openai_api",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    command: "",
    args: "",
  },
  {
    label: "Ollama 本地",
    kind: "openai_api",
    name: "Ollama-Qwen",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5:14b",
    command: "",
    args: "",
  },
  {
    label: "Claude CLI",
    kind: "local_cli",
    name: "Claude-Code",
    baseUrl: "",
    model: "",
    command: "claude",
    args: "-p",
  },
  {
    label: "Codex CLI",
    kind: "local_cli",
    name: "Codex-CLI",
    baseUrl: "",
    model: "",
    command: "codex",
    args: "exec {prompt}",
  },
];

const ICON_REFRESH = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>`;
const ICON_EDIT = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;
const ICON_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
const ICON_USER_PLUS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`;
const ICON_UPDATE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
const ICON_SETTINGS = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const ICON_THEME_DARK = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const ICON_THEME_LIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="6.34" y1="17.66" x2="4.93" y2="19.07"/><line x1="19.07" y1="4.93" x2="17.66" y2="6.34"/></svg>`;
const ICON_THEME_SYSTEM = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
const ICON_BOLT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
const ICON_SORT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M6 12h12"/><path d="M10 18h4"/></svg>`;
const ICON_GROUP = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/></svg>`;
const ICON_PIN = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/><line x1="12" x2="12" y1="7" y2="13"/><line x1="15" x2="9" y1="10" y2="10"/></svg>`;
const ICON_SYNC = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`;
const ICON_QR_SCAN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" x2="17" y1="12" y2="12"/></svg>`;
const ICON_COPY = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const ICON_SEARCH = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
const ICON_EXPORT = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;
const ICON_CONTACTS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
const ICON_ME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>`;
const ICON_SHIELD = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z"/><path d="m9 11.5 2 2 4-4.5"/></svg>`;
const ICON_PLUS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
const ICON_CHAT_BUBBLE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;
const ICON_CONTACTS_RAIL = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
const ICON_POOL_RAIL = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a15 15 0 0 0 0 18"/><path d="M12.5 3a15 15 0 0 1 0 18"/></svg>`;
const ICON_MORE_DOTS = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>`;
const ICON_CHEVRON_DOWN = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;
const ICON_CHEVRON_RIGHT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;
const ICON_WIN_MIN = `<svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.4"><line x1="2" y1="6" x2="10" y2="6"/></svg>`;
const ICON_WIN_MAX = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="2.5" y="2.5" width="7" height="7" rx="0.8"/></svg>`;
const ICON_WIN_CLOSE = `<svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><line x1="2.5" y1="2.5" x2="9.5" y2="9.5"/><line x1="9.5" y1="2.5" x2="2.5" y2="9.5"/></svg>`;
const ICON_DASHBOARD = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`;
const ICON_TEMPLATE = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`;
const ICON_HISTORY = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>`;

const CUSTOM_SITE_PRESETS: Array<{ name: string; shortName: string; entryUrl: string; allowedHosts: string }> = [
  { name: "ChatGPT", shortName: "GPT", entryUrl: "https://chatgpt.com/", allowedHosts: "auth.openai.com, openai.com" },
  { name: "Claude", shortName: "Claude", entryUrl: "https://claude.ai/", allowedHosts: "accounts.google.com" },
  { name: "Gemini", shortName: "Gemini", entryUrl: "https://gemini.google.com/", allowedHosts: "accounts.google.com" },
  { name: "DeepSeek", shortName: "DS", entryUrl: "https://chat.deepseek.com/", allowedHosts: "" },
  { name: "Kimi", shortName: "Kimi", entryUrl: "https://kimi.moonshot.cn/", allowedHosts: "kimi.com" },
  { name: "Grok", shortName: "Grok", entryUrl: "https://grok.com/", allowedHosts: "x.ai, accounts.x.ai" },
];

function customProviderBadgeColor(providerId: string): string {
  const palette = ["#2563eb", "#7c3aed", "#059669", "#d97706", "#db2777", "#0891b2"];
  let hash = 0;
  for (let i = 0; i < providerId.length; i += 1) {
    hash = (hash * 31 + providerId.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

function findBestAvailableAccount(
  state: ManagerSnapshot,
  providerId: string,
  excludeUuid?: string
): AccountRecord | null {
  const candidates = state.accounts.filter((a) => {
    if (a.providerId !== providerId) return false;
    if (excludeUuid && a.uuid === excludeUuid) return false;
    if (a.authState !== "authenticated") return false;
    if (findAccountPageError(state, a)) return false;
    const presence = resolveAccountPresence(state, a);
    if (presence.state === "limited" || presence.state === "offline") return false;
    return true;
  });
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const ra = typeof a.quotaPercent === "number" ? Math.max(0, 100 - a.quotaPercent) : 50;
    const rb = typeof b.quotaPercent === "number" ? Math.max(0, 100 - b.quotaPercent) : 50;
    return rb - ra;
  });
  return candidates[0];
}

interface GlobalSearchHit {
  kind: "group" | "direct";
  groupId?: string;
  providerId?: string;
  accountUuid?: string;
  topicId?: string | null;
  msgId: string;
  title: string;
  badge: string;
  snippet: string;
  createdAtMs: number;
}

function makeSearchSnippet(content: string, queryLower: string): string {
  const flat = content.replace(/\s+/g, " ").trim();
  const idx = flat.toLowerCase().indexOf(queryLower);
  if (idx < 0) return flat.slice(0, 72);
  const start = Math.max(0, idx - 18);
  const end = Math.min(flat.length, idx + queryLower.length + 46);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}

function searchAllMessages(state: ManagerSnapshot, rawQuery: string, limit = 24): GlobalSearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const hits: GlobalSearchHit[] = [];
  const provMap = new Map(state.providers.map((p) => [p.id, p]));
  const accMap = new Map(state.accounts.map((a) => [`${a.providerId}:${a.uuid}`, a]));
  const extMap = new Map((state.externalAgents ?? []).map((e) => [e.id, e]));

  for (const g of state.groupChats) {
    for (let i = g.messages.length - 1; i >= 0; i -= 1) {
      const m = g.messages[i];
      if (!m.content || !m.content.toLowerCase().includes(q)) continue;
      hits.push({
        kind: "group",
        groupId: g.id,
        msgId: m.id,
        title: g.name,
        badge: m.senderName || (m.role === "user" ? t("我") : t("群聊")),
        snippet: makeSearchSnippet(m.content, q),
        createdAtMs: m.createdAtMs,
      });
    }
  }

  for (const dc of state.cueDirectChats ?? []) {
    const pid = dc.providerId ?? "cue";
    const acc = accMap.get(`${pid}:${dc.accountUuid}`);
    const ext = extMap.get(dc.accountUuid);
    const prov = provMap.get(pid);
    const title = acc?.alias || ext?.name || dc.accountUuid;
    const badge = prov?.shortName || pid;

    for (let i = dc.messages.length - 1; i >= 0; i -= 1) {
      const m = dc.messages[i];
      if (!m.content || !m.content.toLowerCase().includes(q)) continue;
      hits.push({
        kind: "direct",
        providerId: pid,
        accountUuid: dc.accountUuid,
        topicId: null,
        msgId: m.id,
        title,
        badge,
        snippet: makeSearchSnippet(m.content, q),
        createdAtMs: m.createdAtMs,
      });
    }
    for (const topic of dc.archivedTopics ?? []) {
      for (let i = topic.messages.length - 1; i >= 0; i -= 1) {
        const m = topic.messages[i];
        if (!m.content || !m.content.toLowerCase().includes(q)) continue;
        hits.push({
          kind: "direct",
          providerId: pid,
          accountUuid: dc.accountUuid,
          topicId: topic.id,
          msgId: m.id,
          title: `${title} · ${topic.title}`,
          badge,
          snippet: makeSearchSnippet(m.content, q),
          createdAtMs: m.createdAtMs,
        });
      }
    }
  }

  hits.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return hits.slice(0, limit);
}

function highlightSearchText(text: string, query: string): string {
  const q = query.trim();
  if (!q) return escapeHtml(text);
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  let out = "";
  let pos = 0;
  for (;;) {
    const idx = lower.indexOf(needle, pos);
    if (idx < 0) break;
    out += escapeHtml(text.slice(pos, idx));
    out += `<mark class="wx-search-mark">${escapeHtml(text.slice(idx, idx + needle.length))}</mark>`;
    pos = idx + needle.length;
  }
  out += escapeHtml(text.slice(pos));
  return out;
}

function messagesMatchQuery(messages: GroupChatMessage[], q: string): boolean {
  return messages.some(
    (m) =>
      (m.content && m.content.toLowerCase().includes(q)) ||
      (m.senderName && m.senderName.toLowerCase().includes(q))
  );
}

function directChatMatchesQuery(dc: CueDirectChatRecord, q: string): boolean {
  if (messagesMatchQuery(dc.messages, q)) return true;
  return (dc.archivedTopics ?? []).some(
    (topic) =>
      topic.title.toLowerCase().includes(q) || messagesMatchQuery(topic.messages, q)
  );
}

function collectDashboardAlertItems(state: ManagerSnapshot): Array<{
  acc: AccountRecord;
  providerName: string;
  issueType: "logged_out" | "limited" | "cookie_expired" | "cookie_expiring" | "error";
  issueText: string;
  replacement: AccountRecord | null;
}> {
  const enabledProviders = new Map(
    state.providers.filter((p) => p.enabled).map((p) => [p.id, p])
  );
  const items: Array<{
    acc: AccountRecord;
    providerName: string;
    issueType: "logged_out" | "limited" | "cookie_expired" | "cookie_expiring" | "error";
    issueText: string;
    replacement: AccountRecord | null;
  }> = [];

  for (const acc of state.accounts) {
    const prov = enabledProviders.get(acc.providerId);
    if (!prov) continue;
    const pageError = findAccountPageError(state, acc);
    const presence = resolveAccountPresence(state, acc);
    const cookieInfo = formatCookieExpiry(acc);

    if (acc.authState === "logged_out") {
      items.push({
        acc,
        providerName: localizeProviderName(prov.shortName),
        issueType: "logged_out",
        issueText: t("登录已失效"),
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    } else if (pageError) {
      items.push({
        acc,
        providerName: localizeProviderName(prov.shortName),
        issueType: "error",
        issueText: pageError,
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    } else if (presence.state === "limited") {
      items.push({
        acc,
        providerName: localizeProviderName(prov.shortName),
        issueType: "limited",
        issueText: t("额度耗尽{0}", presence.resetText ? ` (${presence.resetText})` : ""),
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    } else if (cookieInfo && (cookieInfo.tone === "expired" || cookieInfo.tone === "critical")) {
      items.push({
        acc,
        providerName: localizeProviderName(prov.shortName),
        issueType: cookieInfo.tone === "expired" ? "cookie_expired" : "cookie_expiring",
        issueText: cookieInfo.shortText,
        replacement: findBestAvailableAccount(state, acc.providerId, acc.uuid),
      });
    }
  }
  return items;
}

type AccountHealthLevel = "healthy" | "attention" | "problem";

interface AccountHealthItem {
  acc: AccountRecord;
  providerName: string;
  level: AccountHealthLevel;
  reasons: string[];
  quotaRemaining: number | null;
  cookieText: string | null;
}

const ACCOUNT_HEALTH_LOW_QUOTA_PERCENT = 20;

// Anti-duplikat email antar slot (0.7.15): kunci sama seperti backend —
// Gmail/googlemail abaikan titik + suffix +tag, domain lain apa adanya.
function normalizeIdentityEmail(raw: string | null | undefined): string | null {
  const clean = (raw ?? "").trim().toLowerCase();
  const m = /^([a-z0-9._%+-]+)@([a-z0-9.-]+\.[a-z]{2,})$/.exec(clean);
  if (!m) return null;
  if (/^(support|privacy|help|legal|press|noreply|no-reply|info|security|contact|abuse|feedback|sales|terms|hello|team|admin|postmaster|notifications)@/.test(clean)) return null;
  const [, local, domain] = m;
  if (domain === "gmail.com" || domain === "googlemail.com") {
    const base = local.split("+")[0].replace(/\./g, "");
    return base ? `${base}@gmail.com` : null;
  }
  return clean;
}

function accountIdentityEmail(acc: AccountRecord): string | null {
  return normalizeIdentityEmail(acc.identityEmail) ?? normalizeIdentityEmail(acc.alias);
}

/** Map kunci provider:uuid -> alias slot lain yang memakai email sama. */
function duplicateEmailSlots(state: ManagerSnapshot): Map<string, string> {
  const seen = new Map<string, AccountRecord>();
  const dup = new Map<string, string>();
  for (const acc of state.accounts) {
    const email = accountIdentityEmail(acc);
    if (!email) continue;
    const key = `${acc.providerId}|${email}`;
    const first = seen.get(key);
    if (first) {
      dup.set(`${acc.providerId}:${acc.uuid}`, first.alias);
      if (!dup.has(`${first.providerId}:${first.uuid}`)) {
        dup.set(`${first.providerId}:${first.uuid}`, acc.alias);
      }
    } else {
      seen.set(key, acc);
    }
  }
  return dup;
}

function classifyAccountHealth(
  state: ManagerSnapshot,
  acc: AccountRecord
): AccountHealthItem {
  const providerName =
    state.providers.find((p) => p.id === acc.providerId)?.shortName ?? acc.providerId;
  const reasons: string[] = [];
  let level: AccountHealthLevel = "healthy";
  const raise = (next: AccountHealthLevel, reason: string) => {
    reasons.push(reason);
    if (next === "problem" || level === "healthy") level = next;
  };

  const pageError = findAccountPageError(state, acc);
  const quotaState = resolveQuotaState(acc);
  const remaining = accountRemainingQuotaPercent(acc);
  const cookieInfo = formatCookieExpiry(acc);
  const cookieExpired =
    typeof acc.cookieExpiresAtMs === "number" && acc.cookieExpiresAtMs <= Date.now();

  if (acc.authState === "logged_out") {
    raise("problem", t("登录已失效"));
  } else if (acc.authState !== "authenticated") {
    raise("attention", t("登录态未知"));
  }
  if (pageError) {
    raise("problem", pageError);
  }
  if (quotaState.status === "critical" || remaining === 0) {
    raise("problem", t("额度已用尽"));
  } else if (remaining !== null && remaining <= ACCOUNT_HEALTH_LOW_QUOTA_PERCENT) {
    // Extra (non-cap) quota covering a low plan means the account is fine.
    const d = acc.quotaDetail;
    const extraIsCap = Boolean(d?.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));
    const hasExtra = Boolean(d && (d.extraLabel || d.extraValue || d.extraUsedPercent !== null));
    const coveredByExtra =
      quotaState.status === "extra" ||
      Boolean(d && !extraIsCap && hasExtra && quotaState.status === "normal");
    if (!coveredByExtra) {
      raise("attention", t("剩余额度 {0}%", Math.round(remaining)));
    }
  }
  const dupSlot = duplicateEmailSlots(state).get(`${acc.providerId}:${acc.uuid}`);
  if (dupSlot) {
    raise("attention", t("Email sama dengan slot \"{0}\"", dupSlot));
  }
  if (cookieExpired) {
    raise("problem", cookieInfo?.shortText ?? t("Cookie 已过期"));
  } else if (cookieInfo && (cookieInfo.tone === "critical" || cookieInfo.tone === "warn")) {
    raise("attention", cookieInfo.shortText);
  }

  return {
    acc,
    providerName,
    level,
    reasons,
    quotaRemaining: remaining,
    cookieText: cookieInfo?.shortText ?? null,
  };
}

function collectAccountHealth(state: ManagerSnapshot): AccountHealthItem[] {
  return state.accounts.map((acc) => classifyAccountHealth(state, acc));
}

function accountHealthIssueCount(state: ManagerSnapshot): number {
  return collectAccountHealth(state).filter((item) => item.level !== "healthy").length;
}

const syncingMsgIds = new Set<string>();

const THEME_STORAGE_KEY = "maam_theme_mode";
const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");
let themeMode: ThemeMode = loadSavedThemeMode();
let nativeLanguageUpdate = Promise.resolve();

function syncNativeLanguage(): Promise<void> {
  const language = getLanguage();
  nativeLanguageUpdate = nativeLanguageUpdate
    .then(() => invoke<void>("set_app_language", { language }))
    .catch(() => {});
  return nativeLanguageUpdate;
}

function loadSavedThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return "system";
}

type AccountSortMode = "default" | "quota" | "recent";
const ACCOUNT_SORT_STORAGE_KEY = "maam_account_sort_mode";
let accountSortMode: AccountSortMode = loadSavedAccountSortMode();

function loadSavedAccountSortMode(): AccountSortMode {
  try {
    const raw = localStorage.getItem(ACCOUNT_SORT_STORAGE_KEY);
    if (raw === "quota" || raw === "recent" || raw === "default") return raw;
  } catch {
    // ignore storage errors
  }
  return "default";
}

function setAccountSortMode(mode: AccountSortMode): void {
  accountSortMode = mode;
  try {
    localStorage.setItem(ACCOUNT_SORT_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
  rerenderPreservingScroll();
}

function accountLastUsedMs(state: ManagerSnapshot, acc: AccountRecord): number {
  let latest = 0;
  for (const dc of state.cueDirectChats ?? []) {
    if ((dc.providerId ?? "cue") !== acc.providerId || dc.accountUuid !== acc.uuid) continue;
    for (const m of dc.messages) latest = Math.max(latest, m.createdAtMs);
    for (const topic of dc.archivedTopics ?? []) {
      latest = Math.max(latest, topic.updatedAtMs);
      for (const m of topic.messages) latest = Math.max(latest, m.createdAtMs);
    }
  }
  for (const g of state.groupChats) {
    for (const m of g.messages) {
      if (m.sender && m.sender.providerId === acc.providerId && m.sender.uuid === acc.uuid) {
        latest = Math.max(latest, m.createdAtMs);
      }
    }
  }
  return latest || acc.createdAtMs;
}

function sortAccountsForList(
  state: ManagerSnapshot,
  accounts: AccountRecord[]
): AccountRecord[] {
  if (accountSortMode === "default" || accounts.length <= 1) return accounts;
  const decorated = accounts.map((acc, idx) => ({ acc, idx }));
  if (accountSortMode === "quota") {
    decorated.sort((a, b) => {
      const ra = accountRemainingQuotaPercent(a.acc);
      const rb = accountRemainingQuotaPercent(b.acc);
      if (ra === null && rb === null) return a.idx - b.idx;
      if (ra === null) return 1;
      if (rb === null) return -1;
      return rb - ra || a.idx - b.idx;
    });
  } else {
    decorated.sort(
      (a, b) =>
        accountLastUsedMs(state, b.acc) - accountLastUsedMs(state, a.acc) ||
        a.idx - b.idx
    );
  }
  return decorated.map((d) => d.acc);
}

function renderAccountSortSelect(id: string): string {
  return `<label class="account-sort-wrap"><span>${tHtml("账号排序")}</span><select id="${id}" class="account-sort-select" aria-label="${tHtml("账号排序")}"><option value="default" ${accountSortMode === "default" ? "selected" : ""}>${tHtml("默认顺序")}</option><option value="quota" ${accountSortMode === "quota" ? "selected" : ""}>${tHtml("剩余额度最多")}</option><option value="recent" ${accountSortMode === "recent" ? "selected" : ""}>${tHtml("最近使用")}</option></select></label>`;
}

function effectiveTheme(): "light" | "dark" {
  if (themeMode === "system") {
    return systemDarkQuery.matches ? "dark" : "light";
  }
  return themeMode;
}

function applyTheme(): void {
  const effective = effectiveTheme();
  document.documentElement.dataset.theme = effective;
  void invoke("set_app_theme", {
    mode: themeMode,
    effectiveDark: effective === "dark",
  }).catch(() => {});
}

function themeLabel(mode: ThemeMode): string {
  if (mode === "dark") return t("深色");
  if (mode === "light") return t("浅色");
  return t("跟随");
}

function themeIcon(mode: ThemeMode): string {
  if (mode === "dark") return ICON_THEME_DARK;
  if (mode === "light") return ICON_THEME_LIGHT;
  return ICON_THEME_SYSTEM;
}

function cycleThemeMode(): void {
  themeMode = themeMode === "system" ? "light" : themeMode === "light" ? "dark" : "system";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  } catch {
    // ignore storage errors
  }
  applyTheme();
  rerenderPreservingScroll();
}

applyTheme();
systemDarkQuery.addEventListener("change", () => {
  if (themeMode === "system") {
    applyTheme();
    if (snapshot) {
      rerenderPreservingScroll();
    }
  }
});

let snapshot: ManagerSnapshot | null = null;
let modal: ModalMode = { kind: "none" };
let optimisticSwitching: AccountKey | null = null;
let busy = false;
let viewMode: "provider" | "groups" = "provider";
let mobileGroupListOpen = false;
type MobileTab = "messages" | "contacts" | "vpn" | "me";
let mobileTab: MobileTab = "messages";
let mobileQuickMenuOpen = false;
let mobileContactQuery = "";
let mobileMessagesQuery = "";
let mobileGroupToolsOpen = false;
let floatingDockOpen = false;
let dockQuickMenuOpen = false;
let dockScrollHidden = false;
let dockScrollListenerBound = false;
let dockMiniIdle = false;
let dockIdleTimer = 0;
let dockVoiceMsg = "";
const DOCK_SEEN_KEY = "maam_dock_seen_v1";
function dockSeenAt(): number { try { return Number(localStorage.getItem(DOCK_SEEN_KEY) || 0) || 0; } catch { return 0; } }
function dockMarkSeen(state: ManagerSnapshot): void {
  let max = dockSeenAt();
  for (const g of state.groupChats) for (const m of g.messages) if (m.createdAtMs > max) max = m.createdAtMs;
  try { localStorage.setItem(DOCK_SEEN_KEY, String(max)); } catch {}
}
function dockUnreadCount(state: ManagerSnapshot): number {
  const seen = dockSeenAt(); let n = 0;
  for (const g of state.groupChats) for (const m of g.messages)
    if (m.role === "assistant" && m.status === "done" && m.createdAtMs > seen) n += 1;
  return n;
}
function dockLastAnswer(state: ManagerSnapshot): { senderName: string; content: string } | null {
  let best: { senderName: string; content: string; at: number } | null = null;
  for (const g of state.groupChats) for (const m of g.messages)
    if (m.role === "assistant" && m.status === "done" && m.content.trim() && (!best || m.createdAtMs > best.at))
      best = { senderName: m.senderName, content: m.content, at: m.createdAtMs };
  return best;
}
function quotaResetCountdown(acc: { quotaDetail: { planSubtext: string | null } | null }): string {
  const raw = acc.quotaDetail?.planSubtext ?? "";
  const hm = raw.match(/(\d+)\s*(?:小时|jam|h(?:ours?)?)\s*(?:(\d+)\s*(?:分钟|menit|m(?:in)?))?/i);
  if (hm) return `${hm[1]}j${hm[2] ? ` ${hm[2]}m` : ""}`;
  const mins = raw.match(/(\d+)\s*(?:分钟|menit|minutes?)/i);
  if (mins) return `${mins[1]}m`;
  const dt = raw.match(/(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2})/);
  if (dt) { const diff = Date.parse(dt[1].replace(" ", "T")) - Date.now();
    if (diff > 0) { const h = Math.floor(diff / 3600000); const m = Math.floor((diff % 3600000) / 60000); return h ? `${h}j ${m}m` : `${m}m`; } }
  return formatShortResetText(raw) || "";
}
function dockArmIdle(): void {
  window.clearTimeout(dockIdleTimer);
  if (!loadDockPrefs().miniMode) { dockMiniIdle = false; return; }
  dockIdleTimer = window.setTimeout(() => {
    if (!floatingDockOpen && !dockQuickMenuOpen && !dockMiniIdle) { dockMiniIdle = true; rerenderPreservingScroll(); }
  }, 6000);
}

// ---- Bubble melayang sistem (di atas aplikasi lain, Android) ----
interface OverlayBubbleStatus { supported: boolean; canDrawOverlays: boolean; running: boolean; pendingAction: string }
let overlayStatus: OverlayBubbleStatus | null = null;
let overlaySyncHash = "";
let overlayPollTimer: number | undefined;
async function overlayAction(action: string, payload?: Record<string, unknown>): Promise<OverlayBubbleStatus> {
  const st = await invoke<OverlayBubbleStatus>("overlay_bubble_action", { action, payload: payload ?? null });
  if (action !== "consume-pending") overlayStatus = st;
  return st;
}
function overlayPayload(state: ManagerSnapshot): Record<string, unknown> {
  const prefs = loadDockPrefs();
  const enabledIds = new Set(state.providers.filter((pr) => pr.enabled).map((pr) => pr.id));
  const accounts = state.accounts.filter((a) => enabledIds.has(a.providerId)).slice(0, 12).map((a) => {
    const rem = accountRemainingQuotaPercent(a);
    const prov = state.providers.find((pr) => pr.id === a.providerId);
    return {
      key: `${a.providerId}:${a.uuid}`,
      name: `${isSameKey(state.activeAccount, a) ? "✓ " : ""}${localizeAlias(a.alias)}`,
      sub: `${localizeProviderName(prov?.shortName ?? a.providerId)}${rem !== null ? ` · ${Math.round(rem)}%` : ""}`,
      avatar: resolveAccountAvatarUrl(a) ?? "",
      initial: computeAvatarText(a),
      active: isSameKey(state.activeAccount, a),
    };
  });
  const quotas = state.accounts.map((a) => accountRemainingQuotaPercent(a)).filter((v): v is number => v !== null);
  const avg = quotas.length ? Math.round(quotas.reduce((x, y) => x + y, 0) / quotas.length) : null;
  const vpnOn = Boolean(tpVpnStatus?.vpnActive) || state.vpnStatus?.state === "connected";
  return {
    accountsJson: JSON.stringify(accounts),
    vpnText: (() => { const f = freshIpCheck(); return `${vpnOn ? "●" : "○"} ${f ? `${f.ip} · ${f.country} ${f.city}` : t("IP belum dicek")}`.trim(); })(),
    quotaText: avg !== null ? `${t("平均剩余 {0}%", avg)}` : "",
    opacity: prefs.opacity,
    sizeDp: prefs.sizePx,
  };
}
async function syncOverlayBubble(state: ManagerSnapshot, userEnable = false): Promise<void> {
  if (!loadDockPrefs().overlayEnabled) return;
  // userEnable:true hanya penyalaan eksplisit pengguna; sinkron berkala false
  // agar bubble yang dimatikan pengguna tidak hidup lagi sendiri.
  const payload = { ...overlayPayload(state), userEnable };
  const hash = JSON.stringify(payload);
  if (hash === overlaySyncHash && overlayStatus?.running) return;
  overlaySyncHash = hash;
  try { await overlayAction("start", payload); } catch { overlaySyncHash = ""; }
}
async function handleOverlayPending(): Promise<void> {
  try {
    const st = await overlayAction("consume-pending");
    const act = (st as unknown as { pendingAction?: string }).pendingAction ?? "";
    if (!act) return;
    if (act === "overlay-disabled") {
      // Dimatikan dari overlay native: samakan preferensi lokal, jangan hidupkan lagi.
      const prefs = loadDockPrefs();
      prefs.overlayEnabled = false;
      saveDockPrefs(prefs);
      overlaySyncHash = "";
      if (snapshot) render();
      return;
    }
    if (!snapshot) return;
    if (act.startsWith("switch:")) {
      const rest = act.slice(7); const idx = rest.indexOf(":");
      if (idx > 0) {
        const pid = rest.slice(0, idx) as ProviderId; const uuid = rest.slice(idx + 1);
        viewMode = "provider"; mobileTab = "messages";
        await callCommand("switch_account", { providerId: pid, uuid }, { providerId: pid, uuid });
      }
    } else if (act === "vpn") { void refreshThirdPartyVpn(); openVpnPage("status"); }
    else if (act === "quota") { void setModal({ kind: "quota-stats" }); }
    else if (act === "cek-ip") { openVpnPage("status"); void runIpCheck(); }
    else if (act === "ganti-ip") { openVpnPage("proxy"); }
    else if (act === "hub") { void setModal({ kind: "hub-radar", search: "" }); }
    else if (act === "sleep-idle") { sleepIdleAccounts078(snapshot, loadDockPrefs().recentKeys); }
    else if (act === "wake-all") { wakeAllAccounts078(); }
    render();
  } catch { /* desktop / belum didukung */ }
}
function startOverlayBubblePoll(): void {
  if (overlayPollTimer !== undefined) return;
  void overlayAction("status").catch(() => {});
  if (snapshot) void syncOverlayBubble(snapshot);
  overlayPollTimer = window.setInterval(() => {
    void handleOverlayPending();
    if (snapshot) void syncOverlayBubble(snapshot);
  }, 2500);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void handleOverlayPending();
  });
}
let lastIpCheck: IpCheckResult | null = loadIpHistory()[0] ?? null;
let ipCheckBusy = false; let ipCheckError = "";
// Gate zona hanya percaya cek IP segar sesi ini (bukan histori kemarin) dan
// hanya selama epoch VPN yang sama; VPN putus/nyala lagi membatalkan kesegaran.
let ipCheckFreshAt = 0;
let ipCheckVpnEpoch = -1;
let tpVpnEpoch = 0;
let ipCheckGen = 0;
function freshIpCheck(): IpCheckResult | null {
  if (!lastIpCheck || !ipCheckFreshAt) return null;
  if (ipCheckVpnEpoch !== tpVpnEpoch) return null;
  if (Date.now() - ipCheckFreshAt > 10 * 60_000) return null;
  return lastIpCheck;
}

// Timezone otomatis mengikuti IP keluar: hasil cek IP segar diterapkan ke
// timezone per akun (spoof WebView akun via script Rust yang sudah ada),
// mis. VPN Singapura -> Asia/Singapore, bukan Asia/Jakarta perangkat.
// Akun dengan timezone manual TIDAK ditimpa; hanya akun kosong / yang
// sebelumnya di-set otomatis. Toggle mati = zona otomatis dikembalikan kosong.
const TZ_AUTO_KEY = "sq_tz_auto_v1";
const TZ_AUTO_ACCOUNTS_KEY = "sq_tz_auto_accounts_v1";
function tzAutoEnabled(): boolean {
  try { return localStorage.getItem(TZ_AUTO_KEY) !== "0"; } catch { return true; }
}
function loadTzAutoAccounts(): Set<string> {
  try { const v = JSON.parse(localStorage.getItem(TZ_AUTO_ACCOUNTS_KEY) || "[]"); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []); }
  catch { return new Set(); }
}
function saveTzAutoAccounts(keys: Set<string>): void {
  try { localStorage.setItem(TZ_AUTO_ACCOUNTS_KEY, JSON.stringify([...keys])); } catch {}
}
// Edit timezone manual = akun keluar dari mode auto: tanpa ini cek IP
// berikutnya menimpa pilihan manual, dan mematikan toggle menghapusnya.
function forgetTzAutoAccount(providerId: string, uuid: string): void {
  const keys = loadTzAutoAccounts();
  if (keys.delete(`${providerId}:${uuid}`)) saveTzAutoAccounts(keys);
}
function validIanaTimezone(tz: string): boolean {
  if (!tz || tz.length > 64) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
}
let tzAutoBusy = false;
let tzAutoPending: string | null = null;
async function applyAutoTimezone(rawTz: string): Promise<void> {
  const tz = (rawTz || "").trim();
  if (!tzAutoEnabled() || !validIanaTimezone(tz) || !snapshot) return;
  if (tzAutoBusy) { tzAutoPending = tz; return; }
  tzAutoBusy = true;
  try {
    const autoKeys = loadTzAutoAccounts();
    let applied = 0;
    for (const acc of [...(snapshot?.accounts ?? [])]) {
      const key = `${acc.providerId}:${acc.uuid}`;
      // Akun proxy/pool: zona egress perangkat bukan zona akun itu, dan
      // timezone pool tidak boleh ditimpa. Lepas penanda auto lama agar
      // mematikan toggle juga tidak menghapus timezone proxy/pool/manual.
      if ((acc.proxyUrl ?? "").trim() || (acc.proxyPoolId ?? "").trim()) { autoKeys.delete(key); continue; }
      const manual = Boolean(acc.timezone) && !autoKeys.has(key);
      if (manual || acc.timezone === tz) { if (!manual) autoKeys.add(key); continue; }
      const ok = await callCommand("rename_account", {
        providerId: acc.providerId, uuid: acc.uuid, alias: acc.alias,
        proxyUrl: acc.proxyUrl ?? "", timezone: tz,
        proxyPoolId: acc.proxyPoolId ?? "", proxyPoolNodeId: acc.proxyPoolNodeId ?? "",
        proxyViaRelay: acc.proxyViaRelay,
      });
      if (ok) { autoKeys.add(key); applied++; }
    }
    saveTzAutoAccounts(autoKeys);
    if (applied > 0) showQuotaToast(t("Timezone akun mengikuti IP keluar: {0}", tz));
  } finally {
    tzAutoBusy = false;
    if (tzAutoPending && tzAutoPending !== tz) { const next = tzAutoPending; tzAutoPending = null; void applyAutoTimezone(next); }
    else tzAutoPending = null;
  }
}
async function clearAutoTimezone(): Promise<void> {
  const autoKeys = loadTzAutoAccounts();
  if (!snapshot || !autoKeys.size) { saveTzAutoAccounts(new Set()); return; }
  for (const acc of [...snapshot.accounts]) {
    const key = `${acc.providerId}:${acc.uuid}`;
    if (!autoKeys.has(key) || !acc.timezone) continue;
    // Penanda basi pada akun proxy/pool tidak boleh menghapus timezone-nya.
    if ((acc.proxyUrl ?? "").trim() || (acc.proxyPoolId ?? "").trim()) continue;
    await callCommand("rename_account", {
      providerId: acc.providerId, uuid: acc.uuid, alias: acc.alias,
      proxyUrl: acc.proxyUrl ?? "", timezone: "",
      proxyPoolId: acc.proxyPoolId ?? "", proxyPoolNodeId: acc.proxyPoolNodeId ?? "",
      proxyViaRelay: acc.proxyViaRelay,
    });
  }
  saveTzAutoAccounts(new Set());
}
async function runIpCheck(): Promise<void> {
  const gen = ++ipCheckGen;
  ipCheckBusy = true; ipCheckError = ""; render();
  try {
    const result = await checkPublicIp();
    if (gen !== ipCheckGen) return; // hasil basi dari cek yang lebih lama
    lastIpCheck = result;
    ipCheckFreshAt = Date.now();
    ipCheckVpnEpoch = tpVpnEpoch;
    if (tpVpnStatus?.vpnActive) recordVpnEgress(lastIpCheck);
    if (tzAutoEnabled() && !validIanaTimezone((result.timezone ?? "").trim())) {
      showQuotaToast(t("Cek IP berhasil, tapi timezone tidak didapat — timezone akun tidak diubah."));
    }
    void applyAutoTimezone(result.timezone ?? "");
  } catch (e) {
    if (gen !== ipCheckGen) return;
    ipCheckError = `${t("IP 检测失败，请检查网络后重试")}: ${e instanceof Error ? e.message : String(e)}`;
    ipCheckFreshAt = 0;
  } finally {
    if (gen === ipCheckGen) { ipCheckBusy = false; render(); }
  }
}
let vpnSettingsTab: "wg" | "proxy" | "status" = (() => { try { const v = localStorage.getItem("maam_vpn_tab_v1"); return v === "proxy" || v === "status" ? v : "wg"; } catch { return "wg"; } })();
let imageLightbox: { url: string; name: string } | null = null;
const MOBILE_COLLAPSED_GROUPS_KEY = "maam.mobile.collapsedGroups";
const DESKTOP_COLLAPSED_GROUPS_KEY = "maam.desktop.collapsedGroups";
const DESKTOP_PINNED_IDS_KEY = "maam.desktop.pinnedIds";
const DESKTOP_SIDEBAR_LAYOUT_KEY = "maam_desktop_sidebar_layout_v1";
const DESKTOP_RAIL_DEFAULT_W = 72;
const DESKTOP_RAIL_MIN_W = 52;
const DESKTOP_RAIL_MAX_W = 124;
const DESKTOP_RAIL_COLLAPSE_THRESHOLD = 36;
const DESKTOP_LIST_DEFAULT_W = 268;
const DESKTOP_LIST_MIN_W = 180;
const DESKTOP_LIST_MAX_W = 400;
const DESKTOP_LIST_COLLAPSE_THRESHOLD = 130;

const REPLY_SOUND_PRESETS = [
  { id: "crystal", label: "清脆琉璃", src: "/sounds/crystal.mp3" },
  { id: "pop", label: "轻快气泡", src: "/sounds/pop.mp3" },
  { id: "marimba", label: "温暖木琴", src: "/sounds/marimba.mp3" },
  { id: "piano", label: "柔和钢琴", src: "/sounds/piano.mp3" },
] as const;

function resolveReplySoundPreset(id?: string | null) {
  const normalized = (id || "").trim().toLowerCase();
  return REPLY_SOUND_PRESETS.find((item) => item.id === normalized) ?? REPLY_SOUND_PRESETS[0];
}

let sharedNotifyAudioCtx: AudioContext | null = null;
let sharedNotifyAudioEl: HTMLAudioElement | null = null;
let sharedNotifyAudioStopTimer: number | null = null;
let lastReplySoundAt = 0;

function ensureNotifyAudioContext(): AudioContext | null {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedNotifyAudioCtx || sharedNotifyAudioCtx.state === "closed") {
      sharedNotifyAudioCtx = new Ctor();
    }
    if (sharedNotifyAudioCtx.state === "suspended") {
      void sharedNotifyAudioCtx.resume().catch(() => {});
    }
    return sharedNotifyAudioCtx;
  } catch {
    return null;
  }
}

async function playBuiltInChime(vol: number): Promise<void> {
  const ctx = ensureNotifyAudioContext();
  if (!ctx || vol <= 0) return;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
    }
  }
  const t0 = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(1, t0);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-12, t0);
  compressor.knee.setValueAtTime(12, t0);
  compressor.ratio.setValueAtTime(6, t0);
  master.connect(compressor);
  compressor.connect(ctx.destination);

  const playNote = (
    freq: number,
    startOffset: number,
    duration: number,
    mainPeak: number,
    harmonicPeak: number
  ) => {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t0 + startOffset);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, t0 + startOffset);

    g1.gain.setValueAtTime(0.0001, t0 + startOffset);
    g1.gain.exponentialRampToValueAtTime(Math.max(0.001, mainPeak), t0 + startOffset + 0.014);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + startOffset + duration);

    g2.gain.setValueAtTime(0.0001, t0 + startOffset);
    g2.gain.exponentialRampToValueAtTime(Math.max(0.001, harmonicPeak), t0 + startOffset + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + startOffset + duration * 0.85);

    osc.connect(g1);
    osc2.connect(g2);
    g1.connect(master);
    g2.connect(master);
    osc.start(t0 + startOffset);
    osc2.start(t0 + startOffset);
    osc.stop(t0 + startOffset + duration + 0.03);
    osc2.stop(t0 + startOffset + duration + 0.03);
  };

  playNote(880, 0, 0.18, 0.58 * vol, 0.24 * vol);
  playNote(1318.51, 0.11, 0.28, 0.62 * vol, 0.24 * vol);
  window.setTimeout(() => {
    if (sharedNotifyAudioCtx === ctx && ctx.state === "running") {
      void ctx.suspend().catch(() => {});
    }
  }, 700);
}

function playReplyNotificationSound(
  force = false,
  override?: { volume?: number; preset?: string | null; customDataUrl?: string | null }
): void {
  const now = Date.now();
  if (!force && now - lastReplySoundAt < 1200) return;
  lastReplySoundAt = now;

  const rawVol = override?.volume ?? snapshot?.settings?.replySoundVolume ?? 85;
  const vol = Math.max(0, Math.min(100, rawVol)) / 100;
  if (vol <= 0) return;

  const customDataUrl =
    override && "customDataUrl" in override
      ? override.customDataUrl ?? null
      : snapshot?.settings?.replySoundCustomDataUrl ?? null;

  const preset = resolveReplySoundPreset(
    override && "preset" in override ? override.preset : snapshot?.settings?.replySoundPreset
  );
  const audioSrc =
    customDataUrl && customDataUrl.startsWith("data:audio/") ? customDataUrl : preset.src;

  void (async () => {
    try {
      if (sharedNotifyAudioStopTimer !== null) {
        clearTimeout(sharedNotifyAudioStopTimer);
        sharedNotifyAudioStopTimer = null;
      }
      if (sharedNotifyAudioEl) {
        sharedNotifyAudioEl.pause();
        sharedNotifyAudioEl.currentTime = 0;
      }
      const audio = new Audio(audioSrc);
      audio.volume = vol;
      sharedNotifyAudioEl = audio;
      sharedNotifyAudioStopTimer = window.setTimeout(() => {
        if (sharedNotifyAudioEl === audio) {
          audio.pause();
          audio.currentTime = 0;
          audio.removeAttribute("src"); // lepas audio focus, jangan duck musik lain
          audio.load();
          sharedNotifyAudioEl = null;
        }
        if (sharedNotifyAudioCtx && sharedNotifyAudioCtx.state === "running") {
          void sharedNotifyAudioCtx.suspend().catch(() => {});
        }
        sharedNotifyAudioStopTimer = null;
      }, 4000);
      await audio.play();
      return;
    } catch {
    }
    try {
      const ctx = ensureNotifyAudioContext();
      if (ctx) {
        if (ctx.state === "suspended") await ctx.resume();
        const res = await fetch(audioSrc, { cache: "no-store" });
        const buf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(buf);
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        const gain = ctx.createGain();
        gain.gain.value = vol;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0, 0, Math.min(4, decoded.duration || 4));
        return;
      }
    } catch {
    }
    await playBuiltInChime(vol);
  })();
}

type DesktopSidebarLayout = {
  railVisible: boolean;
  listVisible: boolean;
  railWidth: number;
  listWidth: number;
};

function loadDesktopSidebarLayout(): DesktopSidebarLayout {
  const def: DesktopSidebarLayout = {
    railVisible: true,
    listVisible: true,
    railWidth: DESKTOP_RAIL_DEFAULT_W,
    listWidth: DESKTOP_LIST_DEFAULT_W,
  };
  try {
    const raw = localStorage.getItem(DESKTOP_SIDEBAR_LAYOUT_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<DesktopSidebarLayout>;
    return {
      railVisible: typeof p.railVisible === "boolean" ? p.railVisible : true,
      listVisible: typeof p.listVisible === "boolean" ? p.listVisible : true,
      railWidth:
        typeof p.railWidth === "number" && Number.isFinite(p.railWidth)
          ? Math.max(DESKTOP_RAIL_MIN_W, Math.min(DESKTOP_RAIL_MAX_W, Math.round(p.railWidth)))
          : DESKTOP_RAIL_DEFAULT_W,
      listWidth:
        typeof p.listWidth === "number" && Number.isFinite(p.listWidth)
          ? Math.max(DESKTOP_LIST_MIN_W, Math.min(DESKTOP_LIST_MAX_W, Math.round(p.listWidth)))
          : DESKTOP_LIST_DEFAULT_W,
    };
  } catch {
    return def;
  }
}

let desktopSidebarLayout: DesktopSidebarLayout = loadDesktopSidebarLayout();
let desktopLayoutAnimTimer: number | null = null;
let desktopBackendWidthRaf: number | null = null;
let lastSyncedDesktopLayoutKey = "";

function saveDesktopSidebarLayout(): void {
  try {
    localStorage.setItem(DESKTOP_SIDEBAR_LAYOUT_KEY, JSON.stringify(desktopSidebarLayout));
  } catch {
  }
}

function getEffectiveRailWidth(): number {
  return desktopSidebarLayout.railVisible ? desktopSidebarLayout.railWidth : 0;
}

function getEffectiveListWidth(): number {
  const raw = desktopSidebarLayout.listVisible ? desktopSidebarLayout.listWidth : 0;
  if (raw <= 0) return 0;
  const vw = window.innerWidth;
  if (Number.isFinite(vw) && vw > 320) {
    const rw = getEffectiveRailWidth();
    const maxList = Math.max(0, Math.floor(vw - rw - 260));
    return Math.min(raw, maxList);
  }
  return raw;
}

function getDesktopLeftPaneWidth(): number {
  return getEffectiveRailWidth() + getEffectiveListWidth();
}

const UI_ZOOM_MIN = 70;
const UI_ZOOM_MAX = 150;
const UI_ZOOM_STEP = 5;
const UI_ZOOM_PRESETS = [80, 90, 100, 110, 125] as const;

function clampUiZoomPercent(v?: number | null): number {
  const raw = Number(v);
  if (!Number.isFinite(raw)) return 100;
  return Math.max(UI_ZOOM_MIN, Math.min(UI_ZOOM_MAX, Math.round(raw)));
}

function syncAndroidDocumentZoom(zoomPercent: number): void {
  if (snapshot?.platform !== "android") return;
  const clamped = clampUiZoomPercent(zoomPercent);
  document.documentElement.style.zoom = clamped === 100 ? "" : String(clamped / 100);
}

function scheduleDesktopLayoutSyncAfterZoom(): void {
  if (!snapshot || isMobilePlatform(snapshot.platform)) return;
  lastSyncedDesktopLayoutKey = "";
  requestAnimationFrame(() => {
    syncDesktopLeftPaneWidthToBackend(true);
  });
  window.setTimeout(() => {
    lastSyncedDesktopLayoutKey = "";
    syncDesktopLeftPaneWidthToBackend(true);
  }, 80);
}

async function applyFrontendUiZoom(zoomPercent: number, persist: boolean): Promise<void> {
  const clamped = clampUiZoomPercent(zoomPercent);
  syncAndroidDocumentZoom(clamped);
  try {
    const nextSnap = await invoke<ManagerSnapshot>("set_ui_zoom", {
      zoomPercent: clamped,
      persist,
    });
    if (persist) {
      snapshot = nextSnap;
      syncViewModeFromSnapshot(nextSnap);
      if (modal.kind === "settings") {
        modal.uiZoomPercent = clamped;
      }
      rerenderPreservingScroll();
    }
  } catch {
  }
  scheduleDesktopLayoutSyncAfterZoom();
}

function syncDesktopLeftPaneWidthToBackend(immediate = false): void {
  if (!snapshot || isMobilePlatform(snapshot.platform)) return;
  const push = () => {
    desktopBackendWidthRaf = null;
    if (!snapshot || isMobilePlatform(snapshot.platform)) return;
    const stageEl = document.querySelector<HTMLElement>(".wx-stage");
    const headerEl = document.querySelector<HTMLElement>(".wx-stage-header");
    const rawWidth = stageEl
      ? stageEl.getBoundingClientRect().left
      : getDesktopLeftPaneWidth();
    const rawTop = headerEl ? headerEl.getBoundingClientRect().bottom : 52;
    const width = Number.isFinite(rawWidth) ? Math.max(0, rawWidth) : getDesktopLeftPaneWidth();
    const topOffset = Number.isFinite(rawTop) && rawTop > 0 ? rawTop : 52;
    const vw = Number.isFinite(window.innerWidth) ? window.innerWidth : 0;
    const vh = Number.isFinite(window.innerHeight) ? window.innerHeight : 0;
    const key = `${width.toFixed(1)}|${topOffset.toFixed(1)}|${vw.toFixed(1)}|${vh.toFixed(1)}`;
    if (lastSyncedDesktopLayoutKey === key) return;
    lastSyncedDesktopLayoutKey = key;
    void invoke<void>("set_desktop_left_pane_width", {
      width,
      topOffset,
      viewportWidth: vw > 0 ? vw : undefined,
      viewportHeight: vh > 0 ? vh : undefined,
    }).catch(() => {});
  };
  if (immediate) {
    if (desktopBackendWidthRaf !== null) {
      cancelAnimationFrame(desktopBackendWidthRaf);
      desktopBackendWidthRaf = null;
    }
    push();
    return;
  }
  if (desktopBackendWidthRaf === null) {
    desktopBackendWidthRaf = requestAnimationFrame(push);
  }
}

function applyDesktopSidebarDom(animate = false): void {
  const shell = document.querySelector<HTMLElement>(".desktop-shell.wx-desktop");
  if (!shell) return;
  if (desktopLayoutAnimTimer !== null) {
    clearTimeout(desktopLayoutAnimTimer);
    desktopLayoutAnimTimer = null;
  }
  if (animate) {
    shell.classList.add("wx-layout-animating");
    desktopLayoutAnimTimer = window.setTimeout(() => {
      shell.classList.remove("wx-layout-animating");
      desktopLayoutAnimTimer = null;
    }, 180);
  } else {
    shell.classList.remove("wx-layout-animating");
  }

  const rw = getEffectiveRailWidth();
  const lw = getEffectiveListWidth();
  const isMac = snapshot?.platform === "macos";
  const safePx = isMac ? 78 : 0;
  const listSearchPl = desktopSidebarLayout.listVisible ? Math.max(10, safePx - rw) : 10;
  const stageHeaderPl = desktopSidebarLayout.listVisible
    ? 16
    : Math.max(16, safePx - rw);

  shell.style.setProperty("--wx-rail-w", `${rw}px`);
  shell.style.setProperty("--wx-list-w", `${lw}px`);
  shell.style.setProperty("--wx-list-search-pl", `${listSearchPl}px`);
  shell.style.setProperty("--wx-stage-header-pl", `${stageHeaderPl}px`);

  const rail = shell.querySelector<HTMLElement>(".wx-rail");
  if (rail) {
    rail.classList.toggle("is-collapsed", !desktopSidebarLayout.railVisible);
    rail.classList.toggle("is-compact", rw > 0 && rw <= 58);
    rail.classList.toggle("is-wide", rw >= 95);
  }
  const railResizer = shell.querySelector<HTMLElement>("#wx-rail-resizer");
  if (railResizer) {
    railResizer.style.display = desktopSidebarLayout.railVisible ? "" : "none";
  }

  const listCol = shell.querySelector<HTMLElement>(".wx-middle-col");
  if (listCol) {
    listCol.classList.toggle("is-collapsed", !desktopSidebarLayout.listVisible);
    listCol.classList.toggle("is-narrow", lw > 0 && lw < 215);
  }
  const listResizer = shell.querySelector<HTMLElement>("#wx-list-resizer");
  if (listResizer) {
    listResizer.style.display = desktopSidebarLayout.listVisible ? "" : "none";
  }

  shell.querySelectorAll<HTMLElement>("[data-toggle-desktop-pane='rail']").forEach((btn) => {
    btn.classList.toggle("active", desktopSidebarLayout.railVisible);
  });
  shell.querySelectorAll<HTMLElement>("[data-toggle-desktop-pane='list']").forEach((btn) => {
    btn.classList.toggle("active", desktopSidebarLayout.listVisible);
  });
}

function loadStringSetStorage(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveStringSetStorage(key: string, values: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...values]));
  } catch {
    // ignore storage errors
  }
}

const CHAT_PLATFORM_FILTER_KEY = "maam_chat_platform_filter_v1";
let chatPlatformFilter: string = (() => {
  try {
    return localStorage.getItem(CHAT_PLATFORM_FILTER_KEY) || "all";
  } catch {
    return "all";
  }
})();
let lastChatFilterBarScrollLeft = 0;

function setChatPlatformFilter(next: string): void {
  chatPlatformFilter = next;
  try {
    localStorage.setItem(CHAT_PLATFORM_FILTER_KEY, next);
  } catch {
    // ignore storage errors
  }
}

const mobileCollapsedGroups = new Set<string>(loadStringSetStorage(MOBILE_COLLAPSED_GROUPS_KEY));
type DesktopTab = "chats" | "contacts" | "pools" | "vpn";
let desktopTab: DesktopTab = "chats";
let desktopSearchQuery = "";
let desktopQuickMenuOpen = false;
let desktopDrawerOpen = false;
let groupTargetPopoverOpen = false;
const desktopCollapsedGroups = new Set<string>(loadStringSetStorage(DESKTOP_COLLAPSED_GROUPS_KEY));
const desktopPinnedIds = new Set<string>(loadStringSetStorage(DESKTOP_PINNED_IDS_KEY));

function canShowDesktopDrawer(): boolean {
  return desktopDrawerOpen && window.innerWidth - getDesktopLeftPaneWidth() >= 620;
}

async function setDesktopDrawerOpen(open: boolean): Promise<void> {
  desktopDrawerOpen = open;
  try {
    await invoke<void>("set_desktop_drawer_open", { open });
  } catch {
  }
  rerenderPreservingScroll();
}

function saveCollapsedMobileGroups(): void {
  saveStringSetStorage(MOBILE_COLLAPSED_GROUPS_KEY, mobileCollapsedGroups);
}

function resolveElementProviderId(el: HTMLElement | null, fallback: ProviderId): ProviderId {
  const pid =
    el?.dataset.providerId ||
    el?.closest<HTMLElement>("[data-provider-id]")?.dataset.providerId;
  return (pid as ProviderId) || fallback;
}
let lastGroupListScroll = 0;
let shouldAnimateModal = false;
let modalOverlayScrollTop = 0;
let groupMemberPickerScrollTop = 0;
let modalCardScrollTop = 0;

function modalOverlayClass(): string {
  return shouldAnimateModal ? "inline-modal animate-in" : "inline-modal";
}
const groupDrafts: Record<string, string> = {};
const groupTargets: Record<string, AccountKey[]> = {};
const groupAutoChannels: Record<string, string[]> = {};
let newTopicConfirmGroupId: string | null = null;
type ChatScrollState = {
  scrollTop: number;
  atBottom: boolean;
};
const chatScrollStates: Record<string, ChatScrollState> = {};
const forceChatScrollBottomKeys = new Set<string>();
let groupSending = false;
let lastRenderedUpdateStage: string | null = null;
const copyingCookies = new Set<string>();
let downloadToast: DownloadNoticeEvent | null = null;
let downloadToastTimer: number | undefined;
let downloadSubfolderSyncTimer: number | undefined;
let lastDesktopNoticeText: string | null = null;
let desktopNoticeTimer: number | undefined;
let desktopNoticeHovering = false;
let draggingAccountUuid: string | null = null;

function clearDesktopNoticeTimer(): void {
  if (desktopNoticeTimer !== undefined) {
    window.clearTimeout(desktopNoticeTimer);
    desktopNoticeTimer = undefined;
  }
}

function dismissDesktopNoticeNow(): void {
  clearDesktopNoticeTimer();
  desktopNoticeHovering = false;
  lastDesktopNoticeText = null;
  if (snapshot?.notice) {
    snapshot = { ...snapshot, notice: null };
    rerenderPreservingScroll();
  }
  void invoke("dismiss_notice").catch(() => {});
}

function scheduleDesktopNoticeDismiss(text: string): void {
  clearDesktopNoticeTimer();
  const isErr = /失败|错误|异常|拒绝|无法|失效|超时/.test(text);
  const delayMs = isErr ? 5000 : 2800;
  desktopNoticeTimer = window.setTimeout(() => {
    desktopNoticeTimer = undefined;
    if (desktopNoticeHovering) return;
    if (snapshot?.notice?.trim() === text) {
      dismissDesktopNoticeNow();
    }
  }, delayMs);
}

function syncDesktopNoticeAutoDismiss(state: ManagerSnapshot): void {
  const cur = state.notice?.trim() || null;
  if (!cur) {
    clearDesktopNoticeTimer();
    desktopNoticeHovering = false;
    lastDesktopNoticeText = null;
    return;
  }
  if (cur !== lastDesktopNoticeText) {
    lastDesktopNoticeText = cur;
    desktopNoticeHovering = false;
    scheduleDesktopNoticeDismiss(cur);
  }
}

function renderDesktopNoticeToast(state: ManagerSnapshot): string {
  const text = state.notice?.trim() ? localizeBackendText(state.notice.trim()) : "";
  if (!text) return "";
  const isErr = /失败|错误|异常|拒绝|无法|失效|超时/.test(text);
  return `
    <div id="wx-top-toast" class="wx-top-toast ${isErr ? "is-error" : "is-info"}" role="status" aria-live="polite">
      <span class="wx-top-toast-dot" aria-hidden="true"></span>
      <span class="wx-top-toast-text" title="${escapeHtml(text)}">${escapeHtml(text)}</span>
      <button id="dismiss-notice-btn" class="wx-top-toast-close" type="button" title="${tHtml("关闭提示")}" aria-label="${tHtml("关闭提示")}">×</button>
    </div>
  `;
}

function clearDownloadToastTimer(): void {
  if (downloadToastTimer !== undefined) {
    window.clearTimeout(downloadToastTimer);
    downloadToastTimer = undefined;
  }
}

function scheduleDownloadToastDismiss(): void {
  clearDownloadToastTimer();
  if (!downloadToast || downloadToast.status === "started") return;
  downloadToastTimer = window.setTimeout(() => {
    downloadToast = null;
    rerenderPreservingScroll();
  }, 12000);
}


// ---- PIN lock (frontend-only UI lock; salted SHA-256 hash in localStorage) ----
// NOTE: this only blocks the UI. Stored account sessions are NOT encrypted
// by the PIN, so it does not protect data from someone with device/file access.
const PIN_LOCK_STORAGE_KEY = "maam_pin_lock_v1";
const PIN_AUTOLOCK_STORAGE_KEY = "maam_pin_autolock_5min";
const PIN_AUTOLOCK_MS = 5 * 60 * 1000;
const PIN_HASH_ITERATIONS = 20000;

type PinLockRecord = {
  salt: string;
  hash: string;
  length: number;
  recoverySalt?: string;
  recoveryHash?: string;
};
type PinStage =
  | "idle"
  | "set-new"
  | "set-confirm"
  | "change-current"
  | "change-new"
  | "change-confirm"
  | "remove-current"
  | "recovery-current";

let pinLocked = false;
let pinEntered = "";
let pinFailures = 0;
let pinLockedUntil = 0;
let pinVerifying = false;
let pinLastActivityAt = Date.now();
let pinCountdownTimer: number | undefined;
let pinKeydownHandler: ((ev: KeyboardEvent) => void) | null = null;
let pinRecoveryMode = false;
let pinRecoveryDraft = "";

function loadPinLockRecord(): PinLockRecord | null {
  try {
    const raw = localStorage.getItem(PIN_LOCK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PinLockRecord>;
    if (
      typeof parsed.salt === "string" &&
      typeof parsed.hash === "string" &&
      typeof parsed.length === "number" &&
      parsed.length >= 4 &&
      parsed.length <= 6
    ) {
      const record: PinLockRecord = { salt: parsed.salt, hash: parsed.hash, length: parsed.length };
      if (typeof parsed.recoverySalt === "string" && typeof parsed.recoveryHash === "string") {
        record.recoverySalt = parsed.recoverySalt;
        record.recoveryHash = parsed.recoveryHash;
      }
      return record;
    }
  } catch {
  }
  return null;
}

function isPinSet(): boolean {
  return loadPinLockRecord() !== null;
}

function pinAutoLockEnabled(): boolean {
  try {
    return localStorage.getItem(PIN_AUTOLOCK_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function savePinAutoLockEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(PIN_AUTOLOCK_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPin(pin: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder();
  let data = encoder.encode(`${saltHex}:${pin}`);
  for (let i = 0; i < PIN_HASH_ITERATIONS; i += 1) {
    data = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  }
  return bytesToHex(data);
}

const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateRecoveryCode(): string {
  const chars: string[] = [];
  while (chars.length < 12) {
    for (const byte of crypto.getRandomValues(new Uint8Array(24))) {
      // Rejection sampling to avoid modulo bias (256 % 31 != 0).
      if (byte >= 248) continue;
      chars.push(RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length]);
      if (chars.length === 12) break;
    }
  }
  const raw = chars.join("");
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function hasRecoveryCode(): boolean {
  const record = loadPinLockRecord();
  return Boolean(record?.recoverySalt && record?.recoveryHash);
}

async function attachRecoveryCode(record: PinLockRecord): Promise<string> {
  const code = generateRecoveryCode();
  record.recoverySalt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  record.recoveryHash = await hashPin(normalizeRecoveryCode(code), record.recoverySalt);
  return code;
}

async function savePin(pin: string): Promise<string> {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashPin(pin, salt);
  const record: PinLockRecord = { salt, hash, length: pin.length };
  const recoveryCode = await attachRecoveryCode(record);
  localStorage.setItem(PIN_LOCK_STORAGE_KEY, JSON.stringify(record));
  return recoveryCode;
}

// Caller must have verified the current PIN first. Invalidates any old code.
async function regenerateRecoveryCode(): Promise<string | null> {
  const record = loadPinLockRecord();
  if (!record) return null;
  const code = await attachRecoveryCode(record);
  localStorage.setItem(PIN_LOCK_STORAGE_KEY, JSON.stringify(record));
  return code;
}

async function verifyRecoveryCode(code: string): Promise<boolean> {
  const record = loadPinLockRecord();
  if (!record?.recoverySalt || !record?.recoveryHash) return false;
  const normalized = normalizeRecoveryCode(code);
  if (normalized.length !== 12) return false;
  const hash = await hashPin(normalized, record.recoverySalt);
  let diff = hash.length ^ record.recoveryHash.length;
  for (let i = 0; i < Math.min(hash.length, record.recoveryHash.length); i += 1) {
    diff |= hash.charCodeAt(i) ^ record.recoveryHash.charCodeAt(i);
  }
  return diff === 0;
}

// Shows the recovery code exactly once; resolves only after the user
// confirms they saved it. The plaintext code lives only in this closure.
function showRecoveryCodeModal(code: string): Promise<void> {
  return new Promise((resolve) => {
    document.querySelector("#pin-recovery-modal")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "pin-recovery-modal";
    overlay.className = "pin-recovery-modal";
    overlay.innerHTML = `
      <div class="pin-recovery-card" role="dialog" aria-modal="true" aria-label="${tHtml("恢复码")}">
        <div class="pin-recovery-title">${tHtml("恢复码")}</div>
        <div class="pin-recovery-desc">${tHtml("忘记 PIN 时可用此恢复码解锁。它只显示这一次，请保存在安全的地方；任何拿到它的人都能解锁。")}</div>
        <div class="pin-recovery-code" aria-label="${tHtml("恢复码")}">${escapeHtml(code)}</div>
        <button class="btn mini-test-btn pin-recovery-copy" type="button">${tHtml("复制恢复码")}</button>
        <label class="pin-recovery-confirm">
          <input type="checkbox" class="pin-recovery-checkbox" />
          <span>${tHtml("我已保存恢复码")}</span>
        </label>
        <button class="btn pin-recovery-done" type="button" disabled>${tHtml("完成")}</button>
      </div>
    `;
    document.body.appendChild(overlay);
    const copyBtn = overlay.querySelector<HTMLButtonElement>(".pin-recovery-copy");
    const checkbox = overlay.querySelector<HTMLInputElement>(".pin-recovery-checkbox");
    const doneBtn = overlay.querySelector<HTMLButtonElement>(".pin-recovery-done");
    copyBtn?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code);
        if (copyBtn) copyBtn.textContent = t("恢复码已复制");
      } catch {
        const el = overlay.querySelector(".pin-recovery-code");
        if (el) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      }
    });
    checkbox?.addEventListener("change", () => {
      if (doneBtn) doneBtn.disabled = !checkbox.checked;
    });
    doneBtn?.addEventListener("click", () => {
      if (!checkbox?.checked) return;
      overlay.remove();
      resolve();
    });
    copyBtn?.focus({ preventScroll: true });
  });
}

async function verifyPin(pin: string): Promise<boolean> {
  const record = loadPinLockRecord();
  if (!record || pin.length !== record.length) return false;
  const hash = await hashPin(pin, record.salt);
  let diff = hash.length ^ record.hash.length;
  for (let i = 0; i < Math.min(hash.length, record.hash.length); i += 1) {
    diff |= hash.charCodeAt(i) ^ record.hash.charCodeAt(i);
  }
  return diff === 0;
}

function removePin(): void {
  try {
    localStorage.removeItem(PIN_LOCK_STORAGE_KEY);
  } catch {
  }
}

function pinLockWaitSeconds(): number {
  return Math.max(0, Math.ceil((pinLockedUntil - Date.now()) / 1000));
}

function renderPinLockOverlay(): void {
  const overlay = document.querySelector<HTMLElement>("#pin-lock-overlay");
  if (!overlay) return;
  const record = loadPinLockRecord();
  const wait = pinLockWaitSeconds();
  if (pinRecoveryMode) {
    overlay.innerHTML = `
    <div class="pin-lock-card" role="dialog" aria-modal="true" aria-label="${tHtml("使用恢复码解锁")}">
      <img class="pin-lock-logo" src="/logos/app-logo.png" alt="Switch Quickly" />
      <div class="pin-lock-title">Switch Quickly</div>
      <div class="pin-lock-subtitle">${tHtml("输入恢复码（XXXX-XXXX-XXXX）")}</div>
      <input id="pin-recovery-input" class="pin-recovery-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="XXXX-XXXX-XXXX" value="${escapeHtml(pinRecoveryDraft)}" ${wait > 0 || pinVerifying ? "disabled" : ""} />
      <div class="pin-lock-message" role="alert">${
        wait > 0
          ? escapeHtml(t("尝试次数过多，请 {0} 秒后再试", wait))
          : pinFailures > 0
            ? escapeHtml(t("恢复码错误，请重试"))
            : ""
      }</div>
      <button class="btn pin-recovery-submit" type="button" ${wait > 0 || pinVerifying ? "disabled" : ""}>${tHtml("解锁并移除 PIN")}</button>
      <button class="pin-forgot-link pin-recovery-back" type="button">${tHtml("返回输入 PIN")}</button>
      <div class="pin-lock-watermark">by Fery Ananda</div>
    </div>
    `;
    const input = overlay.querySelector<HTMLInputElement>("#pin-recovery-input");
    input?.addEventListener("input", () => {
      pinRecoveryDraft = input.value.toUpperCase();
      input.value = pinRecoveryDraft;
    });
    input?.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        void submitRecoveryCode();
      }
    });
    overlay.querySelector(".pin-recovery-submit")?.addEventListener("click", () => {
      void submitRecoveryCode();
    });
    overlay.querySelector(".pin-recovery-back")?.addEventListener("click", () => {
      pinRecoveryMode = false;
      pinRecoveryDraft = "";
      renderPinLockOverlay();
    });
    if (document.activeElement === document.body) input?.focus({ preventScroll: true });
    return;
  }
  const length = record?.length ?? 4;
  const dots = Array.from({ length }, (_, i) =>
    `<span class="pin-dot${i < pinEntered.length ? " filled" : ""}"></span>`
  ).join("");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];
  overlay.innerHTML = `
    <div class="pin-lock-card" role="dialog" aria-modal="true" aria-label="${tHtml("输入 PIN 解锁")}">
      <img class="pin-lock-logo" src="/logos/app-logo.png" alt="Switch Quickly" />
      <div class="pin-lock-title">Switch Quickly</div>
      <div class="pin-lock-subtitle">${tHtml("输入 PIN 解锁")}</div>
      <div class="pin-dots" aria-hidden="true">${dots}</div>
      <div class="pin-lock-message" role="alert">${
        wait > 0
          ? escapeHtml(t("尝试次数过多，请 {0} 秒后再试", wait))
          : pinFailures > 0
            ? escapeHtml(t("PIN 错误，请重试"))
            : ""
      }</div>
      <div class="pin-keypad">
        ${keys
          .map((key) => {
            if (key === "") return `<span class="pin-key-spacer"></span>`;
            if (key === "back") {
              return `<button class="pin-key pin-key-back" type="button" data-pin-key="back" aria-label="${tHtml("删除")}" ${wait > 0 || pinVerifying ? "disabled" : ""}>⌫</button>`;
            }
            return `<button class="pin-key" type="button" data-pin-key="${key}" ${wait > 0 || pinVerifying ? "disabled" : ""}>${key}</button>`;
          })
          .join("")}
      </div>
      ${biometricEnabled073()
        ? `<button class="pin-forgot-link" type="button" id="pin-biometric-btn">👆 ${tHtml("Buka dengan sidik jari")}</button>` : ""}
      ${hasRecoveryCode()
        ? `<button class="pin-forgot-link" type="button" id="pin-forgot-btn">${tHtml("忘记 PIN？")}</button>`
        : `<div class="pin-lock-no-recovery">${tHtml("未设置恢复码，忘记 PIN 只能清除应用数据。")}</div>`}
      <div class="pin-lock-watermark">by Fery Ananda</div>
    </div>
  `;
  overlay.querySelector("#pin-biometric-btn")?.addEventListener("click", async (ev) => {
    const btn = ev.currentTarget as HTMLButtonElement;
    if (btn.disabled) return; // guard klik ganda (juga di biometricUnlock073)
    btn.disabled = true;
    try { if (await biometricUnlock073()) unlockPin(); }
    finally { btn.disabled = false; }
  });
  overlay.querySelector("#pin-forgot-btn")?.addEventListener("click", () => {
    pinRecoveryMode = true;
    pinRecoveryDraft = "";
    pinEntered = "";
    renderPinLockOverlay();
    document.querySelector<HTMLInputElement>("#pin-recovery-input")?.focus({ preventScroll: true });
  });
  overlay.querySelectorAll<HTMLButtonElement>("[data-pin-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.pinKey ?? "";
      if (key === "back") {
        pinEntered = pinEntered.slice(0, -1);
        renderPinLockOverlay();
      } else if (/^\d$/.test(key)) {
        void pinDigitPressed(key);
      }
    });
  });
}

function registerPinFailure(): void {
  pinFailures += 1;
  if (pinFailures >= 5) {
    const delaySeconds = Math.min(60, 5 * 2 ** (pinFailures - 5));
    pinLockedUntil = Date.now() + delaySeconds * 1000;
  }
  renderPinLockOverlay();
  const card = document.querySelector<HTMLElement>(".pin-lock-card");
  if (card) {
    card.classList.remove("pin-shake");
    void card.offsetWidth;
    card.classList.add("pin-shake");
  }
  startPinCountdown();
}

async function submitRecoveryCode(): Promise<void> {
  if (!pinLocked || pinVerifying || pinLockWaitSeconds() > 0) return;
  pinVerifying = true;
  renderPinLockOverlay();
  const ok = await verifyRecoveryCode(pinRecoveryDraft);
  pinVerifying = false;
  if (!pinLocked) return;
  if (ok) {
    removePin();
    unlockPin();
    showQuotaToast(t("PIN 已移除，请在设置中设置新 PIN。"));
    return;
  }
  registerPinFailure();
}

async function pinDigitPressed(digit: string): Promise<void> {
  if (!pinLocked || pinVerifying || pinLockWaitSeconds() > 0) return;
  const record = loadPinLockRecord();
  if (!record) {
    unlockPin();
    return;
  }
  if (pinEntered.length >= record.length) return;
  pinEntered += digit;
  renderPinLockOverlay();
  if (pinEntered.length < record.length) return;
  pinVerifying = true;
  const candidate = pinEntered;
  const ok = await verifyPin(candidate);
  pinVerifying = false;
  if (!pinLocked) return;
  if (ok) {
    unlockPin();
    return;
  }
  pinEntered = "";
  registerPinFailure();
}

function startPinCountdown(): void {
  if (pinCountdownTimer !== undefined) window.clearInterval(pinCountdownTimer);
  if (pinLockWaitSeconds() <= 0) return;
  pinCountdownTimer = window.setInterval(() => {
    if (!pinLocked || pinLockWaitSeconds() <= 0) {
      if (pinCountdownTimer !== undefined) window.clearInterval(pinCountdownTimer);
      pinCountdownTimer = undefined;
    }
    if (pinLocked) renderPinLockOverlay();
  }, 500);
}

function lockPinNow(): void {
  if (!isPinSet() || pinLocked) return;
  pinLocked = true;
  pinRecoveryMode = false;
  pinRecoveryDraft = "";
  pinEntered = "";
  pinFailures = 0;
  pinLockedUntil = 0;
  let overlay = document.querySelector<HTMLElement>("#pin-lock-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "pin-lock-overlay";
    overlay.className = "pin-lock-overlay";
    document.body.appendChild(overlay);
  }
  // Inert semua isi body selain overlay PIN (panel 070/071/073 ikut terkunci).
  document.querySelectorAll<HTMLElement>("body > *:not(#pin-lock-overlay)").forEach((el) => {
    el.setAttribute("inert", "");
    el.setAttribute("aria-hidden", "true");
    el.dataset.pinInert = "1";
  });
  if (!pinKeydownHandler) {
    pinKeydownHandler = (ev: KeyboardEvent) => {
      if (!pinLocked) return;
      if (ev.key === "Tab") {
        // Focus trap di dalam overlay.
        const overlayEl = document.querySelector<HTMLElement>("#pin-lock-overlay");
        const focusables = overlayEl
          ? [...overlayEl.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled])")]
          : [];
        if (focusables.length) {
          ev.preventDefault();
          const idx = focusables.indexOf(document.activeElement as HTMLElement);
          const next = ev.shiftKey
            ? focusables[(idx <= 0 ? focusables.length : idx) - 1]
            : focusables[(idx + 1) % focusables.length];
          next.focus({ preventScroll: true });
        }
        return;
      }
      if (pinRecoveryMode) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          pinRecoveryMode = false;
          pinRecoveryDraft = "";
          renderPinLockOverlay();
          document.querySelector<HTMLButtonElement>("[data-pin-key='1']")?.focus({ preventScroll: true });
        }
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      if (/^\d$/.test(ev.key)) {
        void pinDigitPressed(ev.key);
      } else if (ev.key === "Backspace") {
        pinEntered = pinEntered.slice(0, -1);
        renderPinLockOverlay();
      } else if (ev.key === "Escape") {
        pinEntered = "";
        renderPinLockOverlay();
      }
    };
    window.addEventListener("keydown", pinKeydownHandler, true);
  }
  renderPinLockOverlay();
  overlay.querySelector<HTMLButtonElement>("[data-pin-key='1']")?.focus({ preventScroll: true });
}

function unlockPin(): void {
  pinLocked = false;
  pinRecoveryMode = false;
  pinRecoveryDraft = "";
  pinEntered = "";
  pinFailures = 0;
  pinLockedUntil = 0;
  pinLastActivityAt = Date.now();
  if (pinCountdownTimer !== undefined) {
    window.clearInterval(pinCountdownTimer);
    pinCountdownTimer = undefined;
  }
  document.querySelector("#pin-lock-overlay")?.remove();
  document.querySelectorAll<HTMLElement>("[data-pin-inert]").forEach((el) => {
    el.removeAttribute("inert");
    el.removeAttribute("aria-hidden");
    delete el.dataset.pinInert;
  });
}

function initPinLock(): void {
  const markActivity = () => {
    if (!pinLocked) pinLastActivityAt = Date.now();
  };
  window.addEventListener("pointerdown", markActivity, true);
  window.addEventListener("keydown", markActivity, true);
  window.setInterval(() => {
    if (
      !pinLocked &&
      isPinSet() &&
      pinAutoLockEnabled() &&
      Date.now() - pinLastActivityAt >= PIN_AUTOLOCK_MS
    ) {
      lockPinNow();
    }
  }, 15000);
  if (isPinSet()) lockPinNow();
}

initPinLock();

// ---- Quota low notifications (frontend-only, localStorage settings) ----
const QUOTA_NOTIFY_ENABLED_KEY = "maam_quota_notify_enabled";
const QUOTA_NOTIFY_THRESHOLD_KEY = "maam_quota_notify_threshold";
const QUOTA_NOTIFY_STATE_KEY = "maam_quota_notify_state";
let quotaToast: string | null = null;
let quotaToastTimer: number | undefined;
let quotaCheckInProgress = false;

function quotaNotificationEnabled(): boolean {
  try {
    return localStorage.getItem(QUOTA_NOTIFY_ENABLED_KEY) !== "0";
  } catch {
    return true;
  }
}

function quotaNotificationThreshold(): number {
  try {
    const v = Number(localStorage.getItem(QUOTA_NOTIFY_THRESHOLD_KEY));
    if (v === 10 || v === 20 || v === 30) return v;
  } catch {
  }
  return 20;
}

function saveQuotaNotificationSettings(enabled: boolean, threshold: number): void {
  try {
    localStorage.setItem(QUOTA_NOTIFY_ENABLED_KEY, enabled ? "1" : "0");
    localStorage.setItem(QUOTA_NOTIFY_THRESHOLD_KEY, String(threshold));
  } catch {
  }
}

type QuotaNotifyState = Record<string, "low" | "empty">;

function loadQuotaNotifyState(): QuotaNotifyState {
  try {
    const raw = localStorage.getItem(QUOTA_NOTIFY_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return Object.fromEntries(Object.entries(parsed as Record<string, unknown>)
          .filter(([, v]) => v === "low" || v === "empty")) as QuotaNotifyState;
      }
    }
  } catch {
  }
  return {};
}

function saveQuotaNotifyState(state: QuotaNotifyState): void {
  try {
    localStorage.setItem(QUOTA_NOTIFY_STATE_KEY, JSON.stringify(state));
  } catch {
  }
}

// quotaPercent is percent REMAINING (0 = depleted); quotaDetail percents are USED.
function accountRemainingQuotaPercent(acc: AccountRecord): number | null {
  const d = acc.quotaDetail;
  if (d) {
    const planRem =
      typeof d.planUsedPercent === "number"
        ? Math.max(0, Math.min(100, 100 - d.planUsedPercent))
        : null;
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));
    if (extraIsCap && typeof d.extraUsedPercent === "number") {
      const extraRem = Math.max(0, Math.min(100, 100 - d.extraUsedPercent));
      return planRem === null ? extraRem : Math.min(planRem, extraRem);
    }
    if (planRem !== null) return planRem;
  }
  return typeof acc.quotaPercent === "number"
    ? Math.max(0, Math.min(100, acc.quotaPercent))
    : null;
}

function showQuotaToast(text: string): void {
  quotaToast = text;
  if (quotaToastTimer !== undefined) window.clearTimeout(quotaToastTimer);
  quotaToastTimer = window.setTimeout(() => {
    quotaToastTimer = undefined;
    quotaToast = null;
    rerenderPreservingScroll();
  }, 9000);
  if (snapshot?.settings?.replySoundEnabled ?? true) {
    playReplyNotificationSound();
  }
  rerenderPreservingScroll();
}

function checkQuotaNotifications(state: ManagerSnapshot): void {
  if (quotaCheckInProgress) return;
  quotaCheckInProgress = true;
  try {
    const enabled = quotaNotificationEnabled();
    const threshold = quotaNotificationThreshold();
    const notified = loadQuotaNotifyState();
    let changed = false;
    const pending: string[] = [];
    const seen = new Set<string>();
    for (const acc of state.accounts) {
      const key = `${acc.providerId}:${acc.uuid}`;
      seen.add(key);
      const remaining = accountRemainingQuotaPercent(acc);
      const quotaState = resolveQuotaState(acc);
      const exhausted = quotaState.status === "critical" || remaining === 0;
      // Extra quota covering a depleted/low plan: not actually low.
      const coveredByExtra = quotaState.status === "extra" || quotaState.status === "normal";
      const isLow =
        !coveredByExtra && remaining !== null && remaining <= threshold;
      if (!exhausted && !isLow) {
        if (remaining !== null && remaining > threshold && notified[key]) {
          delete notified[key];
          changed = true;
        }
        continue;
      }
      const level: "low" | "empty" = exhausted ? "empty" : "low";
      if (notified[key] === level || (notified[key] === "empty" && level === "low")) {
        continue;
      }
      notified[key] = level;
      changed = true;
      if (!enabled) continue;
      const providerLabel =
        state.providers.find((p) => p.id === acc.providerId)?.shortName ?? acc.providerId;
      pending.push(
        level === "empty"
          ? t("账号 {0}（{1}）额度已用尽", acc.alias, providerLabel)
          : t(
              "账号 {0}（{1}）额度仅剩 {2}%",
              acc.alias,
              providerLabel,
              Math.round(remaining ?? 0)
            )
      );
    }
    for (const key of Object.keys(notified)) {
      if (!seen.has(key)) {
        delete notified[key];
        changed = true;
      }
    }
    if (changed) saveQuotaNotifyState(notified);
    if (pending.length > 0) {
      showQuotaToast(pending.join("；"));
    }
  } finally {
    quotaCheckInProgress = false;
  }
}

function renderQuotaToast(): string {
  if (!quotaToast) return "";
  return `
    <div id="quota-toast" class="download-toast error" role="status" aria-live="polite">
      <span class="download-toast-text" title="${escapeHtml(quotaToast)}">${escapeHtml(quotaToast)}</span>
      <button id="quota-toast-close-btn" class="download-toast-close" type="button" aria-label="${tHtml("关闭提示")}">✕</button>
    </div>
  `;
}

// ---- Backup & restore (encrypted .maam export/import + reminder) ----
const BACKUP_LAST_AT_KEY = "maam_backup_last_at";
const BACKUP_REMINDER_ENABLED_KEY = "maam_backup_reminder_enabled";
const BACKUP_REMINDER_INTERVAL_KEY = "maam_backup_reminder_interval_days";
const BACKUP_REMINDER_LAST_SHOWN_KEY = "maam_backup_reminder_last_shown";
let backupReminderVisible = false;

function lastBackupAt(): number | null {
  try {
    const v = Number(localStorage.getItem(BACKUP_LAST_AT_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch { return null; }
}
function markBackupDone(): void {
  try { localStorage.setItem(BACKUP_LAST_AT_KEY, String(Date.now())); } catch {}
  backupReminderVisible = false;
}
function backupReminderEnabled(): boolean {
  try { return localStorage.getItem(BACKUP_REMINDER_ENABLED_KEY) !== "0"; } catch { return true; }
}
function backupReminderIntervalDays(): number {
  try {
    const v = Number(localStorage.getItem(BACKUP_REMINDER_INTERVAL_KEY));
    if ([3,7,14,30].includes(v)) return v;
  } catch {}
  return 7;
}
function saveBackupReminderSettings(enabled: boolean, intervalDays: number): void {
  try {
    localStorage.setItem(BACKUP_REMINDER_ENABLED_KEY, enabled ? "1" : "0");
    localStorage.setItem(BACKUP_REMINDER_INTERVAL_KEY, String(intervalDays));
  } catch {}
}
function backupLastText(): string {
  const at = lastBackupAt();
  return at ? t("上次备份：{0}", formatLocalDateTime(at)) : t("尚未备份");
}
function checkBackupReminder(state: ManagerSnapshot): void {
  if (backupReminderVisible || modal.kind !== "none" || state.accounts.length === 0) return;
  if (!backupReminderEnabled()) return;
  const last = lastBackupAt();
  const due = last === null || Date.now() - last >= backupReminderIntervalDays() * 86400000;
  if (!due) return;
  const today = new Date().toDateString();
  try {
    if (localStorage.getItem(BACKUP_REMINDER_LAST_SHOWN_KEY) === today) return;
    localStorage.setItem(BACKUP_REMINDER_LAST_SHOWN_KEY, today);
  } catch {}
  backupReminderVisible = true;
}
function renderBackupReminder(): string {
  if (!backupReminderVisible) return "";
  const last = lastBackupAt();
  const text = last ? t("已超过 {0} 天未备份，建议立即备份账号数据。", backupReminderIntervalDays()) : t("你还没有备份过账号数据，建议立即创建加密备份。");
  return `
    <div id="backup-reminder-banner" class="download-toast backup-reminder" role="status" aria-live="polite">
      <span class="download-toast-text" title="${escapeHtml(text)}">${escapeHtml(text)}</span>
      <button id="backup-reminder-action-btn" class="download-toast-action" type="button">${tHtml("立即备份")}</button>
      <button id="backup-reminder-close-btn" class="download-toast-close" type="button" aria-label="${tHtml("关闭提示")}">✕</button>
    </div>`;
}


// ---- 0.6.1: jadwal diskusi harian per grup (lokal, tidak auto-kirim) ----
const DISCUSSION_SCHEDULE_KEY = "maam_group_discussion_schedule_v1";
const QUOTA_STATS_LAST_CHECKED_KEY = "maam_quota_stats_last_checked";
type AiChatRolePreset = "none" | "debate" | "creative" | "analyst" | "voting" | "moderator" | "meeting" | "codereview";
interface DiscussionSchedule {
  enabled: boolean;
  time: string;
  topic: string;
  rolePreset: AiChatRolePreset;
  hops: number;
  quotaSaver: boolean;
  summary: boolean;
  delaySecs: number;
  lastRunDate?: string;
  lastPromptedDate?: string;
}
let discussionBannerGroupId: string | null = null;

function loadDiscussionSchedules(): Record<string, DiscussionSchedule> {
  try {
    const raw = localStorage.getItem(DISCUSSION_SCHEDULE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const out: Record<string, DiscussionSchedule> = {};
        for (const [k, v] of Object.entries(parsed as Record<string, any>)) {
          if (!v || typeof v !== "object") continue;
          out[k] = {
            enabled: v.enabled === true,
            time: typeof v.time === "string" ? v.time : "09:00",
            topic: typeof v.topic === "string" ? v.topic : "",
            rolePreset: typeof v.rolePreset === "string" ? v.rolePreset : "none",
            hops: typeof v.hops === "number" && Number.isFinite(v.hops) ? Math.max(1, Math.min(50, v.hops)) : 5,
            quotaSaver: v.quotaSaver !== false, summary: v.summary === true,
            delaySecs: typeof v.delaySecs === "number" && Number.isFinite(v.delaySecs) ? Math.max(0, v.delaySecs) : 0,
            lastRunDate: typeof v.lastRunDate === "string" ? v.lastRunDate : undefined,
            lastPromptedDate: typeof v.lastPromptedDate === "string" ? v.lastPromptedDate : undefined,
          };
        }
        return out;
      }
    }
  } catch {}
  return {};
}
function saveDiscussionSchedule(groupId: string, sched: DiscussionSchedule): void {
  try {
    const all = loadDiscussionSchedules();
    all[groupId] = sched;
    localStorage.setItem(DISCUSSION_SCHEDULE_KEY, JSON.stringify(all));
  } catch {}
}
function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function checkDiscussionSchedule(state: ManagerSnapshot): void {
  if (discussionBannerGroupId || modal.kind !== "none") return;
  const now = new Date();
  const today = todayKey(now);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const all = loadDiscussionSchedules();
  for (const group of state.groupChats) {
    const sched = all[group.id];
    if (!sched?.enabled || !sched.topic?.trim()) continue;
    if (sched.lastRunDate === today || sched.lastPromptedDate === today) continue;
    const m = /^(\d{1,2}):(\d{2})$/.exec(sched.time ?? "");
    if (!m) continue;
    if (Number(m[1]) * 60 + Number(m[2]) <= nowMins) {
      discussionBannerGroupId = group.id;
      return;
    }
  }
}
function renderDiscussionBanner(state: ManagerSnapshot): string {
  if (!discussionBannerGroupId) return "";
  const group = state.groupChats.find((g) => g.id === discussionBannerGroupId);
  const sched = loadDiscussionSchedules()[discussionBannerGroupId];
  if (!group || !sched) return "";
  const text = t("定时讨论时间到了：群「{0}」话题「{1}」。点击开始后仍需确认，不会自动发送。", group.name, sched.topic);
  return `
    <div id="discussion-schedule-banner" class="download-toast backup-reminder" role="status" aria-live="polite">
      <span class="download-toast-text" title="${escapeHtml(text)}">${escapeHtml(text)}</span>
      <button id="discussion-schedule-start-btn" class="download-toast-action" type="button">${tHtml("开始讨论")}</button>
      <button id="discussion-schedule-dismiss-btn" class="download-toast-close" type="button" aria-label="${tHtml("关闭提示")}">✕</button>
    </div>`;
}
// ---- 0.6.3: peringatan saat buka aplikasi bila VPN belum terhubung ----
const VPN_WARN_DISCONNECTED_KEY = "maam_vpn_warn_disconnected_v1";
let vpnWarningVisible = false;
let vpnWarningDismissedSession = false;
let vpnWarningBusy = false;
let vpnWarningDetail = "";
let vpnWarningStartupChecked = false;

function vpnWarnDisconnectedEnabled(): boolean {
  try { return localStorage.getItem(VPN_WARN_DISCONNECTED_KEY) !== "0"; } catch { return true; }
}

/** Nilai ulang status VPN terkonfigurasi; tampilkan banner bila ada yang belum terhubung. */
async function evaluateVpnWarning(): Promise<void> {
  if (!vpnWarnDisconnectedEnabled() || vpnWarningDismissedSession) {
    vpnWarningVisible = false;
    return;
  }
  const parts: string[] = [];
  await refreshThirdPartyVpn().catch(() => {});
  const thirdPartyOn = Boolean(tpVpnStatus?.thirdPartyActive);
  try {
    const wg = await wireGuardAction("status");
    // VPN pihak ketiga aktif: jangan peringatkan WG mati / jangan rebut slot VPN.
    if (!thirdPartyOn && wg.supported && wg.hasConfig && wg.state !== "connected") {
      parts.push(t("WireGuard 隧道未连接"));
    }
  } catch { /* platform tanpa WireGuard: abaikan */ }
  if (snapshot?.settings.globalVpn?.enabled && snapshot.vpnStatus?.state !== "connected") {
    parts.push(t("代理路由未连接"));
  }
  vpnWarningDetail = parts.join(" · ");
  vpnWarningVisible = parts.length > 0;
}

async function checkVpnWarningOnStartup(wgStartup: Promise<unknown> | null): Promise<void> {
  if (vpnWarningStartupChecked) return;
  vpnWarningStartupChecked = true;
  if (!vpnWarnDisconnectedEnabled()) return;
  // Tunggu percobaan auto-connect WireGuard selesai (maks 8 dtk; dialog izin bisa lebih lama).
  if (wgStartup) {
    await Promise.race([
      wgStartup.catch(() => null),
      new Promise((resolve) => window.setTimeout(resolve, 8000)),
    ]);
  }
  // Tunggu probe proxy bawaan selesai bila masih menghubungkan (maks 6 dtk).
  const deadline = Date.now() + 6000;
  while (
    snapshot?.settings.globalVpn?.enabled &&
    snapshot.vpnStatus?.state === "connecting" &&
    Date.now() < deadline
  ) {
    await new Promise((resolve) => window.setTimeout(resolve, 500));
  }
  await evaluateVpnWarning();
  if (vpnWarningVisible) render();
}

async function connectVpnFromWarning(): Promise<void> {
  if (vpnWarningBusy) return;
  vpnWarningBusy = true;
  render();
  try {
    try {
      await refreshThirdPartyVpn().catch(() => {});
      const wg = await wireGuardAction("status");
      if (!tpVpnStatus?.thirdPartyActive && wg.supported && wg.hasConfig && wg.state !== "connected") {
        await wireGuardAction("connect");
      }
    } catch { /* detail diperbarui di evaluasi */ }
    if (snapshot?.settings.globalVpn?.enabled && snapshot.vpnStatus?.state !== "connected") {
      await callCommand("connect_global_vpn", {});
    }
  } finally {
    vpnWarningBusy = false;
    await evaluateVpnWarning();
    if (!vpnWarningVisible) showQuotaToast(t("VPN 已连接"));
    render();
  }
}

function renderVpnWarningBanner(): string {
  if (!vpnWarningVisible || vpnWarningDismissedSession) return "";
  const text = t("尚未连接到 VPN，请检查");
  return `
    <div id="vpn-warning-banner" class="download-toast error vpn-warning-banner" role="alert" aria-live="assertive">
      <span class="download-toast-text" title="${escapeHtml(text)}">⚠️ ${escapeHtml(text)}${vpnWarningDetail ? `（${escapeHtml(vpnWarningDetail)}）` : ""}</span>
      <button id="vpn-warning-connect-btn" class="download-toast-action" type="button" ${vpnWarningBusy ? "disabled" : ""}>${vpnWarningBusy ? tHtml("连接中…") : tHtml("立即连接 VPN")}</button>
      <button id="vpn-warning-settings-btn" class="download-toast-action" type="button">${tHtml("打开 VPN 设置")}</button>
      <button id="vpn-warning-dismiss-btn" class="download-toast-action" type="button">${tHtml("不使用 VPN 继续")}</button>
    </div>`;
}

// ---- 0.6.3: tutup aplikasi bila VPN terputus (default OFF) ----
const VPN_CLOSE_ON_DISCONNECT_KEY = "maam_vpn_close_on_disconnect_v1";
const VPN_CLOSE_GRACE_SECS = 10;
let vpnCloseCountdown: number | null = null;
let vpnCloseTimer: number | undefined;
let vpnMonitorTimer: number | undefined;
let vpnProxyProbeCounter = 0;
let wgWasConnected = false;
let proxyWasConnected = false;
let vpnManualDisconnectAt = 0;

function vpnCloseOnDisconnectEnabled(): boolean {
  try { return localStorage.getItem(VPN_CLOSE_ON_DISCONNECT_KEY) === "1"; } catch { return false; }
}
function markVpnManualDisconnect(): void {
  vpnManualDisconnectAt = Date.now();
  wgWasConnected = false;
  proxyWasConnected = false;
  cancelVpnCloseCountdown(false);
}
function cancelVpnCloseCountdown(rerender = true): void {
  if (vpnCloseTimer !== undefined) window.clearInterval(vpnCloseTimer);
  vpnCloseTimer = undefined;
  vpnCloseCountdown = null;
  if (rerender) rerenderPreservingScroll();
}
function startVpnCloseCountdown(): void {
  if (vpnCloseCountdown !== null) return;
  vpnCloseCountdown = VPN_CLOSE_GRACE_SECS;
  render();
  vpnCloseTimer = window.setInterval(() => {
    if (vpnCloseCountdown === null) return;
    vpnCloseCountdown -= 1;
    if (vpnCloseCountdown <= 0) {
      cancelVpnCloseCountdown(false);
      void invoke("exit_app").catch(() => {});
      return;
    }
    render();
  }, 1000);
}

/** Paksa berhenti: konfirmasi, lalu tutup aplikasi benar-benar (proses dibunuh). */
async function forceStopApp(): Promise<void> {
  if (!window.confirm(t("Paksa berhenti Switch Quickly? Aplikasi benar-benar ditutup, bubble dan VPN bawaan dimatikan. Sesi akun tetap tersimpan."))) return;
  try {
    await invoke("force_stop_app");
  } catch (forceErr) {
    // Cadangan bila perintah native gagal: jalur keluar biasa.
    try { await invoke("exit_app"); } catch {
      // Gagal total jangan diam: pengguna harus tahu aplikasi belum tertutup.
      showQuotaToast(t("Paksa berhenti gagal: {0}", forceErr instanceof Error ? forceErr.message : String(forceErr)));
    }
  }
}

async function monitorVpnDisconnect(): Promise<void> {
  if (!vpnCloseOnDisconnectEnabled()) {
    wgWasConnected = false;
    proxyWasConnected = false;
    if (vpnCloseCountdown !== null) cancelVpnCloseCountdown();
    return;
  }
  const manualRecent = Date.now() - vpnManualDisconnectAt < 30000;
  let dropped = false;
  let anyConnected = Boolean(tpVpnStatus?.thirdPartyActive);
  try {
    const wg = await wireGuardAction("status");
    if (wg.supported && wg.hasConfig) {
      if (wg.state === "connected") { wgWasConnected = true; anyConnected = true; }
      else if (wgWasConnected && wg.state !== "connecting") {
        if (!manualRecent && !tpVpnStatus?.thirdPartyActive) dropped = true;
        wgWasConnected = false;
      }
    } else {
      wgWasConnected = false;
    }
  } catch { /* abaikan */ }
  if (snapshot?.settings.globalVpn?.enabled) {
    // Probe ulang routing proxy tiap ~30 dtk agar status tidak basi.
    vpnProxyProbeCounter += 1;
    if (vpnProxyProbeCounter >= 6 && snapshot.vpnStatus?.state === "connected") {
      vpnProxyProbeCounter = 0;
      void callCommand("connect_global_vpn", {});
    }
    const st = snapshot.vpnStatus?.state;
    if (st === "connected") { proxyWasConnected = true; anyConnected = true; }
    else if (proxyWasConnected && (st === "failed" || st === "blocked" || st === "off")) {
      if (!manualRecent) dropped = true;
      proxyWasConnected = false;
    }
  } else {
    proxyWasConnected = false;
  }
  if (anyConnected && vpnCloseCountdown !== null) {
    cancelVpnCloseCountdown();
    showQuotaToast(t("VPN 已连接"));
    return;
  }
  if (dropped) startVpnCloseCountdown();
}

function startVpnDisconnectMonitor(): void {
  if (vpnMonitorTimer !== undefined) return;
  vpnMonitorTimer = window.setInterval(() => void monitorVpnDisconnect(), 5000);
  void monitorVpnDisconnect();
}

function renderVpnCloseCountdownBanner(): string {
  if (vpnCloseCountdown === null) return "";
  const text = t("VPN 已断开，应用将在 {0} 秒后关闭", vpnCloseCountdown);
  return `
    <div id="vpn-close-banner" class="download-toast error vpn-warning-banner" role="alert" aria-live="assertive">
      <span class="download-toast-text">⚠️ ${escapeHtml(text)}</span>
      <button id="vpn-close-reconnect-btn" class="download-toast-action" type="button">${tHtml("立即连接 VPN")}</button>
      <button id="vpn-close-cancel-btn" class="download-toast-action" type="button">${tHtml("取消关闭")}</button>
    </div>`;
}

// ---- 0.6.5: deteksi VPN pihak ketiga (mis. Ninja VPN) + gerbang wajib VPN ----
interface ThirdPartyVpnStatus {
  supported: boolean;
  vpnActive: boolean;
  ownWireGuardRunning: boolean;
  thirdPartyActive: boolean;
}
const TP_VPN_REQUIRED_KEY = "maam_tp_vpn_required_v1";
const TP_VPN_LAST_KEY = "maam_tp_vpn_last_v1";
let tpVpnStatus: ThirdPartyVpnStatus | null = null;
let tpVpnWasActive = false;
let tpVpnDisconnectBanner = false;
let tpVpnBusy = false;
let tpVpnMonitorTimer: number | undefined;
let tpVpnError = "";
let tpVpnLastCheckedAt = 0;
let tpVpnBypassOnce = false;
let tpVpnBypassUntil = 0; // bypass "sekali" kedaluwarsa, bukan mati sisa sesi
let tpVpnAllowVpnPage = false;

function tpVpnRequiredEnabled(): boolean {
  try { return localStorage.getItem(TP_VPN_REQUIRED_KEY) === "1"; } catch { return false; }
}
function tpVpnLastState(): { active: boolean; thirdParty: boolean; at: number } | null {
  try {
    const raw = localStorage.getItem(TP_VPN_LAST_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { active?: unknown; thirdParty?: unknown; at?: unknown };
    if (typeof v.at !== "number") return null;
    return { active: v.active === true, thirdParty: v.thirdParty === true, at: v.at };
  } catch { return null; }
}
function tpVpnSaveLastState(st: ThirdPartyVpnStatus): void {
  try {
    localStorage.setItem(TP_VPN_LAST_KEY, JSON.stringify({
      active: st.vpnActive, thirdParty: st.thirdPartyActive, at: Date.now(),
    }));
  } catch { /* abaikan */ }
}
async function thirdPartyVpnAction(action: "status" | "open-settings"): Promise<ThirdPartyVpnStatus> {
  // Timeout: invoke yang menggantung tidak boleh membuat gerbang macet di
  // "Memeriksa VPN…" selamanya (akar bug 0.6.5: izin ACL perintah belum
  // terdaftar, error-nya ditelan catch sehingga status tidak pernah terisi).
  return Promise.race([
    invoke<ThirdPartyVpnStatus>("third_party_vpn_action", { action }),
    new Promise<ThirdPartyVpnStatus>((_, reject) =>
      window.setTimeout(() => reject(new Error("timeout memeriksa VPN")), 4000)),
  ]);
}

/** Periksa VPN sistem; tangani transisi nyala/putus (banner, gate, cek IP, tutup aplikasi). */
async function refreshThirdPartyVpn(): Promise<void> {
  if (tpVpnBusy) return;
  tpVpnBusy = true;
  try {
    const st = await thirdPartyVpnAction("status");
    const prev = tpVpnStatus;
    tpVpnStatus = st;
    tpVpnError = "";
    tpVpnLastCheckedAt = Date.now();
    if (!st.supported) { if (!prev) rerenderPreservingScroll(); return; }
    const becameActive = st.vpnActive && !tpVpnWasActive;
    const becameInactive = !st.vpnActive && tpVpnWasActive;
    if (becameActive || becameInactive) tpVpnEpoch += 1; // cek IP lama tidak lagi segar
    if (becameActive && tpVpnBypassOnce) {
      tpVpnBypassOnce = false; tpVpnBypassUntil = 0;
      void syncVpnGateNative073();
    } // gate aktif lagi sesudah putus
    if (becameActive || becameInactive || !prev) tpVpnSaveLastState(st);
    if (becameActive) {
      tpVpnDisconnectBanner = false;
      if (vpnCloseCountdown !== null) cancelVpnCloseCountdown(false);
      // VPN baru nyala: verifikasi IP keluar benar-benar berubah.
      try { if (zoneLockEnabled() || localStorage.getItem("maam_ip_autocheck") !== "0") void runIpCheck(); } catch { /* abaikan */ }
      showQuotaToast(t("VPN 已连接"));
    }
    if (becameInactive) {
      // Gate wajib-VPN menutup layar sendiri; banner hanya bila gate mati.
      if (!tpVpnRequiredEnabled()) tpVpnDisconnectBanner = true;
      if (vpnCloseOnDisconnectEnabled()) startVpnCloseCountdown();
    }
    tpVpnWasActive = st.vpnActive;
    const changed = !prev || prev.vpnActive !== st.vpnActive || prev.thirdPartyActive !== st.thirdPartyActive || prev.ownWireGuardRunning !== st.ownWireGuardRunning || prev.supported !== st.supported;
    if (changed) rerenderPreservingScroll();
  } catch (e) {
    // Jangan telan error: tampilkan diagnostik di gerbang/panel.
    const errMsg = e instanceof Error ? e.message : String(e);
    const errChanged = errMsg !== tpVpnError;
    tpVpnError = errMsg;
    tpVpnLastCheckedAt = Date.now();
    if (errChanged) rerenderPreservingScroll();
  } finally {
    tpVpnBusy = false;
  }
}

function startThirdPartyVpnMonitor(): void {
  if (tpVpnMonitorTimer !== undefined) return;
  void refreshThirdPartyVpn();
  tpVpnMonitorTimer = window.setInterval(() => void refreshThirdPartyVpn(), 2000);
  // Kembali dari pengaturan VPN Android / aplikasi VPN: periksa segera.
  window.addEventListener("focus", () => void refreshThirdPartyVpn());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void refreshThirdPartyVpn();
  });
}

/** Layar gerbang: aplikasi terkunci sampai ada VPN aktif (pihak ketiga atau WireGuard bawaan). */
function renderThirdPartyVpnGate(): string {
  const locked = loadLockedZone();
  const zoneOn = zoneLockEnabled() && Boolean(locked);
  if (!tpVpnRequiredEnabled() && !zoneOn) return "";
  if (tpVpnBypassOnce && Date.now() < tpVpnBypassUntil) return "";
  if (tpVpnBypassOnce) { tpVpnBypassOnce = false; tpVpnBypassUntil = 0; }
  if (tpVpnAllowVpnPage && (mobileTab === "vpn" || desktopTab === "vpn")) return "";
  if (tpVpnStatus && !tpVpnStatus.supported) return "";
  const freshIp = freshIpCheck();
  const zoneState = zoneOn && locked ? compareZone(locked, tpVpnStatus?.vpnActive ? freshIp : null) : "match";
  if (tpVpnStatus?.vpnActive && zoneState === "match") return "";
  const checking = (!tpVpnStatus && !tpVpnError) || (Boolean(tpVpnStatus?.vpnActive) && zoneState === "unknown" && !ipCheckError);
  const zoneMismatch = zoneOn && tpVpnStatus?.vpnActive && zoneState === "mismatch";
  const last = loadLastVpnEgress();
  const statusPill = tpVpnError
    ? `<span class="tp-vpn-pill error">● ${tHtml("检测出错：{0}", escapeHtml(tpVpnError))}</span>`
    : tpVpnStatus?.vpnActive
      ? `<span class="tp-vpn-pill ok">● ${tHtml("VPN 已检测到开启")}</span>`
      : `<span class="tp-vpn-pill warn">● ${checking ? tHtml("正在检测 VPN…") : tHtml("VPN 尚未检测到开启")}</span>`;
  const lastBox = last ? `
        <div class="tp-vpn-last-box">
          <div>${tHtml("上次 VPN IP")}：${escapeHtml(last.ip)}</div>
          <div>${tHtml("位置")}：${escapeHtml([last.city, last.country].filter(Boolean).join(", ") || "-")}</div>
          <div>${tHtml("锁定时区")}：${escapeHtml(last.timezone || "-")}${last.timezone ? ` (${escapeHtml(gmtOffsetLabel(last.timezone))})` : ""}</div>
          <div>${tHtml("服务商")}：${escapeHtml(last.isp || "-")}</div>
          <div>${tHtml("上次检测")}：${escapeHtml(new Date(last.recordedAtMs).toLocaleString())}</div>
          <div class="tp-vpn-last-note">${tHtml("此区域会保留到 VPN 再次开启并记录新 IP 为止。")}</div>
        </div>` : "";
  return `
    <div id="tp-vpn-gate" class="tp-vpn-gate" role="alertdialog" aria-modal="true" aria-label="${tHtml("第三方 VPN")}">
      <div class="tp-vpn-gate-card">
        <div class="tp-vpn-gate-icon">${ICON_SHIELD}</div>
        <h1>${zoneMismatch ? tHtml("VPN 区域与锁定不一致") : tHtml("请先开启 VPN")}</h1>
        <p>${tHtml("Switch Quickly 仅在 VPN 开启时运行——可使用本机任意 VPN 应用。检测到 VPN 后此页面会自动打开，VPN 的 IP 与时区会被记录为上次 IP。")}</p>
        <div>${statusPill}</div>
        ${lastBox}
        ${zoneOn && locked ? `<p>${tHtml("锁定区域：{0} · {1}", escapeHtml([locked.country, locked.city].filter(Boolean).join(" / ")), escapeHtml(locked.timezone || "-"))}${freshIp && tpVpnStatus?.vpnActive ? `<br/>${tHtml("当前出口：{0} · {1}", escapeHtml([freshIp.country, freshIp.city].filter(Boolean).join(" / ")), escapeHtml(freshIp.timezone || "-"))}` : ""}</p>` : ""}
        ${tpVpnLastCheckedAt ? `<div class="tp-vpn-diag">${tHtml("上次检测时间")}：${escapeHtml(new Date(tpVpnLastCheckedAt).toLocaleTimeString())}</div>` : ""}
        <div class="tp-vpn-gate-stack">
          <button id="tp-vpn-gate-recheck-btn" class="btn primary tp-vpn-gate-main" type="button">✓ ${tHtml("我已开启 VPN — 重新检测")}</button>
          <button id="tp-vpn-gate-settings-btn" class="btn" type="button">${tHtml("打开 Android VPN 设置")}</button>
          <button id="tp-vpn-gate-wireguard-btn" class="btn" type="button">${tHtml("开启 Switch Quickly VPN")}</button>
          ${zoneMismatch ? `<button id="tp-vpn-gate-update-zone-btn" class="btn" type="button">${tHtml("将锁定区域更新为当前出口")}</button>` : ""}
          <button id="tp-vpn-gate-bypass-btn" class="btn tp-vpn-gate-disable" type="button">${tHtml("本次无 VPN 打开（会被记录）")}</button>
          <button id="tp-vpn-gate-disable-btn" class="btn tp-vpn-gate-disable" type="button">${tHtml("关闭此要求")}</button>
        </div>
      </div>
    </div>`;
}

function renderThirdPartyVpnDisconnectBanner(): string {
  if (!tpVpnDisconnectBanner || tpVpnRequiredEnabled()) return "";
  return `
    <div id="tp-vpn-disconnect-banner" class="download-toast error vpn-warning-banner" role="alert" aria-live="assertive">
      <span class="download-toast-text">⚠️ ${tHtml("VPN 已断开，请检查")}</span>
      <button id="tp-vpn-banner-settings-btn" class="download-toast-action" type="button">${tHtml("打开 Android VPN 设置")}</button>
      <button id="tp-vpn-banner-recheck-btn" class="download-toast-action" type="button">${tHtml("重新检测")}</button>
      <button id="tp-vpn-banner-dismiss-btn" class="download-toast-action" type="button">${tHtml("关闭提示")}</button>
    </div>`;
}

function quotaStatsLastCheckedAt(): number | null {
  try {
    const v = Number(localStorage.getItem(QUOTA_STATS_LAST_CHECKED_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch { return null; }
}

const updateState: {
  checking: boolean;
  installing: boolean;
  result: UpdateCheckResult | null;
  progress: UpdateProgressEvent | null;
  error: string | null;
  outcomeStatus: string | null;
  outcomeMessage: string | null;
  lastCheckedAt: number;
  lastFailedAt: number;
} = {
  checking: false,
  installing: false,
  result: null,
  progress: null,
  error: null,
  outcomeStatus: null,
  outcomeMessage: null,
  lastCheckedAt: 0,
  lastFailedAt: 0,
};

const scrollOffsets: Record<string, number> = {};

function toggleDesktopPin(itemId: string): void {
  // Hub Akun menulis key yang sama; muat ulang agar tidak saling timpa.
  desktopPinnedIds.clear();
  for (const id of loadStringSetStorage(DESKTOP_PINNED_IDS_KEY)) desktopPinnedIds.add(id);
  if (desktopPinnedIds.has(itemId)) {
    desktopPinnedIds.delete(itemId);
  } else {
    desktopPinnedIds.add(itemId);
  }
  saveStringSetStorage(DESKTOP_PINNED_IDS_KEY, desktopPinnedIds);
}

function toggleDesktopCollapsedGroup(groupKey: string): void {
  if (desktopCollapsedGroups.has(groupKey)) {
    desktopCollapsedGroups.delete(groupKey);
  } else {
    desktopCollapsedGroups.add(groupKey);
  }
  saveStringSetStorage(DESKTOP_COLLAPSED_GROUPS_KEY, desktopCollapsedGroups);
}

type AccountPresenceState = "online" | "low" | "limited" | "offline" | "unknown";

function resolveAccountPresence(
  state: ManagerSnapshot,
  acc: AccountRecord
): {
  state: AccountPresenceState;
  label: string;
  resetText: string;
} {
  const pageError = findAccountPageError(state, acc);
  if (acc.authState === "logged_out" || Boolean(pageError)) {
    return {
      state: "offline",
      label: pageError ? t("异常") : t("需重登"),
      resetText: "",
    };
  }
  const quotaState = resolveQuotaState(acc);
  const resetText = formatShortResetText(acc.quotaDetail?.planSubtext ?? null);
  if (quotaState.status === "critical") {
    return {
      state: "limited",
      label: quotaState.label || t("已限额"),
      resetText,
    };
  }
  if (quotaState.status === "low") {
    return {
      state: "low",
      label: quotaState.label || t("偏低"),
      resetText,
    };
  }
  if (acc.authState === "authenticated") {
    return {
      state: "online",
      label: t("在线可聊"),
      resetText,
    };
  }
  return {
    state: "unknown",
    label: t("待检测"),
    resetText,
  };
}

function renderPresencePip(presence: { state: AccountPresenceState; label: string; resetText: string }): string {
  const title = presence.resetText
    ? `${presence.label} · ${presence.resetText}`
    : presence.label;
  if (presence.state === "limited") {
    return `<span class="wx-presence-dot limited" title="${escapeHtml(title)}">${tHtml("限")}</span>`;
  }
  if (presence.state === "offline") {
    return `<span class="wx-presence-dot offline" title="${escapeHtml(title)}">!</span>`;
  }
  if (presence.state === "low") {
    return `<span class="wx-presence-dot low" title="${escapeHtml(title)}"></span>`;
  }
  if (presence.state === "online") {
    return `<span class="wx-presence-dot online" title="${escapeHtml(title)}"></span>`;
  }
  return `<span class="wx-presence-dot unknown" title="${escapeHtml(title)}"></span>`;
}

type SidebarQuotaTone = "normal" | "extra" | "low" | "limited";

interface SidebarQuotaSummary {
  tone: SidebarQuotaTone;
  barPct: number | null;
  wideText: string;
  narrowText: string;
  resetText: string;
  title: string;
}

function formatCompactSidebarReset(raw: string | null): string {
  const short = formatShortResetText(raw);
  if (!short) return "";
  if (!/(重置|有效|后|天|小时|分|秒|reset|expire|valid|\d)/i.test(short)) {
    return "";
  }
  return short.replace(/^约\s*/, "").trim();
}

function buildSidebarQuotaSummary(
  acc: AccountRecord,
  presence: { state: AccountPresenceState; label: string; resetText: string },
  quotaState: { status: QuotaStatus; label: string; extraDepleted: boolean }
): SidebarQuotaSummary | null {
  if (presence.state === "offline") return null;
  const d = acc.quotaDetail;
  const hasAnyQuota = Boolean(
    d || (acc.quotaText && acc.quotaText.trim()) || typeof acc.quotaPercent === "number"
  );
  if (!hasAnyQuota) return null;

  const tone: SidebarQuotaTone =
    presence.state === "limited"
      ? "limited"
      : quotaState.status === "extra"
        ? "extra"
        : quotaState.status === "low" || presence.state === "low"
          ? "low"
          : "normal";

  const resetText = formatCompactSidebarReset(d?.planSubtext ?? null);

  if (tone === "limited") {
    const limitedLabel =
      quotaState.label && quotaState.label !== t("用尽") ? quotaState.label : t("已限额");
    return {
      tone: "limited",
      barPct: 100,
      wideText: limitedLabel,
      narrowText: t("已限额"),
      resetText,
      title: [localizeBackendText(acc.quotaText) || limitedLabel, localizeBackendText(d?.planSubtext)].filter(Boolean).join(" · "),
    };
  }

  if (d) {
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));
    if (extraIsCap) {
      const primaryPct =
        typeof d.planUsedPercent === "number"
          ? Math.max(0, Math.min(100, d.planUsedPercent))
          : null;
      const secondaryPct =
        typeof d.extraUsedPercent === "number"
          ? Math.max(0, Math.min(100, d.extraUsedPercent))
          : null;
      const primaryKey = /5小时|5h/i.test(d.planLabel) ? "5h {0}%" : "日 {0}%";
      const secondaryKey = /周|weekly/i.test(d.extraLabel || "") ? "周 {0}%" : "月 {0}%";
      const parts: string[] = [];
      if (primaryPct !== null) parts.push(t(primaryKey, primaryPct));
      if (secondaryPct !== null) parts.push(t(secondaryKey, secondaryPct));
      const fallback = localizeBackendText(splitQuotaValue(d.planValue).main || acc.quotaText || "");
      const wideText = parts.length > 0 ? parts.join(" · ") : fallback;
      const narrowText = primaryPct !== null ? t(primaryKey, primaryPct) : fallback;
      return {
        tone,
        barPct: primaryPct,
        wideText,
        narrowText,
        resetText,
        title: [localizeBackendText(acc.quotaText) || wideText, localizeBackendText(d.planSubtext)].filter(Boolean).join(" · "),
      };
    }

    if (quotaState.status === "extra") {
      const shortExtra = formatShortExtraText(d, quotaState.extraDepleted) || t("用额外");
      const extraPct =
        typeof d.extraUsedPercent === "number"
          ? Math.max(0, Math.min(100, d.extraUsedPercent))
          : null;
      return {
        tone: "extra",
        barPct: extraPct ?? 100,
        wideText: shortExtra,
        narrowText: extraPct !== null ? t("额外 {0}%", extraPct) : t("用额外"),
        resetText: formatCompactSidebarReset(d.extraSubtext ?? d.planSubtext ?? null),
        title:
          [d.extraLabel, d.extraValue, d.extraSubtext]
            .map((v) => localizeBackendText(v))
            .filter(Boolean)
            .join(" · ") || shortExtra,
      };
    }

    if (typeof d.planUsedPercent === "number") {
      const usedPct = Math.max(0, Math.min(100, d.planUsedPercent));
      const hasUsableExtra =
        Boolean(d.extraLabel || d.extraValue || d.extraUsedPercent !== null) &&
        !quotaState.extraDepleted;
      const baseText = t("已用 {0}%", usedPct);
      const wideText = hasUsableExtra ? `${baseText} · ${t("+额外")}` : baseText;
      return {
        tone,
        barPct: usedPct,
        wideText,
        narrowText: `${usedPct}%`,
        resetText,
        title: [localizeBackendText(acc.quotaText) || wideText, localizeBackendText(d.planSubtext)].filter(Boolean).join(" · "),
      };
    }

    const parsedMain = localizeBackendText(splitQuotaValue(d.planValue).main || acc.quotaText || "");
    const pct =
      typeof acc.quotaPercent === "number"
        ? Math.max(0, Math.min(100, acc.quotaPercent))
        : null;
    return {
      tone,
      barPct: pct,
      wideText: parsedMain,
      narrowText: parsedMain,
      resetText,
      title: [localizeBackendText(acc.quotaText) || parsedMain, localizeBackendText(d.planSubtext)].filter(Boolean).join(" · "),
    };
  }

  const remPct =
    typeof acc.quotaPercent === "number"
      ? Math.max(0, Math.min(100, acc.quotaPercent))
      : null;
  const usedBar = remPct !== null ? Math.max(0, Math.min(100, 100 - remPct)) : null;
  const text =
    localizeBackendText((acc.quotaText || "").trim()) || (usedBar !== null ? t("已用 {0}%", usedBar) : "");
  if (!text) return null;
  return {
    tone,
    barPct: usedBar,
    wideText: text,
    narrowText: usedBar !== null ? `${usedBar}%` : text,
    resetText: "",
    title: text,
  };
}

function quotaRemainingTone(remaining: number): string {
  if (remaining <= 0) return "critical";
  if (remaining <= 10) return "critical";
  if (remaining <= 30) return "low";
  return "ok";
}

function renderSidebarQuotaStrip(acc: AccountRecord, summary: SidebarQuotaSummary | null): string {
  if (!summary) return "";
  const remaining = accountRemainingQuotaPercent(acc);
  const remainingHtml =
    remaining !== null
      ? `<span class="wx-quota-remaining ${quotaRemainingTone(remaining)}" title="${escapeHtml(summary.title)}">${escapeHtml(t("剩余额度 {0}%", Math.round(remaining)))}</span>`
      : "";
  const barHtml =
    summary.barPct !== null
      ? `<span class="wx-quota-bar ${summary.tone}"><i style="width:${summary.barPct}%"></i></span>`
      : "";
  const resetHtml = summary.resetText
    ? `<span class="wx-quota-reset">${escapeHtml(summary.resetText)}</span>`
    : "";
  return `
    <div class="wx-quota-strip ${summary.tone}" data-quota-hover-provider="${escapeHtml(acc.providerId)}" data-quota-hover-uuid="${escapeHtml(acc.uuid)}">
      ${remainingHtml}
      ${barHtml}
      <span class="wx-quota-text wx-quota-text-wide">${escapeHtml(summary.wideText)}</span>
      <span class="wx-quota-text wx-quota-text-narrow">${escapeHtml(summary.narrowText)}</span>
      ${resetHtml}
    </div>
  `;
}

let activeQuotaHoverKey = "";
let activeQuotaHoverHtml = "";
let suppressQuotaScrollHideUntil = 0;

function hideQuotaHoverPopover(): void {
  activeQuotaHoverKey = "";
  activeQuotaHoverHtml = "";
  const el = document.querySelector<HTMLElement>("#wx-quota-hover-popover");
  if (el) {
    el.style.display = "none";
  }
}

function showQuotaHoverPopover(stripEl: HTMLElement, fromRerender = false): void {
  if (!snapshot || isMobilePlatform(snapshot.platform) || modal.kind !== "none") {
    hideQuotaHoverPopover();
    return;
  }
  const providerId = stripEl.dataset.quotaHoverProvider;
  const uuid = stripEl.dataset.quotaHoverUuid;
  if (!providerId || !uuid) {
    hideQuotaHoverPopover();
    return;
  }
  const acc = snapshot.accounts.find((a) => a.providerId === providerId && a.uuid === uuid);
  if (!acc || (!acc.quotaDetail && !acc.quotaText)) {
    hideQuotaHoverPopover();
    return;
  }
  const key = `${providerId}:${uuid}`;

  let pop = document.querySelector<HTMLElement>("#wx-quota-hover-popover");
  if (!pop) {
    pop = document.createElement("div");
    pop.id = "wx-quota-hover-popover";
    pop.className = "wx-quota-popover";
    document.body.appendChild(pop);
  }

  const prov = snapshot.providers.find((p) => p.id === acc.providerId);
  const quotaState = resolveQuotaState(acc);
  const presence = resolveAccountPresence(snapshot, acc);
  const badgeTone =
    presence.state === "limited"
      ? "limited"
      : quotaState.status === "extra"
        ? "extra"
        : quotaState.status === "low" || presence.state === "low"
          ? "low"
          : "normal";
  const badgeText =
    badgeTone === "limited"
      ? t("已限额")
      : badgeTone === "extra"
        ? t("用额外")
        : badgeTone === "low"
          ? t("额度偏低")
          : t("在线可用");
  const detailHtml = acc.quotaDetail
    ? `${renderQuotaDetailPanel(acc.quotaDetail, quotaState.status, quotaState.extraDepleted)}${
        acc.quotaDetail.extraSubtext
          ? `<div class="wx-quota-popover-note">${escapeHtml(localizeBackendText(acc.quotaDetail.extraSubtext))}</div>`
          : ""
      }`
    : `<div class="wx-quota-popover-fallback">${escapeHtml(localizeBackendText(acc.quotaText || ""))}</div>`;

  const nextHtml = `
    <div class="wx-quota-popover-head">
      <div class="wx-quota-popover-title-wrap">
        <span class="wx-quota-popover-title">${escapeHtml(localizeAlias(acc.alias))}</span>
        <span class="wx-quota-popover-sub">${escapeHtml(localizeProviderName(prov?.shortName ?? acc.providerId))}</span>
      </div>
      <span class="wx-quota-popover-badge ${badgeTone}"><i></i>${escapeHtml(badgeText)}</span>
    </div>
    <div class="wx-quota-popover-body">${detailHtml}</div>
  `;

  const rowRect = (stripEl.closest<HTMLElement>(".wx-chat-row, .wx-contact-row") || stripEl).getBoundingClientRect();
  const middleCol = stripEl.closest<HTMLElement>(".wx-middle-col");
  const colRect = middleCol?.getBoundingClientRect() ?? rowRect;
  const left = Math.max(8, Math.round(colRect.left + 8));
  const width = Math.max(168, Math.round(colRect.width - 16));
  const wasVisible = pop.style.display === "block" && pop.style.visibility !== "hidden";

  if (wasVisible && activeQuotaHoverKey === key && activeQuotaHoverHtml === nextHtml && !fromRerender) {
    return;
  }

  activeQuotaHoverKey = key;
  if (activeQuotaHoverHtml !== nextHtml) {
    pop.innerHTML = nextHtml;
    activeQuotaHoverHtml = nextHtml;
  }

  pop.style.left = `${left}px`;
  pop.style.width = `${width}px`;
  if (!wasVisible) {
    pop.style.visibility = "hidden";
    pop.style.display = "block";
  }

  const popHeight = pop.offsetHeight || 96;
  const top =
    rowRect.bottom + 6 + popHeight <= window.innerHeight - 8
      ? Math.round(rowRect.bottom + 6)
      : Math.max(8, Math.round(rowRect.top - popHeight - 6));
  pop.style.top = `${top}px`;
  pop.style.visibility = "visible";
}

function renderGroupAvatarGrid(
  state: ManagerSnapshot,
  group: GroupChatRecord,
  sizeClass = ""
): string {
  const members = group.members.slice(0, 4);
  if (members.length === 0) {
    return `<div class="wx-group-grid-empty ${sizeClass}">${tHtml("群")}</div>`;
  }
  const cells = members
    .map((m) => {
      const meta = resolveMemberMeta(state, m);
      const avUrl = resolveAccountAvatarUrl(meta.acc);
      if (avUrl) {
        return `<span class="wx-gg-cell"><img src="${escapeHtml(avUrl)}" alt="" /></span>`;
      }
      const ch = Array.from((meta.alias || "A").trim())[0] || "A";
      const pid = m.providerId;
      const tone =
        pid === "cue"
          ? "cue"
          : pid === "hark"
            ? "hark"
            : pid === "muse"
              ? "muse"
              : pid === "xiaodou"
                ? "xiaodou"
                : pid === "dot"
                  ? "dot"
                  : pid === "api" || pid === "cli"
                  ? "ext"
                  : "default";
      return `<span class="wx-gg-cell ${tone}">${escapeHtml(ch.toUpperCase())}</span>`;
    })
    .join("");
  return `<div class="wx-group-grid count-${members.length} ${sizeClass}">${cells}</div>`;
}

async function openCommunityModal(force = false): Promise<void> {
  await setModal({ kind: "community", loading: true, data: null });
  try {
    const data = await invoke<CommunityQrInfo>("get_community_qr", { force });
    if (modal.kind === "community") {
      modal = { kind: "community", loading: false, data };
      rerenderPreservingScroll();
    }
  } catch (err) {
    if (modal.kind === "community") {
      modal = { kind: "community", loading: false, data: null, error: String(err) };
      rerenderPreservingScroll();
    }
  }
}

const APP_VERSION = "0.7.15";

function renderAppLogoSvg(className: string): string {
  return `<img class="${className}" src="/logos/app-logo.png" alt="Switch Quickly" draggable="false" />`;
}

function renderDesktopLeftRail(state: ManagerSnapshot): string {
  const enabledProviders = new Set(state.providers.filter((p) => p.enabled).map((p) => p.id));
  const anyGroupNeedsAuth = state.groupChats.some(groupHasNeedsAuth);
  const needsAuthCount = state.accounts.filter(
    (a) =>
      enabledProviders.has(a.providerId) &&
      (a.authState === "logged_out" || Boolean(findAccountPageError(state, a)))
  ).length;
  const unreadTotal = totalUnreadCount();
  const badgeCount = unreadTotal > 0 ? unreadTotal : (anyGroupNeedsAuth ? 1 : 0) + needsAuthCount;

  return `
    <aside class="wx-rail" data-wx-drag="1">
      <div class="wx-rail-drag-spacer" data-wx-drag="1"></div>
      <div class="wx-rail-brand" id="rail-about-btn" role="button" tabindex="0" title="${tHtml("关于")} · Switch Quickly by Fery Ananda">
        ${renderAppLogoSvg("wx-rail-brand-img")}
      </div>
      <nav class="wx-rail-nav" aria-label="${tHtml("主导航")}">
        <button class="wx-rail-btn ${desktopTab === "chats" ? "active" : ""}" data-desktop-tab="chats" title="${tHtml("消息与对话")}" type="button">
          <span class="wx-rail-icon">
            ${ICON_CHAT_BUBBLE}
            ${badgeCount > 0 ? `<span class="wx-badge-dot">${badgeCount > 99 ? "99+" : badgeCount}</span>` : ""}
          </span>
          <span class="wx-rail-label">${tHtml("消息")}</span>
        </button>
        <button class="wx-rail-btn ${desktopTab === "contacts" ? "active" : ""}" data-desktop-tab="contacts" title="${tHtml("通讯录（AI 平台与账号）")}" type="button">
          <span class="wx-rail-icon">${ICON_CONTACTS_RAIL}</span>
          <span class="wx-rail-label">${tHtml("通讯录")}</span>
        </button>
        <button class="wx-rail-btn ${desktopTab === "pools" ? "active" : ""}" data-desktop-tab="pools" title="${tHtml("代理池路由")}" type="button">
          <span class="wx-rail-icon">${ICON_POOL_RAIL}</span>
          <span class="wx-rail-label">${tHtml("代理池")}</span>
        </button>
        <button class="wx-rail-btn ${desktopTab === "vpn" ? "active" : ""}" data-desktop-tab="vpn" title="VPN" type="button">
          <span class="wx-rail-icon">${ICON_SHIELD}</span>
          <span class="wx-rail-label">VPN</span>
        </button>
      </nav>
      <div class="wx-rail-footer">
        <button id="open-sync-bridge-071-btn" class="wx-rail-util-btn" title="${tHtml("Sync & Bridge")}" type="button">
          ${ICON_SYNC}<span>${tHtml("Sync & Bridge")}</span>
        </button>
        <button id="open-features-070-btn" class="wx-rail-util-btn" title="${tHtml("Notebook & Tampilan")}" type="button">
          ${ICON_TEMPLATE}<span>Notebook</span>
        </button>
        <button id="open-features-073-btn" class="wx-rail-util-btn" title="${tHtml("Otomasi Akun")}" type="button">
          ${ICON_BOLT}<span>${tHtml("Otomasi Akun")}</span>
        </button>
        <button id="toggle-floating-bubble-btn" class="wx-rail-util-btn" title="${tHtml("Bubble")}" type="button">
          ${ICON_CHAT_BUBBLE}<span>Bubble</span>
        </button>
        <button id="sync-btn" class="wx-rail-util-btn" title="${tHtml("跨设备多端加密同步")}" type="button">
          ${ICON_SYNC}
          <span>${tHtml("同步")}</span>
        </button>
        <button id="theme-toggle-btn" class="wx-rail-util-btn" title="${tHtml("外观主题：{0}（点击切换）", themeLabel(themeMode))}" type="button">
          ${themeIcon(themeMode)}
          <span>${themeLabel(themeMode)}</span>
        </button>
        <button id="check-update-btn" class="wx-rail-util-btn ${updateState.result?.hasUpdate ? "has-update" : ""}" title="${updateState.result?.hasUpdate ? t("发现新版本 v{0}（点击更新）", escapeHtml(updateState.result.latestVersion)) : t("检查更新")}" type="button">
          ${ICON_UPDATE}
          <span>${updateState.result?.hasUpdate ? t("新版") : t("更新")}</span>
          ${updateState.result?.hasUpdate ? `<span class="update-dot" aria-hidden="true"></span>` : ""}
        </button>
        <button id="settings-btn" class="wx-rail-util-btn ${state.globalShortcutError ? "has-warn" : ""}" title="${state.globalShortcutError ? escapeHtml(state.globalShortcutError) : t("托盘常驻与全局快捷键设置")}" type="button">
          ${ICON_SETTINGS}
          <span>${tHtml("设置")}</span>
          ${state.globalShortcutError ? `<span class="warn-dot" aria-hidden="true"></span>` : ""}
        </button>
        <div class="app-watermark" title="Switch Quickly by Fery Ananda">by Fery Ananda</div>
      </div>
    </aside>
    <div id="wx-rail-resizer" class="wx-col-resizer wx-rail-resizer" title="${tHtml("拖拽缩放导航栏宽度（双击恢复默认，拖至最左收起）")}"></div>
  `;
}

function renderDesktopPaneToggleGroup(): string {
  return `
    <div class="wx-pane-toggle-group" role="group" aria-label="${tHtml("侧栏折叠控制")}">
      <button class="wx-pane-toggle-btn ${desktopSidebarLayout.railVisible ? "active" : ""}" data-toggle-desktop-pane="rail" title="${desktopSidebarLayout.railVisible ? t("收起导航与设置栏") : t("展开导航与设置栏")}" type="button">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="8.5" y1="3" x2="8.5" y2="21"/></svg>
        <span>${tHtml("导航")}</span>
      </button>
      <button class="wx-pane-toggle-btn ${desktopSidebarLayout.listVisible ? "active" : ""}" data-toggle-desktop-pane="list" title="${desktopSidebarLayout.listVisible ? t("收起账号与会话列表") : t("展开账号与会话列表")}" type="button">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="11.5" y1="3" x2="11.5" y2="21"/></svg>
        <span>${tHtml("列表")}</span>
      </button>
    </div>
  `;
}

function renderDesktopQuickMenu(state: ManagerSnapshot): string {
  if (!desktopQuickMenuOpen) return "";
  const enabledProviders = state.providers.filter((p) => p.enabled);
  return `
    <div id="desktop-quick-backdrop" class="wx-plus-backdrop"></div>
    <div class="wx-plus-menu" role="menu">
      <button class="wx-plus-item" data-desktop-quick-action="create-group" type="button">
        <span class="wx-plus-icon">${ICON_GROUP}</span>
        <span>${tHtml("发起多 AI 群聊")}</span>
      </button>
      <div class="wx-plus-divider"></div>
      ${enabledProviders
        .map(
          (p) => `
        <button class="wx-plus-item" data-desktop-quick-add="${escapeHtml(p.id)}" type="button">
          <span class="wx-plus-icon">${renderProviderLogo(p, "wx-plus-logo")}</span>
          <span>${tHtml("新增 {0} 账号", escapeHtml(localizeProviderName(p.shortName)))}</span>
        </button>
      `
        )
        .join("")}
      <div class="wx-plus-divider"></div>
      <button class="wx-plus-item" data-desktop-quick-action="custom-provider" type="button">
        <span class="wx-plus-icon">${ICON_PLUS}</span>
        <span>${tHtml("添加自定义 AI 站点")}</span>
      </button>
      <button class="wx-plus-item" data-desktop-quick-action="external" type="button">
        <span class="wx-plus-icon">${ICON_CONTACTS}</span>
        <span>${tHtml("管理 API / CLI 成员")}</span>
      </button>
      <button class="wx-plus-item" data-desktop-quick-action="proxy-pool" type="button">
        <span class="wx-plus-icon">${ICON_POOL_RAIL}</span>
        <span>${tHtml("管理代理池")}</span>
      </button>
      <button class="wx-plus-item" data-desktop-quick-action="sync" type="button">
        <span class="wx-plus-icon">${ICON_SYNC}</span>
        <span>${tHtml("多端加密同步")}</span>
      </button>
    </div>
  `;
}

type ChatFilterPill = {
  id: string;
  label: string;
  hasUnread: boolean;
  hasAlert: boolean;
};

function buildChatPlatformFilterPills(state: ManagerSnapshot): ChatFilterPill[] {
  const pills: ChatFilterPill[] = [{ id: "all", label: t("全部"), hasUnread: false, hasAlert: false }];
  if (state.groupChats.length > 0) {
    pills.push({
      id: "group",
      label: t("群聊"),
      hasUnread: state.groupChats.some((g) => getUnreadCount(unreadKeyForGroup(g.id)) > 0),
      hasAlert: state.groupChats.some((g) => groupHasNeedsAuth(g)),
    });
  }
  const byProvider = new Map<string, AccountRecord[]>();
  for (const acc of state.accounts) {
    const arr = byProvider.get(acc.providerId);
    if (arr) arr.push(acc);
    else byProvider.set(acc.providerId, [acc]);
  }
  for (const prov of state.providers) {
    if (!prov.enabled) continue;
    const accs = byProvider.get(prov.id) ?? [];
    if (prov.isCustom && accs.length === 0) continue;
    pills.push({
      id: prov.id,
      label: prov.shortName,
      hasUnread: accs.some((a) => getUnreadCount(unreadKeyForAccount(a.providerId, a.uuid)) > 0),
      hasAlert: accs.some((a) => {
        const p = resolveAccountPresence(state, a);
        return p.state === "offline" || p.state === "limited";
      }),
    });
  }
  const exts = state.externalAgents ?? [];
  if (exts.length > 0) {
    pills.push({
      id: "external",
      label: "API/CLI",
      hasUnread: exts.some((e) =>
        getUnreadCount(unreadKeyForAccount(e.kind === "openai_api" ? "api" : "cli", e.id)) > 0
      ),
      hasAlert: false,
    });
  }
  return pills;
}

function resolveEffectiveChatFilter(pills: ChatFilterPill[]): string {
  return pills.some((p) => p.id === chatPlatformFilter) ? chatPlatformFilter : "all";
}

function matchesChatFilterForHit(hit: GlobalSearchHit, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "group") return hit.kind === "group";
  if (filter === "external") {
    return hit.kind !== "group" && (hit.providerId === "api" || hit.providerId === "cli");
  }
  return hit.kind !== "group" && hit.providerId === filter;
}

function renderChatPlatformFilterBar(state: ManagerSnapshot, variant: "desktop" | "mobile"): string {
  const pills = buildChatPlatformFilterPills(state);
  if (pills.length <= 2) return "";
  const activeId = resolveEffectiveChatFilter(pills);
  return `
    <div class="wx-chat-filter-bar ${variant === "mobile" ? "is-mobile" : ""}" role="tablist">
      ${pills
        .map((p) => {
          const active = p.id === activeId;
          const dotHtml =
            !active && p.hasUnread
              ? `<span class="wx-filter-dot unread"></span>`
              : !active && p.hasAlert
                ? `<span class="wx-filter-dot alert"></span>`
                : "";
          return `<button class="wx-chat-filter-pill ${active ? "active" : ""}" data-chat-filter="${escapeHtml(p.id)}" role="tab" aria-selected="${active}" type="button">${escapeHtml(p.label)}${dotHtml}</button>`;
        })
        .join("")}
    </div>
  `;
}

function renderDesktopChatsTab(state: ManagerSnapshot, query: string): string {
  const providerMap = new Map(state.providers.map((p) => [p.id, p]));
  const directChatMap = new Map<string, CueDirectChatRecord>();
  for (const dc of state.cueDirectChats ?? []) {
    directChatMap.set(`${dc.providerId ?? "cue"}:${dc.accountUuid}`, dc);
  }
  const q = query.trim().toLowerCase();
  const effectiveFilter = resolveEffectiveChatFilter(buildChatPlatformFilterPills(state));

  type ChatEntry = {
    id: string;
    pinned: boolean;
    active: boolean;
    orderRank: number;
    timeMs: number;
    html: string;
  };

  const entries: ChatEntry[] = [];

  if (effectiveFilter === "all" || effectiveFilter === "group") {
    for (const g of state.groupChats) {
    const memberNames = g.members
      .map((m) => resolveMemberMeta(state, m).alias)
      .join(" ");
    if (
      q &&
      !g.name.toLowerCase().includes(q) &&
      !memberNames.toLowerCase().includes(q) &&
      !messagesMatchQuery(g.messages, q)
    ) {
      continue;
    }
    const lastMsg = g.messages[g.messages.length - 1];
    const lastTs = lastMsg?.createdAtMs ?? g.createdAtMs;
    const rawPreview = lastMsg
      ? lastMsg.content.trim()
        ? `${lastMsg.senderName || (lastMsg.role === "user" ? t("我") : "AI")}: ${lastMsg.content.trim()}`
        : lastMsg.media && lastMsg.media.length > 0
          ? t("{0}: [附件 {1}]", lastMsg.senderName || "AI", lastMsg.media.length)
          : t("{0} 位成员协同", g.members.length)
      : t("{0} 个 AI 成员 · 点击进入协同", g.members.length);
    const active = viewMode === "groups" && state.activeGroupId === g.id;
    const needsAuth = groupHasNeedsAuth(g);
    const id = `group:${g.id}`;
    const pinned = desktopPinnedIds.has(id);
    const unread = getUnreadCount(unreadKeyForGroup(g.id));

    entries.push({
      id,
      pinned,
      active,
      orderRank: 0,
      timeMs: lastTs,
      html: `
        <div class="wx-chat-row ${active ? "active" : ""} ${pinned ? "pinned" : ""}" data-select-group-id="${escapeHtml(g.id)}">
          <div class="wx-chat-avatar wx-group-avatar-wrap">
            ${renderGroupAvatarGrid(state, g)}
            ${unread > 0 ? renderUnreadBadgeHtml(unread) : needsAuth ? `<span class="wx-presence-dot offline" title="${tHtml("部分成员需重新认证")}">!</span>` : ""}
          </div>
          <div class="wx-chat-body">
            <div class="wx-chat-top">
              <span class="wx-chat-name">${escapeHtml(g.name)}</span>
              <span class="wx-brand-tag group">${tHtml("群({0})", g.members.length)}</span>
              <span class="wx-chat-time">${escapeHtml(formatShortTime(lastTs))}</span>
            </div>
            <div class="wx-chat-sub">
              <span class="wx-chat-preview">${escapeHtml(rawPreview)}</span>
              <button class="wx-pin-btn ${pinned ? "pinned" : ""}" data-desktop-pin-id="${escapeHtml(id)}" title="${pinned ? t("取消置顶") : t("置顶会话")}" type="button">${pinned ? t("已置顶") : t("置顶")}</button>
            </div>
          </div>
        </div>
      `,
    });
  }
  }

  for (const acc of state.accounts) {
    if (effectiveFilter !== "all" && effectiveFilter !== acc.providerId) continue;
    const prov = providerMap.get(acc.providerId);
    if (!prov || !prov.enabled) continue;
    const directChat = directChatMap.get(`${acc.providerId}:${acc.uuid}`);
    const lastDirect = directChat?.messages[directChat.messages.length - 1];
    const pageError = findAccountPageError(state, acc);
    const quotaState = resolveQuotaState(acc);
    if (
      q &&
      !acc.alias.toLowerCase().includes(q) &&
      !prov.name.toLowerCase().includes(q) &&
      !prov.shortName.toLowerCase().includes(q) &&
      !(acc.proxyUrl ?? "").toLowerCase().includes(q) &&
      !(directChat && directChatMatchesQuery(directChat, q))
    ) {
      continue;
    }
    const active = viewMode === "provider" && isSameKey(state.activeAccount, acc);
    const switching = isSameKey(effectiveSwitchingKey(state), acc);
    const lightweight = usesNativeDirectStage(acc);
    const presence = resolveAccountPresence(state, acc);
    const sidebarQuota = buildSidebarQuotaSummary(acc, presence, quotaState);
    const id = `acc:${acc.providerId}:${acc.uuid}`;
    const pinned = desktopPinnedIds.has(id);
    const isAlertSub = presence.state === "offline" || presence.state === "limited";
    let preview = lightweight ? t("⚡ 轻量原生对话") : t("网页隔离会话");
    if (presence.state === "offline") {
      preview = pageError || t("登录态失效，请重登");
    } else if (presence.state === "limited" && !lastDirect) {
      preview = t("已限额{0}", presence.resetText ? ` · ${presence.resetText}` : "");
    } else if (lastDirect) {
      preview = lastDirect.content.trim()
        ? `${lastDirect.role === "user" ? t("我: ") : ""}${lastDirect.content.trim()}`
        : t("[附件 {0}]", lastDirect.media?.length ?? 1);
    } else if (!sidebarQuota && acc.quotaText) {
      preview = localizeBackendText(acc.quotaText);
    } else if (sidebarQuota) {
      preview = lightweight ? t("点击开始对话") : t("点击打开会话");
    }
    const timeMs = lastDirect?.createdAtMs ?? acc.createdAtMs;
    const timeText = lastDirect ? formatShortTime(lastDirect.createdAtMs) : "";
    const unread = getUnreadCount(unreadKeyForAccount(acc.providerId, acc.uuid));

    entries.push({
      id,
      pinned,
      active,
      orderRank: 1,
      timeMs,
      html: `
        <div class="wx-chat-row ${active ? "active" : ""} ${switching ? "switching" : ""} ${pinned ? "pinned" : ""} ${presence.state === "limited" ? "is-limited" : ""}" data-provider-id="${escapeHtml(acc.providerId)}" data-switch-uuid="${escapeHtml(acc.uuid)}">
          <div class="wx-chat-avatar ${isAlertSub ? "warn" : ""}">
            ${(() => {
              const av = resolveAccountAvatarUrl(acc);
              return av ? `<img src="${escapeHtml(av)}" alt="" class="wx-avatar-img" />` : `<span>${escapeHtml(computeAvatarText(acc))}</span>`;
            })()}
            <span class="wx-micro-badge">${renderProviderLogo(prov, "wx-micro-logo")}</span>
            ${unread > 0 ? renderUnreadBadgeHtml(unread) : renderPresencePip(presence)}
          </div>
          <div class="wx-chat-body">
            <div class="wx-chat-top">
              <span class="wx-chat-name">${escapeHtml(localizeAlias(acc.alias))}</span>
              <span class="wx-brand-tag ${lightweight ? "proto" : "web"}">${escapeHtml(localizeProviderName(prov.shortName))}${lightweight ? t(" ⚡协议") : t(" · 网页")}</span>
              ${timeText ? `<span class="wx-chat-time">${escapeHtml(timeText)}</span>` : ""}
            </div>
            <div class="wx-chat-sub">
              <span class="wx-chat-preview ${presence.state === "limited" ? "limited" : isAlertSub ? "warn" : ""}">${escapeHtml(preview)}</span>
              <button class="wx-pin-btn ${pinned ? "pinned" : ""}" data-desktop-pin-id="${escapeHtml(id)}" title="${pinned ? t("取消置顶") : t("置顶会话")}" type="button">${pinned ? t("已置顶") : t("置顶")}</button>
            </div>
            ${renderSidebarQuotaStrip(acc, sidebarQuota)}
          </div>
        </div>
      `,
    });
  }

  for (const ext of state.externalAgents ?? []) {
    if (effectiveFilter !== "all" && effectiveFilter !== "external") continue;
    const pid: ProviderId = ext.kind === "openai_api" ? "api" : "cli";
    if (
      q &&
      !ext.name.toLowerCase().includes(q) &&
      !(ext.model || "").toLowerCase().includes(q) &&
      !(ext.command || "").toLowerCase().includes(q) &&
      !(() => { const dc = directChatMap.get(`${pid}:${ext.id}`); return dc ? directChatMatchesQuery(dc, q) : false; })()
    ) {
      continue;
    }
    const directChat = directChatMap.get(`${pid}:${ext.id}`);
    const lastDirect = directChat?.messages[directChat.messages.length - 1];
    const active =
      viewMode === "provider" &&
      state.activeAccount?.providerId === pid &&
      state.activeAccount?.uuid === ext.id;
    const id = `ext:${ext.id}`;
    const pinned = desktopPinnedIds.has(id);
    const preview = lastDirect?.content.trim()
      ? `${lastDirect.role === "user" ? t("我: ") : ""}${lastDirect.content.trim()}`
      : ext.kind === "openai_api"
        ? ext.model || ext.baseUrl || "OpenAI API"
        : [ext.command, ...ext.args].join(" ") || t("本地 CLI");
    const timeMs = lastDirect?.createdAtMs ?? ext.createdAtMs;
    const timeText = lastDirect ? formatShortTime(lastDirect.createdAtMs) : "";

    entries.push({
      id,
      pinned,
      active,
      orderRank: 2,
      timeMs,
      html: `
        <div class="wx-chat-row ${active ? "active" : ""} ${pinned ? "pinned" : ""}" data-desktop-ext-id="${escapeHtml(ext.id)}">
          <div class="wx-chat-avatar wx-ext-avatar">
            <span>${escapeHtml(Array.from(ext.name.trim())[0] || "A")}</span>
            ${active ? `<span class="wx-online-pip"></span>` : ""}
          </div>
          <div class="wx-chat-body">
            <div class="wx-chat-top">
              <span class="wx-chat-name">${escapeHtml(ext.name)}</span>
              <span class="wx-brand-tag ext">${ext.kind === "openai_api" ? "API" : "CLI"}</span>
              ${timeText ? `<span class="wx-chat-time">${escapeHtml(timeText)}</span>` : ""}
            </div>
            <div class="wx-chat-sub">
              <span class="wx-chat-preview">${escapeHtml(preview)}</span>
              <button class="wx-pin-btn ${pinned ? "pinned" : ""}" data-desktop-pin-id="${escapeHtml(id)}" title="${pinned ? t("取消置顶") : t("置顶会话")}" type="button">${pinned ? t("已置顶") : t("置顶")}</button>
            </div>
          </div>
        </div>
      `,
    });
  }

  entries.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.orderRank !== b.orderRank) return a.orderRank - b.orderRank;
    if (a.orderRank === 0) return b.timeMs - a.timeMs;
    return 0;
  });

  const searchHits = q
    ? searchAllMessages(state, query).filter((h) => matchesChatFilterForHit(h, effectiveFilter))
    : [];
  const hitsHtml =
    searchHits.length > 0
      ? `
        <div class="wx-search-hits-section">
          <div class="wx-search-hits-title">${tHtml("聊天记录 ({0})", searchHits.length)}</div>
          ${searchHits
            .map((h) => {
              const attrs =
                h.kind === "group"
                  ? `data-jump-hit-group="${escapeHtml(h.groupId!)}" data-jump-msg-id="${escapeHtml(h.msgId)}"`
                  : `data-jump-hit-provider="${escapeHtml(h.providerId!)}" data-jump-hit-uuid="${escapeHtml(h.accountUuid!)}" data-jump-hit-topic="${escapeHtml(h.topicId ?? "")}" data-jump-msg-id="${escapeHtml(h.msgId)}"`;
              return `
                <button class="wx-search-hit-row" ${attrs} type="button">
                  <div class="wx-search-hit-top">
                    <span class="wx-search-hit-name">${highlightSearchText(h.title, q)}</span>
                    <span class="wx-brand-tag">${escapeHtml(h.badge)}</span>
                    <span class="wx-chat-time">${escapeHtml(formatShortTime(h.createdAtMs))}</span>
                  </div>
                  <div class="wx-search-hit-snippet">${highlightSearchText(h.snippet, q)}</div>
                </button>
              `;
            })
            .join("")}
        </div>
      `
      : "";

  if (entries.length === 0 && searchHits.length === 0) {
    if (effectiveFilter !== "all") {
      const filterProv = providerMap.get(effectiveFilter);
      return `
        <div class="wx-empty-col">
          <div class="wx-empty-text">${tHtml("当前分类下暂无匹配会话")}</div>
          <div class="wx-empty-actions">
            ${filterProv && filterProv.enabled ? `<button class="wx-pill-btn primary" data-desktop-quick-add="${escapeHtml(filterProv.id)}" type="button">${tHtml("新增 {0} 账号", escapeHtml(localizeProviderName(filterProv.shortName)))}</button>` : ""}
            <button class="wx-pill-btn ${filterProv && filterProv.enabled ? "" : "primary"}" data-chat-filter="all" type="button">${tHtml("查看全部会话")}</button>
          </div>
        </div>
      `;
    }
    return `
      <div class="wx-empty-col">
        <div class="wx-empty-text">${q ? t("未找到匹配的会话或聊天记录") : t("暂无账号或群聊")}</div>
        <div class="wx-empty-actions">
          <button class="wx-pill-btn primary" data-desktop-quick-action="create-group" type="button">${tHtml("+ 发起群聊")}</button>
          <button class="wx-pill-btn" data-desktop-quick-add="cue" type="button">${tHtml("+ 添加账号")}</button>
        </div>
      </div>
    `;
  }

  return `<div class="wx-chat-list">${entries.map((e) => e.html).join("")}${hitsHtml}</div>`;
}

function renderDesktopContactsTab(
  state: ManagerSnapshot,
  provider: ProviderInfo,
  query: string
): string {
  const q = query.trim().toLowerCase();
  const enabledProviders = state.providers.filter((p) => p.enabled);
  const canReorder =
    modal.kind === "none" &&
    state.conflicts.length === 0 &&
    !busy &&
    accountSortMode === "default";

  const sectionsHtml = enabledProviders
    .map((p) => {
      const pAccounts = state.accounts.filter((a) => a.providerId === p.id);
      const filtered = sortAccountsForList(state, q
        ? pAccounts.filter(
            (a) =>
              a.alias.toLowerCase().includes(q) ||
              p.name.toLowerCase().includes(q) ||
              p.shortName.toLowerCase().includes(q) ||
              (a.proxyUrl ?? "").toLowerCase().includes(q)
          )
        : pAccounts);
      if (q && filtered.length === 0 && !p.name.toLowerCase().includes(q)) {
        return "";
      }
      const groupKey = `provider:${p.id}`;
      const collapsed = !q && desktopCollapsedGroups.has(groupKey);
      const isSelectedProv = p.id === provider.id;

      return `
        <div class="wx-contact-section ${isSelectedProv ? "current-prov" : ""}">
          <div class="wx-group-head" data-toggle-desktop-group="${escapeHtml(groupKey)}">
            <span class="wx-chevron">${collapsed ? ICON_CHEVRON_RIGHT : ICON_CHEVRON_DOWN}</span>
            <span class="wx-group-logo-wrap">${renderProviderLogo(p, "wx-group-logo")}</span>
            <span class="wx-group-title">${escapeHtml(p.name)}</span>
            <span class="wx-group-count">${filtered.length}</span>
            ${p.isCustom ? `<button class="wx-group-add-btn danger" data-delete-custom-provider="${escapeHtml(p.id)}" title="${tHtml("删除自定义站点「{0}」", escapeHtml(p.name))}" type="button">${ICON_TRASH}</button>` : ""}
            <button class="wx-group-add-btn" data-desktop-add-provider="${escapeHtml(p.id)}" title="${tHtml("新增 {0} 账号", escapeHtml(localizeProviderName(p.shortName)))}" type="button">${ICON_PLUS}</button>
          </div>
          ${
            collapsed
              ? ""
              : `<div class="wx-contact-items">
                  ${
                    filtered.length === 0
                      ? `<div class="wx-contact-empty" data-desktop-add-provider="${escapeHtml(p.id)}">${tHtml("点击添加第一个 {0} 账号", escapeHtml(localizeProviderName(p.shortName)))}</div>`
                      : filtered
                          .map((acc) => {
                            const active = viewMode === "provider" && isSameKey(state.activeAccount, acc);
                            const switching = isSameKey(effectiveSwitchingKey(state), acc);
                            const quotaState = resolveQuotaState(acc);
                            const pageError = findAccountPageError(state, acc);
                            const presence = resolveAccountPresence(state, acc);
                            const sidebarQuota = buildSidebarQuotaSummary(acc, presence, quotaState);
                            const isAlertSub = presence.state === "offline" || presence.state === "limited";
                            const poolSummary = resolveAccountPoolSummary(state, acc);
                            const poolRouteText = poolSummary
                              ? poolSummary.pinnedNodeName
                                ? t("池:{0}·{1}", poolSummary.poolName, poolSummary.pinnedNodeName)
                                : t("池:{0}", poolSummary.poolName)
                              : acc.proxyUrl
                                ? t("独立代理")
                                : "";
                            const statusSub =
                              presence.state === "offline"
                                ? pageError || t("需重登")
                                : !sidebarQuota
                                  ? presence.state === "limited"
                                    ? t("已限额{0}", presence.resetText ? ` · ${presence.resetText}` : "")
                                    : localizeBackendText(acc.quotaText || "")
                                  : "";
                            const subParts = [
                              statusSub,
                              poolRouteText,
                              usesNativeDirectStage(acc) ? t("⚡协议") : t("网页"),
                            ].filter(Boolean);
                            return `
                              <div class="wx-contact-row account-row ${active ? "active" : ""} ${switching ? "switching" : ""} ${presence.state === "limited" ? "is-limited" : ""}" data-provider-id="${escapeHtml(acc.providerId)}" data-switch-uuid="${escapeHtml(acc.uuid)}" ${isSelectedProv && canReorder ? `draggable="true"` : ""}>
                                <div class="wx-contact-avatar ${isAlertSub ? "warn" : ""}">
                                  ${(() => {
                                    const av = resolveAccountAvatarUrl(acc);
                                    return av ? `<img src="${escapeHtml(av)}" alt="" class="wx-avatar-img" />` : `<span>${escapeHtml(computeAvatarText(acc))}</span>`;
                                  })()}
                                  ${renderPresencePip(presence)}
                                </div>
                                <div class="wx-contact-meta">
                                  <div class="wx-contact-name-row">
                                    <span class="wx-contact-name">${escapeHtml(localizeAlias(acc.alias))}</span>
                                  </div>
                                  <div class="wx-contact-sub ${presence.state === "limited" ? "limited" : isAlertSub ? "warn" : ""}">${escapeHtml(subParts.join(" · ") || t("点击打开会话"))}</div>
                                  ${renderSidebarQuotaStrip(acc, sidebarQuota)}
                                </div>
                                <div class="wx-row-ops row-ops">
                                  <button class="wx-row-op-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-rename-uuid="${escapeHtml(acc.uuid)}" title="${tHtml("编辑")}" type="button">${ICON_EDIT}</button>
                                  <button class="wx-row-op-btn danger" data-provider-id="${escapeHtml(acc.providerId)}" data-remove-uuid="${escapeHtml(acc.uuid)}" title="${tHtml("移除")}" type="button">${ICON_TRASH}</button>
                                </div>
                              </div>
                            `;
                          })
                          .join("")
                  }
                </div>`
          }
        </div>
      `;
    })
    .join("");

  const extAgents = (state.externalAgents ?? []).filter(
    (e) =>
      !q ||
      e.name.toLowerCase().includes(q) ||
      (e.model || "").toLowerCase().includes(q) ||
      (e.command || "").toLowerCase().includes(q)
  );
  const extCollapsed = !q && desktopCollapsedGroups.has("ext:all");
  const extSectionHtml = `
    <div class="wx-contact-section">
      <div class="wx-group-head" data-toggle-desktop-group="ext:all">
        <span class="wx-chevron">${extCollapsed ? ICON_CHEVRON_RIGHT : ICON_CHEVRON_DOWN}</span>
        <span class="wx-group-icon-pill ext">AI</span>
        <span class="wx-group-title">${tHtml("API / CLI 智能体")}</span>
        <span class="wx-group-count">${extAgents.length}</span>
        <button class="wx-group-add-btn" data-desktop-quick-action="external" title="${tHtml("管理 API / CLI")}" type="button">${ICON_EDIT}</button>
      </div>
      ${
        extCollapsed
          ? ""
          : `<div class="wx-contact-items">
              ${
                extAgents.length === 0
                  ? `<div class="wx-contact-empty" data-desktop-quick-action="external">${tHtml("点击接入 OpenAI API 或本地 CLI")}</div>`
                  : extAgents
                      .map((e) => {
                        const pid: ProviderId = e.kind === "openai_api" ? "api" : "cli";
                        const active =
                          viewMode === "provider" &&
                          state.activeAccount?.providerId === pid &&
                          state.activeAccount?.uuid === e.id;
                        return `
                          <div class="wx-contact-row ${active ? "active" : ""}" data-desktop-ext-id="${escapeHtml(e.id)}">
                            <div class="wx-contact-avatar wx-ext-avatar">
                              <span>${escapeHtml(Array.from(e.name.trim())[0] || "A")}</span>
                              ${active ? `<span class="wx-online-pip"></span>` : ""}
                            </div>
                            <div class="wx-contact-meta">
                              <div class="wx-contact-name-row">
                                <span class="wx-contact-name">${escapeHtml(e.name)}</span>
                                <span class="wx-brand-tag ext">${e.kind === "openai_api" ? "API" : "CLI"}</span>
                              </div>
                              <div class="wx-contact-sub">${escapeHtml(e.kind === "openai_api" ? e.model || e.baseUrl : [e.command, ...e.args].join(" "))}</div>
                            </div>
                          </div>
                        `;
                      })
                      .join("")
              }
            </div>`
      }
    </div>
  `;

  const matchedGroups = state.groupChats.filter(
    (g) => !q || g.name.toLowerCase().includes(q)
  );
  const groupsCollapsed = !q && desktopCollapsedGroups.has("groups:all");
  const groupsSectionHtml = `
    <div class="wx-contact-section">
      <div class="wx-group-head" data-toggle-desktop-group="groups:all">
        <span class="wx-chevron">${groupsCollapsed ? ICON_CHEVRON_RIGHT : ICON_CHEVRON_DOWN}</span>
        <span class="wx-group-icon-pill group">${ICON_GROUP}</span>
        <span class="wx-group-title">${tHtml("多 AI 协同群聊")}</span>
        <span class="wx-group-count">${matchedGroups.length}</span>
        <button class="wx-group-add-btn" data-desktop-quick-action="create-group" title="${tHtml("发起新群聊")}" type="button">${ICON_PLUS}</button>
      </div>
      ${
        groupsCollapsed
          ? ""
          : `<div class="wx-contact-items">
              ${
                matchedGroups.length === 0
                  ? `<div class="wx-contact-empty" data-desktop-quick-action="create-group">${tHtml("点击发起第一个多 AI 群聊")}</div>`
                  : matchedGroups
                      .map((g) => {
                        const active = viewMode === "groups" && state.activeGroupId === g.id;
                        return `
                          <div class="wx-contact-row ${active ? "active" : ""}" data-select-group-id="${escapeHtml(g.id)}">
                            <div class="wx-contact-avatar wx-group-avatar-wrap">
                              ${renderGroupAvatarGrid(state, g, "mini")}
                            </div>
                            <div class="wx-contact-meta">
                              <div class="wx-contact-name-row">
                                <span class="wx-contact-name">${escapeHtml(g.name)}</span>
                              </div>
                              <div class="wx-contact-sub">${tHtml("{0} 个成员 · {1} 条消息", g.members.length, g.messages.length)}</div>
                            </div>
                          </div>
                        `;
                      })
                      .join("")
              }
            </div>`
      }
    </div>
  `;

  const alertCount = collectDashboardAlertItems(state).length;
  const healthIssueCount = accountHealthIssueCount(state);
  return `
    <div class="wx-contacts-toolbar">
      <button id="smart-switch-btn" class="wx-tool-chip" title="${tHtml("智能切到 {0} 最高额度账号", escapeHtml(localizeProviderName(provider.shortName)))}" type="button">${ICON_BOLT}<span>${tHtml("智能切号")}</span></button>
      <button id="sort-quota-btn" class="wx-tool-chip" title="${tHtml("按剩余额度降序排列 {0}", escapeHtml(localizeProviderName(provider.shortName)))}" type="button">${ICON_SORT}<span>${tHtml("额度排序")}</span></button>
      <button id="sync-all-btn" class="wx-tool-chip" title="${tHtml("刷新全平台可用额度")}" type="button">${ICON_REFRESH}<span>${tHtml("刷额度")}</span></button>
      ${renderAccountSortSelect("desktop-account-sort-select")}
      <button id="open-dashboard-btn" class="wx-tool-chip ${alertCount > 0 ? "has-alert" : ""}" title="${tHtml("额度与登录态总览看板")}" type="button"><span>${tHtml("总览")}</span>${alertCount > 0 ? `<span class="wx-tool-alert-dot">${alertCount > 99 ? "99+" : alertCount}</span>` : ""}</button>
      <button id="open-quota-stats-btn" class="wx-tool-chip" title="${tHtml("额度统计")}" type="button"><span>${tHtml("额度统计")}</span></button>
      <button id="open-health-btn" class="wx-tool-chip ${healthIssueCount > 0 ? "has-alert" : ""}" title="${tHtml("账号健康")}" type="button"><span>${tHtml("账号健康")}</span>${healthIssueCount > 0 ? `<span class="wx-tool-alert-dot">${healthIssueCount > 99 ? "99+" : healthIssueCount}</span>` : ""}</button>
      <button id="open-skill-center-btn" class="wx-tool-chip" title="${tHtml("技能中心")}" type="button"><span>${tHtml("技能中心")}</span></button>
      <button id="open-dev-tools-btn" class="wx-tool-chip" title="${tHtml("开发者工具")}" type="button"><span>${tHtml("开发者工具")}</span></button>
      <button id="open-content-stock-btn" class="wx-tool-chip" title="${tHtml("内容库存")}" type="button"><span>${tHtml("内容库存")}</span></button>
      <button id="open-bridge-btn" class="wx-tool-chip" title="${tHtml("外部桥接")}" type="button"><span>${tHtml("外部桥接")}</span></button>
      <button class="wx-tool-chip" data-desktop-quick-action="custom-provider" title="${tHtml("添加自定义隔离网页站点")}" type="button">${ICON_PLUS}<span>${tHtml("自定义站点")}</span></button>
    </div>
    <div class="wx-contacts-scroll-body">
      ${sectionsHtml}
      ${extSectionHtml}
      ${groupsSectionHtml}
    </div>
  `;
}

function renderDesktopPoolsTab(state: ManagerSnapshot, query: string): string {
  const pools = state.proxyPools ?? [];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? pools.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.proxies.some((x) => x.toLowerCase().includes(q)) ||
          (p.subscriptionUrl ?? "").toLowerCase().includes(q) ||
          (p.subscriptionNodes ?? []).some((n) => n.name.toLowerCase().includes(q)) ||
          (p.timezone ?? "").toLowerCase().includes(q)
      )
    : pools;
  const boundCountByPool = new Map<string, AccountRecord[]>();
  for (const acc of state.accounts) {
    if (acc.proxyPoolId) {
      const arr = boundCountByPool.get(acc.proxyPoolId) ?? [];
      arr.push(acc);
      boundCountByPool.set(acc.proxyPoolId, arr);
    }
  }
  const directCustomProxies = state.accounts.filter(
    (a) =>
      !a.proxyPoolId &&
      a.proxyUrl &&
      (!q ||
        a.alias.toLowerCase().includes(q) ||
        a.proxyUrl.toLowerCase().includes(q))
  );

  return `
    <div class="wx-pools-col">
      <div class="wx-pools-head-card">
        <div>
          <div class="wx-pools-title">${tHtml("全局代理池")}</div>
          <div class="wx-pools-sub">${tHtml("共 {0} 个代理池 · 自动健康检查与轮询隔离", pools.length)}</div>
        </div>
        <button id="proxy-pool-btn" class="wx-pill-btn primary" type="button">${tHtml("管理代理池")}</button>
      </div>
      ${
        filtered.length === 0
          ? `<div class="wx-empty-col">
               <div class="wx-empty-text">${q ? t("未找到匹配的代理池") : t("尚未创建代理池")}</div>
               <button class="wx-pill-btn primary" data-desktop-quick-action="proxy-pool" type="button">${tHtml("+ 新建代理池")}</button>
             </div>`
          : `<div class="wx-pool-list">
              ${filtered
                .map((pool) => {
                  const bound = boundCountByPool.get(pool.id) ?? [];
                  const subCount = (pool.subscriptionNodes ?? []).filter((n) => n.enabled).length;
                  const totalNodes = pool.proxies.length + subCount;
                  return `
                    <div class="wx-pool-card" data-desktop-quick-action="proxy-pool">
                      <div class="wx-pool-card-top">
                        <span class="wx-pool-name">${escapeHtml(pool.name)}</span>
                        <span class="wx-brand-tag">${tHtml("{0} 节点{1}", totalNodes, subCount > 0 ? t(" · 含订阅") : "")}</span>
                      </div>
                      <div class="wx-pool-meta">
                        <span>${tHtml("时区: {0}", escapeHtml(pool.timezone || t("跟随系统")))}</span>
                        <span>${tHtml("已绑 {0} 账号", bound.length)}</span>
                      </div>
                      ${
                        bound.length > 0
                          ? `<div class="wx-pool-accounts">${bound
                              .slice(0, 4)
                              .map((a) => `<span class="wx-pool-acc-chip">${escapeHtml(a.alias)}</span>`)
                              .join("")}${bound.length > 4 ? `<span class="wx-pool-acc-chip">+${bound.length - 4}</span>` : ""}</div>`
                          : ""
                      }
                    </div>
                  `;
                })
                .join("")}
            </div>`
      }
      ${
        directCustomProxies.length > 0
          ? `<div class="wx-pool-standalone">
               <div class="wx-group-title">${tHtml("独立代理账号 ({0})", directCustomProxies.length)}</div>
               ${directCustomProxies
                 .map(
                   (a) => `
                 <div class="wx-contact-row" data-provider-id="${escapeHtml(a.providerId)}" data-switch-uuid="${escapeHtml(a.uuid)}">
                   <div class="wx-contact-avatar"><span>${escapeHtml(computeAvatarText(a))}</span></div>
                   <div class="wx-contact-meta">
                     <div class="wx-contact-name">${escapeHtml(a.alias)}</div>
                     <div class="wx-contact-sub">${escapeHtml(a.proxyUrl || "")}</div>
                   </div>
                 </div>
               `
                 )
                 .join("")}
             </div>`
          : ""
      }
    </div>
  `;
}

function renderDesktopMiddleColumn(state: ManagerSnapshot, provider: ProviderInfo): string {
  let bodyHtml = "";
  if (desktopTab === "chats") {
    bodyHtml = renderDesktopChatsTab(state, desktopSearchQuery);
  } else if (desktopTab === "contacts") {
    bodyHtml = renderDesktopContactsTab(state, provider, desktopSearchQuery);
  } else {
    bodyHtml = renderDesktopPoolsTab(state, desktopSearchQuery);
  }
  const placeholder =
    desktopTab === "chats"
      ? t("搜索会话、AI 或群聊...")
      : desktopTab === "contacts"
        ? t("搜索平台、账号、代理...")
        : t("搜索代理池或节点...");

  return `
    <section class="middle-column wx-middle-col">
      <div class="wx-search-bar" data-wx-drag="1">
        <div class="wx-search-box">
          <span class="wx-search-icon">${ICON_SEARCH}</span>
          <input id="desktop-search-input" class="wx-search-input" type="text" placeholder="${placeholder}" value="${escapeHtml(desktopSearchQuery)}" autocomplete="off" />
          ${desktopSearchQuery ? `<button id="desktop-search-clear" class="wx-search-clear" title="${tHtml("清除搜索")}" type="button">×</button>` : ""}
        </div>
        <button id="desktop-quick-plus-btn" class="wx-plus-btn ${desktopQuickMenuOpen ? "active" : ""}" title="${tHtml("快速新建 / 管理")}" type="button">${ICON_PLUS}</button>
      </div>
      ${renderDesktopQuickMenu(state)}
      ${desktopTab === "chats" ? renderChatPlatformFilterBar(state, "desktop") : ""}
      ${renderConflictsHtml(state)}
      <div class="wx-list-scroll account-list">
        ${bodyHtml}
      </div>
      <div id="wx-list-resizer" class="wx-col-resizer wx-list-resizer" title="${tHtml("拖拽缩放账号列表宽度（双击恢复默认，拖至最左收起）")}"></div>
    </section>
  `;
}

function renderDesktopDetailDrawer(
  state: ManagerSnapshot,
  _provider: ProviderInfo,
  isGroupsView: boolean
): string {
  const closeHeader = `
    <div class="wx-drawer-header">
      <span>${tHtml("详情信息")}</span>
      <button id="desktop-drawer-close-btn" class="wx-drawer-close" title="${tHtml("收起详情")}" type="button">×</button>
    </div>
  `;

  if (isGroupsView) {
    const group =
      state.groupChats.find((g) => g.id === state.activeGroupId) ??
      state.groupChats[0] ??
      null;
    if (!group) return "";
    const modeLabel =
      group.workflowMode === "review"
        ? t("串行交叉评审")
        : group.workflowMode === "a2a_relay"
          ? t("接力协同 (A2A)")
          : t("并行广播");
    return `
      <aside class="wx-detail-drawer">
        ${closeHeader}
        <div class="wx-drawer-body">
          <div class="wx-drawer-card">
            <div class="wx-drawer-title-row">
              <span class="wx-drawer-name">${escapeHtml(group.name)}</span>
              <span class="wx-brand-tag group">${escapeHtml(modeLabel)}</span>
            </div>
            <div class="wx-drawer-kv"><span>${tHtml("成员数量")}</span><strong>${tHtml("{0} 个", group.members.length)}</strong></div>
            <div class="wx-drawer-kv"><span>${tHtml("消息总数")}</span><strong>${tHtml("{0} 条", group.messages.length)}</strong></div>
            <div class="wx-drawer-kv"><span>${tHtml("共享技能")}</span><strong>${tHtml("{0} 启用", group.sharedSkills.filter((s) => s.enabled).length)}</strong></div>
          </div>
          <div class="wx-drawer-section-title">${tHtml("群成员 ({0})", group.members.length)}</div>
          <div class="wx-drawer-member-grid">
            ${group.members
              .map((m) => {
                const meta = resolveMemberMeta(state, m);
                const role = group.memberRoles.find(
                  (r) => sameAccountKey(r.member, m)
                )?.role;
                const memberAttr = isExternalProviderId(m.providerId)
                  ? `data-desktop-ext-id="${escapeHtml(m.uuid)}"`
                  : `data-provider-id="${escapeHtml(m.providerId)}" data-switch-uuid="${escapeHtml(m.uuid)}"`;
                const ch = Array.from((meta.alias || "A").trim())[0] || "A";
                const accRec = !isExternalProviderId(m.providerId) ? findAccountRecord(state, m) : undefined;
                const mPresence = accRec ? resolveAccountPresence(state, accRec) : null;
                return `
                  <button class="wx-drawer-grid-item" ${memberAttr} title="${escapeHtml(`${meta.alias} (${meta.providerShort})${role ? ` · ${role}` : ""}`)}" type="button">
                    <span class="wx-drawer-grid-avatar">
                      ${(() => {
                        const av = resolveAccountAvatarUrl(accRec);
                        return av ? `<img src="${escapeHtml(av)}" alt="" class="wx-avatar-img" />` : `<span>${escapeHtml(ch.toUpperCase())}</span>`;
                      })()}
                      ${mPresence ? renderPresencePip(mPresence) : ""}
                    </span>
                    <span class="wx-drawer-grid-name">${escapeHtml(meta.alias)}</span>
                  </button>
                `;
              })
              .join("")}
            <button id="drawer-group-edit-add-btn" class="wx-drawer-grid-item add" title="${tHtml("添加 / 调整群成员")}" type="button">
              <span class="wx-drawer-grid-avatar add">${ICON_PLUS}</span>
              <span class="wx-drawer-grid-name">${tHtml("调整")}</span>
            </button>
          </div>
          ${
            group.sharedContext.trim()
              ? `<div class="wx-drawer-section-title">${tHtml("共享上下文")}</div>
                 <div class="wx-drawer-context-box">${escapeHtml(group.sharedContext.trim())}</div>`
              : ""
          }
          <div class="wx-drawer-section-title">${tHtml("群操作")}</div>
          <div class="wx-drawer-actions">
            <button id="drawer-group-edit-btn" class="wx-drawer-btn" type="button">${tHtml("编辑群名与成员")}</button>
            <button id="drawer-group-knowledge-btn" class="wx-drawer-btn" type="button">${tHtml("配置共享上下文与技能")}</button>
            <button class="wx-drawer-btn" data-desktop-pin-id="${escapeHtml(`group:${group.id}`)}" type="button">${desktopPinnedIds.has(`group:${group.id}`) ? t("取消置顶群聊") : t("置顶该群聊")}</button>
            <button id="drawer-group-export-btn" class="wx-drawer-btn" type="button" ${group.messages.length === 0 ? "disabled" : ""}>${tHtml("导出聊天记录 (MD)")}</button>
            <button id="drawer-group-clear-btn" class="wx-drawer-btn" type="button" ${group.messages.length === 0 ? "disabled" : ""}>${tHtml("清空群聊记录")}</button>
            <button id="drawer-group-delete-btn" class="wx-drawer-btn danger" type="button">${tHtml("删除群聊")}</button>
          </div>
        </div>
      </aside>
    `;
  }

  if (!state.activeAccount) return "";
  if (isExternalProviderId(state.activeAccount.providerId)) {
    const ext = findExternalAgent(state, state.activeAccount);
    if (!ext) return "";
    const pinId = `ext:${ext.id}`;
    return `
      <aside class="wx-detail-drawer">
        ${closeHeader}
        <div class="wx-drawer-body">
          <div class="wx-drawer-card">
            <div class="wx-drawer-title-row">
              <span class="wx-drawer-name">${escapeHtml(ext.name)}</span>
              <span class="wx-brand-tag ext">${ext.kind === "openai_api" ? "OpenAI API" : t("本地 CLI")}</span>
            </div>
            ${
              ext.kind === "openai_api"
                ? `<div class="wx-drawer-kv"><span>${tHtml("模型")}</span><strong>${escapeHtml(ext.model || "-")}</strong></div>
                   <div class="wx-drawer-kv"><span>${tHtml("接口地址")}</span><strong>${escapeHtml(ext.baseUrl || "-")}</strong></div>`
                : `<div class="wx-drawer-kv"><span>${tHtml("命令")}</span><strong>${escapeHtml(ext.command)}</strong></div>
                   <div class="wx-drawer-kv"><span>${tHtml("工作目录")}</span><strong>${escapeHtml(ext.workdir || t("默认"))}</strong></div>`
            }
          </div>
          <div class="wx-drawer-section-title">${tHtml("智能体操作")}</div>
          <div class="wx-drawer-actions">
            <button class="wx-drawer-btn" data-desktop-pin-id="${escapeHtml(pinId)}" type="button">${desktopPinnedIds.has(pinId) ? t("取消置顶") : t("置顶会话")}</button>
            <button id="drawer-ext-edit-btn" class="wx-drawer-btn" type="button">${tHtml("编辑直连配置")}</button>
            <button class="wx-drawer-btn" data-desktop-quick-action="external" type="button">${tHtml("管理全部 API / CLI")}</button>
          </div>
        </div>
      </aside>
    `;
  }

  const acc = findAccountRecord(state, state.activeAccount);
  if (!acc) return "";
  const prov = state.providers.find((p) => p.id === acc.providerId);
  const quotaState = resolveQuotaState(acc);
  const cookieExp = formatCookieExpiry(acc);
  const poolSummary = resolveAccountPoolSummary(state, acc);
  const drawerHealth = proxyHealthMap.get(proxyHealthKey(acc.providerId, acc.uuid));
  const drawerProxyText = poolSummary
    ? drawerHealth?.routeLabel
      ? drawerHealth.routeLabel
      : poolSummary.pinnedNodeName
        ? t("池 · {0} · {1} (固定)", poolSummary.poolName, poolSummary.pinnedNodeName)
        : t("池 · {0} (自动)", poolSummary.poolName)
    : acc.proxyUrl || t("直连网络");
  const pinId = `acc:${acc.providerId}:${acc.uuid}`;
  const lightweight = usesNativeDirectStage(acc);
  const presence = resolveAccountPresence(state, acc);
  const canToggleLightweight =
    (acc.providerId === "hark" || acc.providerId === "muse") &&
    (acc.authState === "authenticated" || Boolean(acc.lightweightChat));

  return `
    <aside class="wx-detail-drawer">
      ${closeHeader}
      <div class="wx-drawer-body">
        <div class="wx-drawer-card">
          <div class="wx-drawer-title-row">
            <span class="wx-drawer-name" title="${escapeHtml(localizeAlias(acc.alias))}">${escapeHtml(localizeAlias(acc.alias))}</span>
            <span class="wx-brand-tag">${escapeHtml(localizeProviderName(prov?.shortName ?? acc.providerId))}</span>
          </div>
          <div class="wx-drawer-kv"><span>${tHtml("运行模式")}</span><strong>${acc.providerId === "cue" || acc.providerId === "xiaodou" || acc.providerId === "dot" ? t("⚡ 纯原生协议") : lightweight ? t("⚡ 轻量原生协议") : t("网页隔离模式")}</strong></div>
          <div class="wx-drawer-kv"><span>${tHtml("账号状态")}</span><strong class="${presence.state === "offline" || presence.state === "limited" ? "text-warn" : ""}" title="${escapeHtml(`${presence.label}${presence.resetText ? ` (${presence.resetText})` : ""}`)}">${escapeHtml(presence.label)}${presence.resetText ? ` (${escapeHtml(presence.resetText)})` : ""}</strong></div>
          ${cookieExp ? `<div class="wx-drawer-kv"><span>Cookie</span><strong class="${cookieExp.tone === "critical" || cookieExp.tone === "expired" ? "text-warn" : ""}" title="${escapeHtml(cookieExp.tooltip)}">${escapeHtml(cookieExp.shortText)}</strong></div>` : ""}
        </div>

        ${
          acc.quotaDetail
            ? `<div class="wx-drawer-section-title">${tHtml("额度与套餐")}</div>
               <div class="wx-drawer-card">${renderQuotaDetailPanel(acc.quotaDetail, quotaState.status, quotaState.extraDepleted)}</div>`
            : acc.quotaText
              ? `<div class="wx-drawer-section-title">${tHtml("可用额度")}</div>
                 <div class="wx-drawer-card"><div class="wx-drawer-kv"><span>${tHtml("状态")}</span><strong title="${escapeHtml(localizeBackendText(acc.quotaText))}">${escapeHtml(localizeBackendText(acc.quotaText))}</strong></div></div>`
              : ""
        }

        <div class="wx-drawer-section-title">${tHtml("网络与环境隔离")}</div>
        <div class="wx-drawer-card">
          <div class="wx-drawer-kv"><span>${tHtml("代理路由")}</span><strong title="${escapeHtml(drawerProxyText)}">${escapeHtml(drawerProxyText)}</strong></div>
          <div class="wx-drawer-kv"><span>${tHtml("伪装时区")}</span><strong title="${escapeHtml(acc.timezone || t("跟随系统"))}">${escapeHtml(acc.timezone || t("跟随系统"))}</strong></div>
        </div>

        <div class="wx-drawer-section-title">${tHtml("快捷操作")}</div>
        <div class="wx-drawer-actions">
          <button class="wx-drawer-btn" data-desktop-pin-id="${escapeHtml(pinId)}" type="button">${desktopPinnedIds.has(pinId) ? t("取消置顶") : t("置顶该账号")}</button>
          <button class="wx-drawer-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-rename-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("编辑名称 / 代理 / Cookie")}</button>
          ${
            canToggleLightweight
              ? `<button class="wx-drawer-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-toggle-lightweight-uuid="${escapeHtml(acc.uuid)}" data-lightweight-enabled="${lightweight ? "1" : "0"}" type="button">${lightweight ? t("切换网页隔离模式") : t("切换轻量原生对话")}</button>`
              : ""
          }
          ${
            acc.providerId !== "cue" &&
            (supportsAccountProxy(state.platform) || isMobilePlatform(state.platform))
              ? `<button class="wx-drawer-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-copy-cookie-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("复制 Cookie")}</button>`
              : ""
          }
          <button class="wx-drawer-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-reload-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("刷新账号页面")}</button>
          <button class="wx-drawer-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-relogin-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("清理会话并重登")}</button>
          ${
            acc.providerId === "cue"
              ? `<button id="cue-browser-login-btn" class="wx-drawer-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("重新授权登录")}</button>
                 <button id="cue-toggle-paste-btn" class="wx-drawer-btn" type="button">${tHtml("粘贴 Token / Cookie")}</button>
                 <button id="cue-logout-btn" class="wx-drawer-btn danger" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("退出当前账号")}</button>`
              : ""
          }
          ${
            acc.providerId === "xiaodou"
              ? `<button id="xiaodou-logout-btn" class="wx-drawer-btn danger" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("退出当前账号")}</button>`
              : ""
          }
          ${
            acc.providerId === "dot"
              ? `<button id="dot-browser-login-btn" class="wx-drawer-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("重新授权登录")}</button>
                 <button id="dot-toggle-paste-btn" class="wx-drawer-btn" type="button">${tHtml("粘贴回调 / Token")}</button>
                 <button id="dot-logout-btn" class="wx-drawer-btn danger" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("退出当前账号")}</button>`
              : ""
          }
          <button class="wx-drawer-btn danger" data-provider-id="${escapeHtml(acc.providerId)}" data-remove-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("移除该账号")}</button>
        </div>
      </div>
    </aside>
  `;
}

function renderWindowsCaptionControls(platform: ManagerSnapshot["platform"]): string {
  if (platform !== "windows") return "";
  return `
    <div class="wx-win-controls">
      <button id="win-minimize-btn" class="wx-win-btn" title="${tHtml("最小化")}" aria-label="${tHtml("最小化")}" type="button">${ICON_WIN_MIN}</button>
      <button id="win-maximize-btn" class="wx-win-btn" title="${tHtml("最大化 / 还原")}" aria-label="${tHtml("最大化")}" type="button">${ICON_WIN_MAX}</button>
      <button id="win-close-btn" class="wx-win-btn close" title="${tHtml("关闭")}" aria-label="${tHtml("关闭")}" type="button">${ICON_WIN_CLOSE}</button>
    </div>
  `;
}

function renderDesktopStageArea(
  state: ManagerSnapshot,
  provider: ProviderInfo,
  isGroupsView: boolean
): string {
  const drawerOpen = canShowDesktopDrawer();
  const activeAcc = !isGroupsView ? findAccountRecord(state, state.activeAccount) : undefined;
  const activeExt = !isGroupsView ? findExternalAgent(state, state.activeAccount) : undefined;
  const activeGroup = isGroupsView
    ? (state.groupChats.find((g) => g.id === state.activeGroupId) ?? state.groupChats[0])
    : undefined;
  const isWebViewStage =
    !isGroupsView &&
    Boolean(activeAcc) &&
    !usesNativeDirectStage(activeAcc) &&
    !effectiveSwitchingKey(state) &&
    state.conflicts.length === 0;
  const winControls = renderWindowsCaptionControls(state.platform);

  if (isWebViewStage && activeAcc) {
    const prov = state.providers.find((p) => p.id === activeAcc.providerId) ?? provider;
    const quotaState = resolveQuotaState(activeAcc);
    const presence = resolveAccountPresence(state, activeAcc);
    const poolSummary = resolveAccountPoolSummary(state, activeAcc);
    const routeLabel = poolSummary
      ? poolSummary.pinnedNodeName
        ? t("代理池: {0} · {1}", poolSummary.poolName, poolSummary.pinnedNodeName)
        : t("代理池: {0}", poolSummary.poolName)
      : activeAcc.proxyUrl
        ? t("独立代理")
        : "";
    const supportsLightweight =
      (activeAcc.providerId === "hark" || activeAcc.providerId === "muse") &&
      (activeAcc.authState === "authenticated" || Boolean(activeAcc.lightweightChat));
    const modeHtml = supportsLightweight
      ? `
        <div class="wx-mode-seg" role="group" aria-label="${tHtml("对话模式切换")}">
          <button class="wx-mode-opt" data-provider-id="${escapeHtml(activeAcc.providerId)}" data-toggle-lightweight-uuid="${escapeHtml(activeAcc.uuid)}" data-lightweight-enabled="0" title="${tHtml("切换到轻量原生协议对话")}" type="button">${tHtml("⚡ 协议")}</button>
          <span class="wx-mode-opt active">${tHtml("网页")}</span>
        </div>
      `
      : `<span class="wx-stage-mode-pill webview">${tHtml("网页隔离")}</span>`;
    return `
      <main class="wx-stage wx-stage-webview">
        <header class="wx-stage-header" data-wx-drag="1">
          <div class="wx-stage-title-wrap" data-wx-drag="1">
            ${renderDesktopPaneToggleGroup()}
            <span class="wx-hdr-presence ${presence.state}" title="${escapeHtml(presence.label)}"></span>
            <span class="wx-stage-title">${escapeHtml(activeAcc.alias)}</span>
            <span class="wx-brand-tag">${escapeHtml(localizeProviderName(prov.shortName))}</span>
            ${modeHtml}
            ${
              presence.state === "limited"
                ? `<button class="wx-limit-switch-btn" data-smart-switch-provider="${escapeHtml(activeAcc.providerId)}" type="button" title="${tHtml("当前账号已达限额，点击智能切到有余量的账号")}">${tHtml("已限额{0} · 智能切号", presence.resetText ? ` · ${escapeHtml(presence.resetText)}` : "")}</button>`
                : activeAcc.quotaText
                  ? `<span class="wx-stage-quota-pill ${quotaState.status}">${escapeHtml(localizeBackendText(activeAcc.quotaText))}</span>`
                  : ""
            }
            ${routeLabel ? `<span class="wx-stage-route-pill">${escapeHtml(routeLabel)}</span>` : ""}
          </div>
          <div class="wx-stage-actions">
            <button class="wx-hdr-btn icon-only" data-provider-id="${escapeHtml(activeAcc.providerId)}" data-reload-uuid="${escapeHtml(activeAcc.uuid)}" type="button" title="${tHtml("刷新网页")}">${ICON_REFRESH}</button>
            <button id="desktop-drawer-toggle-btn" class="wx-hdr-btn icon-only ${drawerOpen ? "active" : ""}" type="button" title="${drawerOpen ? t("收起详情面板") : t("展开详情面板")}">${ICON_MORE_DOTS}</button>
            ${winControls}
          </div>
        </header>
        <div class="wx-stage-split">
          <div class="wx-webview-mount-hole"></div>
          ${drawerOpen ? renderDesktopDetailDrawer(state, provider, false) : ""}
        </div>
      </main>
    `;
  }

  const hasTarget = isGroupsView ? Boolean(activeGroup) : Boolean(activeAcc || activeExt);
  const stageBodyHtml = isGroupsView ? renderGroupRightStage(state) : renderRightStage(state, provider);
  const hasTopHeader =
    stageBodyHtml.includes("wx-direct-header") || stageBodyHtml.includes("wx-group-header");
  return `
    <main class="wx-stage">
      <div class="wx-stage-split">
        <div class="wx-stage-primary">
          ${hasTopHeader ? "" : `<div class="wx-stage-drag-bar" data-wx-drag="1">${renderDesktopPaneToggleGroup()}</div>`}
          ${stageBodyHtml}
          ${winControls}
          ${
            hasTarget && state.conflicts.length === 0
              ? `<button id="desktop-drawer-toggle-btn" class="wx-drawer-corner-btn ${drawerOpen ? "active" : ""}" type="button" title="${drawerOpen ? t("收起详情面板") : t("展开详情面板")}">${ICON_MORE_DOTS}</button>`
              : ""
          }
        </div>
        ${drawerOpen && hasTarget && state.conflicts.length === 0 ? renderDesktopDetailDrawer(state, provider, isGroupsView) : ""}
      </div>
    </main>
  `;
}

function isSameKey(a: AccountKey | null, b: AccountRecord): boolean {
  return Boolean(a && a.providerId === b.providerId && a.uuid === b.uuid);
}

function sameAccountKey(a: AccountKey, b: AccountKey): boolean {
  return a.providerId === b.providerId && a.uuid === b.uuid;
}

function isMobilePlatform(platform: ManagerSnapshot["platform"] | undefined): boolean {
  return platform === "android" || platform === "ios";
}

function syncViewModeFromSnapshot(state: ManagerSnapshot | null): void {
  if (!state) return;
  if (state.activeGroupId) {
    viewMode = "groups";
  } else if (state.activeAccount || state.switchingAccount) {
    viewMode = "provider";
  }
}

function findAccountPageError(
  state: ManagerSnapshot | null,
  key: AccountKey
): string | null {
  if (!state?.accountErrors) return null;
  const hit = state.accountErrors.find(
    (e) => e.providerId === key.providerId && e.uuid === key.uuid
  );
  return hit && hit.message.trim() ? localizeBackendText(hit.message.trim()) : null;
}

function isAccountGroupEligible(state: ManagerSnapshot, acc: AccountRecord): boolean {
  const provider = state.providers.find((p) => p.id === acc.providerId);
  if (!provider || !provider.enabled) return false;
  if (acc.authState !== "authenticated") return false;
  if (typeof acc.cookieExpiresAtMs === "number" && acc.cookieExpiresAtMs <= Date.now()) {
    return false;
  }
  if (findAccountPageError(state, acc)) return false;
  return true;
}

function formatShortTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatChatDividerTime(ms: number): string {
  const d = new Date(ms);
  const now = new Date();
  const timeStr = formatShortTime(ms);
  const sameYear = d.getFullYear() === now.getFullYear();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000);
  if (diffDays === 0) return timeStr;
  if (diffDays === 1) return t("昨天 {0}", timeStr);
  if (sameYear) return t("{0}月{1}日 {2}", d.getMonth() + 1, d.getDate(), timeStr);
  return t("{0}年{1}月{2}日 {3}", d.getFullYear(), d.getMonth() + 1, d.getDate(), timeStr);
}

function shouldShowChatTimeDivider(prevMs: number | null, currMs: number): boolean {
  if (prevMs === null) return true;
  if (currMs - prevMs >= 5 * 60 * 1000) return true;
  const p = new Date(prevMs);
  const c = new Date(currMs);
  return (
    p.getFullYear() !== c.getFullYear() ||
    p.getMonth() !== c.getMonth() ||
    p.getDate() !== c.getDate()
  );
}

function renderUserAvatarHtml(): string {
  return `<div class="chat-user-avatar" aria-hidden="true">${ICON_ME}</div>`;
}

function groupHasNeedsAuth(group: GroupChatRecord): boolean {
  return group.messages.some((m) => m.status === "needs_auth");
}

function isExternalProviderId(providerId: ProviderId): boolean {
  return providerId === "api" || providerId === "cli";
}

function findAccountRecord(state: ManagerSnapshot, key: AccountKey | null): AccountRecord | undefined {
  if (!key || isExternalProviderId(key.providerId)) return undefined;
  return state.accounts.find((a) => a.providerId === key.providerId && a.uuid === key.uuid);
}

function findExternalAgent(state: ManagerSnapshot, key: AccountKey | null): ExternalAgentRecord | undefined {
  if (!key || !isExternalProviderId(key.providerId)) return undefined;
  return (state.externalAgents ?? []).find((e) => e.id === key.uuid);
}

function resolveMemberMeta(
  state: ManagerSnapshot,
  key: AccountKey
): {
  key: AccountKey;
  isExternal: boolean;
  acc?: AccountRecord;
  ext?: ExternalAgentRecord;
  alias: string;
  providerShort: string;
  loggedOut: boolean;
  pageError: string | null;
  warm: boolean;
} {
  if (isExternalProviderId(key.providerId)) {
    const ext = findExternalAgent(state, key);
    return {
      key,
      isExternal: true,
      ext,
      alias: ext?.name ?? key.uuid.slice(0, 6),
      providerShort: key.providerId === "api" ? "API" : "CLI",
      loggedOut: !ext,
      pageError: null,
      warm: Boolean(ext),
    };
  }
  const acc = findAccountRecord(state, key);
  const pInfo = state.providers.find((p) => p.id === key.providerId);
  const loggedOut = !acc || acc.authState === "logged_out";
  return {
    key,
    isExternal: false,
    acc,
    alias: acc?.alias ?? key.uuid.slice(0, 6),
    providerShort: pInfo?.shortName ?? key.providerId.toUpperCase(),
    loggedOut,
    pageError: loggedOut ? null : findAccountPageError(state, key),
    warm: state.warmAccounts.some((w) => sameAccountKey(w, key)),
  };
}

function resolveMemberCategory(
  state: ManagerSnapshot,
  key: AccountKey
): { id: string; label: string } {
  if (key.providerId === "api") {
    return { id: "api", label: "OpenAI API" };
  }
  if (key.providerId === "cli") {
    return { id: "cli", label: t("本地 CLI") };
  }
  const pInfo = state.providers.find((p) => p.id === key.providerId);
  return {
    id: pInfo?.id ?? key.providerId,
    label: pInfo?.shortName ?? key.providerId.toUpperCase(),
  };
}

function groupByMemberCategory<T extends { key: AccountKey }>(
  state: ManagerSnapshot,
  items: T[]
): Array<{ id: string; label: string; items: T[] }> {
  const buckets = new Map<string, { id: string; label: string; items: T[] }>();
  for (const item of items) {
    const cat = resolveMemberCategory(state, item.key);
    let bucket = buckets.get(cat.id);
    if (!bucket) {
      bucket = { ...cat, items: [] };
      buckets.set(cat.id, bucket);
    }
    bucket.items.push(item);
  }
  const orderedIds: string[] = [
    ...state.providers.map((p) => p.id),
    "api",
    "cli",
  ];
  const result: Array<{ id: string; label: string; items: T[] }> = [];
  for (const id of orderedIds) {
    const b = buckets.get(id);
    if (b && b.items.length > 0) {
      result.push(b);
      buckets.delete(id);
    }
  }
  for (const b of buckets.values()) {
    if (b.items.length > 0) {
      result.push(b);
    }
  }
  return result;
}

function resolveGroupMessageSenderName(state: ManagerSnapshot, msg: GroupChatMessage): string {
  if (msg.sender && isExternalProviderId(msg.sender.providerId)) {
    return findExternalAgent(state, msg.sender)?.name || msg.senderName;
  }
  const acc = findAccountRecord(state, msg.sender);
  return acc?.alias || msg.senderName;
}

function resolveAccountAvatarUrl(
  acc?: { providerId?: string; avatarUrl?: string | null } | null
): string | undefined {
  if (acc?.avatarUrl) return acc.avatarUrl;
  if (acc?.providerId === "dot") return "/logos/dot.png";
  return undefined;
}

function renderMemberAvatarNode(
  _state: ManagerSnapshot,
  acc: AccountRecord | undefined,
  fallbackName: string,
  extraClass = "",
  externalKind?: ExternalAgentKind
): string {
  if (externalKind) {
    const extCls = externalKind === "openai_api" ? "ext-api" : "ext-cli";
    const badge = externalKind === "openai_api" ? "API" : "CLI";
    return `<div class="avatar ${extCls} ${escapeHtml(extraClass)}">${badge}</div>`;
  }
  const avUrl = resolveAccountAvatarUrl(acc);
  if (avUrl) {
    return `<div class="avatar has-photo ${escapeHtml(extraClass)}"><img src="${escapeHtml(avUrl)}" class="avatar-photo" alt="" draggable="false" /></div>`;
  }
  const cls = acc ? acc.providerId : "custom";
  const initial = Array.from((acc?.alias || fallbackName).trim())[0]?.toUpperCase() || "#";
  return `<div class="avatar ${cls} ${escapeHtml(extraClass)}">${escapeHtml(initial)}</div>`;
}

function effectiveSwitchingKey(state: ManagerSnapshot): AccountKey | null {
  return state.switchingAccount ?? optimisticSwitching;
}

function renderProviderLogo(provider: ProviderInfo, extraClass = ""): string {
  const cfg = PROVIDER_LOGOS[provider.id];
  if (cfg) {
    const cls = `${extraClass} ${cfg.fullBleed ? "full-bleed" : ""} ${cfg.monoDark ? "mono-dark-logo" : ""}`.trim();
    return `<img src="${cfg.src}" alt="${escapeHtml(localizeProviderName(provider.shortName))}" class="${cls}" draggable="false" />`;
  }
  const initial = Array.from(provider.shortName.trim())[0]?.toUpperCase() || "A";
  const color = provider.isCustom ? customProviderBadgeColor(provider.id) : "";
  const styleAttr = color ? ` style="background:${color};color:#fff"` : "";
  return `<span class="group-provider-tag ${escapeHtml(extraClass)}"${styleAttr}>${escapeHtml(initial)}</span>`;
}

function renderCategoryIcon(
  state: ManagerSnapshot,
  cat: { id: string; label: string }
): string {
  if (cat.id === "api") {
    return `<span class="cat-ext-icon ext-api" aria-hidden="true">API</span>`;
  }
  if (cat.id === "cli") {
    return `<span class="cat-ext-icon ext-cli" aria-hidden="true">&gt;_</span>`;
  }
  const provider = state.providers.find((p) => p.id === cat.id);
  if (provider) {
    return renderProviderLogo(provider, "cat-logo-img");
  }
  const initial = Array.from(cat.label.trim())[0]?.toUpperCase() || "A";
  return `<span class="group-provider-tag">${escapeHtml(initial)}</span>`;
}

function computeAvatarText(acc: AccountRecord): string {
  if (acc.autoAlias) {
    return "@";
  }
  const clean = acc.alias.trim();
  const first = Array.from(clean)[0];
  return first ? first.toUpperCase() : "#";
}

function splitQuotaValue(raw: string): { main: string; note: string | null } {
  const m = raw.trim().match(/^(.*?)\s*[（(]([^）)]+)[）)]\s*$/);
  if (m && m[1].trim()) {
    return { main: m[1].trim(), note: m[2].trim() };
  }
  return { main: raw.trim(), note: null };
}

type QuotaStatus = "normal" | "extra" | "low" | "critical";

function resolveQuotaState(acc: AccountRecord): {
  status: QuotaStatus;
  label: string;
  extraDepleted: boolean;
} {
  if (acc.quotaDetail) {
    const d = acc.quotaDetail;
    const planUsed = d.planUsedPercent;
    const planVal = d.planValue || "";
    const planDepleted =
      (planUsed !== null && planUsed >= 100) ||
      planVal.includes("用尽") ||
      planVal.includes("DEPLETED");
    const planLow =
      !planDepleted &&
      ((planUsed !== null && planUsed >= 85) ||
        planVal.includes("偏低") ||
        planVal.includes("LOW"));
    const hasExtra = Boolean(
      d.extraLabel || d.extraValue || d.extraUsedPercent !== null
    );
    const extraUsed = d.extraUsedPercent;
    const extraVal = d.extraValue || "";
    const extraDepleted =
      hasExtra &&
      ((extraUsed !== null && extraUsed >= 100) ||
        extraVal.includes("用尽") ||
        extraVal.includes("耗尽") ||
        extraVal.includes("DEPLETED") ||
        /剩余\s*0(\s|个|口|$)/.test(extraVal));
    const extraLow =
      hasExtra &&
      !extraDepleted &&
      ((extraUsed !== null && extraUsed >= 85) ||
        extraVal.includes("偏低") ||
        extraVal.includes("LOW"));
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));

    if (extraIsCap) {
      if (planDepleted) {
        return {
          status: "critical",
          label: /5小时|5h/i.test(d.planLabel) ? t("已限额") : t("日满"),
          extraDepleted,
        };
      }
      if (extraDepleted) {
        return {
          status: "critical",
          label: d.extraLabel && /周|weekly/i.test(d.extraLabel) ? t("周满") : t("月满"),
          extraDepleted,
        };
      }
      if (planLow || extraLow) {
        return { status: "low", label: t("偏低"), extraDepleted };
      }
      return { status: "normal", label: "", extraDepleted };
    }

    if (planDepleted) {
      if (!hasExtra || extraDepleted) {
        return { status: "critical", label: t("用尽"), extraDepleted };
      }
      if (extraLow) {
        return { status: "low", label: t("偏低"), extraDepleted };
      }
      return { status: "extra", label: t("用额外"), extraDepleted };
    }
    if (planLow) {
      if (!hasExtra || extraDepleted) {
        return { status: "low", label: t("偏低"), extraDepleted };
      }
      return { status: "normal", label: "", extraDepleted };
    }
    return { status: "normal", label: "", extraDepleted };
  }

  if (acc.quotaPercent === 0 || Boolean(acc.quotaText?.includes("用尽"))) {
    return { status: "critical", label: t("用尽"), extraDepleted: false };
  }
  if (
    (typeof acc.quotaPercent === "number" && acc.quotaPercent <= 15) ||
    Boolean(acc.quotaText?.includes("偏低"))
  ) {
    return { status: "low", label: t("偏低"), extraDepleted: false };
  }
  return { status: "normal", label: "", extraDepleted: false };
}

function scoreAccountAvailability(
  acc: AccountRecord,
  pageError?: string | null
): {
  tier: number;
  score: number;
  available: boolean;
} {
  if (acc.authState === "logged_out" || pageError) {
    return { tier: 0, score: -1, available: false };
  }
  const q = resolveQuotaState(acc);
  if (q.status === "critical") {
    return { tier: 1, score: 0, available: false };
  }
  const d = acc.quotaDetail;
  if (d) {
    if (d.planUsedPercent === null && /无限|UNLIMITED/i.test(d.planValue)) {
      return { tier: 6, score: 100, available: true };
    }
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));
    if (q.status === "extra") {
      const extraRem =
        typeof d.extraUsedPercent === "number" ? Math.max(0, 100 - d.extraUsedPercent) : 50;
      return { tier: 2, score: 200 + extraRem, available: true };
    }
    let rem =
      typeof d.planUsedPercent === "number"
        ? Math.max(0, 100 - d.planUsedPercent)
        : typeof acc.quotaPercent === "number"
          ? acc.quotaPercent
          : 50;
    if (extraIsCap && typeof d.extraUsedPercent === "number") {
      rem = Math.min(rem, Math.max(0, 100 - d.extraUsedPercent));
    }
    return { tier: q.status === "low" ? 3 : 5, score: rem, available: true };
  }
  if (typeof acc.quotaPercent === "number") {
    return { tier: q.status === "low" ? 3 : 5, score: acc.quotaPercent, available: true };
  }
  if (acc.authState === "authenticated") {
    return { tier: 4, score: 50, available: true };
  }
  return { tier: 2, score: 50, available: true };
}

function compareAccountAvailability(
  a: AccountRecord,
  b: AccountRecord,
  state?: ManagerSnapshot | null
): number {
  const sa = scoreAccountAvailability(a, state ? findAccountPageError(state, a) : null);
  const sb = scoreAccountAvailability(b, state ? findAccountPageError(state, b) : null);
  if (sb.tier !== sa.tier) return sb.tier - sa.tier;
  return sb.score - sa.score;
}

function formatShortResetText(raw: string | null): string {
  const clean = (raw ?? "").trim();
  if (!clean) return "";
  const m = clean.match(/^(?:每周限额将在|周限额重置时间[:：]?|将在)\s*(.+?)\s*$/);
  if (m && m[1]) {
    const inner = m[1].trim();
    return inner.endsWith("重置") ? localizeBackendText(inner) : t("{0}重置", localizeBackendText(inner));
  }
  return localizeBackendText(clean);
}

function formatShortExtraText(
  detail: QuotaDetail,
  extraDepleted: boolean
): string | null {
  if (
    !detail.extraLabel &&
    !detail.extraValue &&
    detail.extraUsedPercent === null
  ) {
    return null;
  }
  const prefix =
    detail.extraLabel && /月|monthly/i.test(detail.extraLabel)
      ? t("月")
      : detail.extraLabel && /周|weekly/i.test(detail.extraLabel)
        ? t("周")
        : t("额外");
  if (extraDepleted) {
    return t("{0} 100% · 已耗尽", prefix);
  }
  const parsed = splitQuotaValue(detail.extraValue ?? "");
  const pctPart =
    typeof detail.extraUsedPercent === "number"
      ? `${detail.extraUsedPercent}%`
      : parsed.main.replace(/^已使用\s*/, "").trim();
  const notePart = parsed.note
    ? localizeBackendText(
        parsed.note
          .replace(/^剩余\s*/, "余 ")
          .replace(/个?口令$/, "")
          .replace(/\s*tokens?$/i, "")
          .trim()
      )
    : "";
  if (pctPart && notePart) {
    return `${prefix} ${pctPart} · ${notePart}`;
  }
  if (notePart) {
    return `${prefix} · ${notePart}`;
  }
  if (pctPart) {
    return `${prefix} ${pctPart}`;
  }
  return localizeBackendText(detail.extraLabel) || t("额外额度");
}

type CookieExpiryTone = "normal" | "warn" | "critical" | "expired" | "session";

interface CookieExpiryDisplay {
  tone: CookieExpiryTone;
  shortText: string;
  detailText: string;
  tooltip: string;
}

function formatLocalDateTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatCookieExpiry(acc: AccountRecord): CookieExpiryDisplay | null {
  if (acc.authState === "logged_out") return null;

  if (typeof acc.cookieExpiresAtMs === "number") {
    const diffMs = acc.cookieExpiresAtMs - Date.now();
    const absStr = formatLocalDateTime(acc.cookieExpiresAtMs);
    if (diffMs <= 0) {
      return {
        tone: "expired",
        shortText: t("Cookie 已过期"),
        detailText: t("Cookie 已于 {0} 过期（需重新登录或刷新）", absStr),
        tooltip: t("Cookie 过期时间：{0}", absStr),
      };
    }

    const days = Math.floor(diffMs / 86_400_000);
    const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
    const mins = Math.max(1, Math.floor((diffMs % 3_600_000) / 60_000));

    const shortText =
      days >= 365
        ? t("Cookie 约 {0} 年", (days / 365).toFixed(1).replace(/\.0$/, ""))
        : days >= 1
          ? t("Cookie 剩 {0} 天", days)
          : hours >= 1
            ? t("Cookie 剩 {0} 小时", hours)
            : t("Cookie 剩 {0} 分钟", mins);

    const fullRem =
      days >= 1 && hours > 0
        ? t("{0} 天 {1} 小时", days, hours)
        : days >= 1
          ? t("{0} 天", days)
          : hours >= 1
            ? t("{0} 小时 {1} 分钟", hours, mins)
            : t("{0} 分钟", mins);

    const tone: CookieExpiryTone =
      diffMs <= 24 * 3_600_000
        ? "critical"
        : diffMs <= 7 * 86_400_000
          ? "warn"
          : "normal";

    return {
      tone,
      shortText,
      detailText: t("Cookie 有效期至 {0}（剩余 {1}）", absStr, fullRem),
      tooltip: t("Cookie 有效期至 {0}", absStr),
    };
  }

  if (acc.cookieSessionOnly) {
    return {
      tone: "session",
      shortText: t("仅本次会话有效"),
      detailText: t("会话级 Cookie（关闭应用后可能需重新登录）"),
      tooltip: t("浏览器会话级 Cookie，未设置固定过期时间"),
    };
  }

  return null;
}

function renderQuotaDetailPanel(
  detail: QuotaDetail,
  status: QuotaStatus,
  extraDepleted: boolean
): string {
  const shortVal =
    typeof detail.planUsedPercent === "number"
      ? `${detail.planUsedPercent}%`
      : localizeBackendText(splitQuotaValue(detail.planValue).main);
  const clamped =
    typeof detail.planUsedPercent === "number"
      ? Math.max(0, Math.min(100, detail.planUsedPercent))
      : null;
  const barHtml =
    clamped !== null
      ? `<div class="quota-bar-track ${status}"><div class="quota-bar-fill ${status} ${clamped > 0 ? "has-fill" : ""}" style="width:${clamped}%"></div></div>`
      : `<div class="quota-compact-spacer"></div>`;

  const rawReset = detail.planSubtext ?? "";
  const shortReset = formatShortResetText(rawReset);
  const shortExtra = formatShortExtraText(detail, extraDepleted);
  const fullExtraTitle = [
    localizeBackendText(detail.extraLabel),
    localizeBackendText(detail.extraValue),
    localizeBackendText(detail.extraSubtext),
  ]
    .filter(Boolean)
    .join(" · ");

  const metaHtml =
    shortReset || shortExtra
      ? `
        <div class="quota-compact-meta">
          <span class="quota-sub-text" title="${escapeHtml(localizeBackendText(rawReset))}">${escapeHtml(shortReset)}</span>
          ${shortExtra ? `<span class="quota-extra-pill ${status}" title="${escapeHtml(fullExtraTitle)}">${escapeHtml(shortExtra)}</span>` : ""}
        </div>
      `
      : "";

  return `
    <div class="quota-compact-main">
      <span class="quota-plan-label ${status}">${escapeHtml(localizeBackendText(detail.planLabel))}</span>
      ${barHtml}
      <span class="quota-val ${status}">${escapeHtml(shortVal)}</span>
    </div>
    ${metaHtml}
  `;
}

let dockPanelScrollTop = 0;
function saveChatMessageScrollPositions(): void {
  const dockPanel = document.querySelector<HTMLElement>(".floating-dock-panel");
  if (dockPanel) dockPanelScrollTop = dockPanel.scrollTop;
  document.querySelectorAll<HTMLElement>(".group-messages[data-chat-scroll-key]").forEach((msgEl) => {
    const key = msgEl.dataset.chatScrollKey;
    if (!key || msgEl.clientHeight <= 0) return;
    const atBottom = msgEl.scrollHeight - msgEl.scrollTop - msgEl.clientHeight <= 64;
    chatScrollStates[key] = {
      scrollTop: msgEl.scrollTop,
      atBottom,
    };
  });
}

function restoreChatMessageScrollPositions(): void {
  document.querySelectorAll<HTMLElement>(".group-messages[data-chat-scroll-key]").forEach((msgEl) => {
    const key = msgEl.dataset.chatScrollKey;
    if (!key) return;
    const saved = chatScrollStates[key];
    const forceBottom = forceChatScrollBottomKeys.has(key);
    if (forceBottom || !saved || saved.atBottom) {
      msgEl.scrollTop = msgEl.scrollHeight;
      if (forceBottom && msgEl.clientHeight > 0) {
        forceChatScrollBottomKeys.delete(key);
      }
      if (msgEl.clientHeight > 0) {
        chatScrollStates[key] = {
          scrollTop: msgEl.scrollTop,
          atBottom: true,
        };
      }
    } else {
      msgEl.scrollTop = saved.scrollTop;
    }
  });
  if (pendingScrollMessageId) {
    const targetId = pendingScrollMessageId;
    const hitEl = document.querySelector<HTMLElement>(`.group-msg[data-msg-id="${CSS.escape(targetId)}"]`);
    if (hitEl) {
      pendingScrollMessageId = null;
      hitEl.scrollIntoView({ behavior: "smooth", block: "center" });
      hitEl.classList.add("is-search-hit");
      window.setTimeout(() => {
        hitEl.classList.remove("is-search-hit");
      }, 2200);
    }
  }
}

function saveScrollPosition(): void {
  if (!snapshot) return;
  const listEl = document.querySelector<HTMLElement>(".account-list");
  if (listEl) {
    if (viewMode === "groups") {
      lastGroupListScroll = listEl.scrollTop;
    } else {
      scrollOffsets[snapshot.selectedProviderId] = listEl.scrollTop;
    }
  }
  const mobileScrollEl = document.querySelector<HTMLElement>(".mobile-im-scroll");
  if (mobileScrollEl) {
    scrollOffsets[`mobile:${mobileTab}`] = mobileScrollEl.scrollTop;
  }
  const desktopScrollEl = document.querySelector<HTMLElement>(".wx-list-scroll");
  if (desktopScrollEl) {
    scrollOffsets[`desktop:${desktopTab}`] = desktopScrollEl.scrollTop;
  }
  const chatFilterBarEl = document.querySelector<HTMLElement>(".wx-chat-filter-bar");
  if (chatFilterBarEl) {
    lastChatFilterBarScrollLeft = chatFilterBarEl.scrollLeft;
  }
  saveChatMessageScrollPositions();
  const modalOverlayEl = document.querySelector<HTMLElement>(".inline-modal");
  if (modalOverlayEl) {
    modalOverlayScrollTop = modalOverlayEl.scrollTop;
  }
  const pickerEl = document.querySelector<HTMLElement>(".group-member-picker");
  if (pickerEl) {
    groupMemberPickerScrollTop = pickerEl.scrollTop;
  }
  const modalCardEl = document.querySelector<HTMLElement>(".modal-card");
  if (modalCardEl) {
    modalCardScrollTop = modalCardEl.scrollTop;
  }
  const vpnPageEl = document.querySelector<HTMLElement>(".vpn-page");
  if (vpnPageEl) scrollOffsets["vpn-page"] = vpnPageEl.scrollTop;
}

function restoreScrollPosition(): void {
  if (!snapshot) return;
  suppressQuotaScrollHideUntil = Date.now() + 180;
  const listEl = document.querySelector<HTMLElement>(".account-list");
  if (listEl) {
    listEl.scrollTop =
      viewMode === "groups"
        ? lastGroupListScroll
        : (scrollOffsets[snapshot.selectedProviderId] ?? 0);
  }
  const mobileScrollEl = document.querySelector<HTMLElement>(".mobile-im-scroll");
  if (mobileScrollEl) {
    mobileScrollEl.scrollTop = scrollOffsets[`mobile:${mobileTab}`] ?? 0;
  }
  const desktopScrollEl = document.querySelector<HTMLElement>(".wx-list-scroll");
  if (desktopScrollEl) {
    desktopScrollEl.scrollTop = scrollOffsets[`desktop:${desktopTab}`] ?? 0;
  }
  const chatFilterBarEl = document.querySelector<HTMLElement>(".wx-chat-filter-bar");
  if (chatFilterBarEl) {
    chatFilterBarEl.scrollLeft = lastChatFilterBarScrollLeft;
  }
  restoreChatMessageScrollPositions();
  const vpnPageEl = document.querySelector<HTMLElement>(".vpn-page");
  if (vpnPageEl) vpnPageEl.scrollTop = scrollOffsets["vpn-page"] ?? 0;
  if (modal.kind !== "none") {
    const modalOverlayEl = document.querySelector<HTMLElement>(".inline-modal");
    if (modalOverlayEl) {
      modalOverlayEl.scrollTop = modalOverlayScrollTop;
    }
    const pickerEl = document.querySelector<HTMLElement>(".group-member-picker");
    if (pickerEl) {
      pickerEl.scrollTop = groupMemberPickerScrollTop;
    }
    const modalCardEl = document.querySelector<HTMLElement>(".modal-card");
    if (modalCardEl) {
      modalCardEl.scrollTop = modalCardScrollTop;
    }
  }
}

function rerenderPreservingScroll(): void {
  saveScrollPosition();
  render();
  restoreScrollPosition();
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return idx === 0 ? `${Math.round(val)} B` : `${val.toFixed(1)} ${units[idx]}`;
}

function formatProgressSummary(evt: UpdateProgressEvent): string {
  if (evt.stage === "verifying") return t("校验中");
  if (evt.stage === "installing") return t("正在替换");
  if (evt.stage === "ready") return t("完成");
  if (evt.stage === "needs_permission") return t("待授权");
  const pct = typeof evt.percent === "number" ? `${evt.percent}%` : "";
  const transferred = evt.total
    ? `${formatBytes(evt.downloaded)} / ${formatBytes(evt.total)}`
    : evt.downloaded > 0
      ? formatBytes(evt.downloaded)
      : "";
  if (pct && transferred) return `${pct} · ${transferred}`;
  return pct || transferred;
}

async function runCheckForUpdates(silent: boolean): Promise<void> {
  if (updateState.checking || updateState.installing) return;
  updateState.checking = true;
  if (!silent) {
    updateState.error = null;
    updateState.outcomeStatus = null;
    updateState.outcomeMessage = null;
    if (modal.kind === "update") {
      rerenderPreservingScroll();
    }
  }
  try {
    const res = await invoke<UpdateCheckResult>("check_for_updates");
    updateState.result = res;
    updateState.error = null;
    updateState.lastCheckedAt = Date.now();
    updateState.lastFailedAt = 0;
  } catch (err) {
    updateState.lastFailedAt = Date.now();
    if (!silent) {
      updateState.error = String(err);
    }
  } finally {
    updateState.checking = false;
    if (!silent || updateState.result?.hasUpdate || modal.kind === "update") {
      rerenderPreservingScroll();
    }
  }
}

async function maybeAutoCheckForUpdates(): Promise<void> {
  if (updateState.checking || updateState.installing) return;
  const now = Date.now();
  if (updateState.lastCheckedAt === 0) {
    if (updateState.lastFailedAt === 0 || now - updateState.lastFailedAt >= 2 * 60 * 1000) {
      await runCheckForUpdates(true);
    }
    return;
  }
  const interval = updateState.result?.hasUpdate ? 2 * 60 * 60 * 1000 : 30 * 60 * 1000;
  if (now - updateState.lastCheckedAt >= interval) {
    await runCheckForUpdates(true);
  }
}

async function runDownloadAndInstall(): Promise<void> {
  const res = updateState.result;
  if (!res?.downloadUrl || updateState.checking || updateState.installing) return;
  updateState.installing = true;
  updateState.error = null;
  updateState.outcomeStatus = null;
  updateState.outcomeMessage = null;
  lastRenderedUpdateStage = "downloading";
  updateState.progress = {
    stage: "downloading",
    downloaded: 0,
    total: res.size,
    percent: 0,
    message: t("正在准备下载..."),
  };
  rerenderPreservingScroll();
  try {
    const outcome = await invoke<InstallUpdateOutcome>("download_and_install_update", {
      request: {
        version: res.latestVersion,
        downloadUrl: res.downloadUrl,
        sha256: res.sha256,
        filename: res.filename,
      },
    });
    updateState.outcomeStatus = outcome.status;
    updateState.outcomeMessage = outcome.message;
  } catch (err) {
    updateState.error = String(err);
  } finally {
    updateState.installing = false;
    rerenderPreservingScroll();
  }
}

async function setModal(next: ModalMode): Promise<void> {
  if (modal.kind === "sync" && next.kind !== "sync" && modal.lanShareInfo) {
    void invoke("stop_lan_sync_share").catch(() => {});
  }
  const prevKind = modal.kind;
  const wasActive = prevKind !== "none";
  const isActive = next.kind !== "none";
  if (isActive) {
    hideQuotaHoverPopover();
  }
  if (prevKind === "cue-auth" && next.kind !== "cue-auth") {
    cueStageBusy = false;
    cueDirectSending = false;
  }
  if (next.kind !== prevKind) {
    if (prevKind === "settings" && modal.kind === "settings" && next.kind !== "settings") {
      const savedZoom = clampUiZoomPercent(snapshot?.settings?.uiZoomPercent);
      if (modal.uiZoomPercent !== savedZoom) {
        void applyFrontendUiZoom(savedZoom, false);
      }
    }
    shouldAnimateModal = isActive;
    modalOverlayScrollTop = 0;
    groupMemberPickerScrollTop = 0;
    modalCardScrollTop = 0;
  }
  modal = next;
  if (wasActive !== isActive) {
    try {
      snapshot = await invoke<ManagerSnapshot>("set_modal_active", {
        active: isActive,
      });
    } catch (err) {
      if (snapshot) {
        snapshot = { ...snapshot, notice: String(err) };
      }
    }
  }
  render();
  if (next.kind === "add" || next.kind === "rename") {
    const input = document.querySelector<HTMLInputElement>("#modal-alias-input");
    if (input) {
      input.focus();
      input.select();
    }
  } else if (next.kind === "group") {
    const input = document.querySelector<HTMLInputElement>("#modal-group-name-input");
    if (input) {
      input.focus();
      input.select();
    }
  } else if (next.kind === "group-knowledge") {
    document.querySelector<HTMLTextAreaElement>("#modal-group-context-input")?.focus();
  } else if (next.kind === "settings") {
    document.querySelector<HTMLInputElement>("#modal-shortcut-input")?.focus();
  } else if (next.kind === "remove" || next.kind === "delete-group") {
    document.querySelector<HTMLButtonElement>("#modal-confirm-btn")?.focus();
  }
}

let navSwitchGen = 0;

async function callCommand(
  cmd: string,
  args: Record<string, unknown> = {},
  optimisticTarget: AccountKey | null = null
): Promise<boolean> {
  const isNavCmd =
    cmd === "switch_account" || cmd === "select_group_chat" || cmd === "select_provider";
  const isGroupSendCmd = cmd === "send_group_message";
  if (isNavCmd) {
    const myGen = ++navSwitchGen;
    saveScrollPosition();
    if (optimisticTarget) {
      optimisticSwitching = optimisticTarget;
      if (snapshot) {
        snapshot = { ...snapshot, activeAccount: null };
      }
      render();
      restoreScrollPosition();
    }
    try {
      const nextSnap = await invoke<ManagerSnapshot>(cmd, args);
      if (myGen !== navSwitchGen) return true;
      snapshot = nextSnap;
      syncViewModeFromSnapshot(snapshot);
      return true;
    } catch (err) {
      if (myGen === navSwitchGen && snapshot) {
        snapshot = { ...snapshot, notice: String(err) };
      }
      return false;
    } finally {
      if (myGen === navSwitchGen) {
        optimisticSwitching = null;
        render();
        restoreScrollPosition();
      }
    }
  }
  if (isGroupSendCmd) {
    saveScrollPosition();
    const f = filterSleeping073(
      snapshot, String(args.groupId ?? ""), String(args.content ?? ""),
      (args.targetMembers as { providerId: string; uuid: string }[] | null) ?? null,
      { autoContent: args.autoContent === true },
    );
    if (f.blocked) {
      if (snapshot) snapshot = { ...snapshot, notice: t("Semua anggota grup sedang tidur, pengiriman dilewati") };
      render(); restoreScrollPosition();
      return false;
    }
    // autoChannels: buang kanal yang semua anggotanya tidur (backend bisa memilih akun tidur).
    let autoChannels = (args.autoChannels as string[] | null) ?? null;
    if (autoChannels?.length && snapshot) {
      const sleeping = new Set(loadPrefs073().sleeping);
      const group = snapshot.groupChats.find((g) => g.id === String(args.groupId ?? ""));
      autoChannels = autoChannels.filter((catId) =>
        (group?.members ?? []).some((m) =>
          !sleeping.has(`${m.providerId}:${m.uuid}`) &&
          !resolveMemberMeta(snapshot!, m).loggedOut &&
          resolveMemberCategory(snapshot!, m).id === catId));
      if (!autoChannels.length) autoChannels = null;
    }
    args = { ...args, content: f.content, targetMembers: f.targets, autoChannels, sleepingMemberIds: sleepingMemberIds073() };
    try {
      snapshot = await invoke<ManagerSnapshot>(cmd, args);
    mirrorAutoApprove073(snapshot);
      syncViewModeFromSnapshot(snapshot);
      return true;
    } catch (err) {
      if (snapshot) {
        snapshot = { ...snapshot, notice: String(err) };
      }
      return false;
    } finally {
      render();
      restoreScrollPosition();
    }
  }
  if (busy) return false;
  busy = true;
  saveScrollPosition();
  if (optimisticTarget) {
    optimisticSwitching = optimisticTarget;
    if (snapshot) {
      snapshot = { ...snapshot, activeAccount: null };
    }
    render();
    restoreScrollPosition();
  }
  try {
    snapshot = await invoke<ManagerSnapshot>(cmd, args);
    syncViewModeFromSnapshot(snapshot);
    return true;
  } catch (err) {
    if (
      (cmd === "add_account" && modal.kind === "add") ||
      (cmd === "rename_account" && modal.kind === "rename") ||
      (cmd === "clear_account_data" && modal.kind === "rename") ||
      (cmd === "import_account_cookies" && modal.kind === "rename") ||
      ((cmd === "create_group_chat" || cmd === "update_group_chat") && modal.kind === "group") ||
      ((cmd === "update_group_knowledge" || cmd === "reset_group_thread_binding") &&
        modal.kind === "group-knowledge") ||
      ((cmd === "upsert_external_agent" || cmd === "delete_external_agent") &&
        modal.kind === "external-agents") ||
      (cmd === "update_app_settings" && modal.kind === "settings")
    ) {
      modal.error = String(err);
    } else if (snapshot) {
      snapshot = { ...snapshot, notice: String(err) };
    }
    return false;
  } finally {
    optimisticSwitching = null;
    busy = false;
    render();
    restoreScrollPosition();
  }
}

function currentProvider(state: ManagerSnapshot): ProviderInfo {
  return (
    state.providers.find((p) => p.id === state.selectedProviderId) ??
    state.providers[0]
  );
}

function renderUpdateModal(): string {
  const res = updateState.result;
  const curVer = res ? res.currentVersion : "...";
  const hasUpdate = Boolean(res?.hasUpdate);
  const title = hasUpdate
    ? t("发现新版本 v{0}", escapeHtml(res!.latestVersion))
    : t("检查更新");

  const versionRow = res
    ? `
      <div class="update-version-row">
        <span class="update-version-pill">${tHtml("当前 v{0}", escapeHtml(curVer))}</span>
        ${
          hasUpdate
            ? `<span>→</span><span class="update-version-pill latest">${tHtml("最新 v{0}", escapeHtml(res.latestVersion))}</span>`
            : ""
        }
        ${res.size ? `<span class="update-size-label">${escapeHtml(formatBytes(res.size))}</span>` : ""}
      </div>
    `
    : `<div class="modal-desc">${tHtml("正在连接 GitHub Releases 检查版本信息...")}</div>`;

  let bodyHtml = "";
  if (updateState.checking && !res) {
    bodyHtml = `
      <div class="update-progress-wrap">
        <div class="update-progress-track"><div class="update-progress-fill indeterminate"></div></div>
      </div>
    `;
  } else if (res) {
    const noteText = localizeBackendText(res.releaseNotes.trim());
    if (hasUpdate) {
      bodyHtml += `<div class="update-notes">${escapeHtml(noteText || t("包含稳定性改进与问题修复。"))}</div>`;
      if (!res.downloadUrl) {
        bodyHtml += `<div class="modal-desc">${tHtml("当前发布尚未包含本平台自动安装包，请点击「发布页」手动下载。")}</div>`;
      }
    } else {
      bodyHtml += `<div class="modal-desc">${escapeHtml(noteText || t("当前已是最新版本。"))}</div>`;
    }
  }

  const prog = updateState.progress;
  const showProgress =
    prog &&
    prog.stage !== "error" &&
    (updateState.installing ||
      updateState.outcomeStatus === "restarting" ||
      prog.stage === "ready");
  if (showProgress) {
    lastRenderedUpdateStage = prog.stage;
    const isIndeterminate = prog.percent === null;
    const widthStyle = isIndeterminate ? "" : `style="width:${Math.max(0, Math.min(100, prog.percent!))}%"`;
    bodyHtml += `
      <div class="update-progress-wrap">
        <div class="update-progress-meta">
          <span id="update-progress-text">${escapeHtml(localizeBackendText(prog.message))}</span>
          <span id="update-progress-pct" class="update-progress-pct">${escapeHtml(formatProgressSummary(prog))}</span>
        </div>
        <div class="update-progress-track">
          <div id="update-progress-bar" class="update-progress-fill ${isIndeterminate ? "indeterminate" : ""}" ${widthStyle}></div>
        </div>
      </div>
    `;
  }

  if (updateState.outcomeMessage) {
    bodyHtml += `<div class="update-outcome-box">${escapeHtml(localizeBackendText(updateState.outcomeMessage))}</div>`;
  }
  if (updateState.error) {
    bodyHtml += `<div class="update-error-box">${escapeHtml(localizeBackendText(updateState.error))}</div>`;
  }

  const canInstall = hasUpdate && Boolean(res?.downloadUrl);
  const disablePrimary =
    updateState.checking ||
    updateState.installing ||
    updateState.outcomeStatus === "restarting";
  const primaryBtn = canInstall
    ? `<button id="update-install-btn" class="btn primary" type="button" ${disablePrimary ? "disabled" : ""}>${
        updateState.installing
          ? t("更新中...")
          : updateState.outcomeStatus === "needs_permission"
            ? t("已授权，继续安装")
            : snapshot?.platform === "ios"
              ? t("前往下载 IPA")
              : t("立即下载并更新")
      }</button>`
    : `<button id="update-recheck-btn" class="btn primary" type="button" ${disablePrimary ? "disabled" : ""}>${
        updateState.checking ? t("检查中...") : t("重新检查")
      }</button>`;

  const pageBtn = res?.releasePageUrl
    ? `<button id="update-open-page-btn" class="btn" type="button">${tHtml("发布页")}</button>`
    : "";

  return `
    <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
      <div class="modal-card">
        <div class="modal-title">${title}</div>
        ${panelHelpHtml("update")}
        ${versionRow}
        ${bodyHtml}
        <div class="modal-footer">
          <button id="modal-cancel-btn" class="btn" type="button" ${updateState.installing ? "disabled" : ""}>${tHtml("关闭")}</button>
          ${pageBtn}
          ${primaryBtn}
        </div>
      </div>
    </div>
  `;
}

function supportsAccountProxy(platform: ManagerSnapshot["platform"]): boolean {
  return (
    platform === "macos" ||
    platform === "windows" ||
    platform === "ios" ||
    platform === "android"
  );
}

function formatGroupPickerHint(
  eligibleCount: number,
  ineligibleCount: number,
  selectedCount: number,
  hasPickerContent: boolean
): string {
  if (eligibleCount === 0 && !hasPickerContent) {
    return t("暂无可用成员，请先登录网页账号或添加 API / CLI 成员。");
  }
  if (ineligibleCount > 0) {
    return t("已自动过滤 {0} 个未登录或登录失效网页账号（已选 {1}/30）。", ineligibleCount, selectedCount);
  }
  return t("支持网页账号与 API / CLI 混合协同（已选 {0}/30）。", selectedCount);
}


// ---- 0.6.4: halaman VPN mandiri (dipisah dari Pengaturan) ----
interface VpnPanelState {
  vpnEnabled: boolean; vpnMode: string; vpnPoolId: string; vpnNodeId: string;
  vpnManualUrl: string; vpnAutoConnect: boolean; vpnKillSwitch: boolean;
  vpnBusy?: boolean; vpnMessage?: string; error?: string;
  wgStatus?: WireGuardStatus | null; wgConfigDraft?: string; wgNameDraft?: string;
  vvDraft?: string; vvMessage?: string; vvBusy?: boolean;
  wgBusy?: boolean; wgMessage?: string; wgAutoConnect?: boolean;
}
let vpnPanelState: VpnPanelState | null = null;
let vpnPanelResyncAt = 0;
function ensureVpnPanelState(state: ManagerSnapshot): VpnPanelState {
  if (!vpnPanelState) {
    vpnPanelState = {
      vpnEnabled: Boolean(state.settings.globalVpn?.enabled),
      vpnMode: state.settings.globalVpn?.mode === "override" ? "override" : "default",
      vpnPoolId: state.settings.globalVpn?.poolId ?? "",
      vpnNodeId: state.settings.globalVpn?.nodeId ?? "",
      vpnManualUrl: state.settings.globalVpn?.manualUrl ?? "",
      vpnAutoConnect: state.settings.globalVpn?.autoConnect ?? true,
      vpnKillSwitch: Boolean(state.settings.globalVpn?.killSwitch),
      wgAutoConnect: wgAutoConnectEnabled(),
    };
    void wireGuardAction("status").then((st) => { if (vpnPanelState) { vpnPanelState.wgStatus = st; render(); } }).catch(() => {});
  } else if (!vpnPanelState.wgBusy && !vpnPanelState.vpnBusy
      && Date.now() - vpnPanelResyncAt > 5000) {
    // Panel VPN resync berkala: status WG tidak basi selamanya.
    vpnPanelResyncAt = Date.now();
    void wireGuardAction("status").then((st) => {
      if (!vpnPanelState) return;
      const prev = vpnPanelState.wgStatus;
      vpnPanelState.wgStatus = st;
      if (!prev || prev.state !== st.state || prev.endpoint !== st.endpoint
          || prev.hasConfig !== st.hasConfig || prev.name !== st.name) render();
    }).catch(() => {});
    void refreshThirdPartyVpn().catch(() => {});
  }
  return vpnPanelState;
}
function openVpnPage(tab?: "wg" | "proxy" | "status"): void {
  if (tab) { vpnSettingsTab = tab; try { localStorage.setItem("maam_vpn_tab_v1", tab); } catch {} }
  modal = { kind: "none" };
  if (snapshot && isMobilePlatform(snapshot.platform)) mobileTab = "vpn"; else desktopTab = "vpn";
  if (snapshot) ensureVpnPanelState(snapshot);
  render();
}
function renderVpnPanel(state: ManagerSnapshot, vp: VpnPanelState): string {
  const supportsProxy = supportsAccountProxy(state.platform);
  return `
          <div class="setting-field vpn-settings vpn-tabs-field">
            <div class="setting-field-head"><span class="modal-desc">${tHtml("VPN 设置")}</span></div>
            <div class="vpn-tabs" role="tablist">
              <button class="vpn-tab ${vpnSettingsTab === "wg" ? "active" : ""}" data-vpn-tab="wg" type="button" role="tab">WireGuard</button>
              <button class="vpn-tab ${vpnSettingsTab === "proxy" ? "active" : ""}" data-vpn-tab="proxy" type="button" role="tab">${tHtml("代理路由")}</button>
              <button class="vpn-tab ${vpnSettingsTab === "status" ? "active" : ""}" data-vpn-tab="status" type="button" role="tab">${tHtml("状态与测试")}</button>
            </div>
            <div class="modal-hint">${tHtml("Android 只能同时运行一个 VPN：WireGuard 与外部 VPN 应用互斥；应用内代理路由可与 WireGuard 并存，但流量先走隧道。快速切换模式请用上方标签。")}</div>
            <label class="setting-row" for="vpn-warn-disconnected-checkbox"><span class="setting-label">${tHtml("打开应用时若 VPN 未连接则提醒")}</span>
              <input id="vpn-warn-disconnected-checkbox" class="setting-checkbox" type="checkbox" ${vpnWarnDisconnectedEnabled() ? "checked" : ""} /></label>
            <label class="setting-row" for="vpn-close-on-disconnect-checkbox"><span class="setting-label">${tHtml("VPN 断开时关闭应用")}</span>
              <input id="vpn-close-on-disconnect-checkbox" class="setting-checkbox" type="checkbox" ${vpnCloseOnDisconnectEnabled() ? "checked" : ""} /></label>
            <div class="modal-hint error-hint">${tHtml("警告：开启后若 VPN 突然断开（非手动断开），应用会在 10 秒倒计时后自动关闭；倒计时内可取消或重新连接。")}</div>
            ${(() => {
              const tp = tpVpnStatus;
              const tpLabel = !tp ? t("检测中…") : !tp.supported ? t("此平台不支持")
                : tp.thirdPartyActive ? t("第三方 VPN 已连接")
                : tp.ownWireGuardRunning ? t("内置 WireGuard 已连接")
                : t("未检测到 VPN");
              const last = tpVpnLastState();
              return `<div class="vpn-status-card" style="margin-top:10px">
                <div class="setting-field-head">
                  <strong>${tHtml("第三方 VPN")}</strong>
                  <span class="shortcut-status-pill ${tp?.vpnActive ? "ok" : tp && tp.supported ? "err" : ""}">${escapeHtml(tpLabel)}</span>
                </div>
                <div class="modal-hint">${tHtml("检测 Ninja VPN 等外部 VPN 应用是否已连接。Android 只能告诉我们「有 VPN 在运行」，无法知道是哪一款应用；内置 WireGuard 也算 VPN，会单独标注。VPN 连接后会自动检测出口 IP，确认流量真的走了隧道。")}</div>
                ${tpVpnError ? `<div class="modal-hint">⚠️ ${tHtml("检测出错：{0}", escapeHtml(tpVpnError))}</div>` : ""}
                ${last ? `<div class="modal-hint">${tHtml("上次状态：{0} · {1}", last.active ? (last.thirdParty ? t("第三方 VPN 已连接") : t("内置 WireGuard 已连接")) : t("未检测到 VPN"), escapeHtml(new Date(last.at).toLocaleString()))}</div>` : ""}
                ${(() => {
                  const egress = loadLastVpnEgress(); const lockedZ = loadLockedZone();
                  const zState = lockedZ ? compareZone(lockedZ, tp?.vpnActive ? freshIpCheck() : null) : "unknown";
                  const fmtZ = (z: { ip: string; country: string; city: string; timezone: string; isp: string; recordedAtMs: number }) =>
                    `${z.ip} · ${[z.country, z.city].filter(Boolean).join(" / ") || "-"} · ${z.timezone || "-"}${z.timezone ? ` (${gmtOffsetLabel(z.timezone)})` : ""} · ${z.isp || "-"} · ${new Date(z.recordedAtMs).toLocaleString()}`;
                  return `<div class="modal-hint"><strong>${tHtml("VPN 区域锁定（一致性/隐私）")}</strong><br/>${tHtml("上次 VPN 出口")}：${egress ? escapeHtml(fmtZ(egress)) : tHtml("暂无数据，先连接 VPN 并检测 IP")}${lockedZ ? `<br/>${tHtml("已锁定区域")}：${escapeHtml(fmtZ(lockedZ))} · ${zState === "match" ? tHtml("一致") : zState === "mismatch" ? tHtml("不一致") : tHtml("待检测")}` : ""}</div>
                  <label class="setting-row" for="vpn-zone-lock-checkbox"><span class="setting-label">${tHtml("锁定区域：VPN 出口国家/时区不一致时锁定应用")}</span>
                    <input id="vpn-zone-lock-checkbox" class="setting-checkbox" type="checkbox" ${zoneLockEnabled() ? "checked" : ""} ${lockedZ ? "" : "disabled"} /></label>
                  <div class="pin-settings-actions">
                    <button id="vpn-zone-lock-current-btn" class="btn mini-test-btn" type="button" ${lastIpCheck && tp?.vpnActive ? "" : "disabled"}>${lockedZ ? tHtml("将锁定区域更新为当前出口") : tHtml("锁定当前 VPN 区域")}</button>
                    ${lockedZ ? `<button id="vpn-zone-unlock-btn" class="btn mini-test-btn" type="button">${tHtml("解除区域锁定")}</button>` : ""}
                  </div>`;
                })()}
                <label class="setting-row" for="tp-vpn-required-checkbox"><span class="setting-label">${tHtml("必须使用第三方 VPN（未连接时锁定应用）")}</span>
                  <input id="tp-vpn-required-checkbox" class="setting-checkbox" type="checkbox" ${tpVpnRequiredEnabled() ? "checked" : ""} ${tp && !tp.supported ? "disabled" : ""} /></label>
                <div class="modal-hint error-hint">${tHtml("开启后：打开应用时若没有 VPN 连接，内容会被锁定，直到 VPN 连上；VPN 中途断开会弹出警告（若同时开启「VPN 断开时关闭应用」，还会倒计时关闭）。")}</div>
                <div class="pin-settings-actions">
                  <button id="tp-vpn-settings-btn" class="btn mini-test-btn" type="button">${tHtml("打开 Android VPN 设置")}</button>
                  <button id="tp-vpn-recheck-btn" class="btn mini-test-btn" type="button">${tHtml("重新检测")}</button>
                </div>
              </div>`;
            })()}
            ${vpnSettingsTab === "status" ? (() => {
              const wg = vp.wgStatus; const vs = state.vpnStatus;
              const wgLabel = !wg ? t("检测中…") : !wg.supported ? t("此平台不支持") : wg.state === "connected" ? t("已连接") : wg.state === "connecting" ? t("连接中…") : wg.state === "failed" ? t("连接失败") : t("未开启");
              const pxLabel = vs?.state === "connected" ? t("已连接") : vs?.state === "connecting" ? t("连接中…") : vs?.state === "blocked" ? t("已阻断（Kill-switch）") : vs?.state === "failed" ? t("连接失败") : t("未开启");
              return `<div class="vpn-status-grid">
                <div class="vpn-status-card"><strong>WireGuard</strong><span class="shortcut-status-pill ${wg?.state === "connected" ? "ok" : wg?.state === "failed" ? "err" : ""}">${escapeHtml(wgLabel)}</span>
                  <div class="modal-hint">${wg?.hasConfig ? escapeHtml((wg.name || "WireGuard") + (wg.endpoint ? " · " + wg.endpoint : "")) : tHtml("暂无数据，先测试连接")}</div></div>
                <div class="vpn-status-card"><strong>${tHtml("代理路由")}</strong><span class="shortcut-status-pill ${vs?.state === "connected" ? "ok" : vs?.state === "failed" || vs?.state === "blocked" ? "err" : ""}">${escapeHtml(pxLabel)}</span>
                  <div class="modal-hint">${tHtml("出口 IP / 路由")}：${escapeHtml(vs?.label || vs?.message || t("暂无数据，先测试连接"))}</div></div>
              </div>
              <div class="modal-hint">${tHtml("自动连接：WireGuard {0} · 代理 {1}", vp.wgAutoConnect !== false ? t("开") : t("关"), vp.vpnAutoConnect ? t("开") : t("关"))}</div>
              <div class="modal-hint">${tHtml("Kill-switch：代理 {0}；WireGuard 请用系统 Always-on VPN", vp.vpnKillSwitch ? t("开") : t("关"))}</div>
              <div class="pin-settings-actions">
                <button id="vpn-status-refresh-btn" class="btn mini-test-btn" type="button">${tHtml("刷新状态")}</button>
                <button id="vpn-status-test-btn" class="btn mini-test-btn" type="button" ${!state.settings.globalVpn?.enabled ? "disabled" : ""}>${tHtml("测试连接")}</button>
              </div>
              <div class="vpn-status-card" style="margin-top:10px">
                <strong>${tHtml("完整 IP 检测")}</strong>
                ${lastIpCheck ? `<div class="modal-hint">${escapeHtml(lastIpCheck.ip)} · ${escapeHtml(lastIpCheck.version)}<br/>${tHtml("国家 / 城市")}：${escapeHtml([lastIpCheck.country, lastIpCheck.region, lastIpCheck.city].filter(Boolean).join(" / ") || "-")}<br/>${tHtml("时区")}：${escapeHtml(lastIpCheck.timezone || "-")}${lastIpCheck.timezone ? ` (${escapeHtml(gmtOffsetLabel(lastIpCheck.timezone))})` : ""}<br/>${tHtml("运营商 / 组织")}：${escapeHtml([lastIpCheck.isp, lastIpCheck.org, lastIpCheck.asn].filter(Boolean).join(" · ") || "-")}<br/>${lastIpCheck.isVpnOrProxy === null ? "" : lastIpCheck.isVpnOrProxy ? tHtml("疑似 VPN/代理") : tHtml("未检出 VPN/代理")} · ${escapeHtml(lastIpCheck.source)} · ${escapeHtml(new Date(lastIpCheck.checkedAtMs).toLocaleString())}</div>` : ""}
                ${ipCheckError ? `<div class="modal-hint error-hint">${escapeHtml(ipCheckError)}</div>` : ""}
                <div class="pin-settings-actions">
                  <button id="ip-check-btn" class="btn mini-test-btn" type="button" ${ipCheckBusy ? "disabled" : ""}>${ipCheckBusy ? tHtml("检测中…") : tHtml("检测我的 IP")}</button>
                  ${lastIpCheck ? `<button id="ip-copy-btn" class="btn mini-test-btn" type="button">${tHtml("复制结果")}</button>` : ""}
                </div>
                <label class="setting-row" for="ip-autocheck-checkbox"><span class="setting-label">${tHtml("VPN 连接后自动检测 IP")}</span>
                  <input id="ip-autocheck-checkbox" class="setting-checkbox" type="checkbox" ${(() => { try { return localStorage.getItem("maam_ip_autocheck") !== "0"; } catch { return true; } })() ? "checked" : ""} /></label>
                <div class="modal-hint">${tHtml("隐私说明：检测会向 ipwho.is（失败时 ipapi.co）发送一次 HTTPS 请求，对方能看到你的出口 IP；结果只保存在本机。显示的是设备/WireGuard 出口，不代表每个账号的代理出口。")}</div>
                ${loadIpHistory().length > 1 ? `<div class="modal-hint"><strong>${tHtml("检测历史")}</strong><br/>${loadIpHistory().slice(1, 6).map((h) => `${escapeHtml(new Date(h.checkedAtMs).toLocaleString())} · ${escapeHtml(h.ip)} · ${escapeHtml(h.country)} ${escapeHtml(h.city)}`).join("<br/>")}</div>` : ""}
              </div>`;
            })() : ""}
          </div>
          ${vpnSettingsTab === "wg" ? (() => {
            const wg = vp.wgStatus;
            const wgState = wg?.state ?? "off";
            const wgLabel = !wg ? t("检测中…") : !wg.supported ? t("此平台不支持") : wgState === "connected" ? t("已连接") : wgState === "connecting" ? t("连接中…") : wgState === "failed" ? t("连接失败") : t("未开启");
            return `
          <div class="setting-field vpn-settings">
            <div class="setting-field-head">
              <span class="modal-desc">${tHtml("WireGuard 内置 VPN（推荐）")}</span>
              <span class="shortcut-status-pill ${wgState === "connected" ? "ok" : wgState === "failed" ? "err" : ""}">${escapeHtml(wgLabel)}${wg?.hasConfig && wg.endpoint ? ` · ${escapeHtml(wg.endpoint)}` : ""}</span>
            </div>
            <div class="modal-hint">${tHtml("WireGuard 说明")}</div>
            ${wg?.hasConfig ? `<div class="modal-hint">${tHtml("已导入配置：{0}", escapeHtml(wg.name || "WireGuard"))}</div>` : ""}
            ${wg?.error ? `<div class="modal-hint error-hint">${escapeHtml(wg.error)}</div>` : ""}
            ${vp.wgMessage ? `<div class="modal-hint" role="status">${escapeHtml(vp.wgMessage)}</div>` : ""}
            <label class="modal-desc" for="wg-name-input">${tHtml("配置名称")}</label>
            <input id="wg-name-input" class="modal-input" placeholder="Proton Free" value="${escapeHtml(vp.wgNameDraft ?? "")}" autocomplete="off" spellcheck="false" ${vp.wgBusy ? "disabled" : ""} />
            <label class="modal-desc" for="wg-config-input">${tHtml("粘贴 WireGuard 配置 (.conf)")}</label>
            <textarea id="wg-config-input" class="modal-input" rows="5" placeholder="[Interface]&#10;PrivateKey = ...&#10;[Peer]&#10;Endpoint = ..." autocomplete="off" spellcheck="false" ${vp.wgBusy ? "disabled" : ""}>${escapeHtml(vp.wgConfigDraft ?? "")}</textarea>
            <label class="modal-desc" for="wg-file-input">${tHtml("或选择 .conf 文件")}</label>
            <input id="wg-file-input" class="modal-input" type="file" accept=".conf,text/plain" ${vp.wgBusy ? "disabled" : ""} />
            <label class="setting-row" for="wg-autoconnect-checkbox">
              <span class="setting-label">${tHtml("应用打开时自动连接")}</span>
              <input id="wg-autoconnect-checkbox" class="setting-checkbox" type="checkbox" ${vp.wgAutoConnect !== false ? "checked" : ""} ${vp.wgBusy ? "disabled" : ""} />
            </label>
            <div class="modal-hint">${tHtml("WireGuard Kill-switch 说明")}</div>
            <div class="pin-settings-actions">
              <button id="wg-import-btn" class="btn mini-test-btn" type="button" ${vp.wgBusy ? "disabled" : ""}>${tHtml("导入配置")}</button>
              <button id="wg-connect-btn" class="btn mini-test-btn" type="button" ${vp.wgBusy || !wg?.hasConfig || wgState === "connected" ? "disabled" : ""}>${tHtml("连接")}</button>
              <button id="wg-disconnect-btn" class="btn mini-test-btn" type="button" ${vp.wgBusy || wgState !== "connected" ? "disabled" : ""}>${tHtml("断开")}</button>
              <button id="wg-delete-btn" class="btn mini-test-btn" type="button" ${vp.wgBusy || !wg?.hasConfig ? "disabled" : ""}>${tHtml("删除配置")}</button>
            </div>
          </div>`;
          })() : ""}
          ${supportsProxy && vpnSettingsTab === "proxy" ? (() => {
            const vpnStatus = state.vpnStatus;
            const vpnState = vpnStatus?.state ?? "off";
            const vpnStateLabel = vpnState === "connected" ? t("已连接") : vpnState === "connecting" ? t("连接中…") : vpnState === "blocked" ? t("已阻断（Kill-switch）") : vpnState === "failed" ? t("连接失败") : t("未开启");
            const vpnPool = (state.proxyPools ?? []).find((pl) => pl.id === vp.vpnPoolId);
            const vpnNodes = (vpnPool?.subscriptionNodes ?? []).filter((n) => n.enabled);
            return `
          <div class="setting-field vpn-settings">
            <div class="setting-field-head">
              <span class="modal-desc">${tHtml("内置 VPN（应用内全局代理路由）")}</span>
              <span class="shortcut-status-pill ${vpnState === "connected" ? "ok" : vpnState === "failed" || vpnState === "blocked" ? "err" : ""}">${escapeHtml(vpnStateLabel)}${vpnStatus?.label ? ` · ${escapeHtml(vpnStatus.label)}` : ""}</span>
            </div>
            <div class="modal-hint">${tHtml("内置 VPN 说明")}</div>
            ${vpnStatus?.message ? `<div class="modal-hint ${vpnState === "failed" || vpnState === "blocked" ? "error-hint" : ""}">${escapeHtml(localizeBackendText(vpnStatus.message))}</div>` : ""}
            <label class="setting-row" for="modal-vpn-enabled-checkbox">
              <span class="setting-label">${tHtml("开启内置 VPN")}</span>
              <input id="modal-vpn-enabled-checkbox" class="setting-checkbox" type="checkbox" ${vp.vpnEnabled ? "checked" : ""} ${vp.vpnBusy ? "disabled" : ""} />
            </label>
            <label class="setting-row" for="modal-vpn-mode-select">
              <span class="setting-label">${tHtml("路由范围")}</span>
              <select id="modal-vpn-mode-select" class="modal-input setting-select" ${vp.vpnBusy ? "disabled" : ""}>
                <option value="default" ${vp.vpnMode !== "override" ? "selected" : ""}>${tHtml("仅无自有代理的账号（默认）")}</option>
                <option value="override" ${vp.vpnMode === "override" ? "selected" : ""}>${tHtml("全部账号（覆盖自有代理）")}</option>
              </select>
            </label>
            <label class="modal-desc" for="modal-vpn-pool-select">${tHtml("选择代理池（留空则用手动地址）")}</label>
            <select id="modal-vpn-pool-select" class="modal-input" ${vp.vpnBusy ? "disabled" : ""}>
              <option value="" ${!vp.vpnPoolId ? "selected" : ""}>—</option>
              ${(state.proxyPools ?? []).map((pl) => `<option value="${escapeHtml(pl.id)}" ${vp.vpnPoolId === pl.id ? "selected" : ""}>${tHtml("代理池 · {0}", escapeHtml(pl.name))}</option>`).join("")}
            </select>
            ${vpnPool && vpnNodes.length ? `
            <select id="modal-vpn-node-select" class="modal-input" ${vp.vpnBusy ? "disabled" : ""}>
              <option value="" ${!vp.vpnNodeId ? "selected" : ""}>${tHtml("自动选择节点")}</option>
              ${vpnNodes.map((n) => `<option value="${escapeHtml(n.id)}" ${vp.vpnNodeId === n.id ? "selected" : ""}>${escapeHtml(n.name)}</option>`).join("")}
            </select>` : ""}
            ${!vp.vpnPoolId ? `
            <label class="modal-desc" for="modal-vpn-manual-input">${tHtml("手动代理地址（HTTP / SOCKS5）")}</label>
            <input id="modal-vpn-manual-input" class="modal-input" placeholder="socks5://user:pass@host:1080" value="${escapeHtml(vp.vpnManualUrl)}" autocomplete="off" spellcheck="false" ${vp.vpnBusy ? "disabled" : ""} />` : ""}
            <label class="setting-row" for="modal-vpn-autoconnect-checkbox">
              <span class="setting-label">${tHtml("应用打开时自动连接")}</span>
              <input id="modal-vpn-autoconnect-checkbox" class="setting-checkbox" type="checkbox" ${vp.vpnAutoConnect ? "checked" : ""} ${vp.vpnBusy ? "disabled" : ""} />
            </label>
            <label class="setting-row" for="modal-vpn-killswitch-checkbox">
              <span class="setting-label">${tHtml("无 VPN 时阻断（Kill-switch）")}</span>
              <input id="modal-vpn-killswitch-checkbox" class="setting-checkbox" type="checkbox" ${vp.vpnKillSwitch ? "checked" : ""} ${vp.vpnBusy ? "disabled" : ""} />
            </label>
            <div class="modal-hint">${tHtml("Kill-switch 说明")}</div>
            ${vp.vpnMessage ? `<div class="modal-hint" role="status">${escapeHtml(vp.vpnMessage)}</div>` : ""}
            <div class="pin-settings-actions">
              <button id="vpn-save-btn" class="btn mini-test-btn" type="button" ${vp.vpnBusy ? "disabled" : ""}>${vp.vpnBusy ? t("连接中…") : tHtml("保存并连接")}</button>
              <button id="vpn-test-btn" class="btn mini-test-btn" type="button" ${vp.vpnBusy || !state.settings.globalVpn?.enabled ? "disabled" : ""}>${tHtml("测试连接")}</button>
            </div>
          </div>
          <div class="setting-field vpn-settings">
            <div class="setting-field-head"><span class="modal-desc">${tHtml("Impor VMess / VLESS (sekali tempel)")}</span></div>
            <div class="modal-hint">${tHtml("Tempel link vmess:// atau vless:// dari penyedia (boleh banyak, satu per baris). Profil tersimpan di perangkat; tombol wajib-lewat membuat semua akun lewat jalur itu (sing-box) + kill-switch, lalu cek IP keluar. Link mengandung UUID = kredensial, jangan dibagikan. Transport xhttp ditolak karena sing-box bawaan tidak mendukungnya.")}</div>
            <textarea id="vv-link-input" class="modal-input" rows="3" placeholder="vless://uuid@server:443?security=reality&pbk=...&type=tcp#Nama" autocomplete="off" spellcheck="false" ${vp.vvBusy ? "disabled" : ""}>${escapeHtml(vp.vvDraft ?? "")}</textarea>
            ${vp.vvMessage ? `<div class="modal-hint" role="status" style="white-space:pre-line">${escapeHtml(vp.vvMessage)}</div>` : ""}
            <div class="pin-settings-actions">
              <button id="vv-import-btn" class="btn mini-test-btn" type="button" ${vp.vvBusy ? "disabled" : ""}>${vp.vvBusy ? tHtml("Mengimpor…") : tHtml("Impor & simpan profil")}</button>
            </div>
            ${loadVmessProfiles().map((pr) => `<div class="modal-hint" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span style="flex:1;min-width:160px"><strong>${escapeHtml(pr.name)}</strong><br/>${escapeHtml(pr.protocol.toUpperCase())} · ${escapeHtml(pr.server)}:${pr.port} · ${escapeHtml(pr.transport)} · ${escapeHtml(pr.security)}${pr.poolId ? "" : " · " + tHtml("belum terhubung ke pool")}</span>
              <button class="btn mini-test-btn" type="button" data-vv-apply="${escapeHtml(pr.id)}" ${vp.vvBusy ? "disabled" : ""}>${tHtml(pr.poolId ? "Wajib lewat jalur ini" : "Hubungkan ulang")}</button>
              <button class="btn mini-test-btn" type="button" data-vv-delete="${escapeHtml(pr.id)}" ${vp.vvBusy ? "disabled" : ""}>${tHtml("删除")}</button>
            </div>`).join("")}
          </div>`;
          })() : ""}
  `;
}
function renderVpnPage(state: ManagerSnapshot): string {
  const vp = ensureVpnPanelState(state);
  const connected = vp.wgStatus?.state === "connected" || state.vpnStatus?.state === "connected";
  const profiles = loadVmessProfiles();
  const wg = vp.wgStatus;
  return `<div class="vpn-page">
    <header class="vpn-page-header"><span class="vpn-hero-icon">${ICON_SHIELD}</span><div class="vpn-hero-main"><h1>VPN &amp; IP</h1><p>${tHtml("Ganti IP sekali klik · cek IP · leak test")}</p>
      <div class="me-status-chips"><span class="sq-chip ${connected || tpVpnStatus?.vpnActive ? "ok" : "off"}"><i></i>${connected || tpVpnStatus?.vpnActive ? tHtml("已连接") : tHtml("未开启")}</span>${(() => { const f = freshIpCheck(); return f ? `<span class="sq-chip">${escapeHtml(f.ip)} · ${escapeHtml(f.country)} ${escapeHtml(f.city)}</span>` : `<span class="sq-chip">${tHtml("IP belum dicek")}</span>`; })()}</div></div></header>
    ${panelHelpHtml("vpn")}
    <div class="setting-field vpn-settings">
      <div class="setting-field-head"><span class="modal-desc">${tHtml("Ganti IP Sekali Klik")}</span></div>
      <div class="modal-hint">${tHtml("Ketuk profil = hubungkan + wajib lewat jalur itu + cek IP keluar. Profil tersimpan di perangkat.")}</div>
      ${profiles.map((pr) => `<div class="vpn-profile-row"><span class="vpn-profile-main"><strong>${escapeHtml(pr.name)}</strong><br/>${escapeHtml(pr.protocol.toUpperCase())} · ${escapeHtml(pr.server)}:${pr.port} · ${escapeHtml(pr.transport)}/${escapeHtml(pr.security)}</span>
        <button class="btn primary" type="button" data-vv-apply="${escapeHtml(pr.id)}" ${vp.vvBusy ? "disabled" : ""}>${tHtml(pr.poolId ? "Pakai IP ini" : "Hubungkan ulang")}</button>
      </div>`).join("")}
      ${wg?.hasConfig ? `<div class="vpn-profile-row"><span class="vpn-profile-main"><strong>${escapeHtml(wg.name || "WireGuard")}</strong><br/>WireGuard${wg.endpoint ? " · " + escapeHtml(wg.endpoint) : ""} · ${escapeHtml(wg.state)}</span>
        <button id="wg-oneclick-btn" class="btn primary" type="button" ${vp.wgBusy || wg.state === "connected" ? "disabled" : ""}>${tHtml("Pakai IP ini")}</button>
      </div>` : ""}
      ${!profiles.length && !wg?.hasConfig ? `<div class="modal-hint">${tHtml("Belum ada profil. Impor link VMess/VLESS di tab Proxy Routing atau konfigurasi WireGuard di tab WireGuard.")}</div><div class="pin-settings-actions"><button class="btn primary" type="button" data-vpn-tab="proxy">${tHtml("Impor VMess/VLESS")}</button><button class="btn" type="button" data-vpn-tab="wg">WireGuard</button></div>` : ""}
      ${vp.vvMessage ? `<div class="modal-hint" role="status" style="white-space:pre-line">${escapeHtml(vp.vvMessage)}</div>` : ""}
    </div>
    <div class="setting-field vpn-settings">
      <div class="setting-field-head"><span class="modal-desc">${tHtml("Leak test — IP / timezone / bahasa")}</span></div>
      ${leakTest078(freshIpCheck(), state.accounts.find((a) => state.activeAccount && accKey078(a) === accKey078(state.activeAccount))?.timezone).map((r) => `<div class="modal-hint">${r.ok === true ? "✅" : r.ok === false ? "⚠️" : "•"} <strong>${escapeHtml(r.label)}</strong>: ${escapeHtml(r.value)}${r.note ? " · " + escapeHtml(r.note) : ""}</div>`).join("")}
      <label class="setting-row" for="tz-auto-checkbox"><span class="setting-label">${tHtml("Timezone otomatis mengikuti IP keluar")}</span>
        <input id="tz-auto-checkbox" class="setting-checkbox" type="checkbox" ${tzAutoEnabled() ? "checked" : ""} /></label>
      <div class="modal-hint">${tHtml("WebView akun memakai timezone negara VPN/IP keluar (mis. VPN Singapura = Asia/Singapore), bukan timezone HP. Berlaku sesudah cek IP; akun dengan timezone manual tidak ditimpa. Buka ulang akun agar berlaku.")}</div>
      <div class="pin-settings-actions"><button id="hub-leak-btn" class="btn mini-test-btn" type="button" ${ipCheckBusy ? "disabled" : ""}>${tHtml("Jalankan leak test (cek IP)")}</button></div>
    </div>
    ${renderVpnPanel(state, vp)}
  </div>`;
}

function renderModal(state: ManagerSnapshot, provider: ProviderInfo): string {
  const platform = state.platform;
  if (modal.kind === "none") return "";
  if (modal.kind === "update") {
    return renderUpdateModal();
  }
  if (modal.kind === "about") {
    const version = updateState.result?.currentVersion || APP_VERSION;
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true" aria-label="${tHtml("关于")}">
        <div class="modal-card about-modal-card">
          ${renderAppLogoSvg("about-logo")}
          <div class="about-app-name">Switch Quickly</div>
          <div class="about-watermark">by Fery Ananda</div>
          <div class="about-version">${tHtml("版本 {0}", escapeHtml(version))}</div>
          <div class="about-tagline">${tHtml("多账号 AI 快速切换与群聊协同")}</div>
          <div class="about-stats">${tHtml("{0} 个账号 · {1} 个群聊 · {2} 个 API/CLI", state.accounts.length, state.groupChats.length, (state.externalAgents ?? []).length)}</div>
          ${panelHelpHtml("about")}
          <div class="modal-footer">
            <button id="about-check-update-btn" class="btn" type="button">${tHtml("检查更新")}</button>
            <button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
    if (modal.kind === "download-settings") {
    const dl = downloadFolderPrefs073();
    const radio = (value: string, label: string) => `<label class="setting-row"><span class="setting-label">${tHtml(label)}</span><input class="setting-checkbox" type="radio" name="download-folder-mode" value="${value}" ${dl.mode === value ? "checked" : ""} /></label>`;
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true" aria-label="${tHtml("Pengaturan Download")}">
        <div class="modal-card">
          <div class="modal-title">${tHtml("Pengaturan Download")}</div>
          ${panelHelpHtml("download")}
          <div class="modal-desc">${tHtml("Tempat folder download")}</div>
          ${radio("gallery", "Galeri (Pictures/Movies)")}
          ${radio("downloads", "Folder Unduhan (Downloads)")}
          ${radio("custom", "Folder pilihan sendiri")}
          <div class="modal-hint">${dl.label && modal.hasTree !== false ? `${tHtml("Folder pilihan")}: ${escapeHtml(dl.label)}` : tHtml("Belum ada folder pilihan; ketuk tombol di bawah untuk memilih lewat pemilih folder Android.")}</div>
          ${dl.mode === "custom" && modal.hasTree === false ? `<div class="modal-hint" role="alert">⚠️ ${tHtml("Folder pilihan belum dipilih — download akan masuk Galeri sampai folder dipilih lewat tombol di bawah.")}</div>` : ""}
          <button id="download-folder-pick-btn" class="btn" type="button">${tHtml("Pilih folder…")}</button>
          <div class="modal-desc">${tHtml("Subfolder")}</div>
          <input id="download-subfolder-input" class="modal-input" value="${escapeHtml(modal.subfolderDraft ?? dl.subfolder)}" placeholder="Switch Quickly" autocomplete="off" />
          <div class="modal-hint">${tHtml("Default: foto ke Pictures/Switch Quickly, video ke Movies/Switch Quickly, file lain ke Downloads. Subfolder berlaku di dalam folder tujuan; kosongkan untuk tanpa subfolder.")}</div>
          ${modal.message ? `<div class="modal-hint" role="status">${escapeHtml(modal.message)}</div>` : ""}
          <div class="modal-footer"><button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button></div>
        </div>
      </div>`;
  }
    if (modal.kind === "hub-radar") {
    const radar = radar078(state, { tpActive: Boolean(tpVpnStatus?.vpnActive), wgConnected: vpnPanelState?.wgStatus?.state === "connected" });
    const pinned = new Set(loadPinned078());
    const sleeping = new Set(loadPrefs073().sleeping);
    const accounts = searchAccounts078(state.accounts, modal.search);
    const approvals = collectApprovals078(state);
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true" aria-label="${tHtml("Hub Akun")}">
        <div class="modal-card hub-card">
          <div class="modal-title">${tHtml("Hub Akun")}</div>
          ${panelHelpHtml("hub")}
          <div class="hub-radar-grid">
            <div class="hub-stat"><b>${radar.alive}/${radar.total}</b><span>${tHtml("hidup")}</span></div>
            <div class="hub-stat"><b>${radar.sleeping}</b><span>${tHtml("tidur")}</span></div>
            <div class="hub-stat ${radar.lowQuota ? "warn" : ""}"><b>${radar.lowQuota}</b><span>${tHtml("kuota rendah")}</span></div>
            <div class="hub-stat ${radar.approvals ? "warn" : ""}"><b>${radar.approvals}</b><span>${tHtml("izin menunggu")}</span></div>
            <div class="hub-stat ${radar.vpn === "blocked" || radar.vpn === "failed" ? "warn" : ""}"><b>${tHtml({ connected: "terhubung", connecting: "menghubungkan", blocked: "terblokir", failed: "gagal", off: "mati" }[radar.vpn])}</b><span>VPN</span></div>
            ${radar.errors ? `<div class="hub-stat warn"><b>${radar.errors}</b><span>${tHtml("错误")}</span></div>` : `<div class="hub-stat"><b>${radar.warm}</b><span>warm</span></div>`}
          </div>
          ${modal.message ? `<div class="modal-hint" role="status">${escapeHtml(modal.message)}</div>` : ""}
          <input id="hub-search-input" class="modal-input" placeholder="${tHtml("Cari akun…")}" value="${escapeHtml(modal.search)}" autocomplete="off" />
          <div class="pin-settings-actions">
            <button id="hub-sleep-idle-btn" class="btn mini-test-btn" type="button">${tHtml("Tidurkan akun idle")}</button>
            <button id="hub-wake-all-btn" class="btn mini-test-btn" type="button">${tHtml("Bangunkan semua")}</button>
            <button id="hub-trim-btn" class="btn mini-test-btn" type="button">${tHtml("Bersihkan RAM/cache")}</button>
            <button id="hub-update-btn" class="btn mini-test-btn" type="button">${tHtml("Cek update aplikasi")}</button>
            <button id="hub-sidebar-btn" class="btn mini-test-btn" type="button">${tHtml("Sidebar tampil/sembunyi")}</button>
          </div>
          <div class="modal-desc">${tHtml("Akun (pin di atas)")}</div>
          ${accounts.map((a) => { const k = accKey078(a); const dup = duplicateEmailSlots(state).get(k); return `<div class="hub-account-row">
            <span class="hub-account-main"><strong>${pinned.has(k) ? "📌 " : ""}${escapeHtml(a.alias)}</strong> · ${escapeHtml(a.providerId)} · ${escapeHtml(a.authState)}${sleeping.has(k) ? " · 💤" : ""}${a.timezone ? " · " + escapeHtml(a.timezone) : ""}${dup ? ` · ⚠️ ${escapeHtml(t("Email sama dengan slot \"{0}\"", dup))}` : ""}</span>
            <button class="btn mini-test-btn" type="button" data-hub-pin="${escapeHtml(k)}">${pinned.has(k) ? tHtml("Lepas pin") : tHtml("Pin")}</button>
            <button class="btn mini-test-btn" type="button" data-hub-sleep="${escapeHtml(k)}">${sleeping.has(k) ? tHtml("Bangunkan") : tHtml("Tidurkan")}</button>
          </div>`; }).join("") || `<div class="modal-hint">${tHtml("Tidak ada akun cocok.")}</div>`}
          <div class="modal-desc">${tHtml("Decision Inbox — izin menunggu ({0})", approvals.length)}</div>
          ${approvals.map((ap) => `<div class="modal-hint"><strong>${escapeHtml(ap.accountName)}</strong><br/>${escapeHtml(ap.summary)}
            <div class="pin-settings-actions">${ap.options.map((o) => `<button class="btn mini-test-btn ${o.destructive ? "danger-outline" : "primary"}" type="button" data-hub-approve="${escapeHtml([ap.providerId, ap.uuid, ap.msgId, o.decision].map(encodeURIComponent).join("|"))}">${escapeHtml(localizeBackendText(o.label))}</button>`).join("")}</div></div>`).join("") || `<div class="modal-hint">${tHtml("Tidak ada izin menunggu.")}</div>`}
          <div class="modal-footer"><button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button></div>
        </div>
      </div>`;
  }
  if (modal.kind === "community") {
    const info = modal.data;
    const qqQrSrc = info?.qrDataUrl || "";
    const wechatQrSrc = info?.wechatQrDataUrl || "";
    const groupNumber = info?.wechatId || "";
    const telegramUrl = info?.telegramUrl || "";
    const qrBody = modal.loading
      ? `<div class="community-qr-placeholder"><div class="community-spinner"></div><span>${tHtml("正在获取最新交流群二维码…")}</span></div>`
      : `
        <div class="community-qr-grid">
          <div class="community-qr-item">
            <div class="community-qr-label">${tHtml("QQ 交流群")}</div>
            <div class="community-qr-frame"><img src="${escapeHtml(qqQrSrc)}" alt="${tHtml("QQ交流群二维码")}" class="community-qr-img" /></div>
          </div>
          <div class="community-qr-item">
            <div class="community-qr-label">${tHtml("微信交流群")}</div>
            <div class="community-qr-frame"><img src="${escapeHtml(wechatQrSrc)}" alt="${tHtml("微信交流群二维码")}" class="community-qr-img" /></div>
          </div>
        </div>
      `;

    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card community-modal-card">
          <div class="modal-title">${escapeHtml(info?.title ? localizeBackendText(info.title) : t("加入「Switch Quickly」AI交流群"))}</div>
          <div class="modal-desc">${escapeHtml(info?.subtitle ? localizeBackendText(info.subtitle) : t("问题反馈 · 许愿新 AI 平台适配 · 交流多账号玩法"))}</div>
          <div class="community-qr-stage">${qrBody}</div>
          <div class="community-tip-box">${escapeHtml(t(info?.groupTip || ""))}</div>
          <div class="community-wechat-row">
            <span>${tHtml("QQ 群号：")}<code>${escapeHtml(groupNumber)}</code></span>
            <button id="community-copy-wechat-btn" class="btn mini-test-btn" data-copy-wechat="${escapeHtml(groupNumber)}" type="button">${tHtml("复制群号")}</button>
          </div>
          <div class="community-wechat-row">
            <span>${tHtml("Telegram 群组：")}</span>
            <button id="community-open-telegram-btn" class="btn mini-test-btn" data-telegram-url="${escapeHtml(telegramUrl)}" type="button">${tHtml("打开 Telegram 群")}</button>
            <button id="community-copy-telegram-btn" class="btn mini-test-btn" data-copy-telegram="${escapeHtml(telegramUrl)}" type="button">${tHtml("复制链接")}</button>
          </div>
          ${info?.updatedAt ? `<div class="modal-hint">${tHtml("更新时间：{0}", escapeHtml(info.updatedAt))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn" type="button">${tHtml("关闭")}</button>
            <button id="community-open-github-btn" class="btn" data-github-url="${escapeHtml(info?.githubUrl || "https://github.com/project-ltshadow/switch-quickly/discussions")}" type="button">${tHtml("GitHub 讨论区")}</button>
            <button id="community-refresh-btn" class="btn primary" type="button" ${modal.loading ? "disabled" : ""}>${modal.loading ? t("刷新中...") : t("刷新二维码")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "sync") {
    const busyAny = Boolean(
      modal.lanShareBusy ||
        modal.lanPullBusy ||
        modal.lanScanBusy ||
        modal.webdavTestBusy ||
        modal.webdavPushBusy ||
        modal.webdavPullBusy ||
        modal.webdavAutoSaving ||
        modal.fileExportBusy ||
        modal.fileImportBusy
    );
    const shareInfo = modal.lanShareInfo;
    const isRelayActive = shareInfo?.mode === "relay";
    const exportRes = modal.fileExportResult;
    const summary = modal.importSummary;
    const selectedKeySet = new Set(modal.selectedAccountKeys.map((k) => k.toLowerCase()));
    const totalSyncAccounts = state.accounts.length;
    const selectedSyncAccounts = state.accounts.filter((a) =>
      selectedKeySet.has(`${a.providerId}:${a.uuid}`.toLowerCase())
    ).length;
    const syncAccountPickerHtml =
      totalSyncAccounts > 0
        ? `
          <div class="sync-account-picker">
            <div class="sync-account-picker-head">
              <span id="sync-account-picker-count">${tHtml("同步 / 导出账号：{0}", selectedSyncAccounts === totalSyncAccounts ? t("全部 {0} 个", totalSyncAccounts) : t("已选 {0} / {1} 个", selectedSyncAccounts, totalSyncAccounts))}</span>
              <button id="sync-account-picker-toggle" class="mini-btn" type="button" ${busyAny ? "disabled" : ""}>${modal.accountPickerExpanded ? t("收起") : t("选择账号")}</button>
            </div>
            ${
              modal.accountPickerExpanded
                ? `
              <div class="sync-account-picker-actions">
                <button id="sync-account-select-all" class="mini-btn" type="button" ${busyAny ? "disabled" : ""}>${tHtml("全选")}</button>
                <button id="sync-account-select-none" class="mini-btn" type="button" ${busyAny ? "disabled" : ""}>${tHtml("清空")}</button>
              </div>
              <div class="sync-account-picker-list">
                ${state.accounts
                  .map((acc) => {
                    const key = `${acc.providerId}:${acc.uuid}`;
                    const checked = selectedKeySet.has(key.toLowerCase());
                    const providerLabel = acc.providerId === "muse" ? "Muse" : acc.providerId === "hark" ? "Hark" : acc.providerId === "cue" ? "Cue" : acc.providerId === "xiaodou" ? localizeProviderName("小豆") : acc.providerId === "dot" ? "Dot" : acc.providerId;
                    const authLabel = acc.authState === "authenticated" ? t("已登录") : t("未登录");
                    return `
                      <label class="sync-account-pick-item">
                        <input class="sync-account-pick-cb" type="checkbox" data-account-key="${escapeHtml(key)}" ${checked ? "checked" : ""} ${busyAny ? "disabled" : ""} />
                        <span class="sync-account-pick-tag">${escapeHtml(providerLabel)}</span>
                        <span class="sync-account-pick-name">${escapeHtml(localizeAlias(acc.alias))}</span>
                        <span class="sync-account-pick-auth ${acc.authState === "authenticated" ? "ok" : ""}">${authLabel}</span>
                      </label>
                    `;
                  })
                  .join("")}
              </div>
            `
                : ""
            }
          </div>
        `
        : "";
    const tabBody =
      modal.tab === "lan"
        ? `
          <div class="sync-section">
            <div class="sync-section-title">${tHtml("作为发送端（生成临时加密共享）")}</div>
            <label class="sync-relay-toggle">
              <input id="sync-relay-toggle" type="checkbox" ${modal.relayEnabled ? "checked" : ""} ${busyAny ? "disabled" : ""} />
              <span>${tHtml("启用官网 / Cloudflare 加密中转通道（默认关闭，跨网或开代理时可选）")}</span>
            </label>
            ${
              modal.relayEnabled
                ? `
              <div class="sync-privacy-note">${tHtml("不收集任何用户数据：每次同步均在本地随机生成一次性 256-bit 密钥进行 AES-256-GCM 端到端加密，密钥仅包含在二维码/同步串中，绝不上传服务端；服务端仅临时暂存纯密文，无法解密，3 分钟或拉取完成后立即销毁。")}</div>
              <div class="sync-inline-row">
                <input id="sync-relay-url" class="modal-input" maxlength="260" placeholder="${tHtml("官网或自建 Cloudflare Worker 地址（https://...）")}" value="${escapeHtml(modal.relayUrlDraft)}" autocomplete="off" spellcheck="false" ${busyAny ? "disabled" : ""} />
                <button id="sync-lan-start-btn" class="btn primary" type="button" ${busyAny ? "disabled" : ""}>${modal.lanShareBusy ? t("上传密文中...") : isRelayActive ? t("重新生成") : t("生成随机加密中转码")}</button>
              </div>
            `
                : `
              <div class="modal-hint">${tHtml("默认仅通过本地局域网点对点直连（3 分钟或最多 3 次拉取后自动关闭）。")}</div>
              <div class="sync-inline-row">
                <input id="sync-lan-share-pass" class="modal-input" maxlength="64" placeholder="${tHtml("同步口令（留空自动生成 6 位数字 PIN）")}" value="${escapeHtml(modal.lanSharePassDraft)}" autocomplete="off" spellcheck="false" ${busyAny ? "disabled" : ""} />
                <button id="sync-lan-start-btn" class="btn primary" type="button" ${busyAny ? "disabled" : ""}>${modal.lanShareBusy ? t("开启中...") : shareInfo && !isRelayActive ? t("重新开启") : t("开启共享")}</button>
              </div>
            `
            }
            ${
              shareInfo
                ? `
              <div class="sync-qr-wrap">
                <div class="sync-qr-box">${shareInfo.qrSvg}</div>
                <div class="sync-meta-grid">
                  <span class="sync-meta-label">${isRelayActive ? t("中转通道") : t("局域网地址")}</span>
                  <span class="sync-meta-val">${escapeHtml(shareInfo.address)}</span>
                  <span class="sync-meta-label">${isRelayActive ? t("端到端加密") : t("同步口令")}</span>
                  <span class="sync-meta-val">${escapeHtml(shareInfo.passphrase)}</span>
                  <span class="sync-meta-label">${tHtml("打包内容")}</span>
                  <span>${tHtml("{0} 个账号（含 {1} 个登录态）", shareInfo.accountCount, shareInfo.cookieAccountCount)}</span>
                  <span class="sync-meta-label">${isRelayActive ? t("销毁策略") : t("有效期")}</span>
                  <span>${tHtml("约 3 分钟 / 最多 {0} 次拉取{1}", shareInfo.maxDownloads, isRelayActive ? t("后自动销毁") : "")}</span>
                </div>
                <div class="sync-ops-row">
                  <button id="sync-lan-copy-uri-btn" class="mini-btn" type="button">${tHtml("复制同步串")}</button>
                  <button id="sync-lan-stop-btn" class="mini-btn danger-btn" type="button">${isRelayActive ? t("立即销毁并停止") : t("停止共享")}</button>
                </div>
              </div>
            `
                : ""
            }
          </div>
          <div class="sync-section">
            <div class="sync-section-title">${tHtml("作为接收端（扫码或输入同步串拉取）")}</div>
            ${
              isMobilePlatform(state.platform)
                ? `<button id="sync-lan-scan-btn" class="btn primary sync-scan-btn" type="button" ${busyAny ? "disabled" : ""}>${ICON_QR_SCAN}<span>${modal.lanScanBusy ? t("正在识别并同步...") : t("扫码直接同步")}</span></button>`
                : ""
            }
            <input id="sync-lan-pull-addr" class="modal-input" maxlength="512" placeholder="${tHtml("输入局域网地址或粘贴 maam-sync:// 同步串（支持局域网与中转码）")}" value="${escapeHtml(modal.lanPullAddrDraft)}" autocomplete="off" spellcheck="false" ${busyAny ? "disabled" : ""} />
            <div class="sync-inline-row">
              <input id="sync-lan-pull-pass" class="modal-input" maxlength="128" placeholder="${tHtml("口令或二维码自动填入的端到端密钥片段")}" value="${escapeHtml(modal.lanPullPassDraft)}" autocomplete="off" spellcheck="false" ${busyAny ? "disabled" : ""} />
              <button id="sync-lan-pull-btn" class="btn primary" type="button" ${busyAny ? "disabled" : ""}>${modal.lanPullBusy ? t("拉取中...") : t("拉取并合并")}</button>
            </div>
          </div>
        `
        : modal.tab === "webdav"
          ? `
          <div class="sync-section">
            <div class="sync-section-title">${tHtml("WebDAV 服务器配置")}</div>
            <div class="modal-hint">${tHtml("支持坚果云、Nextcloud、AList / OpenList、NAS 等标准 WebDAV（公网需使用 HTTPS，局域网可用 HTTP）。连接或同步成功后会自动记住地址与凭据。")}</div>
            <input id="sync-webdav-url" class="modal-input" maxlength="512" placeholder="${tHtml("WebDAV 地址（如 https://dav.jianguoyun.com/dav/diehao/）")}" value="${escapeHtml(modal.webdavUrlDraft)}" autocomplete="off" spellcheck="false" ${busyAny ? "disabled" : ""} />
            <div class="sync-inline-row">
              <input id="sync-webdav-user" class="modal-input" maxlength="128" placeholder="${tHtml("用户名 / 邮箱")}" value="${escapeHtml(modal.webdavUserDraft)}" autocomplete="off" spellcheck="false" ${busyAny ? "disabled" : ""} />
              <input id="sync-webdav-pass" class="modal-input" type="password" maxlength="256" placeholder="${tHtml("应用密码")}" value="${escapeHtml(modal.webdavPassDraft)}" autocomplete="off" ${busyAny ? "disabled" : ""} />
            </div>
            <div class="sync-inline-row">
              <input id="sync-webdav-filename" class="modal-input" maxlength="128" placeholder="${tHtml("同步文件名（默认 maam-sync.maam）")}" value="${escapeHtml(modal.webdavFilenameDraft)}" autocomplete="off" spellcheck="false" ${busyAny ? "disabled" : ""} />
              <button id="sync-webdav-test-btn" class="btn" type="button" ${busyAny ? "disabled" : ""}>${modal.webdavTestBusy ? t("测试中...") : t("测试连接")}</button>
            </div>
            ${modal.webdavHint ? `<div class="modal-hint">${escapeHtml(modal.webdavHint)}</div>` : ""}
          </div>
          <div class="sync-section">
            <div class="sync-section-title">${tHtml("端到端加密上传与增量拉取")}</div>
            <div class="sync-privacy-note">${tHtml("所有账号、时区、群聊与 Cookie（代理配置按上方开关决定）均在本地使用 AES-256-GCM 加密后上传，WebDAV 网盘仅保存密文（自动同步口令仅安全保存于本机，不上传服务端）；拉取采用增量合并，不删除本机已有账号。")}</div>
            <input id="sync-webdav-sync-pass" class="modal-input" type="password" maxlength="128" placeholder="${tHtml("设置/输入端到端加密口令（至少 4 位，两端需一致）")}" value="${escapeHtml(modal.webdavSyncPassDraft)}" autocomplete="off" ${busyAny ? "disabled" : ""} />
            <div class="sync-ops-row">
              <button id="sync-webdav-push-btn" class="btn primary" type="button" ${busyAny ? "disabled" : ""}>${modal.webdavPushBusy ? t("加密上传中...") : t("加密上传到 WebDAV")}</button>
              <button id="sync-webdav-pull-btn" class="btn" type="button" ${busyAny ? "disabled" : ""}>${modal.webdavPullBusy ? t("拉取解密中...") : t("从 WebDAV 拉取并合并")}</button>
            </div>
          </div>
          <div class="sync-section webdav-auto-box">
            <div class="sync-section-title">${tHtml("无感自动同步")}</div>
            <div class="modal-hint">${tHtml("启用后启动时自动拉取最新云端变更，账号/聊天/代理变动后后台静默加密推送（推送前先拉取合并远端更新防覆盖）。")}</div>
            <label class="sync-relay-toggle">
              <input id="sync-webdav-auto-enabled" type="checkbox" ${modal.webdavAutoEnabled ? "checked" : ""} ${busyAny ? "disabled" : ""} />
              <span>${tHtml("开启后台定时自动推送变更")}</span>
            </label>
            <label class="sync-relay-toggle">
              <input id="sync-webdav-auto-pull" type="checkbox" ${modal.webdavAutoPullStartup ? "checked" : ""} ${busyAny ? "disabled" : ""} />
              <span>${tHtml("应用启动时自动从 WebDAV 拉取并合并")}</span>
            </label>
            <label class="sync-relay-toggle">
              <input id="sync-webdav-auto-proxy" type="checkbox" ${modal.webdavAutoIncludeProxy ? "checked" : ""} ${busyAny ? "disabled" : ""} />
              <span>${tHtml("自动同步中包含代理配置")}</span>
            </label>
            <div class="sync-inline-row">
              <label class="modal-desc" for="sync-webdav-auto-interval">${tHtml("定时同步间隔（分钟）")}</label>
              <select id="sync-webdav-auto-interval" class="modal-input webdav-interval-select" ${busyAny ? "disabled" : ""}>
                ${(() => {
                  const intervalMins = modal.webdavAutoIntervalMins;
                  return [5, 15, 30, 60]
                    .map(
                      (m) =>
                        `<option value="${m}" ${intervalMins === m ? "selected" : ""}>${tHtml("每 {0} 分钟", m)}</option>`
                    )
                    .join("");
                })()}
              </select>
              <button id="sync-webdav-auto-save-btn" class="btn primary" type="button" ${busyAny ? "disabled" : ""}>${modal.webdavAutoSaving ? t("保存中...") : t("保存自动同步设置")}</button>
            </div>
            ${
              state.settings.webdav?.lastSyncStatus
                ? `<div class="modal-hint">${tHtml("最近同步：{0}{1}", escapeHtml(state.settings.webdav.lastSyncStatus), state.settings.webdav.lastSyncAtMs ? ` (${escapeHtml(formatLocalDateTime(state.settings.webdav.lastSyncAtMs))})` : "")}</div>`
                : ""
            }
          </div>
        `
          : `
          <div class="sync-section">
            <div class="sync-section-title">${tHtml("导出加密备份（.maam）")}</div>
            <div class="modal-hint">${tHtml("AES-256-GCM 端到端加密包含所有账号、时区、群聊与 Cookie 登录态（代理配置按上方开关决定）。")}</div>
            <div class="sync-inline-row">
              <input id="sync-file-export-pass" class="modal-input" type="password" maxlength="128" placeholder="${tHtml("设置加密口令（至少 4 位）")}" value="${escapeHtml(modal.fileExportPassDraft)}" autocomplete="off" ${busyAny ? "disabled" : ""} />
              <button id="sync-file-export-btn" class="btn primary" type="button" ${busyAny ? "disabled" : ""}>${modal.fileExportBusy ? t("导出中...") : t("导出备份")}</button>
            </div>
            ${
              exportRes
                ? `
              <div class="modal-hint">${tHtml("已加密 {0} 个账号（{1} 个含 Cookie）。{2}", exportRes.accountCount, exportRes.cookieAccountCount, exportRes.savedPath ? `<br/>${tHtml("已保存：")}<code>${escapeHtml(exportRes.savedPath)}</code>` : "")}</div>
              <div class="sync-ops-row">
                ${exportRes.downloadId != null ? `<button id="sync-file-reveal-btn" class="mini-btn" type="button">${tHtml("打开文件位置")}</button>` : ""}
                <button id="sync-file-download-btn" class="mini-btn" type="button">${tHtml("保存 .maam 文件")}</button>
                <button id="sync-file-copy-btn" class="mini-btn" type="button">${tHtml("复制密文")}</button>
              </div>
            `
                : ""
            }
          </div>
          <div class="sync-section">
            <div class="sync-section-title">${tHtml("导入并解密备份")}</div>
            <input id="sync-file-picker" class="sync-file-input" type="file" accept=".maam,.json,application/json,text/plain" ${busyAny ? "disabled" : ""} />
            ${modal.fileImportFileName ? `<div class="modal-hint">${tHtml("已读取文件：{0}", escapeHtml(modal.fileImportFileName))}</div>` : ""}
            <textarea id="sync-file-import-json" class="modal-textarea compact-cookie-textarea" rows="3" placeholder="${tHtml("或直接在此粘贴 .maam 加密备份全文")}" spellcheck="false" ${busyAny ? "disabled" : ""}>${escapeHtml(modal.fileImportJsonDraft)}</textarea>
            <div class="sync-inline-row">
              <input id="sync-file-import-pass" class="modal-input" type="password" maxlength="128" placeholder="${tHtml("输入备份时的解密口令")}" value="${escapeHtml(modal.fileImportPassDraft)}" autocomplete="off" ${busyAny ? "disabled" : ""} />
              <button id="sync-file-import-btn" class="btn primary" type="button" ${busyAny ? "disabled" : ""}>${modal.fileImportBusy ? t("导入中...") : t("解密并导入")}</button>
            </div>
          </div>
        `;
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card sync-modal-card">
          <div class="modal-title">${tHtml("多端加密同步")}</div>
          ${panelHelpHtml("sync")}
          <div class="sync-tabs">
            <button id="sync-tab-lan" class="sync-tab-btn ${modal.tab === "lan" ? "active" : ""}" type="button" ${busyAny ? "disabled" : ""}>${tHtml("扫码 / 局域网")}</button>
            <button id="sync-tab-webdav" class="sync-tab-btn ${modal.tab === "webdav" ? "active" : ""}" type="button" ${busyAny ? "disabled" : ""}>${tHtml("WebDAV 云同步")}</button>
            <button id="sync-tab-file" class="sync-tab-btn ${modal.tab === "file" ? "active" : ""}" type="button" ${busyAny ? "disabled" : ""}>${tHtml("加密备份文件")}</button>
          </div>
          <label class="sync-relay-toggle">
            <input id="sync-include-proxy-toggle" type="checkbox" ${modal.includeProxy ? "checked" : ""} ${busyAny ? "disabled" : ""} />
            <span>${tHtml("同步 / 导出时包含账号代理配置（默认关闭，跨设备建议关闭）")}</span>
          </label>
          ${syncAccountPickerHtml}
          ${tabBody}
          ${
            summary
              ? `<div class="sync-summary-box">${tHtml("同步成功：新增 {0} 个账号，更新 {1} 个账号，写入 {2} 个登录态{3}{4}", summary.addedAccounts, summary.updatedAccounts, summary.importedCookieAccounts, summary.mergedGroups > 0 ? t("，合并 {0} 个群聊", summary.mergedGroups) : "", summary.skippedCookieAccounts > 0 ? t("（{0} 个 Cookie 写入跳过）", summary.skippedCookieAccounts) : "")}</div>`
              : ""
          }
          ${modal.copyHint ? `<div class="modal-hint">${escapeHtml(modal.copyHint)}</div>` : ""}
          ${modal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(modal.error))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn" type="button" ${busyAny ? "disabled" : ""}>${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "settings") {
    const saving = Boolean(modal.saving);
    const shortcutPresets = [
      { label: t("默认"), val: "CommandOrControl+Shift+M" },
      { label: "Alt+Space", val: "Alt+Space" },
      { label: "Cmd/Ctrl+Alt+A", val: "CommandOrControl+Alt+A" },
      { label: t("禁用"), val: "" },
    ];
    const statusText = state.globalShortcutActive
      ? t("快捷键已生效")
      : state.globalShortcutError
        ? state.globalShortcutError
        : state.settings.globalShortcut
          ? t("未激活")
          : t("已禁用");
    const intervalPresets = [
      { label: t("5 分钟"), val: 5 },
      { label: t("15 分钟"), val: 15 },
      { label: t("30 分钟"), val: 30 },
      { label: t("仅手动"), val: 0 },
    ];
    const isMobile = isMobilePlatform(state.platform);
    const supportsProxy = supportsAccountProxy(state.platform);
    const backupReminderEnabledVal = modal.backupReminderEnabled;
    const backupReminderIntervalVal = modal.backupReminderIntervalDays;
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card settings-modal-card">
          <div class="modal-title">${isMobile ? t("应用设置") : t("桌面端设置")}</div>
          ${panelHelpHtml("settings")}
          <label class="setting-row" for="modal-language-select">
            <span class="setting-label">${tHtml("界面语言")}</span>
            <select id="modal-language-select" class="modal-input setting-select">
              <option value="zh-CN" lang="zh-CN" ${getLanguage() === "zh-CN" ? "selected" : ""}>简体中文</option>
              <option value="en" lang="en" ${getLanguage() === "en" ? "selected" : ""}>English</option>
              <option value="id" lang="id" ${getLanguage() === "id" ? "selected" : ""}>Bahasa Indonesia</option>
            </select>
          </label>
          <label class="setting-row" for="modal-webview-theme-global-select">
            <span class="setting-label">${tHtml("Tema halaman WebView akun")}</span>
            <select id="modal-webview-theme-global-select" class="modal-input setting-select">
              <option value="system" ${modal.webviewTheme === "system" ? "selected" : ""}>${tHtml("Ikuti sistem (tema HP)")}</option>
              <option value="dark" ${modal.webviewTheme === "dark" ? "selected" : ""}>${tHtml("Gelap")}</option>
              <option value="light" ${modal.webviewTheme === "light" ? "selected" : ""}>${tHtml("Terang")}</option>
            </select>
          </label>
          <div class="modal-hint">${tHtml("Tema gelap/terang untuk halaman akun (Muse dll) di dalam WebView. Berlaku saat akun dibuka lagi; bisa ditimpa per akun di edit akun. Situs yang mengunci tema sendiri mungkin tidak berubah penuh.")}</div>
          <div class="notify-sound-panel">
            <div class="notify-sound-row">
              <span class="notify-sound-label">${tHtml("字体与界面缩放")}</span>
              <div class="notify-sound-controls">
                <input id="modal-ui-zoom-slider" class="notify-volume-slider" type="range" min="${UI_ZOOM_MIN}" max="${UI_ZOOM_MAX}" step="${UI_ZOOM_STEP}" value="${escapeHtml(String(modal.uiZoomPercent))}" ${saving ? "disabled" : ""} />
                <span id="modal-ui-zoom-pct" class="notify-volume-pct">${escapeHtml(String(modal.uiZoomPercent))}%</span>
                <button id="modal-ui-zoom-reset-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("重置")}</button>
              </div>
            </div>
            <div class="notify-sound-row">
              <span class="notify-sound-label">${tHtml("常用档位")}</span>
              <div class="notify-sound-presets">
                ${(() => {
                  const currentZoom = modal.uiZoomPercent;
                  return UI_ZOOM_PRESETS.map((pct) => {
                    const active = currentZoom === pct;
                    return `<button class="notify-preset-btn${active ? " active" : ""}" type="button" data-ui-zoom-preset="${pct}" ${saving ? "disabled" : ""}>${pct}%</button>`;
                  }).join("");
                })()}
              </div>
            </div>
            <div class="modal-hint">${isMobile ? tHtml("调整应用内字体与界面显示比例。") : tHtml("同步调整界面与内置网页字号，桌面端也支持 Cmd/Ctrl + +/-/0 快捷缩放，右侧网页支持 Ctrl + 滚轮微调。")}</div>
          </div>
          ${!isMobile ? `
          <label class="setting-row" for="modal-tray-checkbox">
            <span class="setting-label">${tHtml("关闭主窗口时最小化到系统托盘")}</span>
            <input id="modal-tray-checkbox" class="setting-checkbox" type="checkbox" ${modal.minimizeToTray ? "checked" : ""} ${saving ? "disabled" : ""} />
          </label>
          ` : ""}
          <label class="setting-row" for="modal-auto-approve-checkbox">
            <span class="setting-label">${isMobile ? t("自动审批权限请求（协议模式）") : t("自动审批权限请求（前台与后台保活账号）")}</span>
            <input id="modal-auto-approve-checkbox" class="setting-checkbox" type="checkbox" ${modal.autoApprove ? "checked" : ""} ${saving ? "disabled" : ""} />
          </label>
          <div class="modal-hint">${isMobile ? t("开启后，单聊/群聊协议模式的工具授权请求将自动允许，并跳过删除/退出/支付等高危操作。") : t("开启后，单聊/群聊协议模式与保活网页的工具授权请求将自动允许，并跳过删除/退出/支付等高危操作。")}</div>
          <label class="setting-row" for="modal-auto-approve-unknown-checkbox">
            <span class="setting-label">${tHtml("自动批准未知权限请求（默认关闭）")}</span>
            <input id="modal-auto-approve-unknown-checkbox" class="setting-checkbox" type="checkbox" ${modal.autoApproveUnknown ? "checked" : ""} ${saving ? "disabled" : ""} ${modal.autoApprove ? "" : "disabled"} />
          </label>
          <div class="modal-hint" style="color:#dc2626">${tHtml("警告：开启后，无法识别的权限弹窗也会被自动批准（删除/支付等高危操作仍会跳过）。只在你完全信任该账号的任务时开启。")}</div>
          <label class="setting-row" for="modal-floating-dock-checkbox">
            <span class="setting-label">${tHtml("悬浮切换账号 Dock")}</span>
            <input id="modal-floating-dock-checkbox" class="setting-checkbox" type="checkbox" ${loadDockPrefs().enabled ? "checked" : ""} />
          </label>
          <div class="modal-hint">${tHtml("在界面边缘显示悬浮按钮，点开即可切换账号并查看剩余额度；可拖动调整高度，也可在 Dock 内切换靠左/靠右。")}</div>
          <div class="modal-hint">${tHtml("长按 Dock 打开快捷菜单")}</div>
          <label class="setting-row" for="modal-dock-opacity-range"><span class="setting-label">${tHtml("Dock 透明度")}</span>
            <input id="modal-dock-opacity-range" type="range" min="40" max="100" step="5" value="${Math.round(loadDockPrefs().opacity * 100)}" /></label>
          <label class="setting-row" for="modal-dock-size-range"><span class="setting-label">${tHtml("Dock 大小")}</span>
            <input id="modal-dock-size-range" type="range" min="44" max="64" step="2" value="${loadDockPrefs().sizePx}" /></label>
          <label class="setting-row" for="modal-dock-hide-scroll-checkbox"><span class="setting-label">${tHtml("滚动时隐藏 Dock")}</span>
            <input id="modal-dock-hide-scroll-checkbox" class="setting-checkbox" type="checkbox" ${loadDockPrefs().hideOnScroll ? "checked" : ""} /></label>
          <label class="setting-row" for="modal-dock-mini-checkbox"><span class="setting-label">${tHtml("Dock 迷你模式（闲置时缩成小点）")}</span>
            <input id="modal-dock-mini-checkbox" class="setting-checkbox" type="checkbox" ${loadDockPrefs().miniMode ? "checked" : ""} /></label>
          <div class="modal-hint">${tHtml("专注模式：在所选页面隐藏 Dock")}</div>
          ${[["vpn", "VPN 页面"], ["me", "我的页面"], ["contacts", "联系人页面"], ["groups", "群聊页面"]].map(([k, label]) => `
          <label class="setting-row" for="modal-dock-focus-${k}"><span class="setting-label">${tHtml(label)}</span>
            <input id="modal-dock-focus-${k}" data-dock-focus="${k}" class="setting-checkbox" type="checkbox" ${loadDockPrefs().focusHide.includes(k) ? "checked" : ""} /></label>`).join("")}
          <div class="modal-hint">${tHtml("左右快滑 Dock 可切换上一个/下一个账号；长按打开快捷菜单（含语音输入）。")}</div>
          <label class="setting-row" for="modal-overlay-bubble-checkbox">
            <span class="setting-label">${tHtml("系统悬浮气泡（覆盖其他应用）")}</span>
            <input id="modal-overlay-bubble-checkbox" class="setting-checkbox" type="checkbox" ${loadDockPrefs().overlayEnabled ? "checked" : ""} />
          </label>
          <div class="modal-hint">${tHtml("开启后气泡在其他应用上方运行；闲置 3 秒自动缩到屏幕边缘，点边缘标签展开。需要“显示在其他应用上方”权限。")}</div>
          <div class="modal-hint">${overlayStatus?.running ? tHtml("系统气泡运行中") : tHtml("系统气泡未运行")}${overlayStatus && overlayStatus.supported && !overlayStatus.canDrawOverlays ? ` · ${tHtml("悬浮权限未授予")}` : ""}</div>
          <div class="floating-dock-actions">
            <button id="overlay-permission-btn" class="btn mini-test-btn" type="button">${tHtml("授予悬浮权限")}</button>
            <button id="overlay-stop-btn" class="btn mini-test-btn" type="button">${tHtml("停止系统气泡")}</button>
          </div>
          ${!isMobile ? `
          <label class="setting-row" for="modal-isolate-proxy-checkbox">
            <span class="setting-label">${tHtml("同代理仅保活当前账号（防多号同 IP 限流）")}</span>
            <input id="modal-isolate-proxy-checkbox" class="setting-checkbox" type="checkbox" ${modal.isolateSameProxyKeepAlive ? "checked" : ""} ${saving ? "disabled" : ""} />
          </label>
          <div class="modal-hint">${tHtml("开启后，未配独立代理或共用同一代理的同平台账号仅保持当前活跃窗口，切号自动释放旧窗口；关闭则恢复全部后台预热保活。")}</div>
          ` : ""}
          <label class="setting-row" for="modal-protocol-transport-checkbox">
            <span class="setting-label">${tHtml("启用协议直连加速（Hark / Muse / Cue / 小豆，失败自动回退 WebView）")}</span>
            <input id="modal-protocol-transport-checkbox" class="setting-checkbox" type="checkbox" ${modal.enableProtocolTransport ? "checked" : ""} ${saving ? "disabled" : ""} />
          </label>
          <div class="setting-field">
            <div class="setting-field-head">
              <span class="modal-desc">${tHtml("消息提醒与提示音（协议直聊 / 群聊回复）")}</span>
              <button id="modal-test-notify-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("测试通知")}</button>
            </div>
            <label class="setting-row" for="modal-reply-notification-checkbox">
              <span class="setting-label">${tHtml("AI 回复时弹出系统通知")}</span>
              <input id="modal-reply-notification-checkbox" class="setting-checkbox" type="checkbox" ${modal.replyNotificationEnabled ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            <label class="setting-row" for="modal-reply-sound-checkbox">
              <span class="setting-label">${tHtml("AI 回复时播放提示音")}</span>
              <input id="modal-reply-sound-checkbox" class="setting-checkbox" type="checkbox" ${modal.replySoundEnabled ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            <div class="notify-sound-panel">
              <div class="notify-sound-row">
                <span class="notify-sound-label">${tHtml("提示音音量")}</span>
                <div class="notify-sound-controls">
                  <input id="modal-reply-sound-volume" class="notify-volume-slider" type="range" min="10" max="100" step="5" value="${escapeHtml(String(modal.replySoundVolume))}" ${saving ? "disabled" : ""} />
                  <span id="modal-reply-sound-volume-pct" class="notify-volume-pct">${escapeHtml(String(modal.replySoundVolume))}%</span>
                  <button id="modal-preview-sound-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("试听")}</button>
                </div>
              </div>
              <div class="notify-sound-row">
                <span class="notify-sound-label">${tHtml("内置音效")}</span>
                <div class="notify-sound-presets">
                  ${(() => {
                    const currentPreset = modal.replySoundPreset;
                    const hasCustomSound = Boolean(modal.replySoundCustomDataUrl);
                    return REPLY_SOUND_PRESETS.map((preset) => {
                      const active = !hasCustomSound && currentPreset === preset.id;
                      return `<button class="notify-preset-btn${active ? " active" : ""}" type="button" data-reply-sound-preset="${preset.id}" ${saving ? "disabled" : ""}>${tHtml(preset.label)}</button>`;
                    }).join("");
                  })()}
                </div>
              </div>
              <div class="notify-sound-row">
                <span class="notify-sound-label">${tHtml("通知音效")}</span>
                ${(() => {
                  const soundTitle = modal.replySoundCustomDataUrl
                    ? modal.replySoundCustomName || t("自定义通知音")
                    : `${t("内置")} · ${t(resolveReplySoundPreset(modal.replySoundPreset).label)}`;
                  return `<span class="notify-sound-name" title="${escapeHtml(soundTitle)}">${escapeHtml(soundTitle)}</span>`;
                })()}
                <div class="notify-sound-actions">
                  <input id="modal-reply-sound-file" type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.webm" hidden />
                  <button id="modal-pick-sound-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("选择音频")}</button>
                  ${modal.replySoundCustomDataUrl ? `<button id="modal-clear-sound-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("恢复默认")}</button>` : ""}
                </div>
              </div>
              <div class="modal-hint">${tHtml("内置 4 套通知音效，也可上传 MP3 / WAV / M4A / OGG 自定义音频（2MB 以内）。")}</div>
            </div>
            <label class="setting-row" for="modal-notify-background-only-checkbox">
              <span class="setting-label">${tHtml("仅窗口后台或非当前会话时提醒")}</span>
              <input id="modal-notify-background-only-checkbox" class="setting-checkbox" type="checkbox" ${modal.notifyOnlyWhenBackground ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            <div class="modal-hint">${tHtml("覆盖协议直聊与群聊 AI 回复，可随时关闭通知或声音；网页模式不触发。")}</div>
            <label class="setting-row" for="modal-quota-notification-checkbox">
              <span class="setting-label">${tHtml("额度不足时提醒")}</span>
              <input id="modal-quota-notification-checkbox" class="setting-checkbox" type="checkbox" ${modal.quotaNotificationEnabled ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            <label class="setting-row" for="modal-quota-threshold-select">
              <span class="setting-label">${tHtml("额度提醒阈值")}</span>
              <select id="modal-quota-threshold-select" class="modal-input setting-select" ${saving ? "disabled" : ""}>
                <option value="10" ${modal.quotaNotificationThreshold === 10 ? "selected" : ""}>${tHtml("剩余 10% 时提醒")}</option>
                <option value="20" ${modal.quotaNotificationThreshold === 20 ? "selected" : ""}>${tHtml("剩余 20% 时提醒")}</option>
                <option value="30" ${modal.quotaNotificationThreshold === 30 ? "selected" : ""}>${tHtml("剩余 30% 时提醒")}</option>
              </select>
            </label>
            <div class="modal-hint">${tHtml("账号额度低于阈值时在应用内提醒并播放提示音（遵循上方提示音设置），每个额度周期仅提醒一次，额度恢复后自动重置。")}</div>
          </div>
          <div class="setting-field backup-settings">
            <div class="setting-field-head">
              <span class="modal-desc">${tHtml("备份与恢复")}</span>
              <span class="shortcut-status-pill ${lastBackupAt() ? "ok" : ""}">${escapeHtml(backupLastText())}</span>
            </div>
            <div class="modal-hint">${tHtml("将全部账号、登录态、群聊与设置导出为 AES-256-GCM 加密备份文件（.maam），换机或重装后可一键恢复。请妥善保管备份口令，忘记口令将无法恢复。")}</div>
            <div class="pin-settings-actions">
              <button id="backup-create-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("立即备份")}</button>
              <button id="backup-restore-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("从备份恢复")}</button>
            </div>
            <label class="setting-row" for="modal-backup-reminder-checkbox">
              <span class="setting-label">${tHtml("定期提醒备份")}</span>
              <input id="modal-backup-reminder-checkbox" class="setting-checkbox" type="checkbox" ${backupReminderEnabledVal ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            <label class="setting-row" for="modal-backup-interval-select">
              <span class="setting-label">${tHtml("备份提醒间隔")}</span>
              <select id="modal-backup-interval-select" class="modal-input setting-select" ${saving || !backupReminderEnabledVal ? "disabled" : ""}>
                ${[3,7,14,30].map((d) => `<option value="${d}" ${backupReminderIntervalVal === d ? "selected" : ""}>${tHtml("每 {0} 天", d)}</option>`).join("")}
              </select>
            </label>
          </div>
          <div class="setting-field pin-settings">
            <div class="setting-field-head">
              <span class="modal-desc">${tHtml("应用锁 PIN")}</span>
              <span class="shortcut-status-pill ${isPinSet() ? "ok" : ""}">${isPinSet() ? tHtml("已设置 PIN") : tHtml("未设置 PIN")}</span>
            </div>
            ${(() => {
              const stage = modal.pinStage ?? "idle";
              if (stage === "idle") {
                return `
                  <div class="pin-settings-actions">
                    ${isPinSet()
                      ? `<button id="pin-change-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("更改 PIN")}</button>
                         <button id="pin-remove-btn" class="btn mini-test-btn danger-outline" type="button" ${saving ? "disabled" : ""}>${tHtml("移除 PIN")}</button>
                         <button class="btn mini-test-btn pin-lock-now-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("立即锁定")}</button>
                         <button id="pin-recovery-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${hasRecoveryCode() ? tHtml("重新生成恢复码") : tHtml("生成恢复码")}</button>`
                      : `<button id="pin-set-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("设置 PIN")}</button>`}
                  </div>
                  ${isPinSet() && !hasRecoveryCode() ? `<div class="modal-hint error-hint">${tHtml("尚未设置恢复码：忘记 PIN 将无法解锁，请立即生成。")}</div>` : ""}
                  ${isPinSet() ? `
                  <label class="setting-row" for="modal-pin-autolock-checkbox">
                    <span class="setting-label">${tHtml("闲置 5 分钟后自动锁定")}</span>
                    <input id="modal-pin-autolock-checkbox" class="setting-checkbox" type="checkbox" ${modal.pinAutoLock ? "checked" : ""} ${saving ? "disabled" : ""} />
                  </label>` : ""}
                `;
              }
              const prompt =
                stage === "change-current" || stage === "remove-current" || stage === "recovery-current"
                  ? t("输入当前 PIN")
                  : stage === "set-confirm" || stage === "change-confirm"
                    ? t("再次输入新 PIN")
                    : t("输入新 PIN（4-6 位数字）");
              return `
                <label class="modal-desc" for="modal-pin-input">${escapeHtml(prompt)}</label>
                <div class="pin-settings-row">
                  <input id="modal-pin-input" class="modal-input pin-settings-input" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" value="${escapeHtml(modal.pinDraft ?? "")}" ${modal.pinBusy ? "disabled" : ""} />
                  <button id="pin-submit-btn" class="btn mini-test-btn" type="button" ${modal.pinBusy ? "disabled" : ""}>${tHtml("确认")}</button>
                  <button id="pin-cancel-btn" class="btn mini-test-btn" type="button" ${modal.pinBusy ? "disabled" : ""}>${tHtml("取消")}</button>
                </div>
              `;
            })()}
            ${modal.pinError ? `<div class="modal-hint error-hint" role="alert">${escapeHtml(modal.pinError)}</div>` : ""}
            ${modal.pinMessage ? `<div class="modal-hint pin-success-hint" role="status">${escapeHtml(modal.pinMessage)}</div>` : ""}
            <div class="modal-hint">${tHtml("开启后启动应用需输入 PIN 才能进入。PIN 仅锁定界面，不加密已保存的账号会话。")}</div>
          </div>
          ${!isMobile ? `
          <div class="setting-field">
            <div class="setting-field-head">
              <label class="modal-desc" for="modal-sync-interval-input">${tHtml("后台静默保活 / 额度检测间隔（分钟）")}</label>
            </div>
            <input id="modal-sync-interval-input" class="modal-input" type="number" min="0" max="120" step="1" value="${escapeHtml(String(modal.silentSyncIntervalMins))}" ${saving ? "disabled" : ""} />
            <div class="preset-chips">
              ${intervalPresets
                .map(
                  (p) =>
                    `<button class="preset-chip" data-sync-interval-preset="${p.val}" type="button" ${saving ? "disabled" : ""}>${escapeHtml(p.label)}</button>`
                )
                .join("")}
            </div>
            <div class="modal-hint">${tHtml("窗口切回与定时检查均受此间隔限制；设为 0 则仅手动刷新。")}</div>
          </div>
          <div class="setting-field">
            <div class="setting-field-head">
              <label class="modal-desc" for="modal-shortcut-input">${tHtml("全局呼出 / 隐藏快捷键")}</label>
              <span class="shortcut-status-pill ${state.globalShortcutActive ? "ok" : state.globalShortcutError ? "err" : ""}" title="${escapeHtml(localizeBackendText(statusText))}">${escapeHtml(state.globalShortcutActive ? t("已生效") : state.globalShortcutError ? t("注册失败") : t("未启用"))}</span>
            </div>
            <input id="modal-shortcut-input" class="modal-input" maxlength="80" placeholder="${tHtml("CommandOrControl+Shift+M（留空禁用）")}" value="${escapeHtml(modal.globalShortcut)}" autocomplete="off" spellcheck="false" ${saving ? "disabled" : ""} />
            <div class="preset-chips">
              ${shortcutPresets
                .map(
                  (p) =>
                    `<button class="preset-chip" data-shortcut-preset="${escapeHtml(p.val)}" type="button" ${saving ? "disabled" : ""}>${escapeHtml(p.label)}</button>`
                )
                .join("")}
            </div>
            ${state.globalShortcutError && !modal.error ? `<div class="modal-hint error-hint">${escapeHtml(localizeBackendText(state.globalShortcutError))}</div>` : `<div class="modal-hint">${tHtml("在任意应用中按下快捷键即可显示或隐藏主窗口；托盘菜单可完全退出。")}</div>`}
          </div>
          ` : ""}
          ${supportsProxy ? `
          <div class="setting-field">
            <div class="setting-field-head">
              <span class="modal-desc">${tHtml("多账号独立代理池（路由器模式）")}</span>
              <button id="settings-open-proxy-pool-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("管理代理池 ({0})", (state.proxyPools ?? []).length)}</button>
            </div>
            <div class="modal-hint">${tHtml("也可在账号列表顶部工具栏直接点击「代理池」，支持 HTTP / SOCKS5（含账密）与故障自动切换。")}</div>
          </div>
          ` : ""}
          <div class="setting-field">
            <div class="setting-field-head"><span class="modal-desc">VPN</span>
            <button id="settings-open-vpn-btn" class="btn mini-test-btn" type="button">${tHtml("打开 VPN 页面")}</button></div>
            <div class="modal-hint">${tHtml("WireGuard、代理路由、状态与 IP 检测已移至独立的 VPN 页面。")}</div>
          </div>
          ${!isMobile ? `
          <div class="setting-field">
            <label class="setting-row" for="modal-proto-capture-checkbox">
              <span class="setting-label">${tHtml("协议接口抓包诊断（调试授权弹窗与上传）")}</span>
              <input id="modal-proto-capture-checkbox" class="setting-checkbox" type="checkbox" ${state.protocolCaptureEnabled ? "checked" : ""} ${saving ? "disabled" : ""} />
            </label>
            <div class="setting-field-head">
              <span class="modal-hint">${tHtml("开启后在右侧账号页面触发一次「允许/拒绝」或图片上传，再点击导出（自动脱敏 Cookie 与密钥）。")}</span>
              <button id="modal-export-proto-capture-btn" class="btn mini-test-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("导出抓包")}</button>
            </div>
          </div>
          ` : ""}
          ${modal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(modal.error))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消")}</button>
            <button id="modal-confirm-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${saving ? t("保存中...") : t("保存")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "add" || modal.kind === "rename") {
    const creating = modal.kind === "add";
    const saving = Boolean(modal.saving);
    const proxyTesting = Boolean(modal.proxyTesting);
    const supportsProxy = supportsAccountProxy(platform);
    const targetProviderId = modal.kind === "add" ? modal.providerId : null;
    const targetProvider = targetProviderId
      ? (state.providers.find((p) => p.id === targetProviderId) ?? provider)
      : provider;
    const title = creating
      ? t("新增 {0} 账号", escapeHtml(targetProvider.shortName))
      : t("账号设置");
    const aliasPlaceholder = creating
      ? t("备注名称（留空则自动获取登录邮箱）")
      : t("备注名称（留空保留原备注）");
    const testRes = modal.proxyTestResult;
    const renameAcc = modal.kind === "rename" ? modal.account : null;
    const currentAcc = renameAcc
      ? (state.accounts.find(
          (a) => a.providerId === renameAcc.providerId && a.uuid === renameAcc.uuid
        ) ?? renameAcc)
      : null;
    const cookieInfo = currentAcc ? formatCookieExpiry(currentAcc) : null;
    const accountModal = modal;
    const pools = state.proxyPools ?? [];
    const selectedPool = accountModal.proxyPoolIdDraft
      ? pools.find((pl) => pl.id === accountModal.proxyPoolIdDraft) ?? null
      : null;
    const poolNodeOptions = selectedPool
      ? [
          ...(selectedPool.subscriptionNodes ?? [])
            .filter((n) => n.enabled)
            .map((n) => ({
              id: n.id,
              label: `[${n.protocol.toUpperCase()}] ${n.name}`,
            })),
          ...selectedPool.proxies.map((p) => ({
            id: `manual:${p}`,
            label: t("[手动] {0}", p),
          })),
        ]
      : [];
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card">
          <div class="modal-title">${title}</div>
          <input id="modal-alias-input" class="modal-input" maxlength="60" placeholder="${aliasPlaceholder}" aria-label="${tHtml("备注名称")}" value="${escapeHtml(modal.draft)}" ${saving ? "disabled" : ""} />
          ${supportsProxy ? `
            ${pools.length > 0 ? `
              <label class="modal-desc" for="modal-proxy-pool-select">${tHtml("代理方式（绑定代理池或使用独立代理）")}</label>
              <select id="modal-proxy-pool-select" class="modal-input modal-select" ${saving || proxyTesting ? "disabled" : ""}>
                <option value="" ${!selectedPool ? "selected" : ""}>${tHtml("不使用代理池（独立代理 / 系统直连）")}</option>
                ${pools
                  .map(
                    (pl) =>
                      `<option value="${escapeHtml(pl.id)}" ${accountModal.proxyPoolIdDraft === pl.id ? "selected" : ""}>${tHtml("代理池 · {0}", escapeHtml(pl.name))}</option>`
                  )
                  .join("")}
              </select>
            ` : ""}
            ${
              selectedPool
                ? `
                  <label class="modal-desc" for="modal-proxy-pool-node-select">${tHtml("池内指定节点（可选，默认按账号自动分散）")}</label>
                  <div class="proxy-input-row">
                    <select id="modal-proxy-pool-node-select" class="modal-input modal-select" ${saving || proxyTesting ? "disabled" : ""}>
                      <option value="" ${!accountModal.proxyPoolNodeIdDraft ? "selected" : ""}>${tHtml("自动分配（故障自动切换）")}</option>
                      ${poolNodeOptions
                        .map(
                          (opt) =>
                            `<option value="${escapeHtml(opt.id)}" ${accountModal.proxyPoolNodeIdDraft === opt.id ? "selected" : ""}>${escapeHtml(opt.label)}</option>`
                        )
                        .join("")}
                    </select>
                    <button id="proxy-test-btn" class="btn mini-test-btn" type="button" ${saving || proxyTesting ? "disabled" : ""}>${proxyTesting ? t("探测中...") : t("测速查IP")}</button>
                  </div>
                `
                : `
                  <label class="modal-desc" for="modal-proxy-input">${tHtml("独立代理（HTTP / SOCKS5，留空使用系统网络）")}</label>
                  <div class="proxy-input-row">
                    <input id="modal-proxy-input" class="modal-input" maxlength="512" placeholder="${tHtml("http://127.0.0.1:7890 或 socks5://user:pass@ip:port")}" value="${escapeHtml(modal.proxyDraft)}" autocomplete="off" spellcheck="false" ${saving ? "disabled" : ""} />
                    <button id="proxy-test-btn" class="btn mini-test-btn" type="button" ${saving || proxyTesting ? "disabled" : ""}>${proxyTesting ? t("探测中...") : t("测速查IP")}</button>
                  </div>
                  ${
                    !isMobilePlatform(state.platform)
                      ? `
                        <label class="modal-check-row">
                          <input id="modal-proxy-via-relay-toggle" class="setting-checkbox" type="checkbox" ${modal.proxyViaRelayDraft ? "checked" : ""} ${saving || proxyTesting ? "disabled" : ""} />
                          <span>${tHtml("经全局前置线路中转（二级链式代理：前置线路 → 落地 IP）")}</span>
                        </label>
                        ${
                          modal.proxyViaRelayDraft
                            ? `<div class="modal-hint">${
                                state.settings.relayProxy?.enabled
                                  ? tHtml("当前已启用前置线路；开启后本机无需运行 Clash / 小火箭即可完成「前置线路 → 落地 IP」双层链式访问。")
                                  : tHtml("尚未在「代理池」中启用全局前置线路；请先在右上角「代理池」设置并开启前置中转。")
                              }</div>`
                            : ""
                        }
                      `
                      : ""
                  }
                `
            }
            ${testRes ? `<div id="proxy-test-result" class="proxy-test-box ${testRes.ok ? "ok" : "err"}">${escapeHtml(testRes.message)}</div>` : ""}
            <div class="modal-hint">${
              selectedPool
                ? tHtml("固定节点后该账号优先走所选节点；若全部池节点挂掉则拦截直连。点击「测速查IP」可实时验证命中节点与出口 IP。")
                : tHtml(
                    "仅作用于内嵌页面与协议直连（外部浏览器与更新检查不走此代理）；支持 Resin 粘性模板 {0}、{1}、{2}。",
                    "<code>{account}</code>",
                    "<code>{provider}</code>",
                    "<code>{short_uuid}</code>"
                  )
            }</div>
          ` : ""}
          <label class="modal-desc" for="modal-timezone-input">${tHtml("自定义时区（留空跟随系统）")}</label>
          <input id="modal-timezone-input" class="modal-input" maxlength="64" placeholder="${tHtml("IANA 时区（例如 America/New_York、Asia/Tokyo）")}" value="${escapeHtml(modal.timezoneDraft)}" autocomplete="off" spellcheck="false" ${saving ? "disabled" : ""} />
          <div class="preset-chips">
            ${TIMEZONE_PRESETS.map(
              (p) =>
                `<button class="preset-chip" data-timezone-preset="${escapeHtml(p.value)}" type="button" ${saving ? "disabled" : ""}>${escapeHtml(t(p.label))}</button>`
            ).join("")}
          </div>
          <div class="modal-hint">${platform === "windows" ? t("通过 WebView2 原生接口按账号独立生效，留空则使用系统时区。") : t("文档加载前注入该账号独立页面，支持夏令时，留空则使用系统时区。")}</div>
          ${!creating ? `
          <label class="modal-desc" for="modal-webview-theme-select">${tHtml("Tema halaman WebView akun ini")}</label>
          <select id="modal-webview-theme-select" class="modal-input modal-select" ${saving ? "disabled" : ""}>
            <option value="" ${!modal.webviewThemeDraft ? "selected" : ""}>${tHtml("Ikuti pengaturan global")}</option>
            <option value="system" ${modal.webviewThemeDraft === "system" ? "selected" : ""}>${tHtml("Ikuti sistem (tema HP)")}</option>
            <option value="dark" ${modal.webviewThemeDraft === "dark" ? "selected" : ""}>${tHtml("Gelap")}</option>
            <option value="light" ${modal.webviewThemeDraft === "light" ? "selected" : ""}>${tHtml("Terang")}</option>
          </select>
          <div class="modal-hint">${tHtml("Berlaku saat akun dibuka lagi. Situs yang mengunci tema sendiri mungkin tidak berubah penuh.")}</div>
          ` : ""}
          ${!creating && (currentAcc?.providerId === "hark" || currentAcc?.providerId === "muse") ? `
            <label class="modal-check-row">
              <input id="modal-lightweight-toggle" class="setting-checkbox" type="checkbox" ${modal.lightweightChat ? "checked" : ""} ${saving ? "disabled" : ""} />
              <span>${tHtml("原生轻量单聊模式（直接用协议卡片对话并释放右侧 WebView 内存；遇到授权确认或复杂网页操作时可随时切回网页端）")}</span>
            </label>
          ` : ""}
          ${cookieInfo ? `<div class="cookie-detail-box ${cookieInfo.tone}" title="${escapeHtml(cookieInfo.tooltip)}"><span class="cookie-expiry-dot"></span><span>${escapeHtml(cookieInfo.detailText)}</span></div>` : ""}
          <div class="cookie-import-section">
            <label class="modal-desc" for="modal-cookie-import-input">${creating ? t("导入 Cookie（可选，支持从 Chrome 等浏览器登录后粘贴）") : t("导入 Cookie（支持从 Chrome 等浏览器登录后粘贴）")}</label>
            <textarea id="modal-cookie-import-input" class="modal-textarea compact-cookie-textarea" rows="3" placeholder="${tHtml("粘贴 Cookie 请求头（a=1; b=2）、Netscape cookies.txt 或浏览器导出的 JSON 数组...")}" ${saving ? "disabled" : ""}>${escapeHtml(modal.cookieDraft ?? "")}</textarea>
            ${creating ? `
              <div class="modal-hint">${tHtml("留空则创建后手动登录；粘贴 Cookie 后点击「创建并打开」将直接导入并登录。")}</div>
            ` : `
              <div class="cookie-import-actions">
                <span class="modal-hint">${tHtml("适用于 Google OAuth 无法在内置窗口直接登录的场景；导入后自动刷新当前账号。")}</span>
                <button id="modal-import-cookie-btn" class="btn mini-test-btn" type="button" ${saving || modal.cookieImporting ? "disabled" : ""}>${modal.cookieImporting ? t("导入中...") : t("导入 Cookie")}</button>
              </div>
            `}
          </div>
          ${modal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(modal.error))}</div>` : ""}
          <div class="modal-footer">
            ${!creating ? `<button id="modal-clear-data-btn" class="btn danger-outline left-action" type="button" ${saving ? "disabled" : ""}>${modal.confirmClear ? t("确认清空？") : t("清空登录缓存")}</button>` : ""}
            <button id="modal-cancel-btn" class="btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消")}</button>
            <button id="modal-confirm-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${saving ? (creating ? t("创建中...") : t("保存中...")) : (creating ? t("创建并打开") : t("保存"))}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "group") {
    const gModal = modal;
    const editing = Boolean(gModal.group);
    const saving = Boolean(gModal.saving);
    const extAgents = state.externalAgents ?? [];
    const eligibleCount =
      state.accounts.filter((a) => isAccountGroupEligible(state, a)).length + extAgents.length;
    const ineligibleCount = state.accounts.length + extAgents.length - eligibleCount;

    const providerGroupsHtml = state.providers
      .filter((p) => p.enabled)
      .map((p) => {
        const accs = state.accounts.filter((a) => {
          if (a.providerId !== p.id) return false;
          if (isAccountGroupEligible(state, a)) return true;
          return Boolean(
            editing &&
              a.authState !== "logged_out" &&
              gModal.selectedMembers.some((m) => m.providerId === a.providerId && m.uuid === a.uuid)
          );
        });
        if (accs.length === 0) return "";
        return `
          <div class="group-picker-section">
            <div class="group-picker-provider">${renderProviderLogo(p, "group-picker-plogo")}<span>${escapeHtml(localizeProviderName(p.shortName))}</span></div>
            <div class="group-member-list">
              ${accs
                .map((acc) => {
                  const checked = gModal.selectedMembers.some(
                    (m) => m.providerId === acc.providerId && m.uuid === acc.uuid
                  );
                  const cookieHint = formatCookieExpiry(acc);
                  return `
                    <button
                      class="group-member-option ${checked ? "selected" : ""}"
                      data-toggle-group-member="1"
                      data-member-provider="${escapeHtml(acc.providerId)}"
                      data-member-uuid="${escapeHtml(acc.uuid)}"
                      type="button"
                      ${saving ? "disabled" : ""}
                    >
                      <span class="group-check-box">${checked ? "✓" : ""}</span>
                      ${renderMemberAvatarNode(state, acc, acc.alias, "mini")}
                      <span class="group-option-meta">
                        <span class="group-option-name">${escapeHtml(localizeAlias(acc.alias))}</span>
                        ${cookieHint ? `<span class="group-option-sub">${escapeHtml(cookieHint.shortText)}</span>` : ""}
                      </span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        `;
      })
      .filter(Boolean)
      .join("");

    const extKindGroups: Array<{ kind: ExternalAgentKind; title: string; pid: "api" | "cli" }> = [
      { kind: "openai_api", title: "OpenAI API", pid: "api" },
      { kind: "local_cli", title: t("本地 CLI"), pid: "cli" },
    ];
    const externalGroupHtml = extKindGroups
      .map(({ kind, title, pid }) => {
        const list = extAgents.filter((e) => e.kind === kind);
        if (list.length === 0) return "";
        return `
          <div class="group-picker-section">
            <div class="group-picker-provider"><span>${escapeHtml(title)}</span><span class="group-provider-tag">${tHtml("直连")}</span></div>
            <div class="group-member-list">
              ${list
                .map((ext) => {
                  const checked = gModal.selectedMembers.some(
                    (m) => m.providerId === pid && m.uuid === ext.id
                  );
                  const sub =
                    ext.kind === "openai_api"
                      ? ext.model
                      : ext.command;
                  return `
                    <button
                      class="group-member-option ${checked ? "selected" : ""}"
                      data-toggle-group-member="1"
                      data-member-provider="${pid}"
                      data-member-uuid="${escapeHtml(ext.id)}"
                      type="button"
                      ${saving ? "disabled" : ""}
                    >
                      <span class="group-check-box">${checked ? "✓" : ""}</span>
                      ${renderMemberAvatarNode(state, undefined, ext.name, "mini", ext.kind)}
                      <span class="group-option-meta">
                        <span class="group-option-name">${escapeHtml(ext.name)}</span>
                        <span class="group-option-sub">${escapeHtml(sub)}</span>
                      </span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        `;
      })
      .filter(Boolean)
      .join("");

    const pickerContent = `${providerGroupsHtml}${externalGroupHtml}`;
    const hintText = formatGroupPickerHint(
      eligibleCount,
      ineligibleCount,
      gModal.selectedMembers.length,
      Boolean(pickerContent)
    );

    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card group-modal-card">
          <div class="modal-title">${editing ? t("编辑「{0}」", escapeHtml(gModal.group!.name)) : t("创建群聊")}</div>
          ${panelHelpHtml("group")}
          <input id="modal-group-name-input" class="modal-input" maxlength="32" placeholder="${tHtml("群聊名称（如：产品头脑风暴）")}" aria-label="${tHtml("群聊名称")}" value="${escapeHtml(gModal.nameDraft)}" ${saving ? "disabled" : ""} />
          <div class="group-picker-head-row">
            <div class="modal-desc">${tHtml("选择参与群聊的网页账号或 API / CLI 成员")}</div>
            <button id="open-external-agents-from-group-btn" class="mini-btn primary-text" type="button" ${saving ? "disabled" : ""}>${tHtml("+ 管理 API/CLI")}</button>
          </div>
          <div class="group-member-picker">
            ${pickerContent || `<div class="group-picker-empty">${tHtml("当前没有可用成员，可登录网页或点击右上角添加 API / CLI")}</div>`}
          </div>
          <div id="modal-group-hint" class="modal-hint">${escapeHtml(hintText)}</div>
          ${gModal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(gModal.error))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消")}</button>
            <button id="modal-confirm-btn" class="btn primary" type="button" ${saving || gModal.selectedMembers.length === 0 ? "disabled" : ""}>${saving ? (editing ? t("保存中...") : t("创建中...")) : (editing ? t("保存") : t("创建群聊"))}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "group-knowledge") {
    const kModal = modal;
    const saving = Boolean(kModal.saving);
    const enabledCount = kModal.skillsDraft.filter((s) => s.enabled).length;
    const latestGroup = state.groupChats.find((g) => g.id === kModal.group.id) ?? kModal.group;

    let tabBody = "";
    if (kModal.tab === "context") {
      tabBody = `
        <div class="modal-desc">${tHtml("所有被 @ 唤醒的成员在首次进入或配置变更后自动增量同步此上下文，API / CLI 成员每轮自动携带。")}</div>
        <textarea
          id="modal-group-context-input"
          class="modal-textarea"
          rows="8"
          maxlength="8000"
          placeholder="${tHtml("例如：项目采用 Tauri + Rust + TypeScript；核心约束是低内存；当前正在排查…")}"
          ${saving ? "disabled" : ""}
        >${escapeHtml(kModal.contextDraft)}</textarea>
        <div class="modal-hint"><span id="modal-group-context-count">${kModal.contextDraft.length}</span>${tHtml("/8000 字符 · 也可点消息「沉淀上下文」或顶部「沉淀本轮结论」")}</div>
      `;
    } else if (kModal.tab === "skills") {
      const presetsHtml = GROUP_SKILL_PRESETS.map((p, idx) => {
        const added = kModal.skillsDraft.some((s) => s.name === p.name || s.name === t(p.name));
        return `<button class="skill-preset-chip" data-add-skill-preset="${idx}" type="button" title="${escapeHtml(t(p.description))}" ${saving || added ? "disabled" : ""}>${added ? "✓" : "+"} ${escapeHtml(t(p.name))}</button>`;
      }).join("");

      const skillsHtml =
        kModal.skillsDraft.length === 0
          ? `<div class="group-picker-empty">${tHtml("暂未添加共享技能，可点击上方预设或下方自定义添加。")}</div>`
          : kModal.skillsDraft
              .map(
                (s) => `
              <div class="skill-card ${s.enabled ? "" : "disabled"}">
                <div class="skill-card-head">
                  <label class="skill-toggle-label">
                    <input type="checkbox" data-toggle-skill-id="${escapeHtml(s.id)}" ${s.enabled ? "checked" : ""} ${saving ? "disabled" : ""} />
                    <span class="skill-card-name">${escapeHtml(s.name)}</span>
                  </label>
                  <div class="skill-card-ops">
                    <button class="mini-btn" data-edit-skill-id="${escapeHtml(s.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("编辑")}</button>
                    <button class="mini-btn danger-text" data-delete-skill-id="${escapeHtml(s.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("删除")}</button>
                  </div>
                </div>
                <div class="skill-card-desc">${escapeHtml(s.description || s.content)}</div>
              </div>
            `
              )
              .join("");

      tabBody = `
        <div class="skill-presets-row">
          <span class="skill-presets-label">${tHtml("预设：")}</span>
          ${presetsHtml}
        </div>
        <div class="skills-list">${skillsHtml}</div>
        <div class="skill-editor-box">
          <div class="skill-editor-title">${kModal.editingSkillId ? t("编辑共享技能") : t("添加自定义技能")}</div>
          <input id="modal-skill-name-input" class="modal-input" maxlength="48" placeholder="${tHtml("技能名称（如：代码审查规范）")}" value="${escapeHtml(kModal.skillNameDraft)}" ${saving ? "disabled" : ""} />
          <input id="modal-skill-desc-input" class="modal-input" maxlength="120" placeholder="${tHtml("简短说明（选填）")}" value="${escapeHtml(kModal.skillDescDraft)}" ${saving ? "disabled" : ""} />
          <textarea id="modal-skill-content-input" class="modal-textarea" rows="3" maxlength="2000" placeholder="${tHtml("输入注入给各 AI 成员的技能指令原文…")}" ${saving ? "disabled" : ""}>${escapeHtml(kModal.skillContentDraft)}</textarea>
          <div class="skill-editor-actions">
            ${kModal.editingSkillId ? `<button id="modal-skill-cancel-edit-btn" class="mini-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消编辑")}</button>` : ""}
            <button id="modal-skill-save-btn" class="mini-btn primary-text" type="button" ${saving ? "disabled" : ""}>${kModal.editingSkillId ? t("更新技能") : t("+ 添加技能")}</button>
          </div>
        </div>
      `;
    } else if (kModal.tab === "roles") {
      const roleRowsHtml = latestGroup.members
        .map((m) => {
          const meta = resolveMemberMeta(state, m);
          const roleRec = kModal.rolesDraft.find((r) => sameAccountKey(r.member, m));
          const curRole = roleRec?.role ?? "";
          const curCueAgentUid = roleRec?.cueAgentUid ?? "";
          const cueAgentsList =
            !meta.isExternal && meta.acc?.providerId === "cue" ? (meta.acc.cueAgents ?? []) : [];
          const cueRoleSelectHtml =
            cueAgentsList.length > 0
              ? `
                <select
                  class="modal-input modal-select role-cue-agent-select"
                  data-role-cue-agent-provider="${escapeHtml(m.providerId)}"
                  data-role-cue-agent-uuid="${escapeHtml(m.uuid)}"
                  ${saving ? "disabled" : ""}
                >
                  <option value="" ${!curCueAgentUid ? "selected" : ""}>${tHtml("默认 Cue Agent（按群聊会话自动）")}</option>
                  ${cueAgentsList
                    .map(
                      (ag) =>
                        `<option value="${escapeHtml(ag.agentUid)}" ${curCueAgentUid === ag.agentUid ? "selected" : ""}>${tHtml("Cue 角色：{0}", escapeHtml(ag.name))}</option>`
                    )
                    .join("")}
                </select>
              `
              : "";
          const binding = !meta.isExternal
            ? (latestGroup.threadBindings ?? []).find((tb) => sameAccountKey(tb.member, m))
            : undefined;
          let boundShort = "";
          if (binding) {
            try {
              const u = new URL(binding.threadUrl);
              boundShort = `${u.hostname}${u.pathname}`;
            } catch {
              boundShort = binding.threadUrl;
            }
          }
          const bindingHtml = meta.isExternal
            ? `<div class="role-thread-row"><span class="thread-stateless-tag">${tHtml("无状态直连（每轮携带完整上下文）")}</span></div>`
            : binding
              ? `
                <div class="role-thread-row">
                  <span class="thread-bound-pill" title="${escapeHtml(binding.threadUrl)}">${tHtml("已绑定专属会话 · {0}", escapeHtml(boundShort))}</span>
                  <button class="mini-btn" data-reset-thread-provider="${escapeHtml(m.providerId)}" data-reset-thread-uuid="${escapeHtml(m.uuid)}" type="button" ${saving ? "disabled" : ""}>${tHtml("重置会话")}</button>
                </div>
              `
              : `<div class="role-thread-row"><span class="thread-unbound-tag">${tHtml("首次发消息时自动创建专属会话（不污染日常聊天）")}</span></div>`;

          return `
            <div class="role-row">
              <div class="role-member-meta">
                ${renderMemberAvatarNode(state, meta.acc, meta.alias, "mini", meta.ext?.kind)}
                <span class="role-member-name">${escapeHtml(meta.alias)}</span>
                <span class="group-provider-tag">${escapeHtml(meta.providerShort)}</span>
              </div>
              <input
                class="modal-input role-input"
                maxlength="120"
                data-role-provider="${escapeHtml(m.providerId)}"
                data-role-uuid="${escapeHtml(m.uuid)}"
                placeholder="${tHtml("成员分工（如：前端性能优化与交互评审）")}"
                value="${escapeHtml(curRole)}"
                ${saving ? "disabled" : ""}
              />
              ${cueRoleSelectHtml}
              ${bindingHtml}
            </div>
          `;
        })
        .join("");

      tabBody = `
        <div class="modal-desc">${tHtml("配置各成员专属分工指令，并可查看/重置网页成员绑定的群聊独立会话 URL。")}</div>
        <div class="role-list">${roleRowsHtml || `<div class="group-picker-empty">${tHtml("暂无成员")}</div>`}</div>
      `;
    } else {
      const snap = kModal.adaptersSnap;
      const chipsHtml = (snap?.adapters ?? [])
        .map(
          (a) =>
            `<span class="adapter-chip" title="${escapeHtml(a.hostPatterns.join(", "))}">${escapeHtml(a.name)} (${escapeHtml(a.id)})</span>`
        )
        .join("");
      tabBody = `
        <div class="modal-desc">${tHtml("声明式网站适配器（内置 Muse / Hark 规则，可按需热覆盖选择器）与 Fetch/SSE 只读挂钩协同工作。")}</div>
        <div class="adapter-chip-row">${chipsHtml || `<span class="modal-hint">${tHtml("正在读取规则…")}</span>`}</div>
        <div class="modal-hint">${tHtml("覆盖规则文件（保存即热生效，无需重编译）：")}<code>${escapeHtml(snap?.overridePath ?? "site_adapters.json")}</code></div>
        <textarea
          id="modal-adapters-json-input"
          class="modal-textarea code"
          rows="7"
          placeholder='${tHtml("可选：输入 JSON 数组覆盖内置规则，例如 [{\"id\":\"muse\",\"name\":\"Muse\",\"hostPatterns\":[\"muse.ai\"],\"composerSelectors\":[\"textarea\"]}]")}'
          ${saving ? "disabled" : ""}
        >${escapeHtml(kModal.adaptersJsonDraft)}</textarea>
        <div class="skill-editor-actions">
          <button id="modal-adapters-reset-btn" class="mini-btn" type="button" ${saving || !snap?.hasOverrides ? "disabled" : ""}>${tHtml("恢复内置默认")}</button>
        </div>
      `;
    }

    const confirmLabel =
      kModal.tab === "adapters"
        ? saving ? t("保存中...") : t("保存并热生效")
        : saving ? t("保存中...") : t("保存配置");

    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card group-knowledge-modal-card">
          <div class="modal-title">${tHtml("共享上下文 & 技能 · {0}", escapeHtml(latestGroup.name))}</div>
          <div class="knowledge-tabs">
            <button class="knowledge-tab ${kModal.tab === "context" ? "active" : ""}" data-knowledge-tab="context" type="button" ${saving ? "disabled" : ""}>${tHtml("共享上下文")}</button>
            <button class="knowledge-tab ${kModal.tab === "skills" ? "active" : ""}" data-knowledge-tab="skills" type="button" ${saving ? "disabled" : ""}>${tHtml("共享技能 ({0})", enabledCount)}</button>
            <button class="knowledge-tab ${kModal.tab === "roles" ? "active" : ""}" data-knowledge-tab="roles" type="button" ${saving ? "disabled" : ""}>${tHtml("分工 &amp; 会话")}</button>
            <button class="knowledge-tab ${kModal.tab === "adapters" ? "active" : ""}" data-knowledge-tab="adapters" type="button" ${saving ? "disabled" : ""}>${tHtml("站点规则{0}", kModal.adaptersSnap?.hasOverrides ? " *" : "")}</button>
          </div>
          ${tabBody}
          ${kModal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(kModal.error))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消")}</button>
            <button id="modal-confirm-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${confirmLabel}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "external-agents") {
    const eModal = modal;
    const saving = Boolean(eModal.saving);
    const agents = state.externalAgents ?? [];
    const presetsHtml = EXTERNAL_AGENT_PRESETS.map(
      (p, idx) =>
        `<button class="skill-preset-chip" data-ext-preset-idx="${idx}" type="button" ${saving ? "disabled" : ""}>+ ${escapeHtml(t(p.label))}</button>`
    ).join("");
    const listHtml =
      agents.length === 0
        ? `<div class="group-picker-empty">${tHtml("暂未配置 API 或本地 CLI 成员，可点击下方预设或手动添加。")}</div>`
        : agents
            .map((ext) => {
              const desc =
                ext.kind === "openai_api"
                  ? `${ext.model} · ${ext.baseUrl}`
                  : `${ext.command} ${ext.args.join(" ")}`.trim();
              return `
                <div class="ext-agent-card">
                  <div class="ext-agent-main">
                    ${renderMemberAvatarNode(state, undefined, ext.name, "mini", ext.kind)}
                    <div class="ext-agent-meta">
                      <div class="ext-agent-name">${escapeHtml(ext.name)}</div>
                      <div class="ext-agent-sub">${escapeHtml(desc)}</div>
                    </div>
                  </div>
                  <div class="skill-card-ops">
                    <button class="mini-btn primary-text" data-ext-direct-id="${escapeHtml(ext.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("单聊")}</button>
                    <button class="mini-btn" data-edit-ext-id="${escapeHtml(ext.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("编辑")}</button>
                    <button class="mini-btn danger-text" data-delete-ext-id="${escapeHtml(ext.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("删除")}</button>
                  </div>
                </div>
              `;
            })
            .join("");

    const fieldsHtml =
      eModal.formKind === "openai_api"
        ? `
          <input id="ext-agent-url-input" class="modal-input" maxlength="260" placeholder="${tHtml("Base URL（例如 https://api.deepseek.com/v1 或 http://127.0.0.1:11434/v1）")}" value="${escapeHtml(eModal.baseUrlDraft)}" ${saving ? "disabled" : ""} />
          <input id="ext-agent-key-input" class="modal-input" maxlength="512" type="password" placeholder="${tHtml("API Key（本机 Ollama 可留空）")}" value="${escapeHtml(eModal.apiKeyDraft)}" ${saving ? "disabled" : ""} />
          <input id="ext-agent-model-input" class="modal-input" maxlength="120" placeholder="${tHtml("模型名称（例如 gpt-4o / deepseek-chat / qwen2.5:14b）")}" value="${escapeHtml(eModal.modelDraft)}" ${saving ? "disabled" : ""} />
        `
        : `
          <input id="ext-agent-cmd-input" class="modal-input" maxlength="260" placeholder="${tHtml("CLI 命令（例如 claude / codex / gemini）")}" value="${escapeHtml(eModal.commandDraft)}" ${saving ? "disabled" : ""} />
          <input id="ext-agent-args-input" class="modal-input" maxlength="400" placeholder="${tHtml("命令参数，空格分隔（例如 -p 或 exec {prompt}；无 {prompt} 时走 stdin）")}" value="${escapeHtml(eModal.argsDraft)}" ${saving ? "disabled" : ""} />
          <input id="ext-agent-workdir-input" class="modal-input" maxlength="260" placeholder="${tHtml("工作目录（选填，例如 /Users/name/project）")}" value="${escapeHtml(eModal.workdirDraft)}" ${saving ? "disabled" : ""} />
        `;

    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card group-knowledge-modal-card">
          <div class="modal-title">${tHtml("API / 本地 CLI 混合成员")}</div>
          ${panelHelpHtml("external-agents")}
          <div class="modal-desc">${tHtml("配置直连 OpenAI 兼容接口或本地 CLI（如 Claude Code / Codex），与网页端账号混编入同一个群聊。")}</div>
          <div class="ext-agent-list">${listHtml}</div>
          <div class="skill-presets-row">
            <span class="skill-presets-label">${tHtml("快速填充：")}</span>
            ${presetsHtml}
          </div>
          <div class="skill-editor-box">
            <div class="ext-form-head">
              <span class="skill-editor-title">${eModal.editingId ? t("编辑成员") : t("新增直连成员")}</span>
              <div class="ext-kind-switch">
                <button class="mini-btn ${eModal.formKind === "openai_api" ? "primary-text" : ""}" data-ext-kind="openai_api" type="button" ${saving ? "disabled" : ""}>OpenAI API</button>
                <button class="mini-btn ${eModal.formKind === "local_cli" ? "primary-text" : ""}" data-ext-kind="local_cli" type="button" ${saving ? "disabled" : ""}>${tHtml("本地 CLI")}</button>
              </div>
            </div>
            <input id="ext-agent-name-input" class="modal-input" maxlength="40" placeholder="${tHtml("群聊显示名称（如：Claude-Code / DeepSeek）")}" value="${escapeHtml(eModal.nameDraft)}" ${saving ? "disabled" : ""} />
            ${fieldsHtml}
            <div class="skill-editor-actions">
              ${eModal.editingId ? `<button id="ext-agent-cancel-edit-btn" class="mini-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消编辑")}</button>` : ""}
              <button id="ext-agent-save-btn" class="mini-btn primary-text" type="button" ${saving ? "disabled" : ""}>${saving ? t("保存中...") : eModal.editingId ? t("更新成员") : t("+ 保存成员")}</button>
            </div>
          </div>
          ${eModal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(eModal.error))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${tHtml("完成")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "ai-chat") {
    const aiModal = modal;
    const group = state.groupChats.find((g) => g.id === aiModal.groupId);
    const members = (group?.members ?? []).map((m) => resolveMemberMeta(state, m));
    const eligible = members.filter((m) => !m.loggedOut);
    const lowQuota = eligible.filter((m) => {
      if (!m.acc) return false;
      const rem = accountRemainingQuotaPercent(m.acc);
      return rem !== null && rem < 10;
    });
    const estTurns = aiModal.hops * Math.max(eligible.length, 1);
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card">
          <div class="modal-title">${tHtml("开始 AI 聊天")}</div>
          <div class="modal-desc">${tHtml("群里的 AI 会围绕话题互相聊天、点名回应。跳数越多对话越长，消耗的额度也越多。")}</div>
          ${aiModal.skillInstruction ? `<div class="modal-hint">${tHtml("已应用技能：{0}", escapeHtml(aiModal.skillName ?? ""))}</div>` : ""}
          <div class="workflow-hops-group" style="margin-bottom:10px">
            <span class="workflow-label">${tHtml("快速话题")}</span>
            ${[
              ["轻松辩论", "轻松辩论：AI 应不应该有像人类一样的个性？说出你的看法，回应对方，保持礼貌又有趣。"],
              ["头脑风暴", "头脑风暴：想一个能用手机加 AI 做出来的应用或内容点子。先抛大胆想法，再筛出最可行的。"],
              ["剖析问题", "剖析问题：为什么多人一起用时 AI 额度消耗很快？怎样用最省？先拆原因，再给方案。"],
              ["共同创作故事", "共同创作故事：轮流续写短篇，每轮接上一段写 3-5 句。题目：《忘记睡觉的城市》。"],
              ["轮流问答", "轮流问答：每轮先回答上一位的问题，再向下一位成员提一个有趣的问题。"],
              ["投票决策", "投票决策：选 A 还是 B？写清选项后让每位成员投票并说明理由，最后统计结果。"],
              ["工作会议", "工作会议：议程是（写下要讨论的事项）。请按议程讨论，最后整理会议纪要、决定事项，以及每项任务的负责人。"],
              ["代码审查", "代码审查：把要审查的代码或问题写在这里。请找 bug、风险和可改进之处，并给出具体修改建议。"],
            ].map(([label, tpl]) => `<button class="workflow-hop-btn" data-ai-chat-topic-preset="${escapeHtml(tpl)}" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml(label)}</button>`).join("")}
          </div>
          <textarea id="ai-chat-topic" class="modal-textarea" rows="3" placeholder="${tHtml("输入话题，例如：AI 应不应该有自己的个性？")}" ${aiModal.sending ? "disabled" : ""}>${escapeHtml(aiModal.topicDraft)}</textarea>
          <div class="workflow-hops-group" style="margin-top:10px">
            <span class="workflow-label">${tHtml("接力上限")}</span>
            ${[1, 2, 3, 5, 10, 20].map((n) => `<button class="workflow-hop-btn ${aiModal.hops === n ? "active" : ""}" data-ai-chat-hops="${n}" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml(`${n}跳`)}</button>`).join("")}
          </div>
          <label class="sync-relay-toggle" style="margin-top:10px">
            <input id="ai-chat-quota-saver" type="checkbox" ${aiModal.quotaSaver ? "checked" : ""} ${aiModal.sending ? "disabled" : ""} />
            <span>${tHtml("省额度模式（回复更简短、上下文更少）")}</span>
          </label>
          <div class="workflow-hops-group" style="margin-top:10px">
            <span class="workflow-label">${tHtml("成员角色预设")}</span>
            ${([
              ["none", "无特殊角色"],
              ["debate", "正反辩论"],
              ["creative", "创意团队"],
              ["analyst", "分析团队"],
              ["voting", "投票决策"],
              ["moderator", "AI 主持人"],
              ["meeting", "工作会议"],
              ["codereview", "代码审查"],
            ] as const).map(([key, label]) => `<button class="workflow-hop-btn ${aiModal.rolePreset === key ? "active" : ""}" data-ai-chat-role="${key}" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml(label)}</button>`).join("")}
          </div>
          <div class="workflow-hops-group" style="margin-top:10px">
            <span class="workflow-label">${tHtml("每轮间隔")}</span>
            ${[0, 3, 5, 10].map((n) => `<button class="workflow-hop-btn ${aiModal.delaySecs === n ? "active" : ""}" data-ai-chat-delay="${n}" type="button" ${aiModal.sending ? "disabled" : ""}>${n === 0 ? tHtml("无间隔") : tHtml(`${n}秒`)}</button>`).join("")}
          </div>
          <label class="sync-relay-toggle" style="margin-top:10px">
            <input id="ai-chat-summary" type="checkbox" ${aiModal.summary ? "checked" : ""} ${aiModal.sending ? "disabled" : ""} />
            <span>${tHtml("对话结束时请求总结")}</span>
          </label>
          <div class="ai-chat-schedule-box">
            <label class="sync-relay-toggle">
              <input id="ai-chat-schedule-enabled" type="checkbox" ${aiModal.scheduleEnabled ? "checked" : ""} ${aiModal.sending ? "disabled" : ""} />
              <span>${tHtml("每日定时讨论（到时提醒，不自动发送）")}</span>
            </label>
            <div class="ai-chat-schedule-row">
              <input id="ai-chat-schedule-time" class="modal-input ai-chat-time-input" type="time" value="${escapeHtml(aiModal.scheduleTime)}" ${aiModal.sending ? "disabled" : ""} />
              <button id="ai-chat-schedule-save-btn" class="btn" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml("保存定时")}</button>
            </div>
            <div class="modal-hint">${tHtml("保存后，每天到这个时间打开应用时会弹出提醒，由你确认后才开始，保护额度。")}</div>
          </div>
          <div class="ai-chat-schedule-box">
            <div class="ai-chat-schedule-row">
              <span class="workflow-label">${tHtml("角色与话题预设")}</span>
              <button id="ai-chat-preset-export-btn" class="btn" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml("导出预设 JSON")}</button>
              <button id="ai-chat-preset-import-toggle-btn" class="btn" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml("导入预设")}</button>
            </div>
            ${aiModal.presetShareVisible ? `
              <textarea id="ai-chat-preset-share" class="modal-textarea" rows="4" placeholder="${tHtml("粘贴预设 JSON，或导出后复制分享")}" ${aiModal.sending ? "disabled" : ""}>${escapeHtml(aiModal.presetShareDraft ?? "")}</textarea>
              <div class="ai-chat-schedule-row">
                <button id="ai-chat-preset-import-apply-btn" class="btn primary" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml("应用导入的预设")}</button>
              </div>` : ""}
          </div>
          <div class="modal-hint">${tHtml("预计最多约 {0} 轮回复（{1} 跳 × {2} 位成员）。实际轮数取决于 AI 是否继续接力，可随时停止。", estTurns, aiModal.hops, eligible.length)}</div>
          ${lowQuota.length > 0 ? `<div class="modal-hint" style="color:#dc2626">${tHtml("以下成员剩余额度低于 10%：{0}。开启省额度时接力会跳过他们。", escapeHtml(lowQuota.map((m) => m.alias).join("、")))}</div>` : ""}
          ${aiModal.error ? `<div class="modal-hint" style="color:#dc2626">${escapeHtml(aiModal.error)}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn" type="button" ${aiModal.sending ? "disabled" : ""}>${tHtml("取消")}</button>
            <button id="ai-chat-start-btn" class="btn primary" type="button" ${aiModal.sending ? "disabled" : ""}>${aiModal.sending ? t("发送中…") : t("开始聊天")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "delete-group") {
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card">
          <div class="modal-title">${tHtml("删除群聊「{0}」", escapeHtml(modal.group.name))}</div>
          <div class="modal-desc">${tHtml("将删除该群聊及本地群聊记录。各成员账号与原生网页历史不受影响。")}</div>
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn" type="button">${tHtml("取消")}</button>
            <button id="modal-confirm-btn" class="btn danger" type="button">${tHtml("确认删除")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "proxy-pool") {
    const ppModal = modal;
    const pools = state.proxyPools ?? [];
    const saving = Boolean(ppModal.saving);
    const testing = Boolean(ppModal.testing);
    const subFetching = Boolean(ppModal.subFetching);
    const busyPool = saving || testing || subFetching;
    const editing = Boolean(ppModal.poolId);
    const poolAccounts = state.accounts;
    const providerMap = new Map(state.providers.map((p) => [p.id, p.shortName]));
    const isDesktop = !isMobilePlatform(platform);
    const activeTab: "sub" | "manual" = isDesktop ? ppModal.sourceTab : "manual";
    const testTargetProviderId = resolveProxyPoolTestProviderId(
      ppModal.selectedAccounts,
      provider.id,
      activeTab === "sub",
      state.providers
    );
    const testTargetShortName = providerMap.get(testTargetProviderId) ?? testTargetProviderId;
    const manualCount = ppModal.proxiesDraft
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith("#")).length;
    const filterTerms = ppModal.subFilterDraft
      .split(/[|,，\s]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const matchesSubFilter = (name: string) =>
      filterTerms.length === 0 || filterTerms.some((term) => name.toLowerCase().includes(term));
    const visibleSubNodes = ppModal.subNodes.filter((n) => matchesSubFilter(n.name));
    const enabledSubCount = ppModal.subNodes.filter((n) => n.enabled).length;
    const hasSubLatencies = Object.keys(ppModal.subTestMap ?? {}).length > 0;
    const renderSubLatency = (n: SubscriptionNode) => {
      if (testing && n.enabled) {
        return `<span class="pool-sub-latency pending">${tHtml("测速中")}</span>`;
      }
      const result = ppModal.subTestMap?.[n.id];
      if (!result) return "";
      if (result.ok) {
        const cls = result.latencyMs < 300 ? "fast" : result.latencyMs <= 1000 ? "medium" : "slow";
        return `<span class="pool-sub-latency ${cls}" title="${escapeHtml(localizeBackendText(result.message) || `${result.latencyMs}ms`)}">${result.latencyMs}ms</span>`;
      }
      const shortErr = /403|451|受限|封锁|拦截/.test(result.message)
        ? t("受限")
        : /429|限流/.test(result.message)
          ? t("限流")
          : /407|鉴权/.test(result.message)
            ? t("鉴权")
            : /timeout|超时/i.test(result.message)
              ? t("超时")
              : t("失败");
      return `<span class="pool-sub-latency err" title="${escapeHtml(localizeBackendText(result.message))}">${shortErr}</span>`;
    };

    const relayPool = ppModal.relayPoolIdDraft
      ? pools.find((p) => p.id === ppModal.relayPoolIdDraft) ?? null
      : null;
    const relayPoolNodeOpts = relayPool
      ? [
          ...(relayPool.subscriptionNodes ?? [])
            .filter((n) => n.enabled)
            .map((n) => ({
              id: n.id,
              label: `[${n.protocol.toUpperCase()}] ${n.name}`,
            })),
          ...relayPool.proxies.map((p) => ({
            id: `manual:${p}`,
            label: t("[手动] {0}", p),
          })),
        ]
      : [];
    const relayBusy = Boolean(ppModal.relaySaving);

    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card proxy-pool-modal">
          <div class="modal-title">${tHtml("路由器代理池（多对多绑定）")}</div>
          ${panelHelpHtml("proxy-pool")}
          ${
            isDesktop
              ? `
                <div class="relay-proxy-card">
                  <div class="relay-proxy-head">
                    <label class="relay-proxy-title-row">
                      <input id="relay-enabled-checkbox" type="checkbox" ${ppModal.relayEnabledDraft ? "checked" : ""} ${relayBusy ? "disabled" : ""} />
                      <span>${tHtml("全局前置线路代理（二级中转，免开本机系统代理）")}</span>
                    </label>
                    <button id="relay-save-btn" class="btn mini-test-btn" type="button" ${relayBusy ? "disabled" : ""}>${relayBusy ? t("保存中...") : t("保存前置线路")}</button>
                  </div>
                  <div class="relay-proxy-grid">
                    <div>
                      <label class="modal-desc" for="relay-pool-select">${tHtml("选择中转代理池或手填节点")}</label>
                      <select id="relay-pool-select" class="modal-input modal-select" ${relayBusy ? "disabled" : ""}>
                        <option value="" ${!relayPool ? "selected" : ""}>${tHtml("手填节点地址")}</option>
                        ${pools
                          .map(
                            (p) =>
                              `<option value="${escapeHtml(p.id)}" ${ppModal.relayPoolIdDraft === p.id ? "selected" : ""}>${tHtml("代理池 · {0}", escapeHtml(p.name))}</option>`
                          )
                          .join("")}
                      </select>
                    </div>
                    ${
                      relayPool
                        ? `
                          <div>
                            <label class="modal-desc" for="relay-node-select">${tHtml("前置池内节点（可选）")}</label>
                            <select id="relay-node-select" class="modal-input modal-select" ${relayBusy ? "disabled" : ""}>
                              <option value="" ${!ppModal.relayNodeIdDraft ? "selected" : ""}>${tHtml("自动选择池内首个可用节点")}</option>
                              ${relayPoolNodeOpts
                                .map(
                                  (opt) =>
                                    `<option value="${escapeHtml(opt.id)}" ${ppModal.relayNodeIdDraft === opt.id ? "selected" : ""}>${escapeHtml(opt.label)}</option>`
                                )
                                .join("")}
                            </select>
                          </div>
                        `
                        : `
                          <div>
                            <label class="modal-desc" for="relay-manual-url-input">${tHtml("手填节点地址")}</label>
                            <input id="relay-manual-url-input" class="modal-input" maxlength="512" placeholder="http://127.0.0.1:7890 / socks5://..." value="${escapeHtml(ppModal.relayManualUrlDraft)}" autocomplete="off" spellcheck="false" ${relayBusy ? "disabled" : ""} />
                          </div>
                        `
                    }
                  </div>
                  <label class="pool-bypass-tun-row" style="margin-top:0">
                    <input id="relay-bypass-tun-checkbox" type="checkbox" ${ppModal.relayBypassTunDraft ? "checked" : ""} ${relayBusy ? "disabled" : ""} />
                    <span>${tHtml("绕过系统 TUN 直连节点（避免与小火箭/Clash 双层代理）")}</span>
                  </label>
                  ${ppModal.relayError ? `<div class="update-error-box" role="alert">${escapeHtml(ppModal.relayError)}</div>` : ""}
                  ${ppModal.relaySavedMsg ? `<div class="relay-proxy-status">${escapeHtml(ppModal.relaySavedMsg)}</div>` : ""}
                </div>
              `
              : ""
          }
          <div class="pool-tabs-row">
            ${pools
              .map((p) => {
                const cnt = p.proxies.length + (p.subscriptionNodes ?? []).filter((n) => n.enabled).length;
                return `<button class="pool-tab-btn ${ppModal.poolId === p.id ? "active" : ""}" data-select-pool="${escapeHtml(p.id)}" type="button" ${saving ? "disabled" : ""}>${escapeHtml(p.name)} <span>(${cnt})</span></button>`;
              })
              .join("")}
            <button id="pool-new-tab-btn" class="pool-tab-btn ${!ppModal.poolId ? "active" : ""}" type="button" ${saving ? "disabled" : ""}>${tHtml("+ 新建池")}</button>
          </div>
          <div class="proxy-pool-grid">
            <div class="proxy-pool-col">
              <label class="modal-desc" for="pool-name-input">${tHtml("代理池名称")}</label>
              <input id="pool-name-input" class="modal-input" maxlength="40" placeholder="${tHtml("例如：美西住宅池")}" value="${escapeHtml(ppModal.nameDraft)}" ${saving ? "disabled" : ""} />
              <div class="pool-source-box">
                <div class="pool-source-header">
                  ${
                    isDesktop
                      ? `
                        <div class="pool-source-tabs" role="tablist">
                          <button class="pool-source-tab ${activeTab === "sub" ? "active" : ""}" data-pool-source-tab="sub" type="button" role="tab" aria-selected="${activeTab === "sub"}" ${busyPool ? "disabled" : ""}>${tHtml("订阅节点")} <span>(${enabledSubCount})</span></button>
                          <button class="pool-source-tab ${activeTab === "manual" ? "active" : ""}" data-pool-source-tab="manual" type="button" role="tab" aria-selected="${activeTab === "manual"}" ${busyPool ? "disabled" : ""}>${tHtml("手动节点")} <span id="pool-manual-count">(${manualCount})</span></button>
                        </div>
                      `
                      : `<span class="modal-desc">${tHtml("手动节点列表（HTTP / SOCKS5）")}</span>`
                  }
                  <button id="pool-test-btn" class="btn mini-test-btn" type="button" title="${escapeHtml(t("按「{0}」入口真实测速", testTargetShortName))}" ${busyPool ? "disabled" : ""}>${testing ? t("测速中...") : t("测速")}</button>
                </div>
                ${
                  activeTab === "sub"
                    ? `
                      <div class="sync-inline-row">
                        <input id="pool-sub-url-input" class="modal-input" maxlength="2048" placeholder="${tHtml("粘贴机场订阅链接（Clash / Base64）或 vless:// / ss:// 节点链接")}" value="${escapeHtml(ppModal.subUrlDraft)}" autocomplete="off" spellcheck="false" ${busyPool ? "disabled" : ""} />
                        <button id="pool-sub-fetch-btn" class="btn mini-test-btn" type="button" ${busyPool ? "disabled" : ""}>${subFetching ? t("解析中...") : t("拉取解析")}</button>
                      </div>
                      ${
                        ppModal.subError
                          ? `<div class="update-error-box pool-sub-error" role="alert">${escapeHtml(ppModal.subError)}</div>`
                          : ""
                      }
                      ${
                        ppModal.subNodes.length > 0
                          ? `
                            <div class="sync-inline-row pool-sub-filter-row">
                              <input id="pool-sub-filter-input" class="modal-input" maxlength="80" placeholder="${tHtml("按地区/关键词过滤，如：美国|日本|新加坡")}" value="${escapeHtml(ppModal.subFilterDraft)}" ${busyPool ? "disabled" : ""} />
                              <button id="pool-sub-select-matched-btn" class="mini-link-btn" type="button" ${busyPool ? "disabled" : ""}>${tHtml("仅选匹配")}</button>
                              <button id="pool-sub-select-all-btn" class="mini-link-btn" type="button" ${busyPool ? "disabled" : ""}>${tHtml("全选")}</button>
                              <button id="pool-sub-clear-btn" class="mini-link-btn" type="button" ${busyPool ? "disabled" : ""}>${tHtml("清空")}</button>
                              ${hasSubLatencies ? `<button id="pool-sub-keep-ok-btn" class="mini-link-btn" type="button" ${busyPool ? "disabled" : ""}>${tHtml("仅留可用")}</button><button id="pool-sub-sort-btn" class="mini-link-btn" type="button" ${busyPool ? "disabled" : ""}>${tHtml("按延迟")}</button>` : ""}
                            </div>
                            <div class="pool-sub-list">
                              ${
                                visibleSubNodes.length === 0
                                  ? `<div class="modal-hint">${tHtml("无匹配「{0}」的节点", escapeHtml(ppModal.subFilterDraft))}</div>`
                                  : visibleSubNodes
                                      .map(
                                        (n) => `
                                      <label class="pool-sub-item ${n.enabled ? "checked" : ""}">
                                        <input type="checkbox" data-sub-node-id="${escapeHtml(n.id)}" ${n.enabled ? "checked" : ""} ${busyPool ? "disabled" : ""} />
                                        <span class="pool-proto-tag">${escapeHtml(n.protocol.toUpperCase())}</span>
                                        <span class="pool-sub-name" title="${escapeHtml(`${n.server}:${n.port}`)}">${escapeHtml(n.name)}</span>
                                        ${renderSubLatency(n)}
                                      </label>
                                    `
                                      )
                                      .join("")
                              }
                            </div>
                          `
                          : `<div class="modal-hint">${tHtml("支持 vmess / vless / ss / trojan / hysteria2 / tuic。仅监听本机随机端口供绑定账号使用，不改系统代理。")}</div>`
                      }
                    `
                    : `
                      <textarea id="pool-proxies-input" class="modal-input pool-textarea" rows="4" placeholder="http://{account}:TOKEN@127.0.0.1:2260&#10;http://127.0.0.1:17891-17895&#10;socks5://user:pass@1.2.3.4:1080" spellcheck="false" ${saving ? "disabled" : ""}>${escapeHtml(ppModal.proxiesDraft)}</textarea>
                      ${
                        ppModal.testResults && ppModal.testResults.length > 0
                          ? `<div class="pool-test-list">
                              ${ppModal.testResults
                                .map(
                                  (r) =>
                                    `<div class="pool-test-item ${r.ok ? "ok" : "err"}"><span class="pool-test-url">${escapeHtml(r.proxy)}</span><span>${r.ok ? `${r.latencyMs}ms` : escapeHtml(r.message)}</span></div>`
                                )
                                .join("")}
                            </div>`
                          : ""
                      }
                    `
                }
              </div>
              <label class="modal-desc" for="pool-timezone-input">${tHtml("联动默认时区（可选）")}</label>
              <input id="pool-timezone-input" class="modal-input" maxlength="64" placeholder="${tHtml("如 America/Los_Angeles（新绑定账号自动应用）")}" value="${escapeHtml(ppModal.timezoneDraft)}" ${saving ? "disabled" : ""} />
              <div class="preset-chips">
                ${TIMEZONE_PRESETS.map(
                  (p) =>
                    `<button class="preset-chip" data-pool-timezone-preset="${escapeHtml(p.value)}" type="button" ${saving ? "disabled" : ""}>${escapeHtml(t(p.label))}</button>`
                ).join("")}
              </div>
              <label class="pool-bypass-tun-row">
                <input id="pool-bypass-tun-checkbox" type="checkbox" ${ppModal.bypassTunDraft ? "checked" : ""} ${saving ? "disabled" : ""} />
                <span>${tHtml("绕过系统 TUN 直连节点（避免与小火箭/Clash 双层代理）")}</span>
              </label>
            </div>
            <div class="proxy-pool-col">
              <div class="pool-label-row">
                <span class="modal-desc">${tHtml("批量绑定账号（已选 {0} / {1}）", ppModal.selectedAccounts.length, poolAccounts.length)}</span>
                <div class="pool-quick-actions">
                  <button id="pool-select-all-btn" class="mini-link-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("全选")}</button>
                  <button id="pool-select-unassigned-btn" class="mini-link-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("仅未配代理")}</button>
                  <button id="pool-clear-select-btn" class="mini-link-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("清空")}</button>
                </div>
              </div>
              <div class="pool-account-list">
                ${
                  poolAccounts.length === 0
                    ? `<div class="modal-hint">${tHtml("暂无可绑定账号")}</div>`
                    : poolAccounts
                        .map((acc) => {
                          const checked = ppModal.selectedAccounts.some((k) => isSameKey(k, acc));
                          const pShort = providerMap.get(acc.providerId) ?? acc.providerId;
                          const currentPoolObj = ppModal.poolId
                            ? pools.find((p) => p.id === ppModal.poolId)
                            : undefined;
                          const pinnedName =
                            acc.proxyPoolId === ppModal.poolId && currentPoolObj
                              ? resolvePoolNodeDisplayName(currentPoolObj, acc.proxyPoolNodeId)
                              : null;
                          const otherPool =
                            acc.proxyPoolId && acc.proxyPoolId !== ppModal.poolId
                              ? pools.find((p) => p.id === acc.proxyPoolId)?.name
                              : null;
                          const badge = otherPool
                            ? `<span class="pool-acc-tag">${tHtml("池:{0}", escapeHtml(otherPool))}</span>`
                            : pinnedName
                              ? `<span class="pool-acc-tag" title="${tHtml("已在账号设置中固定此节点")}">${tHtml("固定:{0}", escapeHtml(pinnedName))}</span>`
                              : acc.proxyUrl
                                ? `<span class="pool-acc-tag">${tHtml("独立代理")}</span>`
                                : "";
                          return `
                            <label class="pool-account-item ${checked ? "checked" : ""}">
                              <input type="checkbox" data-pool-account-provider="${escapeHtml(acc.providerId)}" data-pool-account-uuid="${escapeHtml(acc.uuid)}" ${checked ? "checked" : ""} ${saving ? "disabled" : ""} />
                              <span class="pool-acc-tag">${escapeHtml(pShort)}</span>
                              <span class="pool-acc-name">${escapeHtml(localizeAlias(acc.alias))}</span>
                              ${badge}
                            </label>
                          `;
                        })
                        .join("")
                }
              </div>
              <div class="modal-hint">${tHtml(
                "支持端口区间与 Resin 粘性会话模板：用户名可用 {0}（自动派生为 {1}）、{2}、{3}、{4}。故障时自动切换池内节点，全部不可用时拦截保护不走直连。",
                "<code>{account}</code>",
                `<code>${tHtml("平台.账号ID")}</code>`,
                "<code>{provider}</code>",
                "<code>{short_uuid}</code>",
                "<code>{alias}</code>"
              )}</div>
            </div>
          </div>
          ${ppModal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(ppModal.error))}</div>` : ""}
          <div class="modal-footer">
            ${editing ? `<button id="pool-delete-btn" class="btn danger-outline left-action" type="button" ${saving ? "disabled" : ""}>${tHtml("删除此池")}</button>` : ""}
            <button id="modal-cancel-btn" class="btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消")}</button>
            <button id="modal-confirm-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${saving ? t("保存中...") : t("保存并应用")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "custom-provider") {
    const cpModal = modal;
    const saving = Boolean(cpModal.saving);
    const customList: CustomProviderRecord[] = state.customProviders ?? [];
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card group-knowledge-modal-card">
          <div class="modal-title">${tHtml("自定义隔离网页站点")}</div>
          ${panelHelpHtml("custom-provider")}
          <div class="modal-desc">${tHtml("添加任意 AI 网站（需 HTTPS），享受多号 Cookie 隔离与独立代理路由。")}</div>
          <div class="skill-presets-row custom-site-presets">
            <span class="skill-presets-label">${tHtml("常用站点预设：")}</span>
            ${CUSTOM_SITE_PRESETS.map(
              (preset, idx) =>
                `<button class="preset-chip" data-custom-site-preset="${idx}" type="button" ${saving ? "disabled" : ""}>${escapeHtml(preset.name)}</button>`
            ).join("")}
          </div>
          <div class="skill-editor-box">
            <div class="sync-inline-row">
              <input id="custom-site-name" class="modal-input" maxlength="32" placeholder="${tHtml("站点名称（如 ChatGPT）")}" value="${escapeHtml(cpModal.nameDraft)}" ${saving ? "disabled" : ""} />
              <input id="custom-site-short" class="modal-input" maxlength="12" placeholder="${tHtml("简称（如 GPT）")}" value="${escapeHtml(cpModal.shortNameDraft)}" ${saving ? "disabled" : ""} />
            </div>
            <input id="custom-site-url" class="modal-input" maxlength="256" placeholder="${tHtml("入口网址（如 https://chatgpt.com/）")}" value="${escapeHtml(cpModal.entryUrlDraft)}" ${saving ? "disabled" : ""} />
            <input id="custom-site-hosts" class="modal-input" maxlength="256" placeholder="${tHtml("附加 OAuth 登录域名（逗号分隔，如 accounts.google.com，可选）")}" value="${escapeHtml(cpModal.allowedHostsDraft)}" ${saving ? "disabled" : ""} />
            <div class="skill-editor-actions">
              <button id="custom-site-save-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${saving ? t("添加中...") : t("+ 添加自定义站点")}</button>
            </div>
          </div>
          ${
            customList.length > 0
              ? `<div class="ext-agent-list">
                  ${customList
                    .map(
                      (cp) => `
                    <div class="ext-agent-item">
                      <div class="ext-agent-main">
                        <div class="ext-agent-title">
                          <span>${escapeHtml(cp.name)}</span>
                          <span class="group-provider-tag" style="background:${customProviderBadgeColor(cp.id)};color:#fff">${escapeHtml(cp.shortName)}</span>
                        </div>
                        <div class="ext-agent-sub">${escapeHtml(cp.entryUrl)}</div>
                      </div>
                      <button class="mini-btn danger" data-delete-custom-provider="${escapeHtml(cp.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("删除")}</button>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : `<div class="modal-hint">${tHtml("暂未添加自定义站点")}</div>`
          }
          ${cpModal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(cpModal.error))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${tHtml("完成")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "prompt-templates") {
    const tModal = modal;
    const saving = Boolean(tModal.saving);
    const templates: PromptTemplate[] = state.promptTemplates ?? [];
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card group-knowledge-modal-card">
          <div class="modal-title">${tHtml("Prompt 工作室")}</div>
          ${panelHelpHtml("prompt")}
          <div class="modal-desc">${tHtml("在直聊或群聊输入框键入")} <code>/</code> ${tHtml("即可按指令缩写过滤并一键插入模板内容。")}</div>
          <div class="skill-editor-title">${tHtml("提示词库（点击插入到输入框）")}</div>
          <div class="tpl-list">
            ${PROMPT_LIBRARY.map((item, idx) => `
              <div class="tpl-item">
                <div class="tpl-item-main">
                  <div class="tpl-item-head">
                    <span class="wx-brand-tag">${tHtml(item.categoryKey)}</span>
                    <span class="tpl-title">${tHtml(item.titleKey)}</span>
                  </div>
                  <div class="tpl-preview">${tHtml(item.contentKey)}</div>
                </div>
                <div class="tpl-item-ops">
                  <button class="mini-btn" data-prompt-lib-idx="${idx}" type="button">${tHtml("插入")}</button>
                </div>
              </div>`).join("")}
          </div>
          <div class="skill-editor-title">${tHtml("我的模板")}</div>
          <div class="tpl-list">
            ${
              templates.length === 0
                ? `<div class="modal-hint">${tHtml("暂无模板，可在下方新增。")}</div>`
                : templates
                    .map(
                      (t) => `
                    <div class="tpl-item">
                      <div class="tpl-item-main">
                        <div class="tpl-item-head">
                          <code class="tpl-shortcut">/${escapeHtml(t.shortcut)}</code>
                          <span class="tpl-title">${escapeHtml(t.title)}</span>
                        </div>
                        <div class="tpl-preview">${escapeHtml(t.content)}</div>
                      </div>
                      <div class="tpl-item-ops">
                        <button class="mini-btn" data-insert-tpl-id="${escapeHtml(t.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("插入")}</button>
                        <button class="mini-btn" data-edit-tpl-id="${escapeHtml(t.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("编辑")}</button>
                        <button class="mini-btn danger" data-delete-tpl-id="${escapeHtml(t.id)}" type="button" ${saving ? "disabled" : ""}>${tHtml("删除")}</button>
                      </div>
                    </div>
                  `
                    )
                    .join("")
            }
          </div>
          <div class="skill-editor-box">
            <div class="ext-form-head">
              <span class="skill-editor-title">${tModal.editingId ? t("编辑模板") : t("新增模板")}</span>
            </div>
            <div class="sync-inline-row">
              <input id="tpl-shortcut-input" class="modal-input" maxlength="24" placeholder="${tHtml("指令缩写（如 sum / tr / code）")}" value="${escapeHtml(tModal.shortcutDraft)}" ${saving ? "disabled" : ""} />
              <input id="tpl-title-input" class="modal-input" maxlength="40" placeholder="${tHtml("模板名称（如 总结要点）")}" value="${escapeHtml(tModal.titleDraft)}" ${saving ? "disabled" : ""} />
            </div>
            <textarea id="tpl-content-input" class="modal-textarea" rows="3" maxlength="2000" placeholder="${tHtml("输入提示词正文内容…")}" ${saving ? "disabled" : ""}>${escapeHtml(tModal.contentDraft)}</textarea>
            <div class="skill-editor-actions">
              ${tModal.editingId ? `<button id="tpl-cancel-edit-btn" class="mini-btn" type="button" ${saving ? "disabled" : ""}>${tHtml("取消编辑")}</button>` : ""}
              <button id="tpl-save-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${saving ? t("保存中...") : tModal.editingId ? t("保存修改") : t("+ 新增模板")}</button>
            </div>
          </div>
          ${tModal.error ? `<div id="modal-error-box" class="update-error-box" role="alert">${escapeHtml(localizeBackendText(tModal.error))}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button" ${saving ? "disabled" : ""}>${tHtml("完成")}</button>
          </div>
        </div>
      </div>
    `;
  }

  if (modal.kind === "task-board") {
    const tbModal = modal;
    const group = state.groupChats.find((g) => g.id === tbModal.groupId);
    const members = (group?.members ?? []).map((m) => ({ key: m, meta: resolveMemberMeta(state, m) }));
    const tasks = group ? loadGroupTasks(group.id) : [];
    const columns: Array<{ status: TaskStatus; label: string }> = [
      { status: "todo", label: t("待办") },
      { status: "doing", label: t("进行中") },
      { status: "done", label: t("已完成") },
    ];
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card">
          <div class="modal-title">${tHtml("任务看板")}${group ? ` · ${escapeHtml(group.name)}` : ""}</div>
          <div class="modal-desc">${tHtml("工头派活、员工干活：创建任务并指派给成员，点「发送到群聊」会 @ 对应成员开始处理。")}</div>
          <div class="task-create-row">
            <input id="task-title-input" class="modal-input" maxlength="200" placeholder="${tHtml("任务内容，例如：整理本周选题清单")}" value="${escapeHtml(tbModal.titleDraft)}" />
            <select id="task-assignee-select" class="modal-input task-assignee-select">
              ${members.map(({ key, meta }) => {
                const val = `${key.providerId}:${key.uuid}`;
                return `<option value="${escapeHtml(val)}" ${tbModal.assigneeKey === val ? "selected" : ""}>${escapeHtml(meta.alias)}</option>`;
              }).join("")}
            </select>
            <button id="task-create-btn" class="btn primary" type="button" ${members.length === 0 ? "disabled" : ""}>${tHtml("派任务")}</button>
          </div>
          ${tbModal.error ? `<div class="modal-hint" style="color:#dc2626">${escapeHtml(tbModal.error)}</div>` : ""}
          <div class="task-board-columns">
            ${columns.map((col) => `
              <div class="task-column">
                <div class="task-column-title">${escapeHtml(col.label)} (${tasks.filter((task) => task.status === col.status).length})</div>
                ${tasks.filter((task) => task.status === col.status).map((task) => `
                  <div class="task-card">
                    <div class="task-card-title">${escapeHtml(task.title)}</div>
                    <div class="dash-sub-note">${tHtml("负责人：{0}", escapeHtml(task.assigneeName))}</div>
                    <div class="task-card-ops">
                      ${task.status !== "done" ? `<button class="mini-btn" data-task-send="${escapeHtml(task.id)}" type="button" ${tbModal.sendingTaskId ? "disabled" : ""}>${tbModal.sendingTaskId === task.id ? t("发送中…") : t("发送到群聊")}</button>` : ""}
                      ${task.status === "todo" ? `<button class="mini-btn" data-task-move="${escapeHtml(task.id)}:doing" type="button">${tHtml("开始")}</button>` : ""}
                      ${task.status === "doing" ? `<button class="mini-btn" data-task-move="${escapeHtml(task.id)}:done" type="button">${tHtml("完成")}</button>` : ""}
                      ${task.status === "done" ? `<button class="mini-btn" data-task-move="${escapeHtml(task.id)}:todo" type="button">${tHtml("重开")}</button>` : ""}
                      <button class="mini-btn danger-text" data-task-delete="${escapeHtml(task.id)}" type="button">${tHtml("删除")}</button>
                    </div>
                  </div>`).join("") || `<div class="modal-hint">${tHtml("暂无任务")}</div>`}
              </div>`).join("")}
          </div>
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "skill-center") {
    const scModal = modal;
    const own = loadOwnSkills();
    const visible = scModal.category === "mine"
      ? own
      : [...BUILTIN_SKILLS.filter((sk) => sk.category === scModal.category), ...own.filter((sk) => sk.category === scModal.category)];
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card">
          <div class="modal-title">${tHtml("技能中心")}</div>
          ${panelHelpHtml("skill")}
          <div class="modal-desc">${tHtml("浏览分类技能预设，或用技能构建器创建自己的技能；应用到群聊后会注入 AI 聊天的开场指令。")}</div>
          <div class="dash-filters-row">
            <div class="dash-filter-group">
              ${SKILL_CATEGORIES.map((cat) => `<button class="wx-tool-chip ${scModal.category === cat.id ? "active" : ""}" data-skill-cat="${cat.id}" type="button">${tHtml(cat.labelKey)}</button>`).join("")}
              <button class="wx-tool-chip ${scModal.category === "mine" ? "active" : ""}" data-skill-cat="mine" type="button">${tHtml("我的技能")} (${own.length})</button>
            </div>
            <select id="skill-group-select" class="modal-input task-assignee-select">
              ${state.groupChats.map((g) => `<option value="${escapeHtml(g.id)}" ${scModal.groupId === g.id ? "selected" : ""}>${escapeHtml(g.name)}</option>`).join("")}
            </select>
          </div>
          <div class="tpl-list">
            ${visible.length === 0 ? `<div class="modal-hint">${tHtml("暂无技能，在下方创建你的第一个技能。")}</div>` : visible.map((sk) => `
              <div class="tpl-item">
                <div class="tpl-item-main">
                  <div class="tpl-item-head">
                    <span class="tpl-title">${sk.builtin ? tHtml(sk.name) : escapeHtml(sk.name)}</span>
                    ${sk.builtin ? `<span class="wx-brand-tag">${tHtml("内置")}</span>` : ""}
                  </div>
                  <div class="tpl-preview">${sk.builtin ? tHtml(sk.description) : escapeHtml(sk.description || sk.content)}</div>
                </div>
                <div class="tpl-item-ops">
                  <button class="mini-btn" data-skill-apply="${escapeHtml(sk.id)}" type="button" ${state.groupChats.length === 0 ? "disabled" : ""}>${tHtml("应用到群聊")}</button>
                  <button class="mini-btn" data-skill-transfer="${escapeHtml(sk.id)}" type="button" ${state.groupChats.length === 0 ? "disabled" : ""}>${tHtml("转移给成员")}</button>
                  <button class="mini-btn" data-skill-export="${escapeHtml(sk.id)}" type="button">${tHtml("导出 JSON")}</button>
                  ${sk.builtin ? "" : `<button class="mini-btn" data-skill-edit="${escapeHtml(sk.id)}" type="button">${tHtml("编辑")}</button>
                  <button class="mini-btn danger-text" data-skill-delete="${escapeHtml(sk.id)}" type="button">${tHtml("删除")}</button>`}
                </div>
              </div>`).join("")}
          </div>
          <div class="skill-editor-box">
            <div class="skill-editor-title">${scModal.editingId ? t("编辑技能") : t("技能构建器：创建自己的技能")}</div>
            <div class="sync-inline-row">
              <input id="skill-name-input" class="modal-input" maxlength="48" placeholder="${tHtml("技能名称")}" value="${escapeHtml(scModal.nameDraft)}" />
              <input id="skill-desc-input" class="modal-input" maxlength="120" placeholder="${tHtml("简短说明（选填）")}" value="${escapeHtml(scModal.descDraft)}" />
              <select id="skill-category-select" class="modal-input task-assignee-select">
                ${SKILL_CATEGORIES.map((cat) => `<option value="${cat.id}" ${scModal.categoryDraft === cat.id ? "selected" : ""}>${tHtml(cat.labelKey)}</option>`).join("")}
              </select>
            </div>
            <textarea id="skill-content-input" class="modal-textarea" rows="3" maxlength="2000" placeholder="${tHtml("技能指令原文，例如：你是一名…请按…输出")}">${escapeHtml(scModal.contentDraft)}</textarea>
            <div class="skill-editor-actions">
              ${scModal.editingId ? `<button id="skill-cancel-edit-btn" class="mini-btn" type="button">${tHtml("取消编辑")}</button>` : ""}
              <button id="skill-save-btn" class="btn primary" type="button">${scModal.editingId ? t("保存修改") : t("创建技能")}</button>
            </div>
          </div>
          <div class="skill-editor-box">
            <div class="skill-editor-title">${tHtml("转移技能 / 导入导出")}</div>
            <div class="sync-inline-row">
              <select id="skill-transfer-member-select" class="modal-input task-assignee-select">
                <option value="">${tHtml("转移给：群里全部成员")}</option>
                ${(state.groupChats.find((g) => g.id === scModal.groupId)?.members ?? []).map((m) => {
                  const val = `${m.providerId}:${m.uuid}`;
                  return `<option value="${escapeHtml(val)}" ${scModal.transferMemberKey === val ? "selected" : ""}>${escapeHtml(resolveMemberMeta(state, m).alias)}</option>`;
                }).join("")}
              </select>
              <button id="skill-import-btn" class="btn" type="button">${tHtml("导入技能 JSON")}</button>
            </div>
            <textarea id="skill-share-input" class="modal-textarea" rows="3" placeholder="${tHtml("技能 JSON（导出后复制，或粘贴导入）")}">${escapeHtml(scModal.shareDraft)}</textarea>
            <div class="modal-hint">${tHtml("转移会把技能指令发到所选群聊并 @ 目标成员；预计约 {0} Token。", estimateTokens(scModal.shareDraft || "x".repeat(400)))}</div>
          </div>
          ${scModal.error ? `<div class="modal-hint" style="color:#dc2626">${escapeHtml(scModal.error)}</div>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "poll") {
    const pModal = modal;
    const group = state.groupChats.find((g) => g.id === pModal.groupId);
    const polls = group ? loadGroupPolls(group.id) : [];
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card">
          <div class="modal-title">${tHtml("群投票")}${group ? ` · ${escapeHtml(group.name)}` : ""}</div>
          <div class="modal-desc">${tHtml("创建投票后会发到群聊并 @ 全部成员；成员回复「PILIH: 序号」即可，点统计按钮自动计票。")}</div>
          <input id="poll-question-input" class="modal-input" maxlength="200" placeholder="${tHtml("投票问题")}" value="${escapeHtml(pModal.questionDraft)}" />
          <textarea id="poll-options-input" class="modal-textarea" rows="4" placeholder="${tHtml("每行一个选项（2-8 个）")}">${escapeHtml(pModal.optionsDraft)}</textarea>
          <div class="skill-editor-actions">
            <button id="poll-create-btn" class="btn primary" type="button" ${pModal.sending || !group ? "disabled" : ""}>${pModal.sending ? t("发送中…") : t("创建并发送到群聊")}</button>
            <span class="modal-hint">${tHtml("预计约 {0} Token", estimateTokens(pModal.questionDraft + pModal.optionsDraft) + 30)}</span>
          </div>
          ${pModal.error ? `<div class="modal-hint" style="color:#dc2626">${escapeHtml(pModal.error)}</div>` : ""}
          <div class="tpl-list">
            ${polls.length === 0 ? `<div class="modal-hint">${tHtml("暂无投票")}</div>` : polls.map((poll) => {
              const counts = poll.options.map((_, i) => Object.values(poll.votes).filter((v) => v === i).length);
              const total = counts.reduce((a, b) => a + b, 0);
              return `
              <div class="tpl-item" style="display:block">
                <div class="tpl-item-head"><span class="tpl-title">${escapeHtml(poll.question)}</span>
                ${poll.closed ? `<span class="wx-brand-tag">${tHtml("已结束")}</span>` : ""}</div>
                ${poll.options.map((opt, i) => `
                  <div class="poll-option-row">
                    <button class="mini-btn" data-poll-vote="${escapeHtml(poll.id)}:${i}" type="button" ${poll.closed ? "disabled" : ""}>${i + 1}. ${escapeHtml(opt)}</button>
                    <div class="quota-bar" style="flex:1"><div class="quota-bar-fill healthy" style="width:${total ? Math.round((counts[i] / total) * 100) : 0}%"></div></div>
                    <span>${counts[i]}${total ? ` (${Math.round((counts[i] / total) * 100)}%)` : ""}</span>
                  </div>`).join("")}
                <div class="task-card-ops">
                  <button class="mini-btn" data-poll-count="${escapeHtml(poll.id)}" type="button">${tHtml("统计成员回复")}</button>
                  ${poll.closed ? "" : `<button class="mini-btn" data-poll-close="${escapeHtml(poll.id)}" type="button">${tHtml("结束投票")}</button>`}
                  <button class="mini-btn danger-text" data-poll-delete="${escapeHtml(poll.id)}" type="button">${tHtml("删除")}</button>
                </div>
              </div>`;
            }).join("")}
          </div>
          <div class="modal-footer"><button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button></div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "content-stock") {
    const csModal = modal;
    const q = csModal.searchDraft.trim().toLowerCase();
    const items = loadContentStock().filter(
      (x) => !q || x.title.toLowerCase().includes(q) || x.body.toLowerCase().includes(q) || x.tags.some((tag) => tag.toLowerCase().includes(q))
    );
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card">
          <div class="modal-title">${tHtml("内容库存")}</div>
          ${panelHelpHtml("stock")}
          <div class="modal-desc">${tHtml("保存文案片段与标题，带标签搜索，一键插入群聊输入框；可导出/导入 JSON。")}</div>
          <input id="stock-search-input" class="modal-input" placeholder="${tHtml("搜索标题、正文或标签…")}" value="${escapeHtml(csModal.searchDraft)}" />
          <div class="tpl-list">
            ${items.length === 0 ? `<div class="modal-hint">${tHtml("暂无内容，在下方新增。")}</div>` : items.map((x) => `
              <div class="tpl-item">
                <div class="tpl-item-main">
                  <div class="tpl-item-head"><span class="tpl-title">${escapeHtml(x.title || x.body.slice(0, 40))}</span>
                  ${x.tags.map((tag) => `<span class="wx-brand-tag">${escapeHtml(tag)}</span>`).join("")}</div>
                  <div class="tpl-preview">${escapeHtml(x.body.slice(0, 160))}</div>
                </div>
                <div class="tpl-item-ops">
                  <button class="mini-btn" data-stock-insert="${escapeHtml(x.id)}" type="button">${tHtml("插入输入框")}</button>
                  <button class="mini-btn" data-stock-edit="${escapeHtml(x.id)}" type="button">${tHtml("编辑")}</button>
                  <button class="mini-btn danger-text" data-stock-delete="${escapeHtml(x.id)}" type="button">${tHtml("删除")}</button>
                </div>
              </div>`).join("")}
          </div>
          <div class="skill-editor-box">
            <div class="skill-editor-title">${csModal.editingId ? t("编辑内容") : t("新增内容")}</div>
            <div class="sync-inline-row">
              <input id="stock-title-input" class="modal-input" maxlength="120" placeholder="${tHtml("标题")}" value="${escapeHtml(csModal.titleDraft)}" />
              <input id="stock-tags-input" class="modal-input" maxlength="120" placeholder="${tHtml("标签（逗号分隔）")}" value="${escapeHtml(csModal.tagsDraft)}" />
            </div>
            <textarea id="stock-body-input" class="modal-textarea" rows="3" maxlength="8000" placeholder="${tHtml("正文…")}">${escapeHtml(csModal.bodyDraft)}</textarea>
            <div class="skill-editor-actions">
              ${csModal.editingId ? `<button id="stock-cancel-edit-btn" class="mini-btn" type="button">${tHtml("取消编辑")}</button>` : ""}
              <button id="stock-save-btn" class="btn primary" type="button">${csModal.editingId ? t("保存修改") : t("保存到库存")}</button>
              <button id="stock-export-btn" class="btn" type="button">${tHtml("导出 JSON")}</button>
              <button id="stock-import-btn" class="btn" type="button">${tHtml("导入 JSON")}</button>
            </div>
            <textarea id="stock-share-input" class="modal-textarea" rows="2" placeholder="${tHtml("库存 JSON（导出后复制，或粘贴导入）")}">${escapeHtml(csModal.shareDraft)}</textarea>
          </div>
          ${csModal.error ? `<div class="modal-hint" style="color:#dc2626">${escapeHtml(csModal.error)}</div>` : ""}
          <div class="modal-footer"><button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button></div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "bridge") {
    const bModal = modal;
    const cfg = bModal.cfg;
    const forwardGroup = state.groupChats.find((g) => g.id === bModal.groupId);
        const bridgeSql = [
      "create table if not exists public.app_data (",
      "  key text primary key,",
      "  value text not null",
      ");",
      "alter table public.app_data enable row level security;",
      'create policy "bridge baca" on public.app_data',
      "  for select to anon using (key = 'museBridge');",
      'create policy "bridge tulis" on public.app_data',
      "  for update to anon using (key = 'museBridge')",
      "  with check (key = 'museBridge');",
      "insert into public.app_data (key, value)",
      "values ('museBridge', '{\"seq\":0,\"messages\":[],\"members\":[]}')",
      "on conflict (key) do nothing;",
    ].join("\n");
    const planAliases = (forwardGroup?.members ?? []).map((m) => resolveMemberMeta(state, m).alias);
    const plan = planBridgeForward(bModal.messages, cfg, planAliases);
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card">
          <div class="modal-title">${tHtml("外部桥接")}</div>
          ${panelHelpHtml("bridge")}
          <div class="modal-desc">${tHtml("用你自己的 Supabase 或 Telegram Bot 把外部群聊接进来。密钥只保存在本机。")}</div>
          <div class="dash-filter-group" style="margin-bottom:10px">
            <button class="wx-tool-chip ${cfg.mode === "supabase" ? "active" : ""}" data-bridge-mode="supabase" type="button">Supabase</button>
            <button class="wx-tool-chip ${cfg.mode === "telegram" ? "active" : ""}" data-bridge-mode="telegram" type="button">Telegram</button>
          </div>
          <div class="skill-editor-actions"><button id="bridge-tutorial-btn" class="btn" type="button">${tHtml(bModal.tutorialOpen ? "收起教程" : "设置教程（Supabase / Telegram）")}</button></div>
          ${bModal.tutorialOpen ? (cfg.mode === "supabase" ? `
          <div class="modal-hint" style="text-align:left;line-height:1.7">
            <b>${tHtml("Supabase 设置步骤")}</b><br/>
            1. ${tHtml("在 supabase.com 创建免费项目（建议专用项目）。")}<br/>
            2. ${tHtml("打开 SQL Editor，粘贴下方 SQL 并运行一次（建表 + museBridge 初始行 + 策略；没有初始行，第一条消息存不进去）。")}<br/>
            3. ${tHtml("在 Project Settings → API 复制 Project URL 和 anon public key。")}<br/>
            4. ${tHtml("回到这里填 URL + anon key + 显示名，保存配置，然后点测试连接。")}<br/>
            <span style="color:#dc2626">${tHtml("警告：anon key 等同房间钥匙，谁拿到谁能读写；只填在本机，不要发到任何聊天。")}</span>
          </div>
          <textarea id="bridge-sql" class="modal-textarea" rows="8" readonly>${escapeHtml(bridgeSql)}</textarea>
          <div class="skill-editor-actions">
            <button id="bridge-copy-sql-btn" class="btn" type="button">${tHtml("复制 SQL")}</button>
            <button id="bridge-test-btn" class="btn primary" type="button" ${bModal.busy ? "disabled" : ""}>${tHtml("测试连接")}</button>
          </div>` : `
          <div class="modal-hint" style="text-align:left;line-height:1.7">
            <b>${tHtml("Telegram 设置步骤")}</b><br/>
            1. ${tHtml("私聊 @BotFather，发送 /newbot，按提示创建机器人并保存 Bot Token。")}<br/>
            2. ${tHtml("把机器人拉进你的 Telegram 群（需要时设为管理员）。")}<br/>
            3. ${tHtml("在 @BotFather 发送 /setprivacy，选你的机器人，点 Disable（否则机器人读不到群消息）。")}<br/>
            4. ${tHtml("在群里随便发一条消息，再用 @getidsbot 等工具查群 Chat ID（负数，如 -1001234567890）。")}<br/>
            5. ${tHtml("回到这里填 Bot Token + Chat ID + 显示名，保存配置，然后点测试连接。")}<br/>
            <b>${tHtml("Telegram 多机器人讨论")}</b><br/>
            6. ${tHtml("多机器人讨论：为每个 Agent 在 @BotFather 各建一个机器人（/newbot），逐个 /setprivacy 选 Disable，把所有机器人拉进同一个群。")}<br/>
            7. ${tHtml("回到下方「Telegram 多机器人讨论」逐个填名称、Token、绑定本地群成员，填共享 Chat ID，写主题点开始讨论；或让真人在群里发消息后点「从最新真人消息开始」。")}<br/>
            8. ${tHtml("注意：机器人看不到彼此的消息，讨论由本应用中转，应用关闭讨论即停；每轮只传主题+上一轮摘要（≤300字）省 Token。")}<br/>
            <span style="color:#dc2626">${tHtml("警告：Bot Token 等同机器人钥匙，只填在本机，不要发到任何聊天；若该 Bot 设置过 webhook，这里收不到消息。")}</span>
          </div>
          <div class="skill-editor-actions">
            <button id="bridge-test-btn" class="btn primary" type="button" ${bModal.busy ? "disabled" : ""}>${tHtml("测试连接")}</button>
          </div>`) : ""}
          ${cfg.mode === "supabase" ? `
          <div class="sync-inline-row">
            <input id="bridge-sb-url" class="modal-input" placeholder="https://xxxx.supabase.co" value="${escapeHtml(cfg.supabaseUrl)}" />
            <input id="bridge-sb-key" class="modal-input" type="password" placeholder="${tHtml("anon key（只存本机）")}" value="${escapeHtml(cfg.supabaseAnonKey)}" />
          </div>` : `
          <div class="sync-inline-row">
            <input id="bridge-tg-token" class="modal-input" type="password" placeholder="${tHtml("Bot Token（只存本机）")}" value="${escapeHtml(cfg.telegramBotToken)}" />
            <input id="bridge-tg-chat" class="modal-input" placeholder="${tHtml("Chat ID")}" value="${escapeHtml(cfg.telegramChatId)}" />
          </div>`}
          <div class="sync-inline-row">
            <input id="bridge-name" class="modal-input" maxlength="40" placeholder="${tHtml("我的显示名")}" value="${escapeHtml(cfg.displayName)}" />
            <select id="bridge-group-select" class="modal-input task-assignee-select">
              ${state.groupChats.map((g) => `<option value="${escapeHtml(g.id)}" ${bModal.groupId === g.id ? "selected" : ""}>${escapeHtml(g.name)}</option>`).join("")}
            </select>
          </div>
          <label class="setting-row"><span class="setting-label">${tHtml("省 Token 模式（默认开：只拉新消息、上下文≤500字、回复限长）")}</span>
            <input id="bridge-token-saver" class="setting-checkbox" type="checkbox" ${cfg.tokenSaver ? "checked" : ""} /></label>
          <label class="setting-row"><span class="setting-label">${tHtml("仅被 @ 的成员回复")}</span>
            <input id="bridge-mention-only" class="setting-checkbox" type="checkbox" ${cfg.mentionOnly ? "checked" : ""} /></label>
          <label class="setting-row"><span class="setting-label">${tHtml("自动刷新（间隔自适应，空闲时拉长）")}</span>
            <input id="bridge-auto-poll" class="setting-checkbox" type="checkbox" ${cfg.autoPoll ? "checked" : ""} /></label>
          <label class="setting-row"><span class="setting-label">${tHtml("自动转发新消息（合并等待，避免逐条耗 Token）")}</span>
            <input id="bridge-auto-forward" class="setting-checkbox" type="checkbox" ${cfg.autoForward ? "checked" : ""} /></label>
          <label class="setting-row"><span class="setting-label">${tHtml("忽略机器人/系统/短回复（ok、谢谢、表情）")}</span>
            <input id="bridge-ignore-noise" class="setting-checkbox" type="checkbox" ${cfg.ignoreNoise ? "checked" : ""} /></label>
          <div class="sync-inline-row">
            <label class="modal-hint">${tHtml("每小时最多回复")}<input id="bridge-max-hour" class="modal-input" type="number" min="1" max="200" value="${cfg.maxRepliesPerHour}" /></label>
            <label class="modal-hint">${tHtml("每位发送者每小时上限")}<input id="bridge-per-sender" class="modal-input" type="number" min="1" max="50" value="${cfg.perSenderPerHour}" /></label>
          </div>
          <div class="sync-inline-row">
            <label class="modal-hint">${tHtml("超过此 Token 需确认")}<input id="bridge-confirm-over" class="modal-input" type="number" min="0" max="5000" step="50" value="${cfg.confirmOverTokens}" /></label>
            <label class="modal-hint">${tHtml("回复字数上限")}<input id="bridge-reply-words" class="modal-input" type="number" min="20" max="500" step="10" value="${cfg.replyMaxWords}" /></label>
          </div>
          <div class="modal-hint">${tHtml("预算：本小时已转发 {0}/{1} 次 · 待转发新消息 {2} 条 · 已跳过噪声 {3} 条 · 限流 {4} 条", plan.repliesLastHour, cfg.maxRepliesPerHour, plan.delta.length, plan.skippedNoise, plan.skippedRateLimited)}${bModal.batchPending ? ` · ${tHtml("合并等待中…")}` : ""}</div>
          <div class="skill-editor-actions">
            <button id="bridge-save-btn" class="btn" type="button">${tHtml("保存配置")}</button>
            <button id="bridge-refresh-btn" class="btn primary" type="button" ${bModal.busy ? "disabled" : ""}>${bModal.busy ? t("处理中…") : t("拉取新消息")}</button>
            <button id="bridge-forward-btn" class="btn" type="button" ${bModal.busy || !forwardGroup || plan.delta.length === 0 ? "disabled" : ""}>${tHtml(bModal.confirmEst ? "确认转发（约 {0} Token）" : "转发新消息到本地群聊", bModal.confirmEst ?? 0)}</button>
            <span class="modal-hint">${tHtml("仅新消息，预计约 {0} Token", plan.estTokens)}</span>
          </div>
          ${bModal.members.length ? `<div class="modal-hint">${tHtml("成员：{0}", escapeHtml(bModal.members.join("、")))}</div>` : ""}
          ${bModal.notice ? `<div class="modal-hint">${escapeHtml(bModal.notice)}</div>` : ""}
          ${bModal.error ? `<div class="modal-hint" style="color:#dc2626">${escapeHtml(bModal.error)}</div>` : ""}
          <div class="tpl-list">
            ${bModal.messages.length === 0 ? `<div class="modal-hint">${tHtml("暂无桥接消息，先保存配置并拉取。")}</div>` : bModal.messages.slice(-30).map((m) => `
              <div class="tpl-item"><div class="tpl-item-main">
                <div class="tpl-item-head"><span class="tpl-title">${escapeHtml(m.sender)}</span></div>
                <div class="tpl-preview">${escapeHtml(m.text.slice(0, 300))}</div>
              </div></div>`).join("")}
          </div>
          <textarea id="bridge-send-input" class="modal-textarea" rows="2" maxlength="2000" placeholder="${tHtml("发送到外部群聊…")}">${escapeHtml(bModal.sendDraft)}</textarea>
          <div class="skill-editor-actions">
            <button id="bridge-send-btn" class="btn primary" type="button" ${bModal.busy ? "disabled" : ""}>${tHtml("发送")}</button>
            <span class="modal-hint">${tHtml("预计约 {0} Token", estimateTokens(bModal.sendDraft))}</span>
          </div>
          ${cfg.mode === "telegram" ? `
          <div class="modal-title" style="margin-top:14px">${tHtml("Telegram 多机器人讨论")}</div>
          <div class="modal-desc">${tHtml("每个机器人绑定一个本地群成员。机器人彼此看不到对方消息，由本应用轮流提问并用各自机器人发回群里。应用必须保持打开。")}</div>
          <div class="sync-inline-row">
            <input id="tgmb-chat-id" class="modal-input" placeholder="${tHtml("共享群 Chat ID")}" value="${escapeHtml(bModal.multiBot.chatId || cfg.telegramChatId)}" />
            <input id="tgmb-topic" class="modal-input" maxlength="300" placeholder="${tHtml("讨论主题（例如：要不要做 X？）")}" value="${escapeHtml(bModal.multiBot.topicDraft)}" />
          </div>
          ${bModal.multiBot.bots.map((bot) => `
          <div class="sync-inline-row">
            <input class="modal-input" data-tgmb-name="${escapeHtml(bot.id)}" maxlength="40" placeholder="${tHtml("机器人名称")}" value="${escapeHtml(bot.name)}" />
            <input class="modal-input" data-tgmb-token="${escapeHtml(bot.id)}" type="password" placeholder="${tHtml("Bot Token（只存本机）")}" value="${escapeHtml(bot.token)}" />
            <select class="modal-input task-assignee-select" data-tgmb-member="${escapeHtml(bot.id)}" title="${tHtml("绑定成员")}">
              <option value="">${tHtml("未绑定")}</option>
              ${(forwardGroup?.members ?? []).map((m) => {
                const meta = resolveMemberMeta(state, m);
                const key = `${m.providerId}:${m.uuid}`;
                return `<option value="${escapeHtml(key)}" ${bot.memberKey === key ? "selected" : ""}>${escapeHtml(meta.alias)} (${escapeHtml(meta.providerShort)})</option>`;
              }).join("")}
            </select>
            <button class="mini-btn" data-tgmb-del="${escapeHtml(bot.id)}" type="button" ${tgDiscussion.running ? "disabled" : ""}>${tHtml("删除机器人")}</button>
          </div>`).join("")}
          ${!forwardGroup ? `<div class="modal-hint" style="color:#dc2626">${tHtml("请先选择一个本地群聊，并把机器人绑定到群成员。")}</div>` : ""}
          <div class="sync-inline-row">
            <label class="modal-hint">${tHtml("轮次上限")}<input id="tgmb-hops" class="modal-input" type="number" min="1" max="20" value="${bModal.multiBot.hopLimit}" /></label>
            <label class="modal-hint">${tHtml("轮次间隔（秒）")}<input id="tgmb-delay" class="modal-input" type="number" min="0" max="30" value="${bModal.multiBot.delaySecs}" /></label>
          </div>
          <label class="setting-row"><span class="setting-label">${tHtml("有人发消息时自动开始讨论")}</span>
            <input id="tgmb-auto" class="setting-checkbox" type="checkbox" ${bModal.multiBot.autoStartOnHuman ? "checked" : ""} /></label>
          <div class="skill-editor-actions">
            <button id="tgmb-add-btn" class="btn" type="button" ${tgDiscussion.running || bModal.multiBot.bots.length >= MAX_TG_BOTS ? "disabled" : ""}>${tHtml("添加机器人")}</button>
            <button id="tgmb-start-btn" class="btn primary" type="button" ${tgDiscussion.running ? "disabled" : ""}>${tHtml("开始讨论")}</button>
            <button id="tgmb-human-btn" class="btn" type="button" ${tgDiscussion.running ? "disabled" : ""}>${tHtml("从最新真人消息开始")}</button>
            ${tgDiscussion.running ? `<button id="tgmb-stop-btn" class="btn" type="button">${tHtml("停止讨论")}</button>
            <span class="modal-hint">${tHtml("讨论进行中：第 {0} 轮 · 预计约 {1} Token", tgDiscussion.turn, tgDiscussion.totalEst)}</span>` : ""}
          </div>
          ${tgDiscussion.log.length ? `<div class="tpl-list">${tgDiscussion.log.slice(-12).map((line) => `
            <div class="tpl-item"><div class="tpl-item-main"><div class="tpl-preview">${escapeHtml(line)}</div></div></div>`).join("")}
          </div>` : ""}` : ""}
          <div class="modal-hint" style="color:#dc2626">${tHtml("警告：anon key / Bot Token 等同房间钥匙，不要分享给任何人；Supabase 房间谁有钥匙谁能读写。")}</div>
          <div class="modal-footer"><button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button></div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "dev-tools") {
    const dtModal = modal;
    const tool = DEV_TOOLS.find((x) => x.id === dtModal.tool) ?? DEV_TOOLS[0];
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card">
          <div class="modal-title">${tHtml("开发者工具")}</div>
          ${panelHelpHtml("dev")}
          <div class="modal-desc">${tHtml("本地小工具，输入内容不会离开本机。")}</div>
          <div class="dash-filter-group" style="flex-wrap:wrap;margin-bottom:10px">
            ${DEV_TOOLS.map((x) => `<button class="wx-tool-chip ${dtModal.tool === x.id ? "active" : ""}" data-dev-tool="${x.id}" type="button">${tHtml(x.labelKey)}</button>`).join("")}
          </div>
          ${tool.needsInput ? `<textarea id="dev-tool-input" class="modal-textarea" rows="4" placeholder="${tHtml("输入内容…")}">${escapeHtml(dtModal.inputDraft)}</textarea>` : ""}
          <div class="skill-editor-actions">
            <button id="dev-tool-run-btn" class="btn primary" type="button" ${dtModal.busy ? "disabled" : ""}>${dtModal.busy ? t("处理中…") : t("运行")}</button>
            ${dtModal.output ? `<button id="dev-tool-copy-btn" class="btn" type="button">${tHtml("复制结果")}</button>` : ""}
          </div>
          ${dtModal.error ? `<div class="modal-hint" style="color:#dc2626">${escapeHtml(dtModal.error)}</div>` : ""}
          ${dtModal.output ? `<textarea id="dev-tool-output" class="modal-textarea" rows="5" readonly>${escapeHtml(dtModal.output)}</textarea>` : ""}
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "quota-stats") {
    const qModal = modal;
    const items = collectAccountHealth(state).map((item) => {
      const rem = item.quotaRemaining;
      const quotaState = resolveQuotaState(item.acc);
      const level: "healthy" | "low" | "empty" | "unknown" =
        rem === 0 || quotaState.status === "critical" ? "empty"
        : rem === null ? "unknown"
        : rem <= ACCOUNT_HEALTH_LOW_QUOTA_PERCENT ? "low" : "healthy";
      return { ...item, level };
    }).sort((a, b) => (a.quotaRemaining ?? 101) - (b.quotaRemaining ?? 101));
    const counts = {
      healthy: items.filter((i) => i.level === "healthy").length,
      low: items.filter((i) => i.level === "low").length,
      empty: items.filter((i) => i.level === "empty").length,
      unknown: items.filter((i) => i.level === "unknown").length,
    };
    const known = items.filter((i) => i.quotaRemaining !== null);
    const avg = known.length ? Math.round(known.reduce((sum, i) => sum + (i.quotaRemaining ?? 0), 0) / known.length) : null;
    const lastChecked = qModal.lastCheckedAt ?? quotaStatsLastCheckedAt();
    const levelLabel = (level: string) =>
      level === "healthy" ? t("健康") : level === "low" ? t("额度偏低") : level === "empty" ? t("额度已用尽") : t("暂无额度数据");
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card health-modal-card">
          <div class="dash-head-row">
            <div>
              <div class="modal-title">${tHtml("额度统计")}</div>
              ${panelHelpHtml("quota")}
              <div class="modal-desc">${tHtml("每个账号的剩余额度一览，按剩余从少到多排列。")}</div>
            </div>
            <button id="quota-stats-check-btn" class="btn primary" type="button" ${qModal.checking ? "disabled" : ""}>${qModal.checking ? t("检查中...") : t("立即检查")}</button>
          </div>
          <div class="quota-stats-summary">
            <span class="quota-stat-chip healthy">${tHtml("健康 {0}", counts.healthy)}</span>
            <span class="quota-stat-chip low">${tHtml("偏低 {0}", counts.low)}</span>
            <span class="quota-stat-chip empty">${tHtml("已用尽 {0}", counts.empty)}</span>
            <span class="quota-stat-chip unknown">${tHtml("无数据 {0}", counts.unknown)}</span>
            ${avg !== null ? `<span class="quota-stat-chip">${tHtml("平均剩余 {0}%", avg)}</span>` : ""}
            ${lastChecked ? `<span class="health-checked-at">${tHtml("上次检查：{0}", escapeHtml(formatLocalDateTime(lastChecked)))}</span>` : ""}
          </div>
          ${qModal.error ? `<div class="update-error-box" role="alert">${escapeHtml(t("检查失败：{0}", localizeBackendText(qModal.error)))}</div>` : ""}
          <div class="health-groups">
            ${items.length === 0 ? `<div class="modal-hint">${tHtml("暂无账号")}</div>` : items.map((item) => `
              <div class="health-row ${item.level === "healthy" ? "healthy" : item.level === "low" ? "attention" : item.level === "empty" ? "problem" : ""}">
                <div class="health-row-main">
                  <div class="health-row-name">
                    <span class="wx-brand-tag">${escapeHtml(localizeProviderName(item.providerName))}</span>
                    <span>${escapeHtml(localizeAlias(item.acc.alias))}</span>
                    <span class="quota-level-label ${item.level}">${escapeHtml(levelLabel(item.level))}</span>
                  </div>
                  <div class="quota-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${item.quotaRemaining === null ? 0 : Math.round(item.quotaRemaining)}">
                    <div class="quota-bar-fill ${item.level}" style="width:${item.quotaRemaining === null ? 0 : Math.round(item.quotaRemaining)}%"></div>
                  </div>
                  <div class="health-row-sub">${escapeHtml(item.quotaRemaining !== null ? t("剩余额度 {0}%", Math.round(item.quotaRemaining)) : (localizeBackendText(item.acc.quotaText || "") || t("暂无额度数据")))}</div>
                </div>
              </div>`).join("")}
          </div>
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "health") {
    const hModal = modal;
    const items = collectAccountHealth(state);
    const groups: Array<{
      level: AccountHealthLevel;
      title: string;
      items: AccountHealthItem[];
    }> = [
      { level: "problem", title: t("有问题"), items: items.filter((i) => i.level === "problem") },
      { level: "attention", title: t("需要关注"), items: items.filter((i) => i.level === "attention") },
      { level: "healthy", title: t("健康"), items: items.filter((i) => i.level === "healthy") },
    ];
    const healthyCount = groups[2].items.length;
    const renderHealthRow = (item: AccountHealthItem): string => {
      const acc = item.acc;
      const loginText =
        acc.authState === "authenticated"
          ? t("已登录")
          : acc.authState === "logged_out"
            ? t("登录已失效")
            : t("登录态未知");
      const quotaText =
        item.quotaRemaining !== null
          ? t("剩余额度 {0}%", Math.round(item.quotaRemaining))
          : localizeBackendText(acc.quotaText || "");
      const summaryParts = [
        loginText,
        quotaText,
        item.cookieText ?? "",
        ...item.reasons.filter((r) => r !== loginText && r !== quotaText && r !== item.cookieText),
      ].filter(Boolean);
      return `
        <div class="health-row ${item.level}">
          <span class="health-dot ${item.level}" aria-hidden="true"></span>
          <div class="health-row-main">
            <div class="health-row-name">
              <span class="wx-brand-tag">${escapeHtml(localizeProviderName(item.providerName))}</span>
              <span>${escapeHtml(localizeAlias(acc.alias))}</span>
            </div>
            <div class="health-row-sub">${escapeHtml(summaryParts.join(" · "))}</div>
          </div>
          <button class="mini-btn" data-dash-switch-provider="${escapeHtml(acc.providerId)}" data-dash-switch-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("打开")}</button>
        </div>
      `;
    };
    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card health-modal-card">
          <div class="dash-head-row">
            <div>
              <div class="modal-title">${tHtml("账号健康")}</div>
              ${panelHelpHtml("health")}
              <div class="modal-desc">${tHtml("集中查看每个账号的登录态、剩余额度与 Cookie 有效期。")}</div>
            </div>
            <button id="health-check-btn" class="btn primary" type="button" ${hModal.checking ? "disabled" : ""}>${hModal.checking ? t("检查中...") : t("立即检查")}</button>
          </div>
          <div class="health-summary ${healthyCount === items.length && items.length > 0 ? "ok" : ""}">
            ${tHtml("{0} / {1} 个账号健康", healthyCount, items.length)}
            ${hModal.lastCheckedAt ? `<span class="health-checked-at">${tHtml("上次检查：{0}", escapeHtml(formatLocalDateTime(hModal.lastCheckedAt)))}</span>` : ""}
          </div>
          ${hModal.error ? `<div class="update-error-box" role="alert">${escapeHtml(t("检查失败：{0}", localizeBackendText(hModal.error)))}</div>` : ""}
          <div class="health-groups">
            ${
              items.length === 0
                ? `<div class="modal-hint">${tHtml("暂无账号")}</div>`
                : groups
                    .filter((g) => g.items.length > 0)
                    .map(
                      (g) => `
                        <div class="health-group">
                          <div class="health-group-title ${g.level}">${escapeHtml(g.title)} (${g.items.length})</div>
                          ${g.items.map(renderHealthRow).join("")}
                        </div>
                      `
                    )
                    .join("")
            }
          </div>
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "dashboard") {
    const dModal = modal;
    const enabledProvs = state.providers.filter((p) => p.enabled);
    const enabledSet = new Set(enabledProvs.map((p) => p.id));
    const provMap = new Map(enabledProvs.map((p) => [p.id, p]));
    const allAccs = state.accounts.filter((a) => enabledSet.has(a.providerId));
    const alerts = collectDashboardAlertItems(state);
    let availableCount = 0;
    let alertAccCount = 0;
    let expiringCookieCount = 0;

    for (const a of allAccs) {
      const pres = resolveAccountPresence(state, a);
      const err = findAccountPageError(state, a);
      const ck = formatCookieExpiry(a);
      if (a.authState === "authenticated" && !err && pres.state !== "limited") {
        availableCount += 1;
      } else {
        alertAccCount += 1;
      }
      if (ck && (ck.tone === "critical" || ck.tone === "expired")) {
        expiringCookieCount += 1;
      }
    }

    const quotaKnown = allAccs
      .map((a) => accountRemainingQuotaPercent(a))
      .filter((v): v is number => v !== null);
    const avgQuota = quotaKnown.length
      ? Math.round(quotaKnown.reduce((sum, v) => sum + v, 0) / quotaKnown.length)
      : null;
    const openTaskTotal = state.groupChats.reduce((sum, g) => sum + countOpenTasks(g.id), 0);
    const recentActivity = state.groupChats
      .flatMap((g) =>
        g.messages
          .filter((m) => m.content.trim())
          .map((m) => ({ group: g, msg: m }))
      )
      .sort((a, b) => b.msg.createdAtMs - a.msg.createdAtMs)
      .slice(0, 8);
    const filteredAccs = allAccs.filter((a) => {
      if (dModal.providerFilter !== "all" && a.providerId !== dModal.providerFilter) {
        return false;
      }
      const pres = resolveAccountPresence(state, a);
      const err = findAccountPageError(state, a);
      const ck = formatCookieExpiry(a);
      const hasIssue =
        a.authState !== "authenticated" ||
        Boolean(err) ||
        pres.state === "limited" ||
        (ck && (ck.tone === "critical" || ck.tone === "expired"));
      if (dModal.statusFilter === "alerts") return Boolean(hasIssue);
      if (dModal.statusFilter === "available") {
        return a.authState === "authenticated" && !err && pres.state !== "limited";
      }
      return true;
    });

    return `
      <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
        <div class="modal-card dashboard-modal-card">
          <div class="dash-head-row">
            <div>
              <div class="modal-title">${tHtml("额度与登录态总览看板")}</div>
              ${panelHelpHtml("dashboard")}
              <div class="modal-desc">${tHtml("集中监控全平台账号额度、重置时间与 Cookie 有效期，异常状态支持一键切到最佳可用号。")}</div>
            </div>
            <button id="dash-refresh-all-btn" class="btn primary" type="button" ${dModal.refreshingAll ? "disabled" : ""}>${dModal.refreshingAll ? t("刷新中...") : t("刷新全部额度")}</button>
          </div>
          <div class="dash-kpi-grid">
            <div class="dash-kpi-card">
              <div class="dash-kpi-label">${tHtml("总账号")}</div>
              <div class="dash-kpi-val">${allAccs.length}</div>
            </div>
            <div class="dash-kpi-card ok">
              <div class="dash-kpi-label">${tHtml("可用账号")}</div>
              <div class="dash-kpi-val">${availableCount}</div>
            </div>
            <div class="dash-kpi-card ${alertAccCount > 0 ? "warn" : ""}">
              <div class="dash-kpi-label">${tHtml("限额 / 异常")}</div>
              <div class="dash-kpi-val">${alertAccCount}</div>
            </div>
            <div class="dash-kpi-card ${expiringCookieCount > 0 ? "danger" : ""}">
              <div class="dash-kpi-label">${tHtml("Cookie 临期/过期")}</div>
              <div class="dash-kpi-val">${expiringCookieCount}</div>
            </div>
            <div class="dash-kpi-card ok">
              <div class="dash-kpi-label">${tHtml("账号存活")}</div>
              <div class="dash-kpi-val">${allAccs.filter((a) => ["online", "low"].includes(resolveAccountPresence(state, a).state)).length}</div>
            </div>
            <div class="dash-kpi-card ${allAccs.some((a) => ["offline", "unknown", "limited"].includes(resolveAccountPresence(state, a).state)) ? "warn" : ""}">
              <div class="dash-kpi-label">${tHtml("账号休眠/异常")}</div>
              <div class="dash-kpi-val">${allAccs.filter((a) => ["offline", "unknown", "limited"].includes(resolveAccountPresence(state, a).state)).length}</div>
            </div>
            <div class="dash-kpi-card">
              <div class="dash-kpi-label">${tHtml("群聊")}</div>
              <div class="dash-kpi-val">${state.groupChats.length}</div>
            </div>
            <div class="dash-kpi-card">
              <div class="dash-kpi-label">${tHtml("平均剩余额度")}</div>
              <div class="dash-kpi-val">${avgQuota === null ? "—" : `${avgQuota}%`}</div>
            </div>
            <div class="dash-kpi-card ${openTaskTotal > 0 ? "warn" : ""}">
              <div class="dash-kpi-label">${tHtml("未完成任务")}</div>
              <div class="dash-kpi-val">${openTaskTotal}</div>
            </div>
          </div>
          <div class="dash-section-title">${tHtml("群聊概览")}</div>
          <div class="dash-groups-list">
            ${state.groupChats.length === 0 ? `<div class="modal-hint">${tHtml("暂无群聊")}</div>` : state.groupChats.map((g) => `
              <div class="dash-group-row">
                <div class="dash-group-main">
                  <span class="dash-group-name">${escapeHtml(g.name)}</span>
                  <span class="dash-sub-note">${tHtml("{0} 个成员 · {1} 条消息 · {2} 个未完成任务", g.members.length, g.messages.length, countOpenTasks(g.id))}</span>
                </div>
                <button class="mini-btn" data-dash-open-group="${escapeHtml(g.id)}" type="button">${tHtml("打开")}</button>
              </div>`).join("")}
          </div>
          <div class="dash-section-title">${tHtml("最近动态")}</div>
          <div class="dash-activity-list">
            ${recentActivity.length === 0 ? `<div class="modal-hint">${tHtml("暂无动态")}</div>` : recentActivity.map(({ group, msg }) => `
              <div class="dash-activity-row">
                <span class="wx-brand-tag">${escapeHtml(group.name)}</span>
                <span class="dash-activity-text">${escapeHtml((msg.senderName ? `${msg.senderName}: ` : "") + msg.content.trim().slice(0, 90))}</span>
                <span class="dash-sub-note">${escapeHtml(formatLocalDateTime(msg.createdAtMs))}</span>
              </div>`).join("")}
          </div>
          ${
            alerts.length > 0
              ? `
                <div class="dash-alerts-box">
                  <div class="dash-alerts-title">${tHtml("需要关注的账号 ({0})", alerts.length)}</div>
                  <div class="dash-alerts-list">
                    ${alerts
                      .map(
                        (al) => `
                      <div class="dash-alert-item">
                        <div class="dash-alert-info">
                          <span class="wx-brand-tag">${escapeHtml(al.providerName)}</span>
                          <span class="dash-alert-alias">${escapeHtml(al.acc.alias)}</span>
                          <span class="dash-alert-msg">${escapeHtml(al.issueText)}</span>
                        </div>
                        <div class="dash-alert-ops">
                          ${
                            al.replacement
                              ? `<button class="btn mini-test-btn primary" data-dash-switch-provider="${escapeHtml(al.replacement.providerId)}" data-dash-switch-uuid="${escapeHtml(al.replacement.uuid)}" type="button">${tHtml("一键切至「{0}」", escapeHtml(al.replacement.alias))}</button>`
                              : `<button class="btn mini-test-btn" data-dash-switch-provider="${escapeHtml(al.acc.providerId)}" data-dash-switch-uuid="${escapeHtml(al.acc.uuid)}" type="button">${tHtml("去处理")}</button>`
                          }
                        </div>
                      </div>
                    `
                      )
                      .join("")}
                  </div>
                </div>
              `
              : ""
          }
          <div class="dash-filters-row">
            <div class="dash-filter-group">
              <button class="wx-tool-chip ${dModal.statusFilter === "all" ? "active" : ""}" data-dash-status="all" type="button">${tHtml("全部状态")}</button>
              <button class="wx-tool-chip ${dModal.statusFilter === "available" ? "active" : ""}" data-dash-status="available" type="button">${tHtml("仅可用")}</button>
              <button class="wx-tool-chip ${dModal.statusFilter === "alerts" ? "active" : ""}" data-dash-status="alerts" type="button">${tHtml("仅告警 ({0})", alerts.length)}</button>
            </div>
            <div class="dash-filter-group">
              <button class="wx-tool-chip ${dModal.providerFilter === "all" ? "active" : ""}" data-dash-provider="all" type="button">${tHtml("全平台")}</button>
              ${enabledProvs
                .map(
                  (p) =>
                    `<button class="wx-tool-chip ${dModal.providerFilter === p.id ? "active" : ""}" data-dash-provider="${escapeHtml(p.id)}" type="button">${escapeHtml(localizeProviderName(p.shortName))}</button>`
                )
                .join("")}
            </div>
          </div>
          <div class="dash-table-wrap">
            ${
              filteredAccs.length === 0
                ? `<div class="modal-hint">${tHtml("当前筛选条件下暂无账号。")}</div>`
                : `<table class="dash-table">
                    <thead>
                      <tr>
                        <th>${tHtml("平台 / 账号")}</th>
                        <th>${tHtml("登录态")}</th>
                        <th>${tHtml("额度 / 重置")}</th>
                        <th>${tHtml("Cookie 有效期")}</th>
                        <th>${tHtml("操作")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${filteredAccs
                        .map((acc) => {
                          const prov = provMap.get(acc.providerId);
                          const pres = resolveAccountPresence(state, acc);
                          const err = findAccountPageError(state, acc);
                          const ck = formatCookieExpiry(acc);
                          const statusTxt =
                            acc.authState === "logged_out"
                              ? t("已失效")
                              : err
                                ? t("状态异常")
                                : pres.state === "limited"
                                  ? t("已限额")
                                  : t("正常");
                          const statusCls =
                            acc.authState === "logged_out" || err
                              ? "err"
                              : pres.state === "limited"
                                ? "warn"
                                : "ok";
                          return `
                            <tr>
                              <td>
                                <div class="dash-acc-cell">
                                  <span class="wx-brand-tag">${escapeHtml(localizeProviderName(prov?.shortName ?? acc.providerId))}</span>
                                  <span>${escapeHtml(localizeAlias(acc.alias))}</span>
                                </div>
                              </td>
                              <td><span class="dash-status-pill ${statusCls}">${escapeHtml(statusTxt)}</span></td>
                              <td>
                                <div>${escapeHtml(localizeBackendText(acc.quotaText || "") || (pres.state === "limited" ? t("已耗尽") : "—"))}</div>
                                ${pres.resetText ? `<div class="dash-sub-note">${tHtml("重置: {0}", escapeHtml(pres.resetText))}</div>` : ""}
                              </td>
                              <td><span class="dash-cookie-pill ${ck?.tone ?? "normal"}">${escapeHtml(ck?.shortText ?? (acc.authState === "logged_out" ? t("未登录") : t("有效/未知")))}</span></td>
                              <td><button class="mini-btn" data-dash-switch-provider="${escapeHtml(acc.providerId)}" data-dash-switch-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("切换")}</button></td>
                            </tr>
                          `;
                        })
                        .join("")}
                    </tbody>
                  </table>`
            }
          </div>
          <div class="modal-footer">
            <button id="modal-cancel-btn" class="btn primary" type="button">${tHtml("关闭")}</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal.kind === "cue-auth") {
    const cueModal = modal;
    const modalPid = cueModal.providerId ?? "cue";
    const fullscreenOverlay = isMobilePlatform(state.platform)
      ? "direct-fullscreen-overlay"
      : "";
    if (modalPid === "api" || modalPid === "cli") {
      const ext = (state.externalAgents ?? []).find((e) => e.id === cueModal.uuid);
      if (!ext) return "";
      return `
        <div class="${modalOverlayClass()} ${fullscreenOverlay}" role="dialog" aria-modal="true">
          ${renderExternalDirectStageCard(state, ext, true)}
        </div>
      `;
    }
    const acc = state.accounts.find(
      (a) => a.providerId === modalPid && a.uuid === cueModal.uuid
    );
    if (!acc) return "";
    const accProvider = state.providers.find((p) => p.id === acc.providerId) ?? provider;
    const directOverlay =
      acc.authState === "authenticated" ? fullscreenOverlay : "";
    return `
      <div class="${modalOverlayClass()} ${directOverlay}" role="dialog" aria-modal="true">
        ${renderNativeDirectStageCard(state, accProvider, acc, true)}
      </div>
    `;
  }
  return `
    <div class="${modalOverlayClass()}" role="dialog" aria-modal="true">
      <div class="modal-card">
        <div class="modal-title">${tHtml("移除「{0}」", escapeHtml(modal.account.alias))}</div>
        <div class="modal-desc">${tHtml("将关闭该视图并彻底清除本机独立浏览资料（Cookie 与存储）。云端账号及历史对话仍由官方保留。")}</div>
        <div class="modal-footer">
          <button id="modal-cancel-btn" class="btn" type="button">${tHtml("取消")}</button>
          <button id="modal-confirm-btn" class="btn danger" type="button">${tHtml("确认移除")}</button>
        </div>
      </div>
    </div>
  `;
}

function renderAccountRowHtml(
  state: ManagerSnapshot,
  acc: AccountRecord,
  idx: number,
  totalCount: number,
  isMobile: boolean,
  canReorder: boolean,
  supportsProxy: boolean,
  supportsCookieCopy: boolean
): string {
  const switchingKey = effectiveSwitchingKey(state);
  const switching = isSameKey(switchingKey, acc);
  const active = !switching && isSameKey(state.activeAccount, acc);
  const avatarText = computeAvatarText(acc);
  const isLoggedOut = acc.authState === "logged_out";
  const pageError = isLoggedOut ? null : findAccountPageError(state, acc);
  const hasPageError = Boolean(pageError);
  const hasDetail = !isLoggedOut && !hasPageError && Boolean(acc.quotaDetail);
  const cookieInfo = isLoggedOut || hasPageError ? null : formatCookieExpiry(acc);

  const quotaState =
    isLoggedOut || hasPageError
      ? { status: "normal" as QuotaStatus, label: "", extraDepleted: false }
      : resolveQuotaState(acc);
  const {
    status: alertStatus,
    label: alertLabel,
    extraDepleted,
  } = quotaState;

  const isMac = navigator.userAgent.includes("Mac");
  const shortcutHint =
    !isMobile && idx < 9
      ? `<span class="shortcut-pill" title="${tHtml("快捷切号")}">${isMac ? "⌘" : "^"}${idx + 1}</span>`
      : "";
  const boundPool = acc.proxyPoolId
    ? (state.proxyPools ?? []).find((p) => p.id === acc.proxyPoolId)
    : undefined;
  const hasConfiguredProxy = Boolean(boundPool || acc.proxyUrl);
  const health = proxyHealthMap.get(proxyHealthKey(acc.providerId, acc.uuid));
  let proxyBadgeHtml = "";
  if (supportsProxy) {
    if (!hasConfiguredProxy) {
      proxyBadgeHtml = `<span class="proxy-status-icon is-system" title="${tHtml("未配置独立代理（使用系统网络）")}">${ICON_PROXY_STATUS}</span>`;
    } else if (!health) {
      const label = boundPool ? t("代理池「{0}」检测中…", boundPool.name) : t("独立代理检测中… ({0})", acc.proxyUrl);
      proxyBadgeHtml = `<span class="proxy-status-icon is-pending" title="${escapeHtml(label)}">${ICON_PROXY_STATUS}</span>`;
    } else if (health.ok) {
      const msText = typeof health.latencyMs === "number" ? `${health.latencyMs}ms` : t("已连通");
      const label = boundPool
        ? localizeBackendText(health.message)
        : t("代理正常 · {0} ({1})", msText, acc.proxyUrl);
      proxyBadgeHtml = `<span class="proxy-status-icon is-ok" title="${escapeHtml(label)}">${ICON_PROXY_STATUS}</span>`;
    } else {
      const label = boundPool ? localizeBackendText(health.message) : t("代理异常 · {0} ({1})", localizeBackendText(health.message), acc.proxyUrl);
      proxyBadgeHtml = `<span class="proxy-status-icon is-err" title="${escapeHtml(label)}">${ICON_PROXY_STATUS}</span>`;
    }
  }
  const shortTimezone = acc.timezone ? (acc.timezone.split("/").pop() ?? acc.timezone) : "";
  const tzMismatch = Boolean(acc.timezone) && deviceTimezone() !== "" && acc.timezone !== deviceTimezone();
  const timezoneBadgeHtml = acc.timezone
    ? `<span class="proxy-pill tz-pill ${tzMismatch ? "tz-mismatch" : ""}" title="${escapeHtml(t("时区：{0} ({1})", acc.timezone, gmtOffsetLabel(acc.timezone)) + (tzMismatch ? " · " + t("与设备时区不一致（设备：{0}）", deviceTimezone()) : ""))}">${tzMismatch ? "⚠️ " : ""}${escapeHtml(shortTimezone)} ${escapeHtml(gmtOffsetLabel(acc.timezone))}</span>`
    : "";
  const alertBadgeHtml = switching
    ? `<span class="loading-status-badge">${tHtml("加载中…")}</span>`
    : isLoggedOut
      ? `<span class="auth-status-badge">${tHtml("未登录")}</span>`
      : hasPageError
        ? `<span class="auth-status-badge error">${tHtml("状态异常")}</span>`
        : alertStatus !== "normal"
          ? `<span class="quota-warning-badge ${alertStatus}">${alertLabel}</span>`
          : "";

  let compactSubHtml = "";
  if (switching && !hasDetail && !hasPageError) {
    compactSubHtml = `<div class="account-sub loading-text"><span class="quota-label-text">${tHtml("正在加载…")}</span></div>`;
  } else if (isLoggedOut) {
    const loginHint = active
      ? isMobile
        ? t("登录已失效，点击进入重新登录")
        : t("登录已失效，请在右侧重新登录")
      : acc.autoAlias
        ? t("尚未登录，点击前往登录")
        : t("登录已失效，点击重新登录");
    compactSubHtml = `<div class="account-sub auth-logged-out"><span class="auth-dot-inline"></span><span class="quota-label-text">${loginHint}</span></div>`;
  } else if (hasPageError) {
    compactSubHtml = `<div class="account-sub auth-page-error"><span class="auth-dot-inline error"></span><span class="quota-label-text">${escapeHtml(pageError!)}</span><button class="inline-relogin-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-relogin-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("清理重登")}</button></div>`;
  } else if (!hasDetail) {
    const fallbackLabel = acc.autoAlias
      ? t("登录后自动同步额度")
      : t("正在同步额度明细…");
    const quotaLabel = localizeBackendText(acc.quotaText) || fallbackLabel;
    const isEmpty =
      acc.quotaPercent === 0 || Boolean(acc.quotaText?.includes("用尽"));
    const isLow =
      !isEmpty &&
      ((typeof acc.quotaPercent === "number" && acc.quotaPercent <= 20) ||
        Boolean(acc.quotaText?.includes("偏低")));
    const subClass = isEmpty
      ? "account-sub quota-empty"
      : isLow
        ? "account-sub quota-low"
        : "account-sub";
    const barHtml =
      typeof acc.quotaPercent === "number"
        ? `<span class="mini-quota-track"><span class="mini-quota-fill ${isEmpty ? "empty" : isLow ? "low" : ""}" style="width:${Math.max(0, Math.min(100, acc.quotaPercent))}%"></span></span>`
        : "";
    const remainingLabel =
      typeof acc.quotaPercent === "number" && !quotaLabel.includes("%")
        ? `${t("剩余额度 {0}%", Math.round(Math.max(0, Math.min(100, acc.quotaPercent))))} · `
        : "";
    compactSubHtml = `<div class="${subClass}">${barHtml}<span class="quota-label-text">${escapeHtml(remainingLabel + quotaLabel)}</span></div>`;
  }

  const rowClass = [
    "account-row",
    hasDetail ? "has-detail" : "",
    active ? "active" : "",
    switching ? "switching" : "",
    isLoggedOut ? "logged-out" : "",
    hasPageError ? "has-page-error" : "",
    alertStatus !== "normal" ? `alert-${alertStatus}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const avatarClass = [
    "avatar",
    acc.autoAlias ? "pending-identity" : acc.providerId,
  ].join(" ");

  const resolvedAvatarUrl = resolveAccountAvatarUrl(acc);
  const avatarNodeHtml = resolvedAvatarUrl
    ? `<div class="avatar has-photo"><img src="${escapeHtml(resolvedAvatarUrl)}" class="avatar-photo" alt="" draggable="false" /></div>`
    : `<div class="${avatarClass}">${escapeHtml(avatarText)}</div>`;

  const showManualAliasHint =
    !isLoggedOut &&
    !hasPageError &&
    acc.authState === "authenticated" &&
    acc.autoAlias &&
    acc.alias === "已登录账号";

  return `
    <div class="${rowClass}" data-provider-id="${escapeHtml(acc.providerId)}" data-switch-uuid="${escapeHtml(acc.uuid)}" ${!isMobile && canReorder ? `draggable="true"` : ""}>
      <div class="account-header">
        <div class="avatar-wrap">
          ${avatarNodeHtml}
          ${switching ? `<span class="avatar-spinner"></span>` : ""}
          ${active ? `<span class="status-dot ${isLoggedOut ? "offline" : hasPageError ? "error" : ""}"></span>` : ""}
        </div>
        <div class="account-meta">
          <div class="account-alias-row">
            <span class="account-alias" title="${escapeHtml(localizeAlias(acc.alias))}">${escapeHtml(localizeAlias(acc.alias))}</span>
            ${proxyBadgeHtml}
            ${(acc.providerId === "hark" || acc.providerId === "muse" || acc.providerId === "dot") && acc.lightweightChat ? `<span class="proxy-badge lightweight-pill" title="${tHtml("已开启原生轻量单聊")}">${tHtml("轻量")}</span>` : ""}
            ${shortcutHint}
            ${timezoneBadgeHtml}
            ${alertBadgeHtml}
          </div>
          ${showManualAliasHint ? `<div class="alias-manual-hint"><span>${tHtml("未获取到邮箱")}</span><button class="inline-rename-link" data-provider-id="${escapeHtml(acc.providerId)}" data-rename-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("手动改名")}</button></div>` : ""}
          ${compactSubHtml}
          ${!hasDetail && !isLoggedOut && !hasPageError && !switching && cookieInfo ? `<div class="cookie-expiry-line inline ${cookieInfo.tone}" title="${escapeHtml(cookieInfo.tooltip)}"><span class="cookie-expiry-dot"></span><span>${escapeHtml(cookieInfo.shortText)}</span></div>` : ""}
        </div>
        <div class="row-ops">
          ${canReorder ? `
            <div class="reorder-stack">
              <button class="reorder-btn" data-move-uuid="${escapeHtml(acc.uuid)}" data-move-dir="up" title="${tHtml("上移")}" aria-label="${tHtml("上移")}" type="button" ${idx === 0 ? "disabled" : ""}>▲</button>
              <button class="reorder-btn" data-move-uuid="${escapeHtml(acc.uuid)}" data-move-dir="down" title="${tHtml("下移")}" aria-label="${tHtml("下移")}" type="button" ${idx === totalCount - 1 ? "disabled" : ""}>▼</button>
            </div>
          ` : ""}
          ${!isMobile ? `
            <button class="action-icon-btn ${switching ? "spinning" : ""}" data-provider-id="${escapeHtml(acc.providerId)}" data-reload-uuid="${escapeHtml(acc.uuid)}" title="${tHtml("强制刷新页面")}" type="button" ${switching ? "disabled" : ""}>${ICON_REFRESH}</button>
          ` : ""}
          ${(acc.providerId === "hark" || acc.providerId === "muse") && (acc.authState === "authenticated" || acc.lightweightChat) ? `
            <button class="action-icon-btn lightweight-toggle-btn ${acc.lightweightChat ? "active" : ""}" data-provider-id="${escapeHtml(acc.providerId)}" data-toggle-lightweight-uuid="${escapeHtml(acc.uuid)}" data-lightweight-enabled="${acc.lightweightChat ? "1" : "0"}" title="${acc.lightweightChat ? t("当前为原生轻量单聊，点击切回网页端") : t("开启原生轻量单聊（省内存防遮挡）")}" aria-label="${tHtml("切换原生轻量单聊")}" type="button">${ICON_BOLT}</button>
          ` : ""}
          ${supportsCookieCopy ? `
            <button class="action-icon-btn copy-cookie-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-copy-cookie-uuid="${escapeHtml(acc.uuid)}" data-copy-label="${tHtml("复制 Cookie")}" aria-label="${tHtml("复制 Cookie")}" type="button">
              <span class="copy-cookie-icon" aria-hidden="true"></span>
            </button>
          ` : ""}
          <button class="mini-btn slot-edit-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-rename-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("编辑槽位")}</button>
          <button class="mini-btn slot-reset-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-relogin-uuid="${escapeHtml(acc.uuid)}" type="button">${tHtml("重置会话")}</button>
          <button class="action-icon-btn" data-provider-id="${escapeHtml(acc.providerId)}" data-rename-uuid="${escapeHtml(acc.uuid)}" title="${tHtml("账号设置")}" type="button">${ICON_EDIT}</button>
          <button class="action-icon-btn danger" data-provider-id="${escapeHtml(acc.providerId)}" data-remove-uuid="${escapeHtml(acc.uuid)}" title="${tHtml("从本机移除")}" type="button">${ICON_TRASH}</button>
        </div>
      </div>
      ${!isLoggedOut && !hasPageError && acc.quotaDetail ? renderQuotaDetailPanel(acc.quotaDetail, alertStatus, extraDepleted) : ""}
      ${hasDetail && cookieInfo ? `<div class="cookie-expiry-line ${cookieInfo.tone}" title="${escapeHtml(cookieInfo.tooltip)}"><span class="cookie-expiry-dot"></span><span>${escapeHtml(cookieInfo.shortText)}</span></div>` : ""}
    </div>
  `;
}

function renderConflictsHtml(state: ManagerSnapshot): string {
  return state.conflicts
    .map(
      (c) => `
      <div class="conflict-box">
        <div>${tHtml("检测到 UUID 归属冲突（{0}…），请选择保留归属服务：", escapeHtml(c.uuid.slice(0, 8)))}</div>
        <div class="conflict-actions">
          ${c.providers
            .map(
              (pid) =>
                `<button class="mini-btn" data-resolve-uuid="${escapeHtml(c.uuid)}" data-resolve-provider="${escapeHtml(pid)}" type="button">${tHtml("归属 {0}", escapeHtml(pid.toUpperCase()))}</button>`
            )
            .join("")}
        </div>
      </div>
    `
    )
    .join("");
}

function renderMobileQuickMenu(state: ManagerSnapshot): string {
  if (!mobileQuickMenuOpen) return "";
  const enabledProviders = state.providers.filter((p) => p.enabled);
  return `
    <div id="mobile-quick-backdrop" class="mobile-quick-backdrop"></div>
    <div class="mobile-quick-menu" role="menu">
      <button class="mobile-quick-item" data-quick-action="create-group" type="button">${ICON_GROUP}<span>${tHtml("发起群聊")}</span></button>
      ${enabledProviders
        .map(
          (p) =>
            `<button class="mobile-quick-item" data-quick-add-provider="${escapeHtml(p.id)}" type="button">${renderProviderLogo(p, "mobile-quick-logo")}<span>${tHtml("新增 {0} 账号", escapeHtml(localizeProviderName(p.shortName)))}</span></button>`
        )
        .join("")}
      <button class="mobile-quick-item" data-quick-action="external" type="button">${ICON_USER_PLUS}<span>${tHtml("API / CLI 成员")}</span></button>
      <button class="mobile-quick-item" data-quick-action="sync" type="button">${ICON_SYNC}<span>${tHtml("多端加密同步")}</span></button>
    </div>
  `;
}

function renderMobileMessagesTab(state: ManagerSnapshot): string {
  const conflictsHtml = renderConflictsHtml(state);
  const q = mobileMessagesQuery.trim().toLowerCase();
  const effectiveFilter = resolveEffectiveChatFilter(buildChatPlatformFilterPills(state));
  const providerMap = new Map(state.providers.map((p) => [p.id, p]));
  const directChatMap = new Map(
    (state.cueDirectChats ?? []).map((c) => [`${c.providerId ?? "cue"}:${c.accountUuid}`, c])
  );

  type ImEntry = {
    sortMs: number;
    rank: number;
    html: string;
  };
  const entries: ImEntry[] = [];

  if (effectiveFilter === "all" || effectiveFilter === "group") {
    for (const g of state.groupChats) {
    const memberNames = g.members
      .map((m) => resolveMemberMeta(state, m).alias)
      .filter(Boolean)
      .join(" ");
    if (
      q &&
      !g.name.toLowerCase().includes(q) &&
      !memberNames.toLowerCase().includes(q) &&
      !messagesMatchQuery(g.messages, q)
    ) {
      continue;
    }
    const active = state.activeGroupId === g.id && viewMode === "groups";
    const hasNeedsAuth = groupHasNeedsAuth(g);
    const isStreaming = g.messages.some(
      (m) => m.status === "queued" || m.status === "sending" || m.status === "streaming"
    );
    const lastMsg = g.messages[g.messages.length - 1];
    const lastSenderName = lastMsg ? resolveGroupMessageSenderName(state, lastMsg) : "";
    const preview = lastMsg
      ? lastMsg.status === "needs_auth"
        ? t("[待授权] {0}", lastSenderName)
        : lastMsg.role === "user"
          ? t("我: {0}", lastMsg.content)
          : lastMsg.status === "queued"
            ? t("{0}: 排队等待回复…", lastSenderName)
            : lastMsg.content
              ? `${lastSenderName}: ${lastMsg.content}`
              : lastMsg.media && lastMsg.media.length > 0
                ? t("{0}: [附件 {1}]", lastSenderName, lastMsg.media.length)
                : t("{0} 正在回复…", lastSenderName)
      : t("{0} 位成员 · 点击开始群聊", g.members.length);
    const timeText = lastMsg ? formatShortTime(lastMsg.createdAtMs) : "";
    const unread = getUnreadCount(unreadKeyForGroup(g.id));

    entries.push({
      sortMs: lastMsg?.createdAtMs ?? g.createdAtMs,
      rank: lastMsg ? 0 : 1,
      html: `
        <div class="wx-chat-row wx-mob-chat-row ${active ? "active" : ""}" data-select-group-id="${escapeHtml(g.id)}">
          <div class="wx-chat-avatar wx-group-avatar-wrap">
            ${renderGroupAvatarGrid(state, g)}
            ${unread > 0 ? renderUnreadBadgeHtml(unread) : hasNeedsAuth ? `<span class="wx-presence-dot offline" title="${tHtml("部分成员需重新认证")}">!</span>` : ""}
          </div>
          <div class="wx-chat-body">
            <div class="wx-chat-top">
              <span class="wx-chat-name">${escapeHtml(g.name)}</span>
              <span class="wx-brand-tag group">${tHtml("群({0})", g.members.length)}</span>
              ${isStreaming ? `<span class="loading-status-badge">${tHtml("回复中")}</span>` : ""}
              ${timeText ? `<span class="wx-chat-time">${escapeHtml(timeText)}</span>` : ""}
            </div>
            <div class="wx-chat-sub">
              <span class="wx-chat-preview ${hasNeedsAuth ? "warn" : ""}">${escapeHtml(preview)}</span>
            </div>
          </div>
        </div>
      `,
    });
  }
  }

  for (const acc of state.accounts) {
    if (effectiveFilter !== "all" && effectiveFilter !== acc.providerId) continue;
    const prov = providerMap.get(acc.providerId);
    if (!prov || !prov.enabled) continue;
    const directChat = directChatMap.get(`${acc.providerId}:${acc.uuid}`);
    if (
      q &&
      !acc.alias.toLowerCase().includes(q) &&
      !prov.name.toLowerCase().includes(q) &&
      !prov.shortName.toLowerCase().includes(q) &&
      !(acc.quotaText ?? "").toLowerCase().includes(q) &&
      !(directChat && directChatMatchesQuery(directChat, q))
    ) {
      continue;
    }
    const lastMsg = directChat?.messages[directChat.messages.length - 1];
    const active = viewMode === "provider" && isSameKey(state.activeAccount, acc);
    const switching = isSameKey(effectiveSwitchingKey(state), acc);
    const lightweight = usesNativeDirectStage(acc);
    const presence = resolveAccountPresence(state, acc);
    const quotaState = resolveQuotaState(acc);
    const pageError = findAccountPageError(state, acc);
    const isAlertSub = presence.state === "offline" || presence.state === "limited";
    const sidebarQuota = buildSidebarQuotaSummary(acc, presence, quotaState);
    let preview = lightweight ? t("⚡ 轻量原生对话") : t("网页隔离会话");
    if (presence.state === "offline") {
      preview = pageError || t("登录态失效，请重登");
    } else if (presence.state === "limited" && !lastMsg) {
      preview = t("已限额{0}", presence.resetText ? ` · ${presence.resetText}` : "");
    } else if (lastMsg) {
      preview =
        lastMsg.role === "user"
          ? t("我: {0}", lastMsg.content)
          : lastMsg.content.trim() ||
            (lastMsg.media && lastMsg.media.length > 0
              ? t("[附件 {0}]", lastMsg.media.length)
              : lastMsg.status === "error"
                ? t("[失败] {0}", lastMsg.error ?? t("发送失败"))
                : t("正在回复…"));
    } else if (!sidebarQuota && acc.quotaText) {
      preview = localizeBackendText(acc.quotaText);
    } else if (sidebarQuota) {
      preview = lightweight ? t("点击开始对话") : t("点击打开会话");
    }

    const timeText = lastMsg ? formatShortTime(lastMsg.createdAtMs) : "";
    const unread = getUnreadCount(unreadKeyForAccount(acc.providerId, acc.uuid));

    entries.push({
      sortMs: lastMsg?.createdAtMs ?? acc.createdAtMs,
      rank: lastMsg ? 0 : 2,
      html: `
        <div class="wx-chat-row wx-mob-chat-row ${active ? "active" : ""} ${switching ? "switching" : ""} ${presence.state === "limited" ? "is-limited" : ""}" data-provider-id="${escapeHtml(acc.providerId)}" data-switch-uuid="${escapeHtml(acc.uuid)}">
          <div class="wx-chat-avatar ${isAlertSub ? "warn" : ""}">
            ${(() => {
              const av = resolveAccountAvatarUrl(acc);
              return av ? `<img src="${escapeHtml(av)}" alt="" class="wx-avatar-img" draggable="false" />` : `<span>${escapeHtml(computeAvatarText(acc))}</span>`;
            })()}
            <span class="wx-micro-badge">${renderProviderLogo(prov, "wx-micro-logo")}</span>
            ${unread > 0 ? renderUnreadBadgeHtml(unread) : renderPresencePip(presence)}
          </div>
          <div class="wx-chat-body">
            <div class="wx-chat-top">
              <span class="wx-chat-name">${escapeHtml(localizeAlias(acc.alias))}</span>
              <span class="wx-brand-tag ${lightweight ? "proto" : "web"}">${escapeHtml(localizeProviderName(prov.shortName))}${lightweight ? t(" ⚡协议") : t(" · 网页")}</span>
              ${timeText ? `<span class="wx-chat-time">${escapeHtml(timeText)}</span>` : ""}
            </div>
            <div class="wx-chat-sub">
              <span class="wx-chat-preview ${presence.state === "limited" ? "limited" : isAlertSub ? "warn" : ""}">${escapeHtml(preview)}</span>
            </div>
            ${renderSidebarQuotaStrip(acc, sidebarQuota)}
          </div>
        </div>
      `,
    });
  }

  for (const ext of state.externalAgents ?? []) {
    if (effectiveFilter !== "all" && effectiveFilter !== "external") continue;
    const pid: ProviderId = ext.kind === "openai_api" ? "api" : "cli";
    if (
      q &&
      !ext.name.toLowerCase().includes(q) &&
      !(ext.model ?? "").toLowerCase().includes(q) &&
      !(ext.command ?? "").toLowerCase().includes(q) &&
      !(() => { const dc = directChatMap.get(`${pid}:${ext.id}`); return dc ? directChatMatchesQuery(dc, q) : false; })()
    ) {
      continue;
    }
    const directChat = directChatMap.get(`${pid}:${ext.id}`);
    const lastMsg = directChat?.messages[directChat.messages.length - 1];
    const preview = lastMsg
      ? lastMsg.role === "user"
        ? t("我: {0}", lastMsg.content)
        : lastMsg.content.trim() ||
          (lastMsg.status === "error" ? t("[失败] {0}", lastMsg.error ?? t("发送失败")) : t("正在回复…"))
      : ext.kind === "openai_api"
        ? ext.model || ext.baseUrl || "OpenAI API"
        : `${ext.command} ${ext.args.join(" ")}`.trim() || t("本地 CLI");
    const timeText = lastMsg ? formatShortTime(lastMsg.createdAtMs) : "";

    entries.push({
      sortMs: lastMsg?.createdAtMs ?? ext.createdAtMs,
      rank: lastMsg ? 0 : 3,
      html: `
        <div class="wx-chat-row wx-mob-chat-row" data-mobile-ext-chat-id="${escapeHtml(ext.id)}">
          <div class="wx-chat-avatar wx-ext-avatar">
            <span>${escapeHtml(Array.from(ext.name.trim())[0] || "A")}</span>
          </div>
          <div class="wx-chat-body">
            <div class="wx-chat-top">
              <span class="wx-chat-name">${escapeHtml(ext.name)}</span>
              <span class="wx-brand-tag ext">${ext.kind === "openai_api" ? "API" : "CLI"}</span>
              ${timeText ? `<span class="wx-chat-time">${escapeHtml(timeText)}</span>` : ""}
            </div>
            <div class="wx-chat-sub">
              <span class="wx-chat-preview">${escapeHtml(preview)}</span>
            </div>
          </div>
        </div>
      `,
    });
  }

  entries.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.rank === 0) return b.sortMs - a.sortMs;
    return 0;
  });

  const mobSearchHits = q
    ? searchAllMessages(state, mobileMessagesQuery).filter((h) =>
        matchesChatFilterForHit(h, effectiveFilter)
      )
    : [];
  const mobHitsHtml =
    mobSearchHits.length > 0
      ? `
        <div class="wx-search-hits-section">
          <div class="wx-search-hits-title">${tHtml("聊天记录 ({0})", mobSearchHits.length)}</div>
          ${mobSearchHits
            .map((h) => {
              const attrs =
                h.kind === "group"
                  ? `data-jump-hit-group="${escapeHtml(h.groupId!)}" data-jump-msg-id="${escapeHtml(h.msgId)}"`
                  : `data-jump-hit-provider="${escapeHtml(h.providerId!)}" data-jump-hit-uuid="${escapeHtml(h.accountUuid!)}" data-jump-hit-topic="${escapeHtml(h.topicId ?? "")}" data-jump-msg-id="${escapeHtml(h.msgId)}"`;
              return `
                <button class="wx-search-hit-row" ${attrs} type="button">
                  <div class="wx-search-hit-top">
                    <span class="wx-search-hit-name">${highlightSearchText(h.title, q)}</span>
                    <span class="wx-brand-tag">${escapeHtml(h.badge)}</span>
                    <span class="wx-chat-time">${escapeHtml(formatShortTime(h.createdAtMs))}</span>
                  </div>
                  <div class="wx-search-hit-snippet">${highlightSearchText(h.snippet, q)}</div>
                </button>
              `;
            })
            .join("")}
        </div>
      `
      : "";

  const bodyHtml =
    entries.length === 0 && mobSearchHits.length === 0
      ? effectiveFilter !== "all"
        ? (() => {
            const filterProv = providerMap.get(effectiveFilter);
            return `
        <div class="empty-list">
          <div class="empty-icon-circle">${ICON_GROUP}</div>
          <div>${tHtml("当前分类下暂无匹配会话")}</div>
          <div>${q ? t("尝试切换为全部或更换关键词") : t("点击下方按钮切回全部会话")}</div>
          <div class="im-empty-actions">
            ${filterProv && filterProv.enabled ? `<button class="btn primary" data-quick-add-provider="${escapeHtml(filterProv.id)}" type="button">${tHtml("新增 {0} 账号", escapeHtml(localizeProviderName(filterProv.shortName)))}</button>` : ""}
            <button class="btn ${filterProv && filterProv.enabled ? "" : "primary"}" data-chat-filter="all" type="button">${tHtml("查看全部会话")}</button>
          </div>
        </div>
      `;
          })()
        : `
        <div class="empty-list">
          <div class="empty-icon-circle">${ICON_GROUP}</div>
          <div>${q ? t("未找到匹配的对话或聊天记录") : t("暂无对话与账号")}</div>
          <div>${q ? t("换个关键词试试") : t("点击右上角 + 新增 AI 账号或发起多账号群聊")}</div>
          <div class="im-empty-actions">
            <button id="mobile-goto-contacts-btn" class="btn" type="button">${tHtml("前往联系人")}</button>
            <button id="create-group-btn" class="btn primary" type="button">${tHtml("+ 发起群聊")}</button>
          </div>
        </div>
      `
      : `<div class="im-chat-list wx-mob-chat-list">${entries.map((e) => e.html).join("")}${mobHitsHtml}</div>`;

  return `
    <div class="mobile-im-header wx-mob-header">
      <div class="mobile-im-title">Switch Quickly</div>
      <div class="mobile-im-header-actions">
        <button id="mobile-quick-menu-btn" class="ghost-icon-btn mobile-plus-btn" type="button" title="${tHtml("快捷菜单")}" aria-label="${tHtml("快捷菜单")}">${ICON_PLUS}</button>
      </div>
      ${renderMobileQuickMenu(state)}
    </div>
    <div class="mobile-search-bar wx-mob-search-bar">
      <span class="mobile-search-icon">${ICON_SEARCH}</span>
      <input id="mobile-messages-search" class="mobile-search-input" type="search" placeholder="${tHtml("搜索对话、账号或群聊")}" value="${escapeHtml(mobileMessagesQuery)}" />
      ${mobileMessagesQuery ? `<button id="mobile-messages-search-clear" class="mini-link-btn" type="button">${tHtml("清空")}</button>` : ""}
    </div>
    ${renderChatPlatformFilterBar(state, "mobile")}
    ${conflictsHtml}
    <div class="mobile-im-scroll">${bodyHtml}</div>
  `;
}

function renderMobileContactsTab(state: ManagerSnapshot): string {
  const conflictsHtml = renderConflictsHtml(state);
  const query = mobileContactQuery.trim().toLowerCase();
  const forceExpand = query.length > 0;
  const enabledProviders = state.providers.filter((p) => p.enabled);

  const filteredGroups = query
    ? state.groupChats.filter((g) => g.name.toLowerCase().includes(query))
    : state.groupChats;
  const groupsCollapsed = !forceExpand && mobileCollapsedGroups.has("groups");
  const groupsHtml = `
    <div class="qq-section">
      <div class="qq-section-head" data-toggle-qq-group="groups">
        <span class="qq-chevron ${groupsCollapsed ? "collapsed" : ""}">▾</span>
        <span class="qq-section-icon">${ICON_GROUP}</span>
        <span class="qq-section-title">${tHtml("我的群聊")}</span>
        <span class="qq-section-count">${filteredGroups.length}</span>
        <button id="create-group-btn" class="qq-head-add-btn" type="button" title="${tHtml("创建群聊")}" aria-label="${tHtml("创建群聊")}">${ICON_PLUS}</button>
      </div>
      ${
        groupsCollapsed
          ? ""
          : `<div class="qq-section-body">
              ${
                filteredGroups.length === 0
                  ? `<div class="qq-empty-hint">${query ? t("无匹配群聊") : t("暂无群聊，点击右侧 + 创建")}</div>`
                  : filteredGroups
                      .map((g) => {
                        const active = state.activeGroupId === g.id;
                        const hasNeedsAuth = groupHasNeedsAuth(g);
                        const avatarStack = g.members
                          .slice(0, 3)
                          .map((m) => {
                            const meta = resolveMemberMeta(state, m);
                            return renderMemberAvatarNode(
                              state,
                              meta.acc,
                              meta.alias || t("成员"),
                              "group-mini-avatar",
                              meta.ext?.kind
                            );
                          })
                          .join("");
                        return `
                          <div class="group-row qq-group-item ${active ? "active" : ""}" data-select-group-id="${escapeHtml(g.id)}">
                            <div class="group-avatar-stack">
                              ${avatarStack || `<div class="avatar custom group-mini-avatar">${tHtml("群")}</div>`}
                            </div>
                            <div class="group-row-meta">
                              <div class="group-row-top">
                                <span class="account-alias">${escapeHtml(g.name)}</span>
                                <span class="group-count-pill">${tHtml("{0}人", g.members.length)}</span>
                                ${hasNeedsAuth ? `<span class="quota-warning-badge low">${tHtml("待授权")}</span>` : ""}
                              </div>
                            </div>
                            <div class="row-ops">
                              <button class="action-icon-btn" data-edit-group-id="${escapeHtml(g.id)}" title="${tHtml("编辑群成员与名称")}" type="button">${ICON_EDIT}</button>
                              <button class="action-icon-btn danger" data-delete-group-id="${escapeHtml(g.id)}" title="${tHtml("删除群聊")}" type="button">${ICON_TRASH}</button>
                            </div>
                          </div>
                        `;
                      })
                      .join("")
              }
            </div>`
      }
    </div>
  `;

  const providerSectionsHtml = enabledProviders
    .map((p) => {
      const groupKey = `provider:${p.id}`;
      const allProviderAccs = state.accounts.filter((a) => a.providerId === p.id);
      const filteredAccs = sortAccountsForList(state, query
        ? allProviderAccs.filter(
            (a) =>
              a.alias.toLowerCase().includes(query) ||
              (a.quotaText ?? "").toLowerCase().includes(query)
          )
        : allProviderAccs);
      if (query && filteredAccs.length === 0) return "";
      const collapsed = !forceExpand && mobileCollapsedGroups.has(groupKey);
      const authedCount = allProviderAccs.filter((a) => a.authState === "authenticated").length;
      const countText =
        allProviderAccs.length > 0 ? `${authedCount}/${allProviderAccs.length}` : "0";
      return `
        <div class="qq-section">
          <div class="qq-section-head" data-toggle-qq-group="${escapeHtml(groupKey)}">
            <span class="qq-chevron ${collapsed ? "collapsed" : ""}">▾</span>
            <span class="qq-section-logo">${renderProviderLogo(p, "qq-logo-img")}</span>
            <span class="qq-section-title">${escapeHtml(p.name)}</span>
            <span class="qq-section-count">${countText}</span>
            ${p.isCustom ? `<button class="qq-head-add-btn danger" data-delete-custom-provider="${escapeHtml(p.id)}" type="button" title="${tHtml("删除自定义站点")}">${ICON_TRASH}</button>` : ""}
            <button class="qq-head-add-btn" data-quick-add-provider="${escapeHtml(p.id)}" type="button" title="${tHtml("新增 {0} 账号", escapeHtml(localizeProviderName(p.shortName)))}" aria-label="${tHtml("新增账号")}">${ICON_PLUS}</button>
          </div>
          ${
            collapsed
              ? ""
              : `<div class="qq-section-body">
                  ${
                    filteredAccs.length === 0
                      ? `<div class="qq-empty-hint">${tHtml("暂无账号，点击右侧 + 新增")}</div>`
                      : filteredAccs
                          .map((acc, idx) =>
                            renderAccountRowHtml(
                              state,
                              acc,
                              idx,
                              filteredAccs.length,
                              true,
                              false,
                              false,
                              false
                            )
                          )
                          .join("")
                  }
                </div>`
          }
        </div>
      `;
    })
    .join("");

  const extAgents = state.externalAgents ?? [];
  const filteredExts = query
    ? extAgents.filter(
        (e) =>
          e.name.toLowerCase().includes(query) ||
          (e.model ?? "").toLowerCase().includes(query)
      )
    : extAgents;
  const extCollapsed = !forceExpand && mobileCollapsedGroups.has("external");
  const extSectionHtml =
    query && filteredExts.length === 0
      ? ""
      : `
        <div class="qq-section">
          <div class="qq-section-head" data-toggle-qq-group="external">
            <span class="qq-chevron ${extCollapsed ? "collapsed" : ""}">▾</span>
            <span class="qq-section-icon">${ICON_USER_PLUS}</span>
            <span class="qq-section-title">${tHtml("API / CLI 成员")}</span>
            <span class="qq-section-count">${filteredExts.length}</span>
            <button id="manage-external-agents-btn" class="qq-head-manage-btn" type="button">${tHtml("管理")}</button>
          </div>
          ${
            extCollapsed
              ? ""
              : `<div class="qq-section-body">
                  ${
                    filteredExts.length === 0
                      ? `<div class="qq-empty-hint">${tHtml("暂无外部成员，点击「管理」添加 OpenAI API")}</div>`
                      : filteredExts
                          .map(
                            (ext) => `
                            <div class="im-chat-row qq-ext-item" data-mobile-ext-chat-id="${escapeHtml(ext.id)}">
                              <div class="avatar-wrap">${renderMemberAvatarNode(state, undefined, ext.name, "", ext.kind)}</div>
                              <div class="im-chat-main">
                                <div class="im-chat-top">
                                  <span class="im-chat-name">${escapeHtml(ext.name)}</span>
                                  <span class="group-count-pill">${ext.kind === "openai_api" ? "API" : "CLI"}</span>
                                </div>
                                <div class="im-chat-preview">${escapeHtml(ext.kind === "openai_api" ? `${ext.model} · ${ext.baseUrl}` : `${ext.command} ${ext.args.join(" ")}`.trim())}</div>
                              </div>
                            </div>
                          `
                          )
                          .join("")
                  }
                </div>`
          }
        </div>
      `;

  return `
    <div class="mobile-im-header wx-mob-header">
      <div class="mobile-im-title">${tHtml("联系人")}</div>
      <div class="mobile-im-header-actions">
        <button id="mobile-quick-menu-btn" class="ghost-icon-btn mobile-plus-btn" type="button" title="${tHtml("快捷菜单")}" aria-label="${tHtml("快捷菜单")}">${ICON_PLUS}</button>
      </div>
      ${renderMobileQuickMenu(state)}
    </div>
    <div class="mobile-search-bar wx-mob-search-bar">
      <span class="mobile-search-icon">${ICON_SEARCH}</span>
      <input id="mobile-contact-search" class="mobile-search-input" type="search" placeholder="${tHtml("搜索账号或群聊")}" value="${escapeHtml(mobileContactQuery)}" />
      ${mobileContactQuery ? `<button id="mobile-contact-search-clear" class="mini-link-btn" type="button">${tHtml("清空")}</button>` : ""}
    </div>
    <div class="mobile-sort-bar">${renderAccountSortSelect("mobile-account-sort-select")}</div>
    ${conflictsHtml}
    <div class="mobile-im-scroll">
      <div class="qq-group-list">
        ${groupsHtml}
        ${providerSectionsHtml}
        ${extSectionHtml}
      </div>
    </div>
  `;
}

// Kategori menu Saya yang sedang dibuka (dilipat secara bawaan agar ringkas;
// fitur penting selalu tampil di atas). Pilihan diingat di perangkat.
const ME_OPEN_CATS_KEY = "sq_me_open_cats_v1";
const meOpenCats = new Set<string>((() => {
  try {
    const v = JSON.parse(localStorage.getItem(ME_OPEN_CATS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
})());

function renderMobileMeTab(state: ManagerSnapshot): string {
  const hasUpdate = Boolean(updateState.result?.hasUpdate);
  const supportsPool = supportsAccountProxy(state.platform);
  const poolCount = (state.proxyPools ?? []).length;
  const extCount = (state.externalAgents ?? []).length;
  const cell = (id: string, icon: string, label: string, sub = "", extra = "") =>
    `<button id="${id}" class="me-cell" type="button"><span class="me-cell-icon">${icon}</span><span class="me-cell-main"><span class="me-cell-label">${tHtml(label)}</span>${sub ? `<span class="me-cell-sub">${tHtml(sub)}</span>` : ""}</span>${extra}<span class="me-cell-arrow">›</span></button>`;
  const catIcons: Record<string, string> = { "Akun": ICON_CONTACTS, "VPN & IP": ICON_SHIELD, "Otomasi": ICON_BOLT, "Tampilan": ICON_THEME_DARK, "Sync / Bridge": ICON_SYNC, "Alat": ICON_SETTINGS };
  // Kategori dilipat: header ringkas (ikon + nama + jumlah fitur + badge
  // peringatan bila ada), isi tampil sesudah diketuk. Semua fitur tetap ada.
  const section = (title: string, count: number, body: string, alert = "") => {
    const open = meOpenCats.has(title);
    return `<div class="me-cat">
      <button class="me-cat-head" type="button" data-me-cat="${escapeHtml(title)}" aria-expanded="${open}">
        <span class="me-cat-icon">${catIcons[title] ?? ""}</span>
        <span class="me-cat-name">${tHtml(title)}</span>
        ${alert}
        <span class="me-cat-count">${count} ${tHtml("fitur")}</span>
        <span class="me-cat-chevron ${open ? "open" : ""}">›</span>
      </button>
      ${open ? `<div class="me-section">${body}</div>` : ""}
    </div>`;
  };
  const radarMe = radar078(state);
  const vpnOnMe = Boolean(tpVpnStatus?.vpnActive) || state.vpnStatus?.state === "connected" || vpnPanelState?.wgStatus?.state === "connected";
  const vpnChipMe = vpnOnMe ? t("VPN terhubung") : t("VPN mati");
  const freshMe = freshIpCheck();
  const ipChipMe = freshMe ? `${freshMe.country} ${freshMe.city}`.trim() : t("IP belum dicek");
  const dashAlerts = collectDashboardAlertItems(state).length;
  const healthIssues = accountHealthIssueCount(state);
  const akunAlert = dashAlerts + healthIssues
    ? `<span class="me-update-badge">${tHtml("{0} 提醒", dashAlerts + healthIssues)}</span>` : "";
  const alatAlert = hasUpdate
    ? `<span class="me-update-badge">v${escapeHtml(updateState.result!.latestVersion)}</span>` : "";
  return `
    <div class="mobile-im-header wx-mob-header"><div class="mobile-im-title">${tHtml("我")}</div></div>
    <div class="mobile-im-scroll"><div class="me-scroll-content">
      <div class="me-profile-card">${renderAppLogoSvg("me-profile-logo")}
        <div class="me-profile-meta"><div class="me-profile-name">Switch Quickly <span class="me-profile-watermark">by Fery Ananda</span></div>
        <div class="me-profile-sub">${tHtml("{0} 个账号 · {1} 个群聊 · {2} 个 API/CLI", state.accounts.length, state.groupChats.length, extCount)}</div></div>
        <div class="me-status-chips">
          <span class="sq-chip ${vpnOnMe ? "ok" : "off"}"><i></i>${escapeHtml(vpnChipMe)} · ${escapeHtml(ipChipMe)}</span>
          <span class="sq-chip ${radarMe.lowQuota ? "warn" : "ok"}">${radarMe.alive}/${radarMe.total} ${tHtml("hidup")}${radarMe.lowQuota ? ` · ${radarMe.lowQuota} ${tHtml("kuota rendah")}` : ""}</span>
          ${radarMe.approvals ? `<span class="sq-chip warn">${radarMe.approvals} ${tHtml("izin menunggu")}</span>` : ""}
        </div>
      </div>
      <div class="me-cat">
        <div class="me-section-title"><span class="me-cat-icon">${ICON_BOLT}</span>${tHtml("Penting")}</div>
        <div class="me-section">
          ${cell("open-hub-radar-btn", ICON_DASHBOARD, "Hub Akun", "Cari · pin · tidur massal · izin")}
          ${cell("open-vpn-page-btn", ICON_SHIELD, "VPN & IP", "Ganti IP sekali klik · cek IP · leak test")}
          ${cell("open-features-073-btn", ICON_BOLT, "Otomasi Akun", "Tidur · jadwal · antrian · Prompt Pack")}
          ${cell("backup-btn", ICON_SYNC, "备份与恢复", "Backup terenkripsi · pulihkan sesi", `<span class="me-cell-val">${escapeHtml(backupLastText())}</span>`)}
          ${cell("open-download-settings-btn", ICON_UPDATE, "Pengaturan Download", "Foto/video ke Galeri · file ke Unduhan")}
          ${cell("settings-btn", ICON_SETTINGS, "应用设置", "Bahasa · notifikasi · PIN · Dock")}
        </div>
      </div>
      <div class="me-fold-hint">${tHtml("Ketuk kategori untuk membuka isinya.")}</div>
      ${section("Akun", 7, `
        ${cell("open-dashboard-btn", ICON_DASHBOARD, "额度与登录态看板", "剩余额度、Cookie 有效期总览与一键切换", dashAlerts ? `<span class="me-update-badge">${tHtml("{0} 提醒", dashAlerts)}</span>` : "")}
        ${cell("open-health-btn", ICON_DASHBOARD, "账号健康", "查看每个账号的登录态、额度与 Cookie 健康状况", healthIssues ? `<span class="me-update-badge">${tHtml("{0} 个账号需要关注", healthIssues)}</span>` : "")}
        ${cell("open-quota-stats-btn", ICON_DASHBOARD, "额度统计", "每个账号的剩余额度条与健康计数")}
        ${cell("open-account-tools-btn", ICON_USER_PLUS, "Akun invalid & impor", "Akun kedaluwarsa · validasi cookie")}
        ${cell("open-custom-provider-btn", ICON_PLUS, "自定义隔离网页站点", "添加 ChatGPT / Claude / Gemini 或任意 AI 网站", `<span class="me-cell-val">${(state.customProviders ?? []).length}</span>`)}
        ${cell("manage-external-agents-btn", ICON_USER_PLUS, "API / CLI 外部成员", "OpenAI 兼容接口成员管理", `<span class="me-cell-val">${extCount}</span>`)}
        ${cell("create-group-btn", ICON_GROUP, "发起多账号群聊", "多模型并行 / 评审 / A2A 接力")}
      `, akunAlert)}
      ${supportsPool ? section("VPN & IP", 1, `
        ${cell("proxy-pool-btn", ICON_PROXY_STATUS, "代理池管理", "为协议请求与账号分配代理池", `<span class="me-cell-val">${poolCount}</span>`)}
      `) : ""}
      ${section("Otomasi", 3, `
        ${cell("open-skill-center-btn", ICON_TEMPLATE, "技能中心", "按分类浏览技能预设，或自己创建")}
        ${cell("open-prompt-templates-btn", ICON_TEMPLATE, "Prompt 快捷指令模板", "在对话输入 / 快速调用常用提示词", `<span class="me-cell-val">${(state.promptTemplates ?? []).length}</span>`)}
        ${cell("open-content-stock-btn", ICON_TEMPLATE, "内容库存", "文案片段、标签、搜索与插入")}
      `)}
      ${section("Tampilan", 4, `
        ${cell("open-features-070-btn", ICON_TEMPLATE, "Notebook & Tampilan", "Catatan · Liquid Glass · performa")}
        ${cell("open-appearance-073-btn", ICON_CHAT_BUBBLE, "Maskot, Wallpaper & Widget", "Wallpaper galeri · widget kuota")}
        <button id="toggle-floating-bubble-btn" class="me-cell" type="button"><span class="me-cell-icon">${ICON_CHAT_BUBBLE}</span><span class="me-cell-main"><span class="me-cell-label">${tHtml("Bubble")}</span><span class="me-cell-sub">${escapeHtml(bubbleStatusText073())}</span></span><span class="me-cell-arrow">›</span></button>
        <button id="theme-toggle-btn" class="me-cell" type="button"><span class="me-cell-icon">${themeIcon(themeMode)}</span><span class="me-cell-main"><span class="me-cell-label">${tHtml("外观主题")}</span><span class="me-cell-sub">${tHtml("Ketuk untuk ganti terang/gelap/sistem")}</span></span><span class="me-cell-val">${themeLabel(themeMode)}</span><span class="me-cell-arrow">›</span></button>
      `)}
      ${section("Sync / Bridge", 4, `
        ${cell("sync-btn", ICON_SYNC, "多端加密同步", "局域网 / WebDAV / 文件导入导出")}
        ${cell("open-bridge-btn", ICON_SYNC, "外部桥接", "Supabase / Telegram 群聊桥接（省 Token）")}
        ${cell("open-sync-bridge-071-btn", ICON_SYNC, "Sync & Bridge", "Zero-trust · MCP · media aman")}
        ${cell("open-sync-tools-070-btn", ICON_SYNC, "Sync, Bridge & Rotasi", "Self-hosted · MCP · companion")}
      `)}
      ${section("Alat", isPinSet() ? 8 : 7, `
        ${cell("open-tools-070-btn", ICON_DASHBOARD, "Browser & Webhook", "Browser bawaan · channel eksternal")}
        ${cell("open-dev-tools-btn", ICON_DASHBOARD, "开发者工具", "JSON / Base64 / URL / UUID / SHA-256")}
        ${cell("open-security-073-btn", ICON_SHIELD, "Keamanan & Kuota", "Screenshot · sidik jari · peringatan")}
        ${cell("hub-trim-btn", ICON_BOLT, "Bersihkan RAM/cache", "Sesi dan cookie tetap aman")}
        ${isPinSet() ? `<button class="me-cell pin-lock-now-btn" type="button"><span class="me-cell-icon">${ICON_SETTINGS}</span><span class="me-cell-main"><span class="me-cell-label">${tHtml("立即锁定")}</span><span class="me-cell-sub">${tHtml("应用锁 PIN")}</span></span><span class="me-cell-arrow">›</span></button>` : ""}
        ${cell("check-update-btn", ICON_UPDATE, "检查更新", "Cek versi terbaru Switch Quickly", hasUpdate ? `<span class="me-update-badge">v${escapeHtml(updateState.result!.latestVersion)}</span>` : "")}
        ${cell("about-btn", renderAppLogoSvg("me-cell-logo"), "关于", "Switch Quickly · by Fery Ananda", `<span class="me-cell-val">v${escapeHtml(updateState.result?.currentVersion || APP_VERSION)}</span>`)}
        ${cell("force-stop-btn", "⏻", "Paksa berhenti", "Tutup aplikasi benar-benar · bubble & VPN bawaan mati")}
      `, alatAlert)}
    </div></div>
  `;
}

function renderDownloadToast(): string {
  if (!downloadToast) return "";
  const isStarted = downloadToast.status === "started";
  const isDone = downloadToast.status === "completed";
  const isFail = downloadToast.status === "failed";
  const label = isStarted
    ? t("正在下载：{0}", downloadToast.filename)
    : isDone
      ? t("下载完成：{0}", downloadToast.filename)
      : t("下载失败：{0}{1}", downloadToast.filename, downloadToast.error ? `（${localizeBackendText(downloadToast.error)}）` : "");
  return `
    <div id="download-toast" class="download-toast ${isFail ? "error" : isDone ? "success" : ""}" role="status" aria-live="polite">
      <span class="download-toast-text" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
      ${isDone ? `<button id="download-reveal-btn" class="download-toast-action" data-download-id="${downloadToast.id}" type="button">${tHtml("在文件夹中显示")}</button>` : ""}
      <button id="download-close-btn" class="download-toast-close" type="button" aria-label="${tHtml("关闭下载提示")}">✕</button>
    </div>
  `;
}

function usesNativeDirectStage(acc: AccountRecord | undefined): boolean {
  if (!acc) return false;
  if (acc.providerId === "xiaodou" || acc.providerId === "dot") return true;
  if (acc.authState !== "authenticated") return false;
  return (
    acc.providerId === "cue" ||
    ((acc.providerId === "hark" || acc.providerId === "muse") && Boolean(acc.lightweightChat))
  );
}

type DirectShellConfig = {
  providerId: ProviderId;
  uuid: string;
  displayName: string;
  avatarHtml: string;
  badgeHtml: string;
  subHtml: string;
  presenceDotHtml?: string;
  modeSegHtml?: string;
  quotaPillHtml?: string;
  limitBannerHtml?: string;
  cueAgentBarHtml?: string;
  extraHeaderActionsHtml: string;
  drawerHtml?: string;
  emptyTitle: string;
  emptyDesc: string;
  isModal: boolean;
  canSwitchWebView: boolean;
  logoutBtnHtml?: string;
};

async function copyTextWithFlash(text: string, btn: HTMLElement | null, doneLabel = t("已复制")): Promise<void> {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = doneLabel;
      setTimeout(() => {
        if (btn.isConnected && prev !== null) {
          btn.textContent = prev;
        }
      }, 1200);
    }
  } catch {
    // ignore clipboard failures in restricted views
  }
}

function formatConversationMarkdown(
  title: string,
  messages: GroupChatMessage[],
  memberNames?: string[]
): string {
  const exportedAt = new Date().toLocaleString(getLanguage());
  const lines: string[] = [`# ${title}`, "", t("> 导出时间：{0}", exportedAt), ""];
  if (memberNames && memberNames.length > 0) {
    lines.push(t("> 成员：{0}", memberNames.join("、")), "");
  }
  const summaryMsg = [...messages]
    .reverse()
    .find((m) => m.stageLabel === "Ringkasan akhir" && m.content.trim());
  if (summaryMsg) {
    lines.push(`## ${t("最终总结")}`, "", summaryMsg.content.trim(), "", "---", "");
  }
  for (const m of messages) {
    const timeStr = new Date(m.createdAtMs).toLocaleString(getLanguage());
    const who = m.role === "user" ? t("我") : m.senderName || t("助手");
    lines.push(`### ${who}${m.stageLabel ? ` · ${localizeStageLabel(m.stageLabel)}` : ""}（${timeStr}）`, "");
    if (m.content.trim()) {
      lines.push(m.content.trim(), "");
    }
    if ((m.media ?? []).length > 0) {
      for (const att of m.media ?? []) {
        lines.push(t("- 附件：{0} ({1})", att.name || att.kind, att.url));
      }
      lines.push("");
    }
    if (m.error) {
      lines.push(t("> 状态说明：{0}", m.error), "");
    }
    lines.push("---", "");
  }
  return lines.join("\n");
}

function formatConversationText(
  title: string,
  messages: GroupChatMessage[],
  memberNames?: string[]
): string {
  const lines: string[] = [
    title,
    t("> 导出时间：{0}", new Date().toLocaleString(getLanguage())),
  ];
  if (memberNames && memberNames.length > 0) {
    lines.push(t("成员：{0}", memberNames.join("、")));
  }
  const summaryMsg = [...messages]
    .reverse()
    .find((m) => m.stageLabel === "Ringkasan akhir" && m.content.trim());
  if (summaryMsg) {
    lines.push("", `${t("最终总结")}:`, summaryMsg.content.trim());
  }
  for (const m of messages) {
    const timeStr = new Date(m.createdAtMs).toLocaleString(getLanguage());
    const who = m.role === "user" ? t("我") : m.senderName || t("助手");
    lines.push("", `[${timeStr}] ${who}${m.stageLabel ? ` · ${localizeStageLabel(m.stageLabel)}` : ""}:`);
    if (m.content.trim()) lines.push(m.content.trim());
    for (const att of m.media ?? []) {
      lines.push(t("- 附件：{0} ({1})", att.name || att.kind, att.url));
    }
    if (m.error) lines.push(t("> 状态说明：{0}", m.error));
  }
  return lines.join("\n");
}

async function exportConversationMarkdown(
  filename: string,
  title: string,
  messages: GroupChatMessage[],
  onStatus?: (msg: string) => void,
  format: "md" | "txt" = "md",
  memberNames?: string[]
): Promise<void> {
  if (messages.length === 0) return;
  const content =
    format === "txt"
      ? formatConversationText(title, messages, memberNames)
      : formatConversationMarkdown(title, messages, memberNames);
  try {
    const res = await invoke<{
      filename: string;
      savedPath: string | null;
      downloadId: number | null;
    }>("export_chat_markdown", { filename, content });
    if (res.savedPath) {
      if (snapshot) {
        snapshot.notice = t("已导出至：{0}", res.savedPath);
        rerenderPreservingScroll();
      }
      return;
    }
    const blob = new Blob([content], {
      type: format === "txt" ? "text/plain;charset=utf-8" : "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.filename || filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    await navigator.clipboard.writeText(content).catch(() => {});
    if (snapshot) {
      snapshot.notice =
        format === "txt"
          ? t("已导出 TXT（并复制到剪贴板）")
          : t("已导出 Markdown（并复制到剪贴板）");
      rerenderPreservingScroll();
    }
  } catch (err) {
    onStatus?.(String(err));
  }
}

let cueRoleComposerOpen = false;
let cueRoleNameDraft = "";
let cueRoleSessionDraft = "";
let cueRolePromptDraft = "";

function renderDirectChatShell(state: ManagerSnapshot, cfg: DirectShellConfig): string {
  const directChat: CueDirectChatRecord | undefined = (state.cueDirectChats ?? []).find(
    (c) => (c.providerId ?? "cue") === cfg.providerId && c.accountUuid === cfg.uuid
  );
  const allMessages = directChat?.messages ?? [];
  const q = directSearchQuery.trim().toLowerCase();
  const messages = q
    ? allMessages.filter(
        (m) =>
          m.content.toLowerCase().includes(q) ||
          (m.senderName ?? "").toLowerCase().includes(q)
      )
    : allMessages;
  const draftKey = `${cfg.providerId}:${cfg.uuid}`;
  const draftVal = cueDirectDrafts[draftKey] ?? "";
  const attached = directAttachedFiles[draftKey] ?? [];
  const supportsBinaryUpload = cfg.providerId === "hark" || cfg.providerId === "muse";
  const hasBusyMsg = allMessages.some(
    (m) => m.status === "sending" || m.status === "streaming" || m.status === "queued"
  );

  const isMobile = isMobilePlatform(state.platform);
  let prevDirectMsgMs: number | null = null;
  const msgsHtml =
    allMessages.length === 0
      ? `
        <div class="group-empty-chat">
          <div class="group-empty-title">${escapeHtml(cfg.emptyTitle)}</div>
          <div class="group-empty-desc">${escapeHtml(cfg.emptyDesc)}</div>
        </div>
      `
      : messages.length === 0
        ? `
          <div class="group-empty-chat">
            <div class="group-empty-title">${tHtml("未找到匹配消息")}</div>
            <div class="group-empty-desc">${tHtml("关键词「{0}」无命中结果。", escapeHtml(directSearchQuery))}</div>
          </div>
        `
        : messages
            .map((msg) => {
              const showTimeDivider = shouldShowChatTimeDivider(prevDirectMsgMs, msg.createdAtMs);
              prevDirectMsgMs = msg.createdAtMs;
              const timeDividerHtml = showTimeDivider
                ? `<div class="chat-time-divider"><span>${escapeHtml(formatChatDividerTime(msg.createdAtMs))}</span></div>`
                : "";
              if (msg.role === "user") {
                const userMedia = msg.media ?? [];
                const userMediaHtml =
                  userMedia.length > 0
                    ? `<div class="direct-user-media">
                        ${userMedia
                          .map((m) =>
                            m.kind === "image" && m.url
                              ? `<img class="direct-user-img" src="${escapeHtml(m.url)}" data-lightbox-url="${escapeHtml(m.url)}" data-lightbox-name="${escapeHtml(m.name || "")}" alt="${escapeHtml(m.name || t("图片"))}" loading="lazy" />`
                              : `<span class="direct-user-file-pill">${escapeHtml(m.name || t("附件"))}</span>`
                          )
                          .join("")}
                      </div>`
                    : "";
                return `
                  ${timeDividerHtml}
                  <div class="group-msg user" data-msg-id="${escapeHtml(msg.id)}">
                    <div class="group-msg-user-col">
                      <div class="group-bubble user">
                        ${userMediaHtml}
                        ${msg.content.trim() ? `<div class="group-msg-text md-rendered">${renderMessageTextWithMentions(msg.content, [])}</div>` : ""}
                      </div>
                      ${msg.content.trim() ? `<div class="chat-msg-actions user"><button class="mini-link-btn" data-copy-direct-msg-id="${escapeHtml(msg.id)}" type="button">${tHtml("复制")}</button></div>` : ""}
                    </div>
                    ${renderUserAvatarHtml()}
                  </div>
                `;
              }
              const statusPill =
                msg.status === "sending"
                  ? `<span class="group-status-pill sending">${tHtml("思考中…")}</span>`
                  : msg.status === "streaming"
                    ? `<span class="group-status-pill streaming">${tHtml("输入中…")}</span>`
                    : msg.status === "waiting_approval"
                      ? `<span class="group-status-pill warn">${tHtml("待授权确认")}</span>`
                      : msg.status === "needs_auth"
                        ? `<span class="group-status-pill warn">${tHtml("需重新授权")}</span>`
                        : msg.status === "error"
                          ? `<span class="group-status-pill err">${tHtml("发送失败")}</span>`
                          : "";
              const mediaItems = msg.media ?? [];
              const mediaHtml =
                mediaItems.length > 0
                  ? `<div class="group-msg-media">
                      ${mediaItems
                        .map((m) => {
                          if (m.kind === "image") {
                            return `<a class="group-media-img-link" href="${escapeHtml(m.url)}" data-lightbox-url="${escapeHtml(m.url)}" data-lightbox-name="${escapeHtml(m.name || "")}" title="${tHtml("点击查看大图")}"><img class="group-media-img" src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name || t("生成图片"))}" loading="lazy" /></a>`;
                          }
                          if (m.kind === "video") {
                            return `<video class="group-media-video" src="${escapeHtml(m.url)}" controls preload="metadata"></video>`;
                          }
                          return `<a class="group-media-file" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name || t("查看附件"))}</a>`;
                        })
                        .join("")}
                    </div>`
                  : "";
              const bodyContent =
                msg.content.trim() || mediaHtml
                  ? `${msg.content.trim() ? `<div class="group-msg-text md-rendered">${renderMessageTextWithMentions(msg.content, [])}</div>` : ""}${mediaHtml}`
                  : msg.status === "sending"
                    ? `<div class="group-msg-pending">${tHtml("已建立连接，正在思考…")}</div>`
                    : msg.status === "streaming"
                      ? `<div class="group-msg-pending">${tHtml("正在输入回复内容…")}</div>`
                      : "";
              const approvalHtml =
                msg.status === "waiting_approval" && msg.pendingApproval
                  ? `<div class="direct-approval-card">
                      <div class="direct-approval-title">${tHtml("需要授权确认")}</div>
                      <div class="direct-approval-summary">${escapeHtml(msg.pendingApproval.summary)}</div>
                      <div class="direct-approval-actions">
                        ${msg.pendingApproval.options
                          .map(
                            (opt) =>
                              `<button class="btn mini-test-btn direct-approve-action-btn ${opt.destructive ? "danger-outline" : "primary"}" data-approve-msg-id="${escapeHtml(msg.id)}" data-approve-decision="${escapeHtml(opt.decision)}" type="button" ${cueStageBusy ? "disabled" : ""}>${escapeHtml(localizeBackendText(opt.label))}</button>`
                          )
                          .join("")}
                        ${cfg.canSwitchWebView ? `<button class="btn mini-test-btn direct-switch-webview-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("切回网页端处理")}</button>` : ""}
                      </div>
                    </div>`
                  : "";
              const errHtml =
                msg.status === "error" || msg.status === "needs_auth"
                  ? `<div class="group-error-box">
                      ${msg.error ? `<span>${escapeHtml(localizeBackendText(msg.error))}</span>` : ""}
                      <div class="direct-error-inline-actions">
                        <button class="btn mini-test-btn" data-direct-retry-msg-id="${escapeHtml(msg.id)}" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("重试")}</button>
                        ${cfg.canSwitchWebView ? `<button class="btn mini-test-btn direct-switch-webview-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("切回网页端处理")}</button>` : ""}
                      </div>
                    </div>`
                  : "";
              const cancelBtnHtml =
                msg.status === "sending" || msg.status === "streaming" || msg.status === "queued"
                  ? `<button class="mini-link-btn" data-direct-cancel-msg-id="${escapeHtml(msg.id)}" type="button">${tHtml("停止")}</button>`
                  : "";
              const copyBtnHtml = msg.content.trim()
                ? `<button class="mini-link-btn" data-copy-direct-msg-id="${escapeHtml(msg.id)}" type="button">${tHtml("复制")}</button>`
                : "";
              const metaParts = [
                !isMobile ? `<span class="group-msg-name">${escapeHtml(cfg.displayName)}</span>` : "",
                statusPill,
                cancelBtnHtml,
              ]
                .filter(Boolean)
                .join("");
              return `
                ${timeDividerHtml}
                <div class="group-msg assistant" data-msg-id="${escapeHtml(msg.id)}">
                  <div class="group-msg-avatar">${cfg.avatarHtml}</div>
                  <div class="group-msg-main">
                    ${metaParts ? `<div class="group-msg-meta">${metaParts}</div>` : ""}
                    <div class="group-bubble assistant ${msg.status === "needs_auth" || msg.status === "waiting_approval" ? "needs-auth" : msg.status === "error" ? "has-error" : ""}">
                      ${bodyContent}
                      ${approvalHtml}
                      ${errHtml}
                    </div>
                    ${copyBtnHtml ? `<div class="chat-msg-actions assistant">${copyBtnHtml}</div>` : ""}
                  </div>
                </div>
              `;
            })
            .join("");

  const canNewTopic = allMessages.length > 0 || Boolean(directChat?.threadUrl);
  const wrapTag = cfg.isModal ? "div" : "main";
  const wrapClass = cfg.isModal
    ? "modal-card cue-stage-modal cue-direct-modal"
    : "group-chat-stage cue-direct-stage";
  const attachRowHtml =
    attached.length > 0
      ? `<div class="direct-attach-row">${attached
          .map(
            (f, idx) =>
              `<span class="direct-attach-chip">${f.previewDataUrl ? `<img class="direct-attach-thumb" src="${escapeHtml(f.previewDataUrl)}" alt="" />` : ""}<span>${escapeHtml(f.name)}</span><button class="direct-attach-remove" data-remove-attach-idx="${idx}" type="button" aria-label="${tHtml("移除附件")}">×</button></span>`
          )
          .join("")}</div>`
      : "";
  const fileAcceptAttr = supportsBinaryUpload
    ? ""
    : ' accept=".txt,.md,.markdown,.json,.yaml,.yml,.toml,.xml,.csv,.log,.ts,.tsx,.js,.jsx,.rs,.py,.go,.java,.kt,.swift,.c,.cpp,.h,.css,.scss,.html,.sql,.sh,.zsh,.env,.conf,.ini"';
  const attachTitle = supportsBinaryUpload
    ? t("附加图片、文件或文本代码（最多 5 个，单文件 ≤ 8MB）")
    : t("附加文本或代码文件（最多 5 个，单文件 ≤ 60KB）");
  const inputPlaceholder = isMobile
    ? t("给 {0} 发消息…", cfg.displayName)
    : supportsBinaryUpload
      ? t("给 {0} 发消息（支持图片/文件拖入或粘贴截图，Enter 发送，Shift+Enter 换行）", cfg.displayName)
      : t("给 {0} 发消息（支持拖入代码/文本文件，Enter 发送，Shift+Enter 换行）", cfg.displayName);

  const archivedTopics: DirectChatTopic[] = directChat?.archivedTopics ?? [];
  const hasTopics = archivedTopics.length > 0;
  const activeTopicTitle = directChat?.activeTopicTitle?.trim() || t("当前对话");
  const topicsPopoverHtml =
    directTopicsOpen && (hasTopics || allMessages.length > 0)
      ? `
        <div class="direct-topics-popover" role="menu">
          <div class="direct-topics-head">
            <span>${tHtml("历史话题 ({0})", archivedTopics.length)}</span>
            <button id="direct-topics-close-btn" class="mini-link-btn" type="button">${tHtml("关闭")}</button>
          </div>
          <div class="direct-topic-item active">
            <div class="direct-topic-main">
              <div class="direct-topic-title">${escapeHtml(activeTopicTitle)}</div>
              <div class="direct-topic-meta">${tHtml("进行中 · {0} 条消息", allMessages.length)}</div>
            </div>
            ${allMessages.length > 0 ? `<button class="mini-link-btn danger" data-delete-topic-id="__current__" type="button" title="${tHtml("清空当前对话记录")}">${tHtml("清空")}</button>` : ""}
          </div>
          ${archivedTopics
            .map(
              (t) => `
              <div class="direct-topic-item">
                <button class="direct-topic-pick" data-switch-topic-id="${escapeHtml(t.id)}" type="button">
                  <div class="direct-topic-title">${escapeHtml(t.title)}</div>
                  <div class="direct-topic-meta">${tHtml("{0} · {1} 条消息", formatShortTime(t.updatedAtMs), t.messages.length)}</div>
                </button>
                <button class="mini-link-btn danger" data-delete-topic-id="${escapeHtml(t.id)}" type="button" title="${tHtml("删除话题")}">×</button>
              </div>
            `
            )
            .join("")}
        </div>
      `
      : "";

  const headerHtml =
    !isMobile && !cfg.isModal
      ? `
      <div class="group-chat-header cue-direct-header wx-direct-header" data-wx-drag="1">
        <div class="cue-direct-identity wx-direct-ident" data-wx-drag="1">
          ${renderDesktopPaneToggleGroup()}
          ${cfg.presenceDotHtml ?? ""}
          <span class="cue-direct-name">${escapeHtml(cfg.displayName)}</span>
          ${cfg.modeSegHtml ?? cfg.badgeHtml}
          ${cfg.quotaPillHtml ?? ""}
        </div>
        <div class="group-header-actions cue-direct-actions">
          <button id="direct-search-toggle-btn" class="btn ${directSearchOpen ? "primary" : ""}" type="button" title="${tHtml("搜索当前对话")}">${ICON_SEARCH}</button>
          <button id="direct-export-md-btn" class="btn" type="button" title="${tHtml("导出为 Markdown")}" ${allMessages.length === 0 ? "disabled" : ""}>${ICON_EXPORT}</button>
          ${hasTopics ? `<div class="direct-topics-wrap"><button id="direct-topics-toggle-btn" class="btn ${directTopicsOpen ? "primary" : ""}" type="button" title="${tHtml("切换历史话题")}">${ICON_HISTORY}<span>${tHtml("话题({0})", archivedTopics.length)}</span></button>${topicsPopoverHtml}</div>` : ""}
          <button id="cue-direct-new-topic-btn" class="btn" type="button" ${!canNewTopic || cueStageBusy ? "disabled" : ""}>${tHtml("新对话")}</button>
          ${cfg.extraHeaderActionsHtml}
          ${cfg.logoutBtnHtml ?? ""}
        </div>
      </div>
      ${cfg.limitBannerHtml ?? ""}
      `
      : `
      <div class="group-chat-header cue-direct-header wx-mob-chat-header">
        <div class="cue-direct-identity wx-mob-direct-ident">
          ${isMobile && cfg.isModal ? `<button id="modal-cancel-btn" class="ghost-icon-btn mobile-chat-back-btn" type="button" aria-label="${tHtml("返回")}">←</button>` : ""}
          ${cfg.presenceDotHtml ?? ""}
          <div class="cue-direct-title-col">
            <div class="cue-direct-title-row">
              <span class="cue-direct-name">${escapeHtml(cfg.displayName)}</span>
              ${cfg.modeSegHtml ?? cfg.badgeHtml}
            </div>
            ${cfg.quotaPillHtml ? `<div class="cue-direct-sub">${cfg.quotaPillHtml}</div>` : cfg.subHtml ? `<div class="cue-direct-sub">${cfg.subHtml}</div>` : ""}
          </div>
        </div>
        <div class="group-header-actions cue-direct-actions wx-mob-hdr-ops">
          <button id="direct-search-toggle-btn" class="wx-hdr-btn icon-only ${directSearchOpen ? "active" : ""}" type="button" title="${tHtml("搜索当前对话")}">${ICON_SEARCH}</button>
          ${hasTopics ? `<div class="direct-topics-wrap"><button id="direct-topics-toggle-btn" class="wx-hdr-btn ${directTopicsOpen ? "active" : ""}" type="button" title="${tHtml("历史话题")}">${tHtml("话题({0})", archivedTopics.length)}</button>${topicsPopoverHtml}</div>` : ""}
          <button id="cue-direct-new-topic-btn" class="wx-hdr-btn" type="button" ${!canNewTopic || cueStageBusy ? "disabled" : ""}>${tHtml("新对话")}</button>
          ${cfg.extraHeaderActionsHtml}
          ${cfg.logoutBtnHtml ?? ""}
          ${cfg.isModal && !isMobile ? `<button id="modal-cancel-btn" class="ghost-icon-btn" type="button" aria-label="${tHtml("关闭")}">✕</button>` : ""}
        </div>
      </div>
      ${cfg.limitBannerHtml ?? ""}
      `;

  return `
    <${wrapTag} class="${wrapClass}" data-direct-provider="${escapeHtml(cfg.providerId)}" data-cue-uuid="${escapeHtml(cfg.uuid)}">
      ${headerHtml}
      ${cfg.cueAgentBarHtml ?? ""}
      ${
        directSearchOpen
          ? `<div class="chat-search-bar">
              <input id="direct-search-input" class="chat-search-input" placeholder="${tHtml("搜索当前对话消息内容…")}" value="${escapeHtml(directSearchQuery)}" />
              ${q ? `<span class="chat-search-count">${tHtml("匹配 {0} / {1}", messages.length, allMessages.length)}</span>` : ""}
              <button id="direct-search-clear-btn" class="mini-link-btn" type="button">${tHtml("关闭")}</button>
            </div>`
          : ""
      }
      ${cfg.drawerHtml ?? ""}
      ${cueStageError ? `<div class="update-error-box cue-direct-err" role="alert">${escapeHtml(cueStageError)}</div>` : ""}
      <div class="group-messages" data-chat-scroll-key="direct:${escapeHtml(cfg.providerId)}:${escapeHtml(cfg.uuid)}">${msgsHtml}</div>
      <div class="group-composer cue-direct-composer">
        ${attachRowHtml}
        <input id="direct-file-input" type="file"${fileAcceptAttr} multiple hidden />
        <div id="direct-slash-menu" class="group-mention-menu slash-menu" hidden></div>
        <div class="group-input-row">
          <button id="direct-attach-btn" class="btn direct-attach-btn" type="button" title="${escapeHtml(attachTitle)}" ${cueDirectSending ? "disabled" : ""}>+</button>
          <button id="direct-template-btn" class="btn direct-attach-btn" type="button" title="${tHtml("管理 / 插入 Prompt 模板（输入 / 也可呼出）")}">${ICON_TEMPLATE}</button>
          <textarea
            id="cue-direct-input"
            class="group-chat-input"
            rows="${isMobile ? 1 : 2}"
            maxlength="20000"
            placeholder="${escapeHtml(inputPlaceholder)}"
          >${escapeHtml(draftVal)}</textarea>
          ${
            hasBusyMsg
              ? `<button id="cue-direct-stop-btn" class="btn danger-outline group-send-btn" type="button" data-stop-msg-id="${escapeHtml(allMessages.slice().reverse().find((m) => m.status === "sending" || m.status === "streaming" || m.status === "queued")?.id ?? "")}">${tHtml("停止")}</button>`
              : `<button id="cue-direct-send-btn" class="btn primary group-send-btn" type="button" ${cueDirectSending ? "disabled" : ""}>${cueDirectSending ? t("发送中…") : t("发送")}</button>`
          }
        </div>
      </div>
    </${wrapTag}>
  `;
}

function renderExternalDirectStageCard(
  state: ManagerSnapshot,
  ext: ExternalAgentRecord,
  isModal: boolean
): string {
  const pid: ProviderId = ext.kind === "openai_api" ? "api" : "cli";
  const badgeHtml = `<span class="cue-proto-pill ok">${ext.kind === "openai_api" ? t("OpenAI API 直连") : t("本地 CLI 直连")}</span>`;
  const subLabel =
    ext.kind === "openai_api"
      ? `${ext.model} · ${ext.baseUrl}`
      : `${ext.command} ${ext.args.join(" ")}`.trim();
  const avatarHtml = renderMemberAvatarNode(state, undefined, ext.name, "mini", ext.kind);
  return renderDirectChatShell(state, {
    providerId: pid,
    uuid: ext.id,
    displayName: ext.name,
    avatarHtml,
    badgeHtml,
    subHtml: `<span>${escapeHtml(subLabel)}</span>`,
    extraHeaderActionsHtml: `<button id="ext-direct-edit-btn" class="btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("配置")}</button>`,
    emptyTitle: t("{0} 单聊已就绪", ext.name),
    emptyDesc:
      ext.kind === "openai_api"
        ? t("直接与该 OpenAI 兼容接口流式对话，支持多轮上下文、Markdown 渲染与文件附件。")
        : t("直接调用本地 CLI 成员对话（桌面端支持实时输出与停止中断）。"),
    isModal,
    canSwitchWebView: false,
  });
}

function renderNativeDirectStageCard(
  state: ManagerSnapshot,
  provider: ProviderInfo,
  acc: AccountRecord,
  isModal: boolean
): string {
  const isCue = acc.providerId === "cue";
  const isXiaodou = acc.providerId === "xiaodou";
  const isDot = acc.providerId === "dot";
  const isPureNative = isCue || isXiaodou || isDot;
  const supportsNativeSheet =
    state.platform === "macos" ||
    state.platform === "windows" ||
    state.platform === "ios" ||
    state.platform === "android";
  const isAuthed = acc.authState === "authenticated";
  const cookieInfo = formatCookieExpiry(acc);
  const boundPool = acc.proxyPoolId
    ? (state.proxyPools ?? []).find((p) => p.id === acc.proxyPoolId)
    : undefined;
  const effectiveProxy = boundPool
    ? t("代理池：{0}", boundPool.name)
    : acc.proxyUrl ?? "";
  const stageAvatarUrl = resolveAccountAvatarUrl(acc);
  const avatarHtml = stageAvatarUrl
    ? `<img src="${escapeHtml(stageAvatarUrl)}" alt="" class="cue-stage-avatar-img" />`
    : `<div class="stage-logo-tile">${renderProviderLogo(provider)}</div>`;

  const authBadge = isAuthed
    ? `<span class="cue-proto-pill ok">${isPureNative ? t("协议通道已连接") : t("轻量协议模式")}</span>`
    : `<span class="cue-proto-pill warn">${isXiaodou ? (xiaodouLoginTab === "qr" ? t("待扫码登录") : xiaodouLoginTab === "cookie" ? t("待导入 Cookie") : t("待验证登录")) : t("待授权登录")}</span>`;

  const pasteSection =
    isCue && (!isAuthed || cueShowTokenPaste)
      ? `
        <div class="cue-token-box">
          <div class="cue-token-head">
            <span>${tHtml("粘贴 Cue Token / 回调 URL / Cookie")}</span>
            ${isAuthed ? `<button id="cue-toggle-paste-btn" class="mini-link-btn" type="button">${tHtml("收起")}</button>` : ""}
          </div>
          <textarea id="cue-token-input" class="modal-textarea compact-cookie-textarea" rows="2" placeholder="${tHtml("粘贴 cue://...token=...、cue_session_id 或 Cookie JSON")}" ${cueStageBusy ? "disabled" : ""}>${escapeHtml(cueTokenDraft)}</textarea>
          <div class="cue-token-actions">
            <button id="cue-import-token-btn" class="btn mini-test-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${cueStageBusy ? t("验证中...") : t("验证并写入")}</button>
          </div>
        </div>
      `
      : "";

  const dotPasteSection =
    isDot && dotShowManualPaste
      ? `
        <div class="cue-token-box">
          <div class="cue-token-head">
            <span>${tHtml("粘贴回调 URL / OpenAI Token")}</span>
            <button id="dot-toggle-paste-btn" class="mini-link-btn" type="button">${tHtml("收起")}</button>
          </div>
          <textarea id="dot-callback-input" class="modal-textarea compact-cookie-textarea" rows="2" placeholder="${tHtml("粘贴 http://localhost:1455/auth/callback?code=... 或 Access Token")}" ${cueStageBusy ? "disabled" : ""}>${escapeHtml(dotCallbackDraft)}</textarea>
          <div class="cue-token-actions">
            <button id="dot-complete-callback-btn" class="btn mini-test-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${cueStageBusy ? t("验证中...") : t("验证并写入")}</button>
          </div>
        </div>
      `
      : "";

  if (isAuthed) {
    const headerAvatarUrl = resolveAccountAvatarUrl(acc);
    const headerAvatar = headerAvatarUrl
      ? `<img src="${escapeHtml(headerAvatarUrl)}" alt="" class="cue-direct-avatar" />`
      : `<div class="cue-direct-logo">${renderProviderLogo(provider)}</div>`;
    const cueQuotaLabel = acc.quotaDetail
      ? [
          localizeBackendText(acc.quotaDetail.planLabel),
          localizeBackendText(acc.quotaDetail.planSubtext || acc.quotaDetail.planValue),
          acc.quotaDetail.extraValue
            ? t("额外 {0}", localizeBackendText(acc.quotaDetail.extraValue))
            : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : acc.quotaText && acc.quotaText !== "协议已连接"
        ? localizeBackendText(acc.quotaText)
        : "";
    const cueQuotaTitle = localizeBackendText(acc.quotaDetail?.extraSubtext) || cueQuotaLabel;
    const subHtml = [
      cookieInfo
        ? `<span class="cue-sub-pill ${cookieInfo.tone}" title="${escapeHtml(cookieInfo.detailText)}">${escapeHtml(cookieInfo.shortText)}</span>`
        : "",
      cueQuotaLabel
        ? `<span class="cue-sub-pill" title="${escapeHtml(cueQuotaTitle)}">${escapeHtml(cueQuotaLabel)}</span>`
        : "",
      effectiveProxy ? `<span>${tHtml("代理：{0}", escapeHtml(effectiveProxy))}</span>` : "",
    ]
      .filter(Boolean)
      .join("");
    const isDesktopBar = !isMobilePlatform(state.platform) && !isModal;
    const desktopDesktopExtraActions = `
      <button id="cue-refresh-status-btn" class="btn" type="button" title="${cueStageBusy ? t("校验中...") : t("刷新额度与连接状态")}" ${cueStageBusy ? "disabled" : ""}>${ICON_REFRESH}</button>
    `;
    const extraActions = isDesktopBar
      ? desktopDesktopExtraActions
      : `
      <button id="cue-refresh-status-btn" class="wx-hdr-btn icon-only" type="button" title="${cueStageBusy ? t("校验中...") : t("刷新额度与连接状态")}" ${cueStageBusy ? "disabled" : ""}>${ICON_REFRESH}</button>
      ${
        isCue
          ? `
            <button id="cue-browser-login-btn" class="wx-hdr-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("重授")}</button>
            <button id="cue-toggle-paste-btn" class="wx-hdr-btn" type="button">Token</button>
          `
          : ""
      }
    `;
    const presence = resolveAccountPresence(state, acc);
    const presenceDotHtml = `<span class="wx-hdr-presence ${presence.state}" title="${escapeHtml(presence.label)}"></span>`;
    const modeSegHtml = isPureNative
      ? `<span class="wx-stage-mode-pill proto" title="${tHtml("{0} 原生协议通道", isCue ? "Cue" : localizeProviderName("小豆"))}">${tHtml("⚡ 原生协议")}</span>`
      : `
        <div class="wx-mode-seg" role="group" aria-label="${tHtml("对话模式切换")}">
          <span class="wx-mode-opt active">${tHtml("⚡ 协议")}</span>
          <button id="direct-switch-webview-btn" class="wx-mode-opt" type="button" title="${tHtml("切换为网页隔离模式")}" ${cueStageBusy ? "disabled" : ""}>${tHtml("网页")}</button>
        </div>
      `;
    const quotaPillHtml =
      presence.state === "limited"
        ? `<span class="wx-stage-quota-pill critical">${tHtml("已限额{0}", presence.resetText ? ` · ${escapeHtml(presence.resetText)}` : "")}</span>`
        : cueQuotaLabel
          ? `<span class="wx-stage-quota-pill ${presence.state === "low" ? "low" : ""}" title="${escapeHtml(cueQuotaTitle)}">${escapeHtml(cueQuotaLabel)}</span>`
          : "";
    const limitBannerHtml =
      presence.state === "limited"
        ? `
          <div class="wx-limit-banner">
            <span>${tHtml("当前账号额度已耗尽{0}，建议切换同平台有余量账号。", presence.resetText ? `（${escapeHtml(presence.resetText)}）` : "")}</span>
            <button class="wx-limit-switch-btn" data-smart-switch-provider="${escapeHtml(acc.providerId)}" type="button">${tHtml("一键智能切号")}</button>
          </div>
        `
        : "";

    const cueAgents = isCue ? (acc.cueAgents ?? []) : [];
    const activeCueUid =
      acc.activeCueAgentUid && cueAgents.some((p) => p.agentUid === acc.activeCueAgentUid)
        ? acc.activeCueAgentUid
        : cueAgents[0]?.agentUid ?? "";
    const cueAgentBarHtml = isCue
      ? `
        <div class="cue-agent-bar">
          <div class="cue-agent-pills">
            <span class="cue-agent-bar-label">${tHtml("角色")}</span>
            ${
              cueAgents.length === 0
                ? `<span class="cue-agent-empty">${tHtml("未拉取 Agent，点右侧同步或直接发送自动创建")}</span>`
                : cueAgents
                    .map((ag) => {
                      const active = ag.agentUid === activeCueUid;
                      const kindTag = ag.isCustom ? t("自定义") : ag.isManus ? "Manus" : "Agent";
                      return `
                        <div class="cue-agent-pill-wrap ${active ? "active" : ""}">
                          <button class="cue-agent-pill-btn ${active ? "active" : ""}" data-select-cue-agent="${escapeHtml(ag.agentUid)}" type="button" title="${escapeHtml(ag.rolePrompt || ag.description || ag.name)}" ${cueStageBusy ? "disabled" : ""}>
                            <span class="cue-agent-tag">${escapeHtml(kindTag)}</span>
                            <span>${escapeHtml(ag.name)}</span>
                          </button>
                          ${
                            ag.isCustom
                              ? `<button class="cue-agent-del-btn" data-delete-cue-role="${escapeHtml(ag.agentUid)}" type="button" title="${tHtml("删除自定义角色")}" ${cueStageBusy ? "disabled" : ""}>×</button>`
                              : ""
                          }
                        </div>
                      `;
                    })
                    .join("")
            }
          </div>
          <div class="cue-agent-bar-ops">
            <button id="cue-sync-agents-btn" class="mini-link-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("同步 Agent")}</button>
            <button id="cue-toggle-role-form-btn" class="mini-link-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${cueRoleComposerOpen ? t("收起") : t("+ 角色")}</button>
          </div>
        </div>
        ${
          cueRoleComposerOpen
            ? `
              <div class="cue-role-composer">
                <div class="cue-role-composer-row">
                  <input id="cue-role-name-input" class="modal-input" maxlength="48" placeholder="${tHtml("角色名称（如：产品经理 / 审计员）")}" value="${escapeHtml(cueRoleNameDraft)}" ${cueStageBusy ? "disabled" : ""} />
                  ${
                    cueAgents.filter((a) => !a.isCustom).length > 0
                      ? `
                        <select id="cue-role-session-select" class="modal-input modal-select" ${cueStageBusy ? "disabled" : ""}>
                          <option value="">${tHtml("复用当前 Agent 会话")}</option>
                          ${cueAgents
                            .filter((a) => !a.isCustom)
                            .map(
                              (a) =>
                                `<option value="${escapeHtml(a.sessionUid)}" ${cueRoleSessionDraft === a.sessionUid ? "selected" : ""}>${tHtml("绑定 Agent：{0}", escapeHtml(a.name))}</option>`
                            )
                            .join("")}
                        </select>
                      `
                      : ""
                  }
                </div>
                <textarea id="cue-role-prompt-input" class="modal-textarea" rows="2" maxlength="2000" placeholder="${tHtml("角色设定指令（选填，例如：请始终站在严谨代码审计角度指出边界隐患与性能瓶颈）")}" ${cueStageBusy ? "disabled" : ""}>${escapeHtml(cueRolePromptDraft)}</textarea>
                <div class="cue-role-composer-actions">
                  <button id="cue-role-cancel-btn" class="mini-btn" type="button">${tHtml("取消")}</button>
                  <button id="cue-role-save-btn" class="btn mini-test-btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("创建并切换")}</button>
                </div>
              </div>
            `
            : ""
        }
      `
      : "";

    return renderDirectChatShell(state, {
      providerId: acc.providerId,
      uuid: acc.uuid,
      displayName: acc.alias,
      avatarHtml: headerAvatar,
      badgeHtml: authBadge,
      subHtml,
      presenceDotHtml,
      modeSegHtml,
      quotaPillHtml,
      limitBannerHtml,
      cueAgentBarHtml,
      extraHeaderActionsHtml: extraActions,
      drawerHtml:
        isCue && cueShowTokenPaste
          ? `<div class="cue-direct-drawer">${pasteSection}</div>`
          : isDot && dotShowManualPaste
            ? `<div class="cue-direct-drawer">${dotPasteSection}</div>`
            : "",
      emptyTitle: isPureNative
        ? t("{0} 原生单聊已就绪", provider.shortName)
        : t("{0} 原生轻量单聊已就绪", provider.shortName),
      emptyDesc: isCue
        ? t("直接发送消息即可与当前账号一对一对话，支持流式协议回复；也可切到左侧「群聊」多模型协同。")
        : isXiaodou
          ? t("已直连小豆 App 原生协议，支持实时流式单聊与多 Agent 群聊协作；无需打开任何网页。")
          : isDot
            ? t("已通过 OpenAI 官方 OAuth 授权直连 ChatGPT Dot，支持实时流式单聊与多 AI 群聊协同；无需打开网页。")
            : t("当前已关闭右侧网页视图以节省内存并避免跳转遮挡；涉及授权确认或复杂网页操作时，可随时点击右上角「切回网页端」。"),
      isModal,
      canSwitchWebView: !isPureNative,
      logoutBtnHtml: isDesktopBar
        ? ""
        : isCue
          ? `<button id="cue-logout-btn" class="btn danger-outline" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("退出")}</button>`
          : isXiaodou
            ? `<button id="xiaodou-logout-btn" class="btn danger-outline" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("退出")}</button>`
            : isDot
              ? `<button id="dot-logout-btn" class="btn danger-outline" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("退出")}</button>`
              : "",
    });
  }

  if (isDot) {
    const isWaiting = state.dotBrowserWaitingUuid === acc.uuid;
    return `
      <div class="${isModal ? "modal-card cue-stage-modal" : "stage-card cue-stage-card"}" data-dot-uuid="${escapeHtml(acc.uuid)}">
        ${isModal ? `<div class="cue-modal-top"><span class="cue-modal-title">${tHtml("ChatGPT · Dot 协议账号")}</span><button id="modal-cancel-btn" class="ghost-icon-btn" type="button" aria-label="${tHtml("关闭")}">✕</button></div>` : ""}
        ${
          isWaiting
            ? `<div class="stage-logo-orbit"><span class="stage-orbit-ring"></span>${avatarHtml}</div>`
            : avatarHtml
        }
        <div class="cue-stage-heading">
          <div class="placeholder-title">${escapeHtml(localizeAlias(acc.alias))}</div>
          ${authBadge}
        </div>
        <div class="placeholder-desc">
          ${
            isWaiting
              ? t("请在打开的系统浏览器中完成 OpenAI / ChatGPT 登录授权；完成后将自动回调 localhost:1455 并接入 Dot 原生协议。")
              : t("OpenAI 已禁止内嵌 WebView 登录；点击下方按钮将在系统浏览器完成官方 OAuth 授权并自动回传凭据（支持多号无痕登录与代理线路）。")
          }
        </div>
        ${isWaiting ? `<div class="progress-track"><div class="progress-bar"></div></div>` : ""}
        <div class="cue-meta-rows">
          ${effectiveProxy ? `<div class="modal-hint">${tHtml("协议代理：")}<code>${escapeHtml(effectiveProxy)}</code></div>` : ""}
        </div>
        ${cueStageError ? `<div class="update-error-box" role="alert">${escapeHtml(cueStageError)}</div>` : ""}
        <div class="cue-stage-actions">
          ${
            isWaiting
              ? `<button id="dot-browser-login-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("重新打开浏览器")}</button>
                 ${state.dotOauthAuthorizeUrl ? `<button id="dot-copy-oauth-url-btn" class="btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("复制授权链接（无痕多号）")}</button>` : ""}
                 <button id="dot-cancel-waiting-btn" class="btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("取消等待")}</button>`
              : `<button id="dot-browser-login-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${cueStageBusy ? t("正在发起授权...") : t("打开系统浏览器授权登录")}</button>
                 <button id="dot-toggle-paste-btn" class="btn" type="button">${tHtml("手动粘贴回调 / Token")}</button>`
          }
        </div>
        ${isWaiting && !dotShowManualPaste ? `<div class="cue-stage-actions"><button id="dot-toggle-paste-btn" class="mini-link-btn" type="button">${tHtml("浏览器未自动跳回？手动粘贴回调链接 / Token")}</button></div>` : ""}
        ${dotPasteSection}
      </div>
    `;
  }

  if (isXiaodou) {
    const qr = xiaodouQrState?.uuid === acc.uuid ? xiaodouQrState : null;
    const qrStatus = qr?.status ?? "loading";
    const qrFailed = qrStatus === "expired" || qrStatus === "refused" || qrStatus === "error";
    const qrStatusLabel =
      qrStatus === "scanned"
        ? t("已扫码，请在手机端确认登录")
        : qrStatus === "confirmed"
          ? t("正在同步小豆账号信息…")
          : localizeBackendText(qr?.message) || (qrStatus === "loading" ? t("正在获取小豆登录二维码…") : t("请使用手机抖音 / 豆包 / 小豆 App 扫码"));
    const smsTabHtml = `
      <div class="xiaodou-sms-form">
        <div class="cue-stage-desc" style="margin:0;">${tHtml("点击下方按钮打开小豆官方安全认证窗口，使用手机号 + 验证码登录；成功后自动关闭窗口并切入纯原生小豆对话。")}</div>
        ${xiaodouSmsHint ? `<div id="xiaodou-sms-hint" class="xiaodou-sms-hint">${escapeHtml(xiaodouSmsHint)}</div>` : ""}
        <div class="cue-stage-actions">
          <button id="xiaodou-sso-login-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("手机号 + 验证码登录")}</button>
          <button id="xiaodou-check-login-btn" class="btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("已完成登录，立即同步")}</button>
        </div>
      </div>
    `;
    const qrTabHtml = `
      <div class="xiaodou-qr-wrap">
        <div class="xiaodou-qr-box">
          ${
            qr?.qrDataUrl
              ? `<img src="${escapeHtml(qr.qrDataUrl)}" alt="${tHtml("小豆登录二维码")}" class="xiaodou-qr-img" draggable="false" />`
              : `<div class="xiaodou-qr-loading"><span class="avatar-spinner"></span><span>${tHtml("加载中…")}</span></div>`
          }
          ${
            qrStatus === "scanned"
              ? `<div class="xiaodou-qr-mask"><span>${tHtml("✓ 已扫码")}</span><span>${tHtml("请在手机确认")}</span></div>`
              : qrFailed
                ? `<div class="xiaodou-qr-mask"><span>${qrStatus === "expired" ? t("二维码已过期") : qrStatus === "refused" ? t("已取消登录") : t("获取失败")}</span></div>`
                : ""
          }
        </div>
        <div class="xiaodou-qr-status ${qrFailed ? "err" : ""}">${escapeHtml(qrStatusLabel)}</div>
      </div>
      <div class="cue-stage-actions">
        <button id="xiaodou-qr-refresh-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("刷新二维码")}</button>
      </div>
    `;
    const cookieTabHtml = `
      <div class="cue-token-box">
        <div class="cue-token-head">
          <span>${tHtml("导入 Cookie（支持 Netscape / JSON / Cookie Header）")}</span>
        </div>
        <textarea id="xiaodou-cookie-input" class="modal-textarea compact-cookie-textarea" rows="3" placeholder="${tHtml("粘贴包含 sessionid / sid_tt 的 Cookie...")}" ${cueStageBusy ? "disabled" : ""}>${escapeHtml(xiaodouCookieDraft)}</textarea>
        <div class="cue-stage-actions">
          <button id="xiaodou-import-cookie-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${cueStageBusy ? t("验证中...") : t("验证并登录")}</button>
        </div>
      </div>
    `;
    const tabBodyHtml =
      xiaodouLoginTab === "qr"
        ? qrTabHtml
        : xiaodouLoginTab === "cookie"
          ? cookieTabHtml
          : smsTabHtml;
    return `
      <div class="${isModal ? "modal-card cue-stage-modal" : "stage-card cue-stage-card"}" data-xiaodou-uuid="${escapeHtml(acc.uuid)}">
        ${isModal ? `<div class="cue-modal-top"><span class="cue-modal-title">${tHtml("小豆协议账号")}</span><button id="modal-cancel-btn" class="ghost-icon-btn" type="button" aria-label="${tHtml("关闭")}">✕</button></div>` : ""}
        ${avatarHtml}
        <div class="cue-stage-heading">
          <div class="placeholder-title">${escapeHtml(localizeAlias(acc.alias))}</div>
          ${authBadge}
        </div>
        <div class="placeholder-desc">
          ${tHtml("小豆为纯原生协议通道（无需打开豆包网页端）。请选择手机号验证码、手机扫码或导入 Cookie 完成登录。")}
        </div>
        <div class="xiaodou-login-tabs" role="tablist" aria-label="${tHtml("小豆登录方式")}">
          <button class="xiaodou-login-tab ${xiaodouLoginTab === "sms" ? "active" : ""}" data-xiaodou-tab="sms" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("手机验证码")}</button>
          <button class="xiaodou-login-tab ${xiaodouLoginTab === "qr" ? "active" : ""}" data-xiaodou-tab="qr" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("扫码登录")}</button>
          <button class="xiaodou-login-tab ${xiaodouLoginTab === "cookie" ? "active" : ""}" data-xiaodou-tab="cookie" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("Cookie 导入")}</button>
        </div>
        ${tabBodyHtml}
        <div class="cue-meta-rows">
          ${effectiveProxy ? `<div class="modal-hint">${tHtml("协议代理：")}<code>${escapeHtml(effectiveProxy)}</code></div>` : ""}
        </div>
        ${cueStageError ? `<div class="update-error-box" role="alert">${escapeHtml(cueStageError)}</div>` : ""}
      </div>
    `;
  }

  const primaryActions = supportsNativeSheet
    ? `
        <div class="cue-stage-actions">
          <button id="cue-browser-login-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${cueStageBusy ? t("正在等待默认浏览器授权...") : t("打开默认浏览器登录")}</button>
          <button id="cue-open-ext-btn" class="btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("手动打开登录页")}</button>
        </div>
      `
    : `
        <div class="cue-stage-actions">
          <button id="cue-open-ext-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("打开系统浏览器登录")}</button>
        </div>
      `;

  return `
    <div class="${isModal ? "modal-card cue-stage-modal" : "stage-card cue-stage-card"}" data-cue-uuid="${escapeHtml(acc.uuid)}">
      ${isModal ? `<div class="cue-modal-top"><span class="cue-modal-title">${tHtml("Cue 协议账号")}</span><button id="modal-cancel-btn" class="ghost-icon-btn" type="button" aria-label="${tHtml("关闭")}">✕</button></div>` : ""}
      ${avatarHtml}
      <div class="cue-stage-heading">
        <div class="placeholder-title">${escapeHtml(localizeAlias(acc.alias))}</div>
        ${authBadge}
      </div>
      <div class="placeholder-desc">
        ${
          supportsNativeSheet
            ? state.platform === "ios"
              ? t("Cue 无网页端应用；点击下方按钮将拉起系统授权弹窗，完成后自动回传凭据。")
              : t("Cue 无网页端应用；点击下方按钮将在系统默认浏览器新建标签页授权（可复用 Chrome 已登录的 Google 账号），完成后自动回传凭据。")
            : t("Cue 无网页端应用；请先点击打开系统浏览器完成登录，再粘贴 cue_session_id 或回调链接接入协议通道。")
        }
      </div>
      <div class="cue-meta-rows">
        ${cookieInfo ? `<div class="cookie-detail-box ${cookieInfo.tone}" title="${escapeHtml(cookieInfo.tooltip)}"><span class="cookie-expiry-dot"></span><span>${escapeHtml(cookieInfo.detailText)}</span></div>` : ""}
        ${effectiveProxy ? `<div class="modal-hint">${tHtml("协议代理：")}<code>${escapeHtml(effectiveProxy)}</code></div>` : ""}
      </div>
      ${cueStageError ? `<div class="update-error-box" role="alert">${escapeHtml(cueStageError)}</div>` : ""}
      ${primaryActions}
      ${pasteSection}
    </div>
  `;
}

function renderRightStage(state: ManagerSnapshot, provider: ProviderInfo): string {
  const switchingKey = effectiveSwitchingKey(state);
  const switchingAcc = switchingKey
    ? state.accounts.find(
        (a) => a.providerId === switchingKey.providerId && a.uuid === switchingKey.uuid
      )
    : undefined;

  if (switchingKey) {
    const targetName = switchingAcc?.alias ?? provider.shortName;
    return `
      <main class="right-placeholder">
        <div class="stage-card">
          <div class="stage-logo-orbit">
            <span class="stage-orbit-ring"></span>
            <div class="stage-logo-tile">${renderProviderLogo(provider)}</div>
          </div>
          <div class="placeholder-title">${tHtml("正在加载「{0}」", escapeHtml(targetName))}</div>
          <div class="placeholder-desc">${tHtml("首次打开正在渲染 {0} 页面，加载完成后再次切换将瞬间直达…", escapeHtml(localizeProviderName(provider.shortName)))}</div>
          <div class="progress-track"><div class="progress-bar"></div></div>
        </div>
      </main>
    `;
  }

  if (state.activeAccount?.providerId === "api" || state.activeAccount?.providerId === "cli") {
    const activeExt = (state.externalAgents ?? []).find(
      (e) => e.id === state.activeAccount?.uuid
    );
    if (activeExt) {
      return renderExternalDirectStageCard(state, activeExt, false);
    }
  }

  if (provider.id === "cue" && state.activeAccount?.providerId === "cue") {
    const activeCue = state.accounts.find(
      (a) => a.providerId === "cue" && a.uuid === state.activeAccount?.uuid
    );
    if (activeCue) {
      if (activeCue.authState === "authenticated") {
        return renderNativeDirectStageCard(state, provider, activeCue, false);
      }
      if (state.cueBrowserWaitingUuid === activeCue.uuid) {
        return `
          <main class="right-placeholder">
            <div class="stage-card cue-stage-card" data-cue-uuid="${escapeHtml(activeCue.uuid)}">
              <div class="stage-logo-orbit">
                <span class="stage-orbit-ring"></span>
                <div class="stage-logo-tile">${renderProviderLogo(provider)}</div>
              </div>
              <div class="placeholder-title">${tHtml("正在等待系统浏览器完成 Google 授权…")}</div>
              <div class="placeholder-desc">${tHtml("请在默认浏览器中选择 Google 账号并确认返回「Switch Quickly」，授权完成后将自动接入原生协议单聊。")}</div>
              <div class="progress-track"><div class="progress-bar"></div></div>
              ${cueStageError ? `<div class="update-error-box" role="alert">${escapeHtml(cueStageError)}</div>` : ""}
              <div class="cue-stage-actions">
                <button id="cue-cancel-waiting-btn" class="btn primary" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("返回登录页")}</button>
                <button id="cue-browser-login-btn" class="btn" type="button" ${cueStageBusy ? "disabled" : ""}>${tHtml("重新打开默认浏览器")}</button>
                <button id="cue-toggle-paste-btn" class="btn" type="button">${tHtml("粘贴 Token")}</button>
              </div>
              ${
                cueShowTokenPaste
                  ? `
                    <div class="cue-token-box">
                      <div class="cue-token-head">
                        <span>${tHtml("粘贴 Cue Token / 回调 URL / Cookie")}</span>
                        <button id="cue-toggle-paste-btn-close" class="mini-link-btn" type="button">${tHtml("收起")}</button>
                      </div>
                      <textarea id="cue-token-input" class="modal-textarea compact-cookie-textarea" rows="2" placeholder="${tHtml("粘贴 cue://...token=...、cue_session_id 或 Cookie JSON")}" ${cueStageBusy ? "disabled" : ""}>${escapeHtml(cueTokenDraft)}</textarea>
                      <div class="cue-token-actions">
                        <button id="cue-import-token-btn" class="btn mini-test-btn" type="button" ${cueStageBusy ? "disabled" : ""}>${cueStageBusy ? t("验证中...") : t("验证并写入")}</button>
                      </div>
                    </div>
                  `
                  : ""
              }
            </div>
          </main>
        `;
      }
    }
  }

  if (state.selectedProviderId === "hark") {
    const activeHark = state.accounts.find(
      (a) => a.providerId === "hark" && a.uuid === state.activeAccount?.uuid
    );
    if (activeHark && state.harkBrowserWaitingUuid === activeHark.uuid) {
      return `
        <main class="right-placeholder">
          <div class="stage-card cue-stage-card" data-hark-uuid="${escapeHtml(activeHark.uuid)}">
            <div class="cue-stage-spinner">
              <div class="stage-logo-tile">${renderProviderLogo(provider)}</div>
            </div>
            <div class="placeholder-title">${tHtml("正在等待系统浏览器完成授权…")}</div>
            <div class="placeholder-desc">${tHtml("请在默认浏览器中选择登录账号，授权完成后将自动同步会话并返回「Switch Quickly」。")}</div>
            <div class="progress-track"><div class="progress-bar"></div></div>
            ${harkStageError ? `<div class="update-error-box" role="alert">${escapeHtml(harkStageError)}</div>` : ""}
            <div class="cue-stage-actions">
              <button id="hark-cancel-waiting-btn" class="btn primary" type="button" ${harkStageBusy ? "disabled" : ""}>${tHtml("返回登录页")}</button>
              <button id="hark-reopen-browser-btn" class="btn" type="button" ${harkStageBusy ? "disabled" : ""}>${tHtml("重新打开默认浏览器")}</button>
            </div>
          </div>
        </main>
      `;
    }
  }

  if (provider.id === "xiaodou" && state.activeAccount?.providerId === "xiaodou") {
    const activeXd = state.accounts.find(
      (a) => a.providerId === "xiaodou" && a.uuid === state.activeAccount?.uuid
    );
    if (activeXd) {
      if (activeXd.authState === "authenticated") {
        return renderNativeDirectStageCard(state, provider, activeXd, false);
      }
      return `
        <main class="right-placeholder">
          ${renderNativeDirectStageCard(state, provider, activeXd, false)}
        </main>
      `;
    }
  }

  if (provider.id === "dot" && state.activeAccount?.providerId === "dot") {
    const activeDot = state.accounts.find(
      (a) => a.providerId === "dot" && a.uuid === state.activeAccount?.uuid
    );
    if (activeDot) {
      if (activeDot.authState === "authenticated") {
        return renderNativeDirectStageCard(state, provider, activeDot, false);
      }
      return `
        <main class="right-placeholder">
          ${renderNativeDirectStageCard(state, provider, activeDot, false)}
        </main>
      `;
    }
  }

  if (
    (provider.id === "hark" || provider.id === "muse") &&
    state.activeAccount?.providerId === provider.id
  ) {
    const activeAcc = state.accounts.find(
      (a) => a.providerId === provider.id && a.uuid === state.activeAccount?.uuid
    );
    if (usesNativeDirectStage(activeAcc)) {
      return renderNativeDirectStageCard(state, provider, activeAcc!, false);
    }
  }

  if (!provider.enabled) {
    return `
      <main class="right-placeholder">
        <div class="stage-card">
          <div class="stage-logo-tile">${renderProviderLogo(provider)}</div>
          <div class="placeholder-title">${tHtml("{0} · 待接入", escapeHtml(provider.name))}</div>
          <div class="placeholder-desc">${tHtml("首版暂未启用应用内嵌会话。访问官网不会覆盖上次已打开的账号记录。")}</div>
          <button id="stage-open-site-btn" class="btn primary" type="button">${tHtml("打开 {0} 官网", escapeHtml(localizeProviderName(provider.shortName)))}</button>
        </div>
      </main>
    `;
  }

  return `
    <main class="right-placeholder">
      <div class="stage-card">
        <div class="stage-logo-tile">${renderProviderLogo(provider)}</div>
        <div class="placeholder-title">${escapeHtml(provider.name)}</div>
        <div class="placeholder-desc">${tHtml("从左侧选择一个账号进入对话，或新建账号开启独立隔离登录。")}</div>
        <button id="stage-add-btn" class="btn primary" type="button">${tHtml("+ 新增 {0} 账号", escapeHtml(localizeProviderName(provider.shortName)))}</button>
      </div>
    </main>
  `;
}

async function openCreateGroupModal(state: ManagerSnapshot): Promise<void> {
  await setModal({
    kind: "group",
    nameDraft: t("群聊 {0}", state.groupChats.length + 1),
    selectedMembers: [],
  });
}

async function openEditGroupModal(group: GroupChatRecord): Promise<void> {
  await setModal({
    kind: "group",
    group,
    nameDraft: group.name,
    selectedMembers: group.members.map((m) => ({ providerId: m.providerId, uuid: m.uuid })),
  });
}

async function openGroupKnowledgeModal(
  group: GroupChatRecord,
  tab: "context" | "skills" | "roles" | "adapters" = "context"
): Promise<void> {
  await setModal({
    kind: "group-knowledge",
    group,
    tab,
    contextDraft: group.sharedContext ?? "",
    skillsDraft: (group.sharedSkills ?? []).map((s) => ({ ...s })),
    rolesDraft: (group.memberRoles ?? []).map((r) => ({
      member: { ...r.member },
      role: r.role,
      cueAgentUid: r.cueAgentUid ?? null,
    })),
    skillNameDraft: "",
    skillDescDraft: "",
    skillContentDraft: "",
    editingSkillId: null,
    adaptersSnap: null,
    adaptersJsonDraft: "",
    adaptersLoaded: false,
  });
}

async function openExternalAgentsModal(editAgent?: ExternalAgentRecord): Promise<void> {
  await setModal({
    kind: "external-agents",
    editingId: editAgent?.id ?? null,
    formKind: editAgent?.kind ?? "openai_api",
    nameDraft: editAgent?.name ?? "",
    baseUrlDraft: editAgent?.baseUrl ?? "",
    apiKeyDraft: editAgent?.apiKey ?? "",
    modelDraft: editAgent?.model ?? "",
    commandDraft: editAgent?.command ?? "",
    argsDraft: editAgent ? editAgent.args.join(" ") : "",
    workdirDraft: editAgent?.workdir ?? "",
  });
}

function isAsciiWordChar(ch: string | undefined): boolean {
  return Boolean(ch && /^[A-Za-z0-9_]$/.test(ch));
}

const ALL_MENTION_KEYWORDS = ["semua anggota", "semua", "everyone", "everybody", "全体成员", "所有人", "全体", "all"];

function memberProviderTag(providerId: string): string {
  if (providerId === "muse") return "Muse";
  if (providerId === "hark") return "Hark";
  if (providerId === "cue") return "Cue";
  if (providerId === "xiaodou") return localizeProviderName("小豆");
  if (providerId === "dot") return "Dot";
  if (providerId === "api") return "API";
  if (providerId === "cli") return "CLI";
  return providerId;
}

function scanTextMentions<T extends { alias: string; providerShort?: string; key?: AccountKey }>(
  text: string,
  members: T[]
): Array<{ start: number; end: number; isAll: boolean; member?: T }> {
  const tokenEntries: Array<{ token: string; member: T }> = [];
  const variantOwners = new Map<string, number>();
  const perMemberVariants = members.map((m) => {
    const base = m.alias.trim().split(/[(（]/)[0].trim();
    const spaced = base.replace(/[-_.]/g, " ").replace(/\s+/g, " ").trim();
    const variants = new Set<string>([m.alias.trim(), base, spaced, spaced.replace(/ /g, ""), spaced.replace(/ /g, "_"), spaced.replace(/ /g, "-")]);
    const first = spaced.split(" ")[0];
    if (first && first.length >= 3) variants.add(first);
    const local = base.split("@")[0];
    if (local && local !== base) variants.add(local);
    const list = [...variants].filter((v) => v.length >= 2);
    for (const v of list) variantOwners.set(v.toLowerCase(), (variantOwners.get(v.toLowerCase()) ?? 0) + 1);
    return list;
  });
  members.forEach((m, mi) => {
    const trimmed = m.alias.trim();
    if (!trimmed) return;
    const tag = m.providerShort ?? (m.key ? memberProviderTag(m.key.providerId) : "");
    if (tag) {
      tokenEntries.push({ token: `${trimmed}(${tag})`, member: m });
      tokenEntries.push({ token: `${trimmed} (${tag})`, member: m });
      tokenEntries.push({ token: `${tag}:${trimmed}`, member: m });
    }
    for (const v of perMemberVariants[mi]) {
      if ((variantOwners.get(v.toLowerCase()) ?? 0) === 1) {
        tokenEntries.push({ token: v, member: m });
      }
    }
  });
  tokenEntries.sort((a, b) => b.token.length - a.token.length);
  const hits: Array<{ start: number; end: number; isAll: boolean; member?: T }> = [];
  let i = 0;
  while (i < text.length) {
    if ((text[i] !== "@" && text[i] !== "＠") || (i > 0 && (isAsciiWordChar(text[i - 1]) || text[i - 1] === "."))) {
      i += 1;
      continue;
    }
    const restRaw = text.slice(i + 1);
    const rest = restRaw.replace(/^[ \t]+/, "").replace(/^[*_`]+/, "");
    const prefixLen = 1 + (restRaw.length - rest.length);
    const restLower = rest.toLowerCase();
    let matched = false;
    const boundaryOk = (len: number) => {
      const after = rest[len];
      if (isAsciiWordChar(after)) return false;
      if ((after === "." || after === "-") && isAsciiWordChar(rest[len + 1])) return false;
      return true;
    };
    for (const kw of ALL_MENTION_KEYWORDS) {
      if (restLower.startsWith(kw)) {
        if (boundaryOk(kw.length)) {
          hits.push({ start: i, end: i + prefixLen + kw.length, isAll: true });
          i += prefixLen + kw.length;
          matched = true;
          break;
        }
      }
    }
    if (matched) continue;
    for (const item of tokenEntries) {
      const alias = item.token;
      if (restLower.startsWith(alias.toLowerCase())) {
        const lastAliasChar = alias[alias.length - 1];
        if (!isAsciiWordChar(lastAliasChar) || boundaryOk(alias.length)) {
          hits.push({ start: i, end: i + prefixLen + alias.length, isAll: false, member: item.member });
          i += prefixLen + alias.length;
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      i += 1;
    }
  }
  return hits;
}

function extractComposerAtMentions(
  text: string,
  members: Array<{ key: AccountKey; alias: string; providerShort?: string }>
): { hasMention: boolean; isAll: boolean; targets: AccountKey[]; labels: string[] } {
  const hits = scanTextMentions(text, members);
  if (hits.length === 0) {
    return { hasMention: false, isAll: false, targets: [], labels: [] };
  }
  if (hits.some((h) => h.isAll)) {
    return { hasMention: true, isAll: true, targets: [], labels: [t("全体成员")] };
  }
  const aliasCounts = new Map<string, number>();
  for (const m of members) {
    const k = m.alias.trim().toLowerCase();
    aliasCounts.set(k, (aliasCounts.get(k) ?? 0) + 1);
  }
  const targets: AccountKey[] = [];
  const labels: string[] = [];
  for (const h of hits) {
    if (h.member && !targets.some((t) => sameAccountKey(t, h.member!.key))) {
      targets.push(h.member.key);
      const dup = (aliasCounts.get(h.member.alias.trim().toLowerCase()) ?? 0) > 1;
      const tag = h.member.providerShort ?? memberProviderTag(h.member.key.providerId);
      labels.push(dup ? `${h.member.alias}(${tag})` : h.member.alias);
    }
  }
  return { hasMention: targets.length > 0, isAll: false, targets, labels };
}

function renderPlainTextWithMentions(content: string, memberAliases: string[]): string {
  const hits = scanTextMentions(
    content,
    memberAliases.map((alias) => ({ alias }))
  );
  if (hits.length === 0) {
    return escapeHtml(content);
  }
  let out = "";
  let cursor = 0;
  for (const hit of hits) {
    if (hit.start > cursor) {
      out += escapeHtml(content.slice(cursor, hit.start));
    }
    const insertName = hit.isAll
      ? getLanguage() === "en"
        ? "all"
        : getLanguage() === "id"
          ? "semua anggota"
          : "全体成员"
      : (hit.member?.alias ?? content.slice(hit.start + 1, hit.end));
    out += `<button type="button" class="group-mention-tag" data-mention-insert="@${escapeHtml(insertName)} " title="${escapeHtml(t("点名成员必须回复，@所有人或@semua anggota可召唤全员"))}">${escapeHtml(content.slice(hit.start, hit.end))}</button>`;
    cursor = hit.end;
  }
  if (cursor < content.length) {
    out += escapeHtml(content.slice(cursor));
  }
  return out;
}

function renderInlineMarkdown(text: string, memberAliases: string[]): string {
  const codeSegments = text.split(/(`[^`\n]+`)/g);
  return codeSegments
    .map((seg) => {
      if (seg.startsWith("`") && seg.endsWith("`") && seg.length >= 2) {
        return `<code class="md-inline-code">${escapeHtml(seg.slice(1, -1))}</code>`;
      }
      const linkSegments = seg.split(/(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g);
      return linkSegments
        .map((part) => {
          const lm = /^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
          if (lm) {
            return `<a class="md-link" href="${escapeHtml(lm[2])}" target="_blank" rel="noopener noreferrer">${renderPlainTextWithMentions(lm[1], memberAliases)}</a>`;
          }
          const urlSegments = part.split(/(https?:\/\/[^\s<>\]"']+)/g);
          return urlSegments
            .map((uSeg) => {
              if (/^https?:\/\//i.test(uSeg)) {
                let cleanUrl = uSeg;
                let tail = "";
                const punctMatch = /([.,;:!?。，；：！？】）》」』>]+)$/.exec(cleanUrl);
                if (punctMatch) {
                  cleanUrl = cleanUrl.slice(0, -punctMatch[1].length);
                  tail = punctMatch[1];
                }
                while (cleanUrl.endsWith(")")) {
                  const opens = (cleanUrl.match(/\(/g) ?? []).length;
                  const closes = (cleanUrl.match(/\)/g) ?? []).length;
                  if (closes > opens) {
                    cleanUrl = cleanUrl.slice(0, -1);
                    tail = ")" + tail;
                  } else {
                    break;
                  }
                }
                if (/^https?:\/\/\S+$/i.test(cleanUrl)) {
                  return `<a class="md-link" href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cleanUrl)}</a>${escapeHtml(tail)}`;
                }
              }
              let html = renderPlainTextWithMentions(uSeg, memberAliases);
              html = html.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
              html = html.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
              html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
              return html;
            })
            .join("");
        })
        .join("");
    })
    .join("");
}

function renderMarkdownBlocks(segment: string, memberAliases: string[]): string {
  const lines = segment.split("\n");
  const out: string[] = [];
  let i = 0;
  const isTableRow = (s: string) => /^\s*\|.+\|\s*$/.test(s);
  const isTableSep = (s: string) => /^\s*\|?[\s:|-]+\|\s*$/.test(s);

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    if (/^\s*(?:-{3,}|_{3,}|\*{3,})\s*$/.test(line)) {
      out.push(`<hr class="md-hr" />`);
      i++;
      continue;
    }
    const hm = /^\s*(#{1,6})\s+(.+?)\s*$/.exec(line);
    if (hm) {
      const level = hm[1].length;
      out.push(`<h${level} class="md-h md-h${level}">${renderInlineMarkdown(hm[2], memberAliases)}</h${level}>`);
      i++;
      continue;
    }
    if (i + 1 < lines.length && isTableRow(line) && isTableSep(lines[i + 1])) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      out.push(
        `<div class="md-table-wrap"><table class="md-table"><thead><tr>${headers
          .map((h) => `<th>${renderInlineMarkdown(h, memberAliases)}</th>`)
          .join("")}</tr></thead><tbody>${rows
          .map(
            (r) =>
              `<tr>${headers
                .map((_, idx) => `<td>${renderInlineMarkdown(r[idx] ?? "", memberAliases)}</td>`)
                .join("")}</tr>`
          )
          .join("")}</tbody></table></div>`
      );
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const qLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        qLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote class="md-quote">${renderInlineMarkdown(qLines.join("\n"), memberAliases)}</blockquote>`);
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
        i++;
      }
      out.push(
        `<ul class="md-list">${items
          .map((it) => `<li>${renderInlineMarkdown(it, memberAliases)}</li>`)
          .join("")}</ul>`
      );
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      out.push(
        `<ol class="md-list">${items
          .map((it) => `<li>${renderInlineMarkdown(it, memberAliases)}</li>`)
          .join("")}</ol>`
      );
      continue;
    }
    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+|(?:-{3,}|_{3,}|\*{3,})\s*$)/.test(lines[i]) &&
      !(i + 1 < lines.length && isTableRow(lines[i]) && isTableSep(lines[i + 1]))
    ) {
      pLines.push(lines[i]);
      i++;
    }
    out.push(`<p class="md-p">${renderInlineMarkdown(pLines.join("\n"), memberAliases)}</p>`);
  }
  return out.join("");
}

function renderMessageTextWithMentions(content: string, memberAliases: string[]): string {
  const normalized = content.replace(/\r\n/g, "\n");
  const fenceRegex = /```([a-zA-Z0-9_.+-]*)[ \t]*\n([\s\S]*?)```/g;
  let out = "";
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(normalized)) !== null) {
    if (match.index > cursor) {
      out += renderMarkdownBlocks(normalized.slice(cursor, match.index), memberAliases);
    }
    const lang = match[1]?.trim() || "text";
    const code = match[2].replace(/\n$/, "");
    out += `<div class="md-code-block"><div class="md-code-head"><span class="md-code-lang">${escapeHtml(lang)}</span><button class="md-copy-code-btn" type="button">${tHtml("复制代码")}</button></div><pre class="md-pre"><code>${escapeHtml(code)}</code></pre></div>`;
    cursor = match.index + match[0].length;
  }
  const tail = normalized.slice(cursor);
  const openMatch = /```([a-zA-Z0-9_.+-]*)[ \t]*\n([\s\S]*)$/.exec(tail);
  if (openMatch) {
    const before = tail.slice(0, openMatch.index);
    if (before) {
      out += renderMarkdownBlocks(before, memberAliases);
    }
    const lang = openMatch[1]?.trim() || "text";
    const code = openMatch[2];
    out += `<div class="md-code-block"><div class="md-code-head"><span class="md-code-lang">${escapeHtml(lang)}</span><button class="md-copy-code-btn" type="button">${tHtml("复制代码")}</button></div><pre class="md-pre"><code>${escapeHtml(code)}</code></pre></div>`;
  } else if (tail) {
    out += renderMarkdownBlocks(tail, memberAliases);
  }
  return out || renderPlainTextWithMentions(content, memberAliases);
}

function formatReviewStageChain(labels: string[]): string {
  if (labels.length < 2) return "";
  return labels
    .map((label, idx) => {
      const stage =
        idx === 0
          ? t("初稿")
          : idx === labels.length - 1 && labels.length >= 3
            ? t("综合定稿")
            : t("交叉评审");
      return `${label}（${stage}）`;
    })
    .join(" → ");
}

function formatComposerHintText(
  draft: string,
  selectedTargets: AccountKey[],
  members: Array<{ key: AccountKey; alias: string; categoryId: string }>,
  workflowMode: GroupWorkflowMode = "parallel",
  maxRelayHops = 2,
  selectedAutoChannels: Array<{ id: string; label: string }> = []
): string {
  const inline = extractComposerAtMentions(draft, members);
  const modeSuffix =
    workflowMode === "review"
      ? t(" · 评审流（初稿 → 评审 → 定稿）")
      : workflowMode === "a2a_relay"
        ? t(" · A2A接力（最多 {0} 跳）", maxRelayHops)
        : "";
  if (inline.hasMention) {
    if (inline.isAll) {
      return t("检测到 @全体成员：将按排队限流向全员转发{0}", modeSuffix);
    }
    const inlineCats = new Set(
      inline.targets
        .map((tk) => members.find((m) => sameAccountKey(m.key, tk))?.categoryId)
        .filter((x): x is string => Boolean(x))
    );
    const extraAuto = selectedAutoChannels.filter((c) => !inlineCats.has(c.id));
    if (workflowMode === "review") {
      const reviewLabels = [
        ...inline.labels.map((l) => `@${l}`),
        ...extraAuto.map((c) => t("{0}(自动)", c.label)),
      ];
      if (reviewLabels.length >= 2) {
        return t("检测到正文 @，评审流顺序：{0}", formatReviewStageChain(reviewLabels));
      }
    }
    if (extraAuto.length > 0) {
      return t("检测到正文 @{0}：将同时转发给 {1}{2}", inline.labels.join("、@"), extraAuto
        .map((c) => t("{0}(自动选号)", c.label))
        .join("、"), modeSuffix);
    }
    return t("检测到正文 @{0}：将仅转发给被提及成员{1}", inline.labels.join("、@"), modeSuffix);
  }
  const hasExplicit = selectedTargets.length > 0;
  const hasAuto = selectedAutoChannels.length > 0;
  if (hasExplicit || hasAuto) {
    const parts: string[] = [];
    for (const t of selectedTargets) {
      parts.push(
        `@${members.find((m) => sameAccountKey(m.key, t))?.alias ?? t.uuid.slice(0, 6)}`
      );
    }
    for (const ac of selectedAutoChannels) {
      parts.push(t("{0}(自动按额度选号)", ac.label));
    }
    if (workflowMode === "review" && parts.length >= 2) {
      return t("评审流顺序：{0}", formatReviewStageChain(parts));
    }
    return t("仅向 {0} 发送{1}", parts.join("、"), modeSuffix);
  }
  if (workflowMode === "review") {
    return t("评审流模式：按成员顺序串行执行（初稿 → 交叉评审 → 综合定稿）；按顺序点选上方成员或在正文按顺序 @ 可自定义先后顺序");
  }
  if (workflowMode === "a2a_relay") {
    return t("A2A 接力模式：成员回复正文包含 @成员 将自动触发下一跳（上限 {0} 跳）", maxRelayHops);
  }
  return t("向全体成员发送（输入 @ 可点名，Enter 发送，Shift+Enter 换行）") + " · " + t("点名成员必须回复，@所有人或@semua anggota可召唤全员");
}

function getLatestRoundCompletedReplies(
  state: ManagerSnapshot,
  group: GroupChatRecord
): { userText: string; replies: Array<{ speaker: string; text: string }> } | null {
  let lastUserIdx = -1;
  for (let i = group.messages.length - 1; i >= 0; i -= 1) {
    if (group.messages[i].role === "user") {
      lastUserIdx = i;
      break;
    }
  }
  if (lastUserIdx < 0) return null;
  const replies = group.messages
    .slice(lastUserIdx + 1)
    .filter((m) => m.role === "assistant" && m.status === "done" && m.content.trim().length > 0)
    .map((m) => ({
      speaker: resolveGroupMessageSenderName(state, m),
      text: m.content.trim(),
    }));
  if (replies.length === 0) return null;
  return { userText: group.messages[lastUserIdx].content.trim(), replies };
}

const PINNED_SUMMARY_KEY = "maam_group_pinned_summary_v1";
function loadPinnedSummaries(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PINNED_SUMMARY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}
function savePinnedSummary(groupId: string, msgId: string | null): void {
  const all = loadPinnedSummaries();
  if (msgId) all[groupId] = msgId;
  else delete all[groupId];
  try {
    localStorage.setItem(PINNED_SUMMARY_KEY, JSON.stringify(all));
  } catch {
    // ignore storage failures
  }
}

function renderGroupRightStage(state: ManagerSnapshot): string {
  const activeGroup = state.activeGroupId
    ? state.groupChats.find((g) => g.id === state.activeGroupId)
    : undefined;

  if (!activeGroup) {
    return `
      <main class="right-placeholder">
        <div class="stage-card">
          <div class="stage-logo-tile group-stage-icon">${ICON_GROUP}</div>
          <div class="placeholder-title">${tHtml("创建你的跨服务 AI 群聊")}</div>
          <div class="placeholder-desc">${tHtml("支持 Muse / Hark / Cue 网页账号与 OpenAI API / 本地 CLI 混编入群，内置并行、评审流、A2A 接力与独立会话绑定。")}</div>
          <div class="stage-card-actions">
            <button id="stage-create-group-btn" class="btn primary" type="button">${tHtml("+ 创建群聊")}</button>
          </div>
        </div>
      </main>
    `;
  }

  const workflowMode: GroupWorkflowMode = activeGroup.workflowMode ?? "parallel";
  const maxRelayHops = activeGroup.maxRelayHops ?? 2;
  const draftVal = groupDrafts[activeGroup.id] ?? "";
  const selectedTargets = (groupTargets[activeGroup.id] ?? []).filter((t) =>
    activeGroup.members.some((m) => sameAccountKey(m, t))
  );
  const memberEntries = activeGroup.members.map((m) => {
    const meta = resolveMemberMeta(state, m);
    const isNeedsAuth = activeGroup.messages.some(
      (msg) =>
        msg.status === "needs_auth" && msg.sender && sameAccountKey(msg.sender, m)
    );
    const isBusy = activeGroup.messages.some(
      (msg) =>
        (msg.status === "queued" || msg.status === "sending" || msg.status === "streaming") &&
        msg.sender &&
        sameAccountKey(msg.sender, m)
    );
    const hasBinding = !meta.isExternal && Boolean(
      (activeGroup.threadBindings ?? []).some((tb) => sameAccountKey(tb.member, m))
    );
    return {
      key: m,
      isExternal: meta.isExternal,
      acc: meta.acc,
      ext: meta.ext,
      providerShort: meta.providerShort,
      alias: meta.alias,
      loggedOut: meta.loggedOut,
      warm: meta.warm,
      isNeedsAuth,
      isBusy,
      hasBinding,
    };
  });

  const targetCategories = groupByMemberCategory(
    state,
    memberEntries.filter((m) => !m.loggedOut)
  );
  const explicitTargetCats = new Set(
    selectedTargets.map((t) => resolveMemberCategory(state, t).id)
  );
  const selectedAutoIds = (groupAutoChannels[activeGroup.id] ?? []).filter(
    (catId) =>
      !explicitTargetCats.has(catId) &&
      targetCategories.some((c) => c.id === catId && c.items.length >= 2)
  );
  if ((groupAutoChannels[activeGroup.id] ?? []).length !== selectedAutoIds.length) {
    groupAutoChannels[activeGroup.id] = selectedAutoIds;
  }
  const selectedAutoChannels = selectedAutoIds
    .map((id) => {
      const cat = targetCategories.find((c) => c.id === id);
      return cat ? { id: cat.id, label: cat.label } : null;
    })
    .filter((x): x is { id: string; label: string } => Boolean(x));

  const groupAliasCounts = new Map<string, number>();
  for (const m of memberEntries) {
    const k = m.alias.trim().toLowerCase();
    groupAliasCounts.set(k, (groupAliasCounts.get(k) ?? 0) + 1);
  }
  const memberAliases = memberEntries.flatMap((m) => {
    const tag = memberProviderTag(m.key.providerId);
    return [`${m.alias}(${tag})`, `${tag}:${m.alias}`, m.alias];
  });
  const composerMembers = memberEntries.map((m) => ({
    key: m.key,
    alias: m.alias,
    providerShort: memberProviderTag(m.key.providerId),
    categoryId: resolveMemberCategory(state, m.key).id,
  }));
  const targetHint = formatComposerHintText(
    draftVal,
    selectedTargets,
    composerMembers,
    workflowMode,
    maxRelayHops,
    selectedAutoChannels
  );
  const knowledgeCount =
    (activeGroup.sharedContext?.trim() ? 1 : 0) +
    (activeGroup.sharedSkills ?? []).filter((s) => s.enabled).length;
  const canPinRound = Boolean(getLatestRoundCompletedReplies(state, activeGroup));

  const groupQ = groupSearchQuery.trim().toLowerCase();
  const visibleGroupMessages = groupQ
    ? activeGroup.messages.filter(
        (m) =>
          m.content.toLowerCase().includes(groupQ) ||
          (m.senderName ?? "").toLowerCase().includes(groupQ)
      )
    : activeGroup.messages;

  let prevGroupMsgMs: number | null = null;
  const msgsHtml =
    activeGroup.messages.length === 0
      ? `
        <div class="group-empty-chat">
          <div class="group-empty-title">${tHtml("群聊已就绪")}</div>
          <div class="group-empty-desc">${tHtml("可在下方切换「并行」「评审流」或「A2A 接力」协作模式；输入 @ 可模糊点名，网页成员将自动绑定独立专属会话。")}</div>
        </div>
      `
      : visibleGroupMessages.length === 0
        ? `
          <div class="group-empty-chat">
            <div class="group-empty-title">${tHtml("未找到匹配消息")}</div>
            <div class="group-empty-desc">${tHtml("关键词「{0}」无命中结果。", escapeHtml(groupSearchQuery))}</div>
          </div>
        `
        : visibleGroupMessages
            .map((msg: GroupChatMessage) => {
            const showTimeDivider = shouldShowChatTimeDivider(prevGroupMsgMs, msg.createdAtMs);
            prevGroupMsgMs = msg.createdAtMs;
            const timeDividerHtml = showTimeDivider
              ? `<div class="chat-time-divider"><span>${escapeHtml(formatChatDividerTime(msg.createdAtMs))}</span></div>`
              : "";
            if (msg.role === "user") {
              const targetSummary =
                !msg.content.includes("@") &&
                msg.targets.length > 0 &&
                msg.targets.length < activeGroup.members.length
                  ? `<div class="group-msg-targets">@${msg.targets
                      .map((t) => {
                        const meta = resolveMemberMeta(state, t);
                        const isDup =
                          (groupAliasCounts.get(meta.alias.trim().toLowerCase()) ?? 0) > 1;
                        return isDup
                          ? `${meta.alias}(${memberProviderTag(t.providerId)})`
                          : meta.alias;
                      })
                      .map(escapeHtml)
                      .join(" · @")}</div>`
                  : "";
              return `
                ${timeDividerHtml}
                <div class="group-msg user" data-msg-id="${escapeHtml(msg.id)}">
                  <div class="group-msg-user-col">
                    <div class="group-bubble user">
                      ${targetSummary}
                      <div class="group-msg-text md-rendered">${renderMessageTextWithMentions(msg.content, memberAliases)}</div>
                      <div class="group-save-ctx-wrap">
                        <button class="group-pin-icon-btn" data-copy-group-msg-id="${escapeHtml(msg.id)}" data-tooltip="${tHtml("复制消息")}" aria-label="${tHtml("复制消息")}" type="button">${ICON_COPY}</button>
                        <button class="group-pin-icon-btn" data-pin-msg-id="${escapeHtml(msg.id)}" data-tooltip="${tHtml("沉淀到共享上下文")}" aria-label="${tHtml("沉淀到共享上下文")}" type="button">${ICON_PIN}</button>
                      </div>
                    </div>
                  </div>
                  ${renderUserAvatarHtml()}
                </div>
              `;
            }

            const senderKey = msg.sender;
            const meta = senderKey ? resolveMemberMeta(state, senderKey) : null;
            const senderDisplayName = resolveGroupMessageSenderName(state, msg);
            const jumpAttrs = senderKey
              ? meta?.isExternal
                ? `data-open-ext-agent-id="${escapeHtml(senderKey.uuid)}"`
                : `data-jump-provider="${escapeHtml(senderKey.providerId)}" data-jump-uuid="${escapeHtml(senderKey.uuid)}"`
              : "";
            const statusPill =
              msg.status === "queued"
                ? `<span class="group-status-pill queued">${tHtml("候场中")}</span>`
                : msg.status === "sending"
                  ? `<span class="group-status-pill sending">${tHtml("思考中…")}</span>`
                  : msg.status === "streaming"
                    ? `<span class="group-status-pill streaming">${tHtml("输入中…")}</span>`
                    : msg.status === "needs_auth"
                      ? `<span class="group-status-pill warn">${tHtml("需重新登录")}</span>`
                      : msg.status === "error"
                        ? `<span class="group-status-pill err">${tHtml("发送受阻")}</span>`
                        : "";
            const stagePill = msg.stageLabel
              ? `<span class="group-stage-pill">${escapeHtml(localizeStageLabel(msg.stageLabel))}</span>`
              : "";

            const mediaItems = msg.media ?? [];
            const mediaHtml =
              mediaItems.length > 0
                ? `<div class="group-msg-media">
                    ${mediaItems
                      .map((m) => {
                        if (m.kind === "image") {
                          return `<a class="group-media-img-link" href="${escapeHtml(m.url)}" data-lightbox-url="${escapeHtml(m.url)}" data-lightbox-name="${escapeHtml(m.name || "")}" title="${escapeHtml(m.name || t("点击查看大图"))}"><img class="group-media-img" src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name || t("生成图片"))}" loading="lazy" /></a>`;
                        }
                        if (m.kind === "video") {
                          return `<video class="group-media-video" src="${escapeHtml(m.url)}" controls preload="metadata"></video>`;
                        }
                        return `<a class="group-media-file" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name || t("查看附件"))}</a>`;
                      })
                      .join("")}
                  </div>`
                : "";

            const bodyContent =
              msg.content.trim() || mediaHtml
                ? `${msg.content.trim() ? `<div class="group-msg-text md-rendered">${renderMessageTextWithMentions(msg.content, memberAliases)}</div>` : ""}${mediaHtml}`
                : msg.status === "queued"
                  ? `<div class="group-msg-pending">${tHtml("正在协调成员次序，稍后接入发言…")}</div>`
                  : msg.status === "sending"
                    ? `<div class="group-msg-pending">${tHtml("已收到问题，正在组织思路…")}</div>`
                    : msg.status === "streaming"
                      ? `<div class="group-msg-pending">${tHtml("正在输入回复内容…")}</div>`
                      : "";

            const canSyncReply = Boolean(
              senderKey &&
                !meta?.isExternal &&
                msg.status !== "queued" &&
                msg.status !== "sending" &&
                msg.status !== "streaming"
            );
            const isSyncing = syncingMsgIds.has(msg.id);
            const syncBtnHtml = canSyncReply
              ? `<button class="group-pin-icon-btn ${isSyncing ? "is-spinning" : ""}" data-sync-msg-id="${escapeHtml(msg.id)}" data-tooltip="${tHtml("同步最新回复（不重发）")}" aria-label="${tHtml("同步最新回复")}" type="button" ${isSyncing ? "disabled" : ""}>${ICON_REFRESH}</button>`
              : "";
            const pinBtnHtml = msg.content.trim()
              ? `<button class="group-pin-icon-btn" data-pin-msg-id="${escapeHtml(msg.id)}" data-tooltip="${tHtml("沉淀到共享上下文")}" aria-label="${tHtml("沉淀到共享上下文")}" type="button">${ICON_PIN}</button>`
              : "";
            const copyBtnHtml = msg.content.trim()
              ? `<button class="group-pin-icon-btn" data-copy-group-msg-id="${escapeHtml(msg.id)}" data-tooltip="${tHtml("复制消息")}" aria-label="${tHtml("复制消息")}" type="button">${ICON_COPY}</button>`
              : "";
            const isSummaryMsg = msg.stageLabel === "Ringkasan akhir" && Boolean(msg.content.trim());
            const isPinnedSummary =
              isSummaryMsg && loadPinnedSummaries()[activeGroup.id] === msg.id;
            const pinSummaryBtnHtml = isSummaryMsg
              ? `<button class="group-pin-icon-btn ${isPinnedSummary ? "active" : ""}" data-pin-summary-msg-id="${escapeHtml(msg.id)}" data-tooltip="${tHtml(isPinnedSummary ? "取消置顶总结" : "置顶总结")}" aria-label="${tHtml(isPinnedSummary ? "取消置顶总结" : "置顶总结")}" type="button">${ICON_PIN}</button>`
              : "";
            const pinHoverAction =
              syncBtnHtml || pinBtnHtml || copyBtnHtml || pinSummaryBtnHtml
                ? `<div class="group-save-ctx-wrap ${isSyncing ? "is-active" : ""}">${copyBtnHtml}${syncBtnHtml}${pinBtnHtml}${pinSummaryBtnHtml}</div>`
                : "";

            const authCard =
              msg.status === "needs_auth"
                ? `
                  <div class="group-auth-card">
                    <span>${escapeHtml(msg.error || t("检测到安全授权弹窗，请切到该账号确认后重试"))}</span>
                    <div class="group-error-ops">
                      <button class="mini-btn primary-text" data-retry-msg-id="${escapeHtml(msg.id)}" type="button">${tHtml("重试")}</button>
                      ${canSyncReply ? `<button class="mini-btn" data-sync-msg-id="${escapeHtml(msg.id)}" type="button" ${isSyncing ? "disabled" : ""}>${isSyncing ? t("同步中…") : t("同步回复")}</button>` : ""}
                      ${senderKey ? `<button class="mini-btn warn-btn" type="button" ${jumpAttrs}>${tHtml("前往该账号授权 →")}</button>` : ""}
                    </div>
                  </div>
                `
                : msg.status === "error" && msg.error
                  ? `
                    <div class="group-error-box">
                      <span>${escapeHtml(localizeBackendText(msg.error))}</span>
                      <div class="group-error-ops">
                        <button class="mini-btn primary-text" data-retry-msg-id="${escapeHtml(msg.id)}" type="button">${tHtml("重试")}</button>
                        ${canSyncReply ? `<button class="mini-btn" data-sync-msg-id="${escapeHtml(msg.id)}" type="button" ${isSyncing ? "disabled" : ""}>${isSyncing ? t("同步中…") : t("同步回复")}</button>` : ""}
                        ${senderKey ? `<button class="mini-btn" type="button" ${jumpAttrs}>${meta?.isExternal ? t("检查配置") : t("前往查看")}</button>` : ""}
                      </div>
                    </div>
                  `
                  : "";

            return `
              ${timeDividerHtml}
              <div class="group-msg assistant" data-msg-id="${escapeHtml(msg.id)}">
                <button class="group-msg-avatar-btn" type="button" title="${meta?.isExternal ? t("点击编辑「{0}」配置", escapeHtml(senderDisplayName)) : t("点击切换到「{0}」原生会话页", escapeHtml(senderDisplayName))}" ${jumpAttrs}>
                  ${renderMemberAvatarNode(state, meta?.acc, senderDisplayName, "", meta?.ext?.kind)}
                </button>
                <div class="group-msg-col">
                  <div class="group-msg-head">
                    <span class="group-msg-name">${escapeHtml(senderDisplayName)}</span>
                    ${meta ? `<span class="group-provider-tag">${escapeHtml(meta.providerShort)}</span>` : ""}
                    ${msg.autoRoutedChannel ? `<span class="group-auto-pill" title="${tHtml("由渠道按剩余额度自动选号")}">${tHtml("自动选号")}</span>` : ""}
                    ${stagePill}
                    ${statusPill}
                  </div>
                  <div class="group-bubble assistant ${msg.status === "needs_auth" ? "needs-auth" : msg.status === "error" ? "has-error" : ""}">
                    ${bodyContent}
                    ${authCard}
                    ${pinHoverAction}
                  </div>
                </div>
              </div>
            `;
          })
          .join("");

  const isMobile = isMobilePlatform(state.platform);
  const selectedTargetLabel =
    selectedTargets.length === 0 && selectedAutoChannels.length === 0
      ? t("全体成员")
      : selectedTargets.length + selectedAutoChannels.length === 1
        ? selectedTargets[0]
          ? `@${resolveMemberMeta(state, selectedTargets[0]).alias}`
          : t("{0}(自动)", selectedAutoChannels[0].label)
        : t("已选 {0} 项", selectedTargets.length + selectedAutoChannels.length);
  const desktopTargetChipsHtml = targetCategories
    .map((cat) => {
      const allCatSelected =
        cat.items.length > 0 &&
        cat.items.every((m) => selectedTargets.some((t) => sameAccountKey(t, m.key)));
      const isAutoActive = selectedAutoIds.includes(cat.id);
      const autoBtnHtml =
        cat.items.length >= 2
          ? `<button class="group-target-chip target-auto-chip ${isAutoActive ? "active" : ""}" data-group-target-auto="${escapeHtml(cat.id)}" type="button">${tHtml("自动")}</button>`
          : "";
      return `
        <div class="target-category-group">
          <button class="target-category-badge ${allCatSelected || isAutoActive ? "active" : ""}" data-group-target-cat="${escapeHtml(cat.id)}" title="${escapeHtml(cat.label)}" type="button">${renderCategoryIcon(state, cat)}</button>
          <div class="target-category-items">
            ${autoBtnHtml}
            ${cat.items
              .map((m) => {
                const selectedIdx = selectedTargets.findIndex((t) => sameAccountKey(t, m.key));
                const activeTarget = selectedIdx >= 0;
                const orderPrefix = workflowMode === "review" && activeTarget ? `${selectedIdx + 1}·` : "";
                return `<button class="group-target-chip ${activeTarget ? "active" : ""}" data-group-target-provider="${escapeHtml(m.key.providerId)}" data-group-target-uuid="${escapeHtml(m.key.uuid)}" type="button">${orderPrefix}@${escapeHtml(m.alias)}</button>`;
              })
              .join("")}
          </div>
        </div>
      `;
    })
    .join("");

  const pendingAiTurns = activeGroup.messages.filter(
    (m) =>
      m.role === "assistant" &&
      (m.status === "queued" || m.status === "sending" || m.status === "streaming")
  );
  const aiChatStatusHtml =
    pendingAiTurns.length > 0
      ? `<span class="wx-group-count-txt" role="status">${tHtml(
          "AI 正在聊天…第 {0} 轮",
          Math.max(...pendingAiTurns.map((m) => (m.hopDepth ?? 0) + 1))
        )}</span>`
      : "";

  const pinnedSummaryMsg = (() => {
    const pinnedId = loadPinnedSummaries()[activeGroup.id];
    if (!pinnedId) return null;
    return activeGroup.messages.find((m) => m.id === pinnedId && m.content.trim()) ?? null;
  })();
  const pinnedSummaryHtml = pinnedSummaryMsg
    ? `<div class="group-pinned-summary" role="note">
        <span class="group-pinned-summary-label">${ICON_PIN}${tHtml("已置顶的总结")}</span>
        <button class="group-pinned-summary-text" data-jump-msg-id="${escapeHtml(pinnedSummaryMsg.id)}" type="button" title="${escapeHtml(pinnedSummaryMsg.content.trim())}">${escapeHtml(pinnedSummaryMsg.content.trim().slice(0, 220))}</button>
        <button class="mini-link-btn" data-unpin-summary="1" type="button">${tHtml("取消置顶总结")}</button>
      </div>`
    : "";

  const desktopHeaderHtml = `
    <div class="group-chat-header wx-group-header" data-wx-drag="1">
      <div class="group-header-main" data-wx-drag="1">
        <div class="group-header-title-row" data-wx-drag="1">
          ${renderDesktopPaneToggleGroup()}
          <h2 class="group-chat-title">${escapeHtml(activeGroup.name)}</h2>
          <span class="wx-group-count-txt">(${activeGroup.members.length})</span>
          ${aiChatStatusHtml}
        </div>
      </div>
      <div class="group-header-actions wx-group-hdr-ops">
        ${activeGroup.messages.some((m) => m.role === "assistant" && (m.status === "queued" || m.status === "sending" || m.status === "streaming")) ? `<button id="group-stop-relay-btn" class="wx-hdr-btn" type="button" title="${tHtml("停止 AI 对话（当前回复完成后不再接力）")}">${tHtml("停止 AI 对话")}</button>` : ""}
        <button id="group-ai-chat-btn" class="wx-hdr-btn" type="button" title="${tHtml("让群里的 AI 围绕一个话题互相聊天")}">${tHtml("开始 AI 聊天")}</button>
        <button id="group-task-board-btn" class="wx-hdr-btn" type="button" title="${tHtml("工头与员工：任务看板")}">${tHtml("任务看板")}${countOpenTasks(activeGroup.id) > 0 ? ` (${countOpenTasks(activeGroup.id)})` : ""}</button>
        <button id="group-poll-btn" class="wx-hdr-btn" type="button" title="${tHtml("群投票")}">${tHtml("投票")}</button>
        <button id="group-export-md-btn" class="wx-hdr-btn" type="button" title="${tHtml("导出群聊记录")}" ${activeGroup.messages.length === 0 ? "disabled" : ""}>MD</button>
        <button id="group-export-txt-btn" class="wx-hdr-btn" type="button" title="${tHtml("导出为 TXT")}" ${activeGroup.messages.length === 0 ? "disabled" : ""}>TXT</button>
        <button id="group-search-toggle-btn" class="wx-hdr-btn icon-only ${groupSearchOpen ? "active" : ""}" type="button" title="${tHtml("搜索群聊消息")}">${ICON_SEARCH}</button>
        <button id="group-knowledge-btn" class="wx-hdr-btn ${knowledgeCount > 0 ? "active" : ""}" type="button" title="${tHtml("共享上下文与技能")}">${tHtml("知识库{0}", knowledgeCount > 0 ? ` (${knowledgeCount})` : "")}</button>
      </div>
    </div>
  `;

  const mobileHeaderHtml = `
    <div class="group-chat-header wx-mob-group-header">
      <div class="wx-mob-group-top-row">
        <div class="wx-mob-group-left">
          <button id="mobile-group-back-btn" class="ghost-icon-btn mobile-chat-back-btn" type="button" title="${tHtml("返回消息列表")}">←</button>
          <h2 class="group-chat-title wx-mob-group-title">${escapeHtml(activeGroup.name)}</h2>
          <span class="wx-group-count-txt">(${activeGroup.members.length})</span>
          ${aiChatStatusHtml}
        </div>
        <div class="wx-mob-group-right">
          ${activeGroup.messages.some((m) => m.role === "assistant" && (m.status === "queued" || m.status === "sending" || m.status === "streaming")) ? `<button id="group-stop-relay-btn" class="wx-hdr-btn" type="button" title="${tHtml("停止 AI 对话（当前回复完成后不再接力）")}">${tHtml("停止 AI 对话")}</button>` : ""}
          <button id="group-ai-chat-btn" class="wx-hdr-btn" type="button" title="${tHtml("让群里的 AI 围绕一个话题互相聊天")}">${tHtml("开始 AI 聊天")}</button>
          <button id="group-search-toggle-btn" class="wx-hdr-btn icon-only ${groupSearchOpen ? "active" : ""}" type="button" title="${tHtml("搜索群聊消息")}">${ICON_SEARCH}</button>
          <button id="mobile-group-tools-toggle-btn" class="wx-hdr-btn icon-only ${mobileGroupToolsOpen ? "active" : ""}" type="button" title="${tHtml("群成员与工具")}">${ICON_MORE_DOTS}</button>
        </div>
      </div>
      ${
        mobileGroupToolsOpen
          ? `
        <div class="wx-mob-group-tools-drawer">
          <div class="group-member-bar">
            ${groupByMemberCategory(state, memberEntries)
              .map(
                (cat) => `
                  <div class="member-category-group">
                    <span class="member-category-badge" title="${escapeHtml(cat.label)}" aria-label="${escapeHtml(cat.label)}">${renderCategoryIcon(state, cat)}</span>
                    ${cat.items
                      .map((m) => {
                        const chipAttrs = m.isExternal
                          ? `data-open-ext-agent-id="${escapeHtml(m.key.uuid)}"`
                          : `data-jump-provider="${escapeHtml(m.key.providerId)}" data-jump-uuid="${escapeHtml(m.key.uuid)}"`;
                        const chipTitle = m.isExternal
                          ? t("点击编辑「{0}」直连配置", escapeHtml(m.alias))
                          : m.hasBinding
                            ? t("已绑定群专属会话 · 点击进入「{0}」({1}) 页面", escapeHtml(m.alias), escapeHtml(cat.label))
                            : t("点击进入「{0}」({1}) 原生会话页", escapeHtml(m.alias), escapeHtml(cat.label));
                        return `
                          <button
                            class="group-member-chip ${m.isNeedsAuth ? "warn" : m.isBusy ? "busy" : m.loggedOut ? "offline" : m.warm ? "warm" : ""}"
                            ${chipAttrs}
                            title="${chipTitle}"
                            type="button"
                          >
                            <span class="group-chip-dot"></span>
                            <span class="group-chip-name">${escapeHtml(m.alias)}</span>
                            ${m.hasBinding ? `<span class="group-chip-provider">${tHtml("会话")}</span>` : ""}
                          </button>
                        `;
                      })
                      .join("")}
                  </div>
                `
              )
              .join("")}
          </div>
          <div class="group-header-actions wx-mob-group-ops">
            ${
              newTopicConfirmGroupId === activeGroup.id
                ? `
                  <div class="new-topic-confirm">
                    <span class="new-topic-confirm-label">${tHtml("开启新话题：")}</span>
                    <button id="group-new-topic-keep-btn" class="btn primary" type="button">${tHtml("保留共享上下文")}</button>
                    <button id="group-new-topic-clean-btn" class="btn" type="button">${tHtml("全部清空")}</button>
                    <button id="group-new-topic-cancel-btn" class="btn" type="button">${tHtml("取消")}</button>
                  </div>
                `
                : `
                  <button id="group-new-topic-btn" class="btn" type="button">${tHtml("新话题")}</button>
                  ${canPinRound ? `<button id="group-pin-round-btn" class="btn knowledge-btn" type="button">${ICON_PIN}<span>${tHtml("沉淀结论")}</span></button>` : ""}
                  <button id="group-knowledge-btn" class="btn knowledge-btn" type="button">${tHtml("知识库{0}", knowledgeCount > 0 ? `<span class="count-badge">${knowledgeCount}</span>` : "")}</button>
                  <button id="group-task-board-btn" class="btn" type="button">${tHtml("任务看板")}${countOpenTasks(activeGroup.id) > 0 ? ` (${countOpenTasks(activeGroup.id)})` : ""}</button>
                  <button id="group-poll-btn" class="btn" type="button">${tHtml("投票")}</button>
                  <button id="group-edit-members-btn" class="btn" type="button">${tHtml("编辑成员")}</button>
                  <button id="group-export-md-btn" class="btn" type="button" ${activeGroup.messages.length === 0 ? "disabled" : ""}>${tHtml("导出")}</button>
                  <button id="group-clear-msgs-btn" class="btn" type="button" ${activeGroup.messages.length === 0 ? "disabled" : ""}>${tHtml("清空")}</button>
                `
            }
          </div>
        </div>
      `
          : ""
      }
    </div>
  `;

  return `
    <main class="group-chat-stage">
      ${isMobile ? mobileHeaderHtml : desktopHeaderHtml}
      ${
        groupSearchOpen
          ? `<div class="chat-search-bar">
              <input id="group-search-input" class="chat-search-input" placeholder="${tHtml("搜索当前群聊消息内容或成员名称…")}" value="${escapeHtml(groupSearchQuery)}" />
              ${groupQ ? `<span class="chat-search-count">${tHtml("匹配 {0} / {1}", visibleGroupMessages.length, activeGroup.messages.length)}</span>` : ""}
              <button id="group-search-clear-btn" class="mini-link-btn" type="button">${tHtml("关闭")}</button>
            </div>`
          : ""
      }
      ${pinnedSummaryHtml}
      <div class="group-messages" data-chat-scroll-key="group:${escapeHtml(activeGroup.id)}">${msgsHtml}</div>
      <div class="group-composer ${!isMobile ? "wx-group-composer" : ""}">
        ${
          !isMobile
            ? `
          <div class="wx-composer-toolbar">
            <div class="wx-toolbar-left">
              <div class="workflow-mode-group compact">
                <button class="workflow-mode-btn ${workflowMode === "parallel" ? "active" : ""}" data-workflow-mode="parallel" type="button">${tHtml("并行")}</button>
                <button class="workflow-mode-btn ${workflowMode === "review" ? "active" : ""}" data-workflow-mode="review" type="button">${tHtml("评审")}</button>
                <button class="workflow-mode-btn ${workflowMode === "a2a_relay" ? "active" : ""}" data-workflow-mode="a2a_relay" type="button">${tHtml("接力")}</button>
              </div>
              ${
                workflowMode === "a2a_relay"
                  ? `<div class="workflow-hops-group compact" title="${tHtml("跳数越多，AI 对话越长，消耗额度越多")}">
                      ${[1, 2, 3, 5, 10, 20].map((n) => `<button class="workflow-hop-btn ${maxRelayHops === n ? "active" : ""}" data-relay-hops="${n}" type="button">${tHtml(`${n}跳`)}</button>`).join("")}
                    </div>`
                  : ""
              }
              <button id="group-quota-saver-btn" class="wx-toolbar-chip ${activeGroup.quotaSaver ? "active" : ""}" type="button" title="${tHtml("省额度：回复更简短、上下文更少，低额度成员会被跳过")}">${tHtml("省额度")}</button>
              <button id="wx-group-target-popover-btn" class="wx-toolbar-chip ${selectedTargets.length > 0 || selectedAutoChannels.length > 0 || groupTargetPopoverOpen ? "active" : ""}" type="button" title="${tHtml("指定接收成员（输入 @ 也可快捷点名）")}">@ ${escapeHtml(selectedTargetLabel)}</button>
            </div>
            <div class="wx-toolbar-right">
              ${
                newTopicConfirmGroupId === activeGroup.id
                  ? `<div class="new-topic-confirm compact">
                      <button id="group-new-topic-keep-btn" class="btn primary" type="button">${tHtml("保留上下文")}</button>
                      <button id="group-new-topic-clean-btn" class="btn" type="button">${tHtml("全清空")}</button>
                      <button id="group-new-topic-cancel-btn" class="btn" type="button">${tHtml("取消")}</button>
                    </div>`
                  : `<button id="group-new-topic-btn" class="wx-toolbar-chip" type="button" title="${tHtml("清空记录并让网页成员新开对话")}">${tHtml("新话题")}</button>
                     ${canPinRound ? `<button id="group-pin-round-btn" class="wx-toolbar-chip" type="button" title="${tHtml("沉淀最近一轮结论至共享上下文")}">${ICON_PIN}<span>${tHtml("沉淀结论")}</span></button>` : ""}`
              }
            </div>
          </div>
          ${
            groupTargetPopoverOpen
              ? `<div class="wx-target-popover">
                  <div class="wx-target-popover-head">
                    <span>${escapeHtml(targetHint)}</span>
                    <button id="wx-target-popover-close" class="wx-drawer-close" type="button">×</button>
                  </div>
                  <div class="group-target-chips grouped">
                    <button class="group-target-chip ${selectedTargets.length === 0 && selectedAutoIds.length === 0 ? "active" : ""}" data-group-target="all" type="button">${tHtml("全体成员")}</button>
                    ${desktopTargetChipsHtml}
                  </div>
                </div>`
              : ""
          }
          `
            : `
        <div class="group-workflow-bar">
          <div class="workflow-mode-group">
            <span class="workflow-label">${tHtml("模式")}</span>
            <button class="workflow-mode-btn ${workflowMode === "parallel" ? "active" : ""}" data-workflow-mode="parallel" type="button">${tHtml("并行")}</button>
            <button class="workflow-mode-btn ${workflowMode === "review" ? "active" : ""}" data-workflow-mode="review" type="button">${tHtml("评审流")}</button>
            <button class="workflow-mode-btn ${workflowMode === "a2a_relay" ? "active" : ""}" data-workflow-mode="a2a_relay" type="button">${tHtml("A2A接力")}</button>
          </div>
          ${workflowMode === "a2a_relay" ? `
            <div class="workflow-hops-group" title="${tHtml("跳数越多，AI 对话越长，消耗额度越多")}">
              <span class="workflow-label">${tHtml("接力上限")}</span>
              ${[1, 2, 3, 5, 10, 20].map((n) => `<button class="workflow-hop-btn ${maxRelayHops === n ? "active" : ""}" data-relay-hops="${n}" type="button">${tHtml(`${n}跳`)}</button>`).join("")}
              <span class="workflow-label">${tHtml("跳数越多，消耗额度越多")}</span>
            </div>
          ` : ""}
          <button id="group-quota-saver-btn" class="workflow-mode-btn ${activeGroup.quotaSaver ? "active" : ""}" type="button" title="${tHtml("省额度：回复更简短、上下文更少，低额度成员会被跳过")}">${tHtml("省额度")}</button>
        </div>
        <div class="group-target-chips grouped">
          <button class="group-target-chip ${selectedTargets.length === 0 && selectedAutoIds.length === 0 ? "active" : ""}" data-group-target="all" type="button">${tHtml("全体成员")}</button>
          ${targetCategories
            .map((cat) => {
              const allCatSelected =
                cat.items.length > 0 &&
                cat.items.every((m) => selectedTargets.some((t) => sameAccountKey(t, m.key)));
              const isAutoActive = selectedAutoIds.includes(cat.id);
              const autoBtnHtml =
                cat.items.length >= 2
                  ? `<button
                      class="group-target-chip target-auto-chip ${isAutoActive ? "active" : ""}"
                      data-group-target-auto="${escapeHtml(cat.id)}"
                      title="${tHtml("{0} 按剩余额度自动轮换选号（与该类具体 @ 互斥）", escapeHtml(cat.label))}"
                      type="button"
                    >${tHtml("自动")}</button>`
                  : "";
              return `
                <div class="target-category-group">
                  <button
                    class="target-category-badge ${allCatSelected || isAutoActive ? "active" : ""}"
                    data-group-target-cat="${escapeHtml(cat.id)}"
                    title="${tHtml("{0} · 点击全选或取消该类全部成员", escapeHtml(cat.label))}"
                    aria-label="${escapeHtml(cat.label)}"
                    type="button"
                  >${renderCategoryIcon(state, cat)}</button>
                  <div class="target-category-items">
                    ${autoBtnHtml}
                    ${cat.items
                      .map((m) => {
                        const selectedIdx = selectedTargets.findIndex((t) =>
                          sameAccountKey(t, m.key)
                        );
                        const activeTarget = selectedIdx >= 0;
                        const orderPrefix =
                          workflowMode === "review" && activeTarget
                            ? `${selectedIdx + 1}·`
                            : "";
                        return `
                          <button
                            class="group-target-chip ${activeTarget ? "active" : ""}"
                            data-group-target-provider="${escapeHtml(m.key.providerId)}"
                            data-group-target-uuid="${escapeHtml(m.key.uuid)}"
                            type="button"
                          >${orderPrefix}@${escapeHtml(m.alias)}</button>
                        `;
                      })
                      .join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
        <div id="group-target-hint" class="group-composer-hint">${escapeHtml(targetHint)}</div>
        `
        }
        <div class="group-input-wrap">
          <div id="group-mention-menu" class="group-mention-menu" hidden></div>
          <div id="group-slash-menu" class="group-mention-menu slash-menu" hidden></div>
          <div class="group-input-row">
            <input id="group-file-input" type="file" accept=".txt,.md,.markdown,.json,.yaml,.yml,.toml,.xml,.csv,.log,.ts,.tsx,.js,.jsx,.rs,.py,.go,.java,.kt,.swift,.c,.cpp,.h,.css,.scss,.html,.sql,.sh,.zsh,.env,.conf,.ini" multiple hidden />
            <button id="group-attach-btn" class="btn direct-attach-btn" type="button" title="${tHtml("附加多个文本/代码文件到输入框（最多 5 个，单文件 ≤ 60KB）")}">+</button>
            <button id="group-template-btn" class="btn direct-attach-btn" type="button" title="${tHtml("Prompt 快捷指令模板（输入 / 呼出）")}">${ICON_TEMPLATE}</button>
            <textarea
              id="group-chat-input"
              class="group-chat-input"
              rows="${isMobilePlatform(state.platform) ? 1 : 2}"
              maxlength="4000"
              placeholder="${isMobilePlatform(state.platform) ? t("输入消息，@ 点名，/ 调出模板…") : t("输入消息，输入 @ 可点名成员，输入 / 可调出提示词模板（Enter 发送，Shift+Enter 换行）")}"
            >${escapeHtml(draftVal)}</textarea>
            ${pendingAiTurns.length > 0 ? `<button id="group-moderator-btn" class="btn group-moderator-btn" type="button" title="${tHtml("把输入框内容作为主持人备注排队，下一轮 AI 会优先回应")}">${tHtml("主持人插话")}</button>` : ""}
            <button id="group-send-btn" class="btn primary group-send-btn" type="button" ${groupSending ? "disabled" : ""}>${groupSending ? t("发送中…") : t("发送")}</button>
          </div>
        </div>
      </div>
    </main>
  `;
}


// ---- 0.6.2: floating account dock + image lightbox ----
function renderFloatingDock(state: ManagerSnapshot): string {
  const prefs = loadDockPrefs();
  if (!prefs.enabled || modal.kind !== "none" || imageLightbox) return "";
  if (document.querySelector("#sq070-panel,#sq071-panel,#sq073-panel")) return "";
  const focusScreen = mobileTab === "vpn" ? "vpn" : mobileTab === "me" ? "me" : mobileTab === "contacts" ? "contacts" : viewMode === "groups" ? "groups" : "";
  if (focusScreen && prefs.focusHide.includes(focusScreen) && !floatingDockOpen) return "";
  if (prefs.hideOnScroll && dockScrollHidden && !floatingDockOpen && !dockQuickMenuOpen) return "";
  const enabledIds = new Set(state.providers.filter((p) => p.enabled).map((p) => p.id));
  const all = state.accounts.filter((a) => enabledIds.has(a.providerId));
  if (all.length < 1) return "";
  const recentRank = new Map(prefs.recentKeys.map((k, i) => [k, i]));
  const accounts = [...all].sort((a, b) =>
    (recentRank.get(`${a.providerId}:${a.uuid}`) ?? 999) - (recentRank.get(`${b.providerId}:${b.uuid}`) ?? 999));
  const isMobile = isMobilePlatform(state.platform);
  const activeAcc = accounts.find((a) => isSameKey(state.activeAccount, a)) ?? accounts[0];
  const activeAv = resolveAccountAvatarUrl(activeAcc);
  const bottom = Math.min(prefs.bottomPx ?? (isMobile ? 84 : 24), Math.max(84, window.innerHeight - 140));
  // Panel tumbuh ke atas dari bubble: tinggi maks harus menghitung offset
  // bottom bubble + ukuran FAB + gap 10 + margin atas 12, kalau tidak panel
  // keluar layar atas saat bubble didrag naik / landscape.
  const panelMaxPx = Math.max(48, Math.round(window.innerHeight - bottom - prefs.sizePx - 10 - 12));
  const quotas = accounts.map((a) => accountRemainingQuotaPercent(a)).filter((v): v is number => v !== null);
  const lowCount = quotas.filter((v) => v <= 20).length;
  const avgQuota = quotas.length ? Math.round(quotas.reduce((x, y) => x + y, 0) / quotas.length) : null;
  const vpnOn = Boolean(tpVpnStatus?.vpnActive) || state.vpnStatus?.state === "connected" || vpnPanelState?.wgStatus?.state === "connected";
  const unread = dockUnreadCount(state);
  const lastAnswer = dockLastAnswer(state);
  const resetCd = quotaResetCountdown(activeAcc);
  const tile = (action: string, icon: string, label: string, extra = "") =>
    `<button class="floating-dock-action" data-dock-action="${action}" type="button" ${extra}><span class="fd-ico">${icon}</span><span class="fd-lbl">${label}</span></button>`;
  const miniActions = `<div class="floating-dock-actions fd-grid-sub">
      ${tile("vpn", "🛡", tHtml("VPN 状态") + (vpnOn ? " ●" : " ○"))}
      ${tile("quota", "📊", tHtml("额度总览"))}
      ${tile("group", "👥", tHtml("打开群聊") + (unread ? ` (${unread})` : ""))}
      ${tile("search", "🔍", tHtml("搜索"))}
      ${tile("voice", "🎤", tHtml("语音输入"))}
      ${tile("copy-last", "📋", tHtml("复制最后回复"), lastAnswer ? "" : "disabled")}
      ${tile("stock-last", "🗂", tHtml("存入内容库存"), lastAnswer ? "" : "disabled")}
    </div>
    ${dockVoiceMsg ? `<div class="floating-dock-quota-summary">${escapeHtml(dockVoiceMsg)}</div>` : ""}
    ${resetCd ? `<div class="floating-dock-quota-summary">${tHtml("额度重置倒计时")}：${escapeHtml(resetCd)}</div>` : ""}
    <div class="floating-dock-quota-summary">${avgQuota !== null ? tHtml("平均剩余 {0}%", avgQuota) : ""}${lowCount ? ` · ${tHtml("低额度账号 {0} 个", lowCount)}` : ""}${(() => { const f = freshIpCheck(); return f ? `<br/>IP: ${escapeHtml(f.ip)} · ${escapeHtml(f.country)} ${escapeHtml(f.city)}` : `<br/>IP: ${tHtml("IP belum dicek")}`; })()}</div>`;
  const quickHtml = dockQuickMenuOpen && !floatingDockOpen
    ? `<div class="floating-dock-panel fd-model-c" role="menu">${miniActions}
        <div class="floating-dock-actions fd-grid-sub">${tile("hide", "🙈", tHtml("隐藏 Dock"))}</div>
      </div>` : "";
  const panelHtml = floatingDockOpen
    ? `<div class="floating-dock-panel fd-model-c" role="menu" aria-label="${tHtml("快速切换账号")}">
        <div class="floating-dock-head">
          <span class="floating-dock-title"><strong>${tHtml("快速切换账号")}</strong><small>${tHtml("最近使用优先")} · ${accounts.length}</small></span>
          <button id="floating-dock-side-btn" class="floating-dock-side" type="button" title="${tHtml("切换停靠位置（左/右）")}">${prefs.side === "right" ? tHtml("靠左") : tHtml("靠右")}</button>
        </div>
        <div class="floating-dock-chips">
          <span class="floating-dock-chip ${vpnOn ? "on" : "off"}"><i></i>VPN ${vpnOn ? "●" : "○"}</span>
          ${avgQuota !== null ? `<span class="floating-dock-chip">${tHtml("平均剩余 {0}%", avgQuota)}</span>` : ""}
          ${unread ? `<span class="floating-dock-chip warn">${unread}</span>` : ""}
          ${loadPrefs073().sleeping.length ? `<span class="floating-dock-chip">💤 ${loadPrefs073().sleeping.length}</span>` : ""}
        </div>
        <div class="floating-dock-actions fd-grid-main">
          ${tile("ganti-ip", "🌐", tHtml("Ganti IP Sekali Klik"))}
          ${tile("cek-ip", "📍", tHtml("检测我的 IP"))}
          ${tile("vpn-toggle", "🛡", "VPN " + (vpnOn ? tHtml("VPN hidup") : tHtml("VPN mati")), vpnOn ? 'data-on="1"' : "")}
          ${tile("hub", "🧭", tHtml("Hub Akun"))}
          ${tile("sleep-idle", "💤", tHtml("Tidurkan akun idle"))}
          ${tile("wake-all", "☀", tHtml("Bangunkan semua"))}
          ${tile("focus", "🎯", tHtml("Mode fokus"), prefs.focusHide.length ? 'data-on="1"' : "")}
          ${tile("mini", "•", tHtml("Mode mini"), prefs.miniMode ? 'data-on="1"' : "")}
          ${tile("force-stop", "⏻", tHtml("Paksa berhenti"))}
        </div>
        ${miniActions}
        <div class="floating-dock-list">
        ${accounts.map((acc) => {
            const active = isSameKey(state.activeAccount, acc);
            const switching = isSameKey(effectiveSwitchingKey(state), acc);
            const presence = resolveAccountPresence(state, acc);
            const remaining = accountRemainingQuotaPercent(acc);
            const av = resolveAccountAvatarUrl(acc);
            const prov = state.providers.find((pp) => pp.id === acc.providerId);
            return `<button class="floating-dock-item ${active ? "active" : ""}" data-dock-provider="${escapeHtml(acc.providerId)}" data-dock-uuid="${escapeHtml(acc.uuid)}" type="button" role="menuitem">
              <span class="floating-dock-avatar">${escapeHtml(computeAvatarText(acc))}${av ? `<img src="${escapeHtml(av)}" alt="" onerror="this.remove()" />` : ""}<span class="floating-dock-dot ${presence.state}"></span></span>
              <span class="floating-dock-meta">
                <span class="floating-dock-name">${escapeHtml(localizeAlias(acc.alias))}</span>
                <span class="floating-dock-sub">${escapeHtml(localizeProviderName(prov?.shortName ?? acc.providerId))}${presence.resetText ? ` · ${escapeHtml(presence.resetText)}` : ""}</span>
              </span>
              ${remaining !== null ? `<span class="wx-quota-remaining ${quotaRemainingTone(remaining)}">${Math.round(remaining)}%</span>` : ""}
              ${switching ? `<span class="floating-dock-check">…</span>` : active ? `<span class="floating-dock-check">✓</span>` : ""}
            </button>`;
          }).join("")}
        </div>
        <div class="floating-dock-broadcast">
          <input id="dock-broadcast-input" class="modal-input" placeholder="${tHtml("输入消息，发送到当前群聊…")}" autocomplete="off" ${state.groupChats.length ? "" : "disabled"} />
          <button id="dock-broadcast-btn" class="btn mini-test-btn fd-send-arrow" type="button" aria-label="${tHtml("发送")}" title="${tHtml("发送")}" ${state.groupChats.length ? "" : "disabled"}>➤</button>
        </div>
        ${state.groupChats.length ? `<div class="floating-dock-quota-summary">${tHtml("快速发送到当前群聊")}</div>` : `<div class="floating-dock-quota-summary">${tHtml("暂无群聊，先创建一个")}</div>`}
      </div>` : "";
  const mini = prefs.miniMode && dockMiniIdle && !floatingDockOpen && !dockQuickMenuOpen;
  const fabSize = mini ? 22 : prefs.sizePx;
  // Transparansi dock hanya untuk bubble (FAB) saat panel tertutup.
  // Dulu opacity dipasang di wadah, sehingga panel "Ganti akun cepat"
  // ikut tembus pandang dan teks di belakangnya bertumpuk (laporan HP
  // 0.7.14). Panel yang terbuka selalu opak penuh.
  const dockOpen = floatingDockOpen || dockQuickMenuOpen;
  const fabOpacity = dockOpen ? 1 : prefs.opacity * (mini ? 0.75 : 1);
  return `<div id="floating-dock" class="floating-dock side-${prefs.side} ${dockOpen ? "open" : ""}" style="bottom:${bottom}px;z-index:150;--fd-panel-max:${panelMaxPx}px">
    ${panelHtml}${quickHtml}
    <button id="floating-dock-toggle" class="floating-dock-fab ${vpnOn ? "vpn-on" : "vpn-off"} ${mini ? "mini" : ""}" type="button" style="width:${fabSize}px;height:${fabSize}px;opacity:${fabOpacity}" aria-expanded="${floatingDockOpen}" title="${tHtml("快速切换账号（可拖动）")} · ${vpnOn ? tHtml("VPN 已连接") : tHtml("VPN 未连接")}">
      ${mini ? "" : `<span>${escapeHtml(computeAvatarText(activeAcc))}</span>${activeAv ? `<img src="${escapeHtml(activeAv)}" alt="" draggable="false" onerror="this.remove()" />` : ""}`}
      ${mini ? "" : `<span class="floating-dock-fab-badge">${accounts.length}</span>`}
      ${unread && !mini ? `<span class="floating-dock-unread-badge" title="${tHtml("有新的 Agent 回复")}">${unread > 99 ? "99+" : unread}</span>` : ""}
      ${lowCount && !mini ? `<span class="floating-dock-low-badge" title="${tHtml("低额度账号 {0} 个", lowCount)}">!</span>` : ""}
    </button>
    ${(() => { const f = freshIpCheck(); return f && !mini && !floatingDockOpen ? `<div class="floating-dock-mini-ip" style="opacity:${prefs.opacity}">${escapeHtml(f.ip)} · ${escapeHtml(f.country)}</div>` : ""; })()}
  </div>`;
}

function renderImageLightbox(): string {
  if (!imageLightbox) return "";
  return `<div id="image-lightbox" class="image-lightbox" role="dialog" aria-modal="true" aria-label="${escapeHtml(imageLightbox.name || t("图片"))}">
    <button id="image-lightbox-close" class="image-lightbox-close" type="button" aria-label="${tHtml("关闭")}">✕</button>
    <img class="image-lightbox-img" src="${escapeHtml(imageLightbox.url)}" alt="${escapeHtml(imageLightbox.name || t("图片"))}" />
    ${imageLightbox.name ? `<div class="image-lightbox-caption">${escapeHtml(imageLightbox.name)}</div>` : ""}
  </div>`;
}

function render(): void {
  const root = document.querySelector<HTMLElement>("#app");
  if (!root || !snapshot) return;
  saveChatMessageScrollPositions();

  const focusedInput = document.activeElement;
  const preservedInputIds = new Set([
    "modal-alias-input",
    "modal-proxy-input",
    "modal-timezone-input",
    "modal-shortcut-input",
    "modal-group-name-input",
    "modal-group-context-input",
    "modal-skill-name-input",
    "modal-skill-desc-input",
    "modal-skill-content-input",
    "modal-adapters-json-input",
    "ext-agent-name-input",
    "ext-agent-url-input",
    "ext-agent-key-input",
    "ext-agent-model-input",
    "ext-agent-cmd-input",
    "ext-agent-args-input",
    "ext-agent-workdir-input",
    "group-chat-input",
    "group-search-input",
    "cue-direct-input",
    "direct-search-input",
    "cue-token-input",
    "mobile-messages-search",
    "mobile-contact-search",
    "desktop-search-input",
    "custom-site-name",
    "custom-site-short",
    "custom-site-url",
    "custom-site-hosts",
    "tpl-shortcut-input",
    "tpl-title-input",
    "tpl-content-input",
    "pool-name-input",
    "pool-proxies-input",
    "pool-timezone-input",
    "pool-sub-url-input",
    "pool-sub-filter-input",
    "download-subfolder-input",
  ]);
  const accountInputSelection =
    (focusedInput instanceof HTMLInputElement || focusedInput instanceof HTMLTextAreaElement) &&
    preservedInputIds.has(focusedInput.id)
      ? {
          id: focusedInput.id,
          start: focusedInput.selectionStart,
          end: focusedInput.selectionEnd,
          direction: focusedInput.selectionDirection,
        }
      : null;

  checkQuotaNotifications(snapshot);
  checkQuota073(snapshot, showQuotaToast);
  checkBackupReminder(snapshot);
  checkDiscussionSchedule(snapshot);
  const provider = currentProvider(snapshot);
  const isMobile = isMobilePlatform(snapshot.platform);
  const isGroupsView = viewMode === "groups";
  const anyGroupNeedsAuth = snapshot.groupChats.some(groupHasNeedsAuth);
  const unreadTotal = totalUnreadCount();
  const hasAppUpdate = Boolean(updateState.result?.hasUpdate);
  const showMobileGroupStage =
    isMobile &&
    isGroupsView &&
    !mobileGroupListOpen &&
    Boolean(snapshot.activeGroupId && snapshot.groupChats.some((g) => g.id === snapshot!.activeGroupId));

  if (isMobile) {
    syncDesktopNoticeAutoDismiss(snapshot);
    if (showMobileGroupStage) {
      root.innerHTML = `
        <div class="mobile-shell wx-mobile">
          ${renderGroupRightStage(snapshot)}
          ${renderDesktopNoticeToast(snapshot)}
          ${renderDownloadToast()}
          ${renderQuotaToast()}
          ${renderBackupReminder()}
          ${renderDiscussionBanner(snapshot)}
          ${renderVpnWarningBanner()}
          ${renderVpnCloseCountdownBanner()}
          ${renderThirdPartyVpnDisconnectBanner()}
          ${renderThirdPartyVpnGate()}
          ${renderFloatingDock(snapshot)}
          ${renderImageLightbox()}
          ${renderModal(snapshot, provider)}
        </div>
      `;
    } else {
      const mobileBodyHtml =
        mobileTab === "messages"
          ? renderMobileMessagesTab(snapshot)
          : mobileTab === "vpn"
            ? renderVpnPage(snapshot)
            : mobileTab === "me"
            ? renderMobileMeTab(snapshot)
            : renderMobileContactsTab(snapshot);
      root.innerHTML = `
        <div class="mobile-shell mobile-im-shell wx-mobile">
          <div class="mobile-im-body">${mobileBodyHtml}</div>
          <nav class="mobile-bottom-nav" aria-label="${tHtml("主导航")}">
            <button class="mobile-nav-item ${mobileTab === "messages" ? "active" : ""}" data-mobile-tab="messages" type="button">
              <span class="mobile-nav-icon">${ICON_CHAT_BUBBLE}${unreadTotal > 0 ? renderUnreadBadgeHtml(unreadTotal, "wx-unread-badge mobile-nav-badge") : anyGroupNeedsAuth ? `<span class="warn-dot" aria-hidden="true"></span>` : ""}</span>
              <span class="mobile-nav-label">${tHtml("消息")}</span>
            </button>
            <button class="mobile-nav-item ${mobileTab === "contacts" ? "active" : ""}" data-mobile-tab="contacts" type="button">
              <span class="mobile-nav-icon">${ICON_CONTACTS}</span>
              <span class="mobile-nav-label">${tHtml("联系人")}</span>
            </button>
            <button class="mobile-nav-item ${mobileTab === "vpn" ? "active" : ""}" data-mobile-tab="vpn" type="button">
              <span class="mobile-nav-icon">${ICON_SHIELD}</span>
              <span class="mobile-nav-label">VPN</span>
            </button>
            <button class="mobile-nav-item ${mobileTab === "me" ? "active" : ""}" data-mobile-tab="me" type="button">
              <span class="mobile-nav-icon">${ICON_ME}${hasAppUpdate ? `<span class="update-dot" aria-hidden="true"></span>` : ""}</span>
              <span class="mobile-nav-label">${tHtml("我")}</span>
            </button>
          </nav>
          ${renderDesktopNoticeToast(snapshot)}
          ${renderDownloadToast()}
          ${renderQuotaToast()}
          ${renderBackupReminder()}
          ${renderDiscussionBanner(snapshot)}
          ${renderVpnWarningBanner()}
          ${renderVpnCloseCountdownBanner()}
          ${renderThirdPartyVpnDisconnectBanner()}
          ${renderThirdPartyVpnGate()}
          ${renderFloatingDock(snapshot)}
          ${renderImageLightbox()}
          ${renderModal(snapshot, provider)}
        </div>
      `;
    }
  } else {
    syncDesktopNoticeAutoDismiss(snapshot);
    root.innerHTML = `
      <div class="desktop-shell wx-desktop ${snapshot.platform === "windows" ? "is-windows" : snapshot.platform === "macos" ? "is-macos" : ""}">
        ${renderDesktopLeftRail(snapshot)}
        ${desktopTab === "vpn" ? `<main class="wx-stage vpn-page-main">${renderVpnPage(snapshot)}</main>` : `${renderDesktopMiddleColumn(snapshot, provider)}${renderDesktopStageArea(snapshot, provider, isGroupsView)}`}
        ${renderDesktopNoticeToast(snapshot)}
        ${renderDownloadToast()}
          ${renderQuotaToast()}
          ${renderBackupReminder()}
          ${renderDiscussionBanner(snapshot)}
          ${renderVpnWarningBanner()}
          ${renderVpnCloseCountdownBanner()}
          ${renderThirdPartyVpnDisconnectBanner()}
          ${renderThirdPartyVpnGate()}
        ${renderFloatingDock(snapshot)}
          ${renderImageLightbox()}
          ${renderModal(snapshot, provider)}
      </div>
    `;
    applyDesktopSidebarDom(false);
    syncDesktopLeftPaneWidthToBackend(false);
  }

  bindEvents(snapshot, provider);
  if (accountInputSelection) {
    const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      `#${accountInputSelection.id}`
    );
    input?.focus({ preventScroll: true });
    input?.setSelectionRange(
      accountInputSelection.start,
      accountInputSelection.end,
      accountInputSelection.direction ?? undefined
    );
  }
  restoreChatMessageScrollPositions();
  const dockPanelAfter = document.querySelector<HTMLElement>(".floating-dock-panel");
  if (dockPanelAfter && dockPanelScrollTop > 0) dockPanelAfter.scrollTop = dockPanelScrollTop;
  shouldAnimateModal = false;
  if (
    activeQuotaHoverKey &&
    snapshot &&
    !isMobilePlatform(snapshot.platform) &&
    modal.kind === "none"
  ) {
    const colonIdx = activeQuotaHoverKey.indexOf(":");
    const hoverPid = colonIdx > 0 ? activeQuotaHoverKey.slice(0, colonIdx) : "";
    const hoverUuid = colonIdx > 0 ? activeQuotaHoverKey.slice(colonIdx + 1) : "";
    const hoveredStrip = Array.from(
      document.querySelectorAll<HTMLElement>("[data-quota-hover-provider][data-quota-hover-uuid]")
    ).find(
      (el) => el.dataset.quotaHoverProvider === hoverPid && el.dataset.quotaHoverUuid === hoverUuid
    );
    if (hoveredStrip) {
      showQuotaHoverPopover(hoveredStrip, true);
    } else {
      hideQuotaHoverPopover();
    }
  } else if (activeQuotaHoverKey) {
    hideQuotaHoverPopover();
  }
}

function bindEvents(state: ManagerSnapshot, provider: ProviderInfo): void {
  const openSyncModal = async (tab: "lan" | "webdav" | "file" = "lan", focusId?: string) => {
    if (modal.kind !== "none" && modal.kind !== "settings") return;
    let savedRelay = "";
    try {
      savedRelay = localStorage.getItem("maam_sync_relay_url") || "";
    } catch {
    }
    await setModal({
      kind: "sync",
      tab,
      includeProxy: false,
      selectedAccountKeys: state.accounts.map((a) => `${a.providerId}:${a.uuid}`),
      accountPickerExpanded: false,
      relayEnabled: false,
      relayUrlDraft: savedRelay || snapshot?.officialRelayUrl || "",
      lanSharePassDraft: "",
      lanShareInfo: null,
      lanPullAddrDraft: "",
      lanPullPassDraft: "",
      webdavUrlDraft: state.settings.webdav?.url ?? "",
      webdavUserDraft: state.settings.webdav?.username ?? "",
      webdavPassDraft: state.settings.webdav?.password ?? "",
      webdavFilenameDraft: state.settings.webdav?.filename || "maam-sync.maam",
      webdavSyncPassDraft: state.settings.webdav?.syncPassphrase ?? "",
      webdavAutoEnabled: Boolean(state.settings.webdav?.autoSyncEnabled),
      webdavAutoPullStartup: state.settings.webdav?.autoPullOnStartup ?? true,
      webdavAutoIntervalMins: state.settings.webdav?.autoPushIntervalMins ?? 15,
      webdavAutoIncludeProxy: Boolean(state.settings.webdav?.autoIncludeProxy),
      webdavHint: undefined,
      fileExportPassDraft: "",
      fileExportResult: null,
      fileImportJsonDraft: "",
      fileImportPassDraft: "",
      importSummary: null,
    });
    if (focusId) {
      setTimeout(() => document.querySelector<HTMLInputElement>(`#${focusId}`)?.focus({ preventScroll: true }), 50);
    }
  };

  const openAddModalForProvider = async (targetPid: ProviderId) => {
    await setModal({
      kind: "add",
      providerId: targetPid,
      draft: "",
      proxyDraft: "",
      proxyViaRelayDraft: false,
      proxyPoolIdDraft: "",
      proxyPoolNodeIdDraft: "",
      timezoneDraft: "",
      cookieDraft: "",
    });
  };

  const openAccountSession = async (targetPid: ProviderId, uuid: string) => {
    if (modal.kind !== "none" || state.conflicts.length > 0) return;
    clearUnreadForTarget(unreadKeyForAccount(targetPid, uuid));
    directTopicsOpen = false;
    if (
      viewMode === "provider" &&
      !state.activeGroupId &&
      state.activeAccount?.providerId === targetPid &&
      state.activeAccount?.uuid === uuid &&
      !isMobilePlatform(state.platform)
    ) {
      rerenderPreservingScroll();
      return;
    }
    const targetAccount = state.accounts.find(
      (a) => a.providerId === targetPid && a.uuid === uuid
    );
    const alreadyWarm = state.warmAccounts.some(
      (k) => k.providerId === targetPid && k.uuid === uuid
    );
    if (usesNativeDirectStage(targetAccount)) {
      cueStageError = "";
    }
    const ok = await callCommand(
      "switch_account",
      { providerId: targetPid, uuid },
      alreadyWarm || usesNativeDirectStage(targetAccount)
        ? null
        : { providerId: targetPid, uuid }
    );
    if (ok && isMobilePlatform(state.platform)) {
      const refreshed = snapshot?.accounts.find(
        (a) => a.providerId === targetPid && a.uuid === uuid
      );
      if (usesNativeDirectStage(refreshed)) {
        await setModal({ kind: "cue-auth", providerId: targetPid, uuid });
      }
    }
  };

  const openExternalDirectSession = async (ext: ExternalAgentRecord) => {
    const pid: ProviderId = ext.kind === "openai_api" ? "api" : "cli";
    clearUnreadForTarget(unreadKeyForAccount(pid, ext.id));
    directTopicsOpen = false;
    cueStageError = "";
    viewMode = "provider";
    const ok = await callCommand("switch_account", { providerId: pid, uuid: ext.id }, null);
    if (ok) {
      await setModal({ kind: "cue-auth", providerId: pid, uuid: ext.id });
    }
  };

  document.querySelectorAll<HTMLElement>("[data-mobile-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.mobileTab as MobileTab | undefined;
      if (!next || mobileTab === next) return;
      mobileTab = next;
      mobileQuickMenuOpen = false;
      mobileGroupToolsOpen = false;
      mobileGroupListOpen = true;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-toggle-qq-group]").forEach((head) => {
    head.addEventListener("click", () => {
      const groupKey = head.dataset.toggleQqGroup;
      if (!groupKey) return;
      if (mobileCollapsedGroups.has(groupKey)) {
        mobileCollapsedGroups.delete(groupKey);
      } else {
        mobileCollapsedGroups.add(groupKey);
      }
      saveCollapsedMobileGroups();
      rerenderPreservingScroll();
    });
  });

  document.querySelector("#mobile-quick-menu-btn")?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    mobileQuickMenuOpen = !mobileQuickMenuOpen;
    rerenderPreservingScroll();
  });

  document.querySelector("#mobile-quick-backdrop")?.addEventListener("click", () => {
    mobileQuickMenuOpen = false;
    rerenderPreservingScroll();
  });

  document.querySelectorAll<HTMLElement>("[data-quick-add-provider]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const targetPid = btn.dataset.quickAddProvider as ProviderId | undefined;
      mobileQuickMenuOpen = false;
      if (!targetPid) return;
      await openAddModalForProvider(targetPid);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-quick-action]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const action = btn.dataset.quickAction;
      mobileQuickMenuOpen = false;
      if (action === "create-group") {
        await openCreateGroupModal(state);
      } else if (action === "external") {
        await openExternalAgentsModal();
      } else if (action === "sync") {
        await openSyncModal();
      }
    });
  });

  const mobileMsgSearchInput = document.querySelector<HTMLInputElement>("#mobile-messages-search");
  mobileMsgSearchInput?.addEventListener("input", () => {
    mobileMessagesQuery = mobileMsgSearchInput.value;
    rerenderPreservingScroll();
  });

  document.querySelector("#mobile-messages-search-clear")?.addEventListener("click", () => {
    mobileMessagesQuery = "";
    rerenderPreservingScroll();
  });

  const mobileSearchInput = document.querySelector<HTMLInputElement>("#mobile-contact-search");
  mobileSearchInput?.addEventListener("input", () => {
    mobileContactQuery = mobileSearchInput.value;
    rerenderPreservingScroll();
  });

  document.querySelector("#mobile-contact-search-clear")?.addEventListener("click", () => {
    mobileContactQuery = "";
    rerenderPreservingScroll();
  });

  document.querySelector("#mobile-goto-contacts-btn")?.addEventListener("click", () => {
    mobileTab = "contacts";
    render();
  });

  document.querySelectorAll<HTMLElement>("[data-mobile-ext-chat-id]").forEach((row) => {
    row.addEventListener("click", async () => {
      if (modal.kind !== "none") return;
      const eid = row.dataset.mobileExtChatId;
      const ext = (state.externalAgents ?? []).find((e) => e.id === eid);
      if (ext) {
        await openExternalDirectSession(ext);
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-desktop-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.desktopTab as DesktopTab | undefined;
      if (!next || desktopTab === next) return;
      desktopTab = next;
      desktopQuickMenuOpen = false;
      rerenderPreservingScroll();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-chat-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.chatFilter;
      if (!next || chatPlatformFilter === next) return;
      saveScrollPosition();
      const bar = btn.closest<HTMLElement>(".wx-chat-filter-bar");
      if (bar) lastChatFilterBarScrollLeft = bar.scrollLeft;
      setChatPlatformFilter(next);
      scrollOffsets["desktop:chats"] = 0;
      scrollOffsets["mobile:messages"] = 0;
      render();
      restoreScrollPosition();
    });
  });

  const desktopSearchInput = document.querySelector<HTMLInputElement>("#desktop-search-input");
  desktopSearchInput?.addEventListener("input", () => {
    desktopSearchQuery = desktopSearchInput.value;
    rerenderPreservingScroll();
  });

  document.querySelector("#desktop-search-clear")?.addEventListener("click", () => {
    desktopSearchQuery = "";
    rerenderPreservingScroll();
  });

  document.querySelector("#desktop-quick-plus-btn")?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    desktopQuickMenuOpen = !desktopQuickMenuOpen;
    rerenderPreservingScroll();
  });

  document.querySelector("#desktop-quick-backdrop")?.addEventListener("click", () => {
    desktopQuickMenuOpen = false;
    rerenderPreservingScroll();
  });

  document.querySelectorAll<HTMLElement>("[data-desktop-quick-add]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const targetPid = btn.dataset.desktopQuickAdd as ProviderId | undefined;
      desktopQuickMenuOpen = false;
      if (!targetPid) return;
      await openAddModalForProvider(targetPid);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-desktop-add-provider]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const targetPid = btn.dataset.desktopAddProvider as ProviderId | undefined;
      if (!targetPid) return;
      await openAddModalForProvider(targetPid);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-desktop-quick-action]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const action = btn.dataset.desktopQuickAction;
      desktopQuickMenuOpen = false;
      if (action === "create-group") {
        await openCreateGroupModal(state);
      } else if (action === "custom-provider") {
        await setModal({
          kind: "custom-provider",
          nameDraft: "",
          shortNameDraft: "",
          entryUrlDraft: "",
          allowedHostsDraft: "",
        });
      } else if (action === "external") {
        await openExternalAgentsModal();
      } else if (action === "proxy-pool") {
        await openProxyPoolModal();
      } else if (action === "sync") {
        await openSyncModal();
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-toggle-desktop-group]").forEach((head) => {
    head.addEventListener("click", () => {
      const groupKey = head.dataset.toggleDesktopGroup;
      if (!groupKey) return;
      toggleDesktopCollapsedGroup(groupKey);
      rerenderPreservingScroll();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-desktop-pin-id]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const itemId = btn.dataset.desktopPinId;
      if (!itemId) return;
      toggleDesktopPin(itemId);
      rerenderPreservingScroll();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-desktop-ext-id]").forEach((row) => {
    row.addEventListener("click", async () => {
      if (modal.kind !== "none") return;
      const eid = row.dataset.desktopExtId;
      const ext = (state.externalAgents ?? []).find((e) => e.id === eid);
      if (!ext) return;
      const pid: ProviderId = ext.kind === "openai_api" ? "api" : "cli";
      clearUnreadForTarget(unreadKeyForAccount(pid, ext.id));
      directTopicsOpen = false;
      cueStageError = "";
      viewMode = "provider";
      await callCommand("switch_account", { providerId: pid, uuid: ext.id }, null);
    });
  });

  document.querySelector("#desktop-drawer-toggle-btn")?.addEventListener("click", () => {
    void setDesktopDrawerOpen(!desktopDrawerOpen);
  });

  document.querySelector("#desktop-drawer-close-btn")?.addEventListener("click", () => {
    void setDesktopDrawerOpen(false);
  });

  const syncDrawerIfNeeded = () => {
    if (!desktopDrawerOpen) return;
    const hasDrawerEl = Boolean(document.querySelector(".wx-detail-drawer"));
    if (canShowDesktopDrawer() !== hasDrawerEl) {
      rerenderPreservingScroll();
    }
  };

  document.querySelectorAll<HTMLButtonElement>("[data-toggle-desktop-pane]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const pane = btn.dataset.toggleDesktopPane;
      if (pane === "rail") {
        desktopSidebarLayout.railVisible = !desktopSidebarLayout.railVisible;
      } else if (pane === "list") {
        desktopSidebarLayout.listVisible = !desktopSidebarLayout.listVisible;
      } else {
        return;
      }
      saveDesktopSidebarLayout();
      applyDesktopSidebarDom(true);
      syncDesktopLeftPaneWidthToBackend(true);
      syncDrawerIfNeeded();
    });
  });

  const attachColResizer = (
    el: HTMLElement | null,
    onMove: (dx: number, startRail: number, startList: number) => void,
    onReset: () => void
  ) => {
    if (!el) return;
    el.addEventListener("dblclick", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onReset();
      saveDesktopSidebarLayout();
      applyDesktopSidebarDom(true);
      syncDesktopLeftPaneWidthToBackend(true);
      syncDrawerIfNeeded();
    });
    el.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || modal.kind !== "none") return;
      ev.preventDefault();
      ev.stopPropagation();
      el.setPointerCapture(ev.pointerId);
      el.classList.add("dragging");
      document.body.classList.add("wx-col-resizing");
      const startX = ev.clientX;
      const startRail = desktopSidebarLayout.railWidth;
      const startList = desktopSidebarLayout.listWidth;
      const handleMove = (mv: PointerEvent) => {
        onMove(mv.clientX - startX, startRail, startList);
        applyDesktopSidebarDom(false);
        syncDesktopLeftPaneWidthToBackend(false);
      };
      const handleUp = () => {
        el.classList.remove("dragging");
        document.body.classList.remove("wx-col-resizing");
        el.removeEventListener("pointermove", handleMove);
        el.removeEventListener("pointerup", handleUp);
        el.removeEventListener("pointercancel", handleUp);
        saveDesktopSidebarLayout();
        applyDesktopSidebarDom(false);
        syncDesktopLeftPaneWidthToBackend(true);
        syncDrawerIfNeeded();
      };
      el.addEventListener("pointermove", handleMove);
      el.addEventListener("pointerup", handleUp);
      el.addEventListener("pointercancel", handleUp);
    });
  };

  attachColResizer(
    document.querySelector<HTMLElement>("#wx-rail-resizer"),
    (dx, startRail) => {
      const raw = startRail + dx;
      if (raw < DESKTOP_RAIL_COLLAPSE_THRESHOLD) {
        desktopSidebarLayout.railVisible = false;
      } else {
        desktopSidebarLayout.railVisible = true;
        desktopSidebarLayout.railWidth = Math.max(
          DESKTOP_RAIL_MIN_W,
          Math.min(DESKTOP_RAIL_MAX_W, Math.round(raw))
        );
      }
    },
    () => {
      desktopSidebarLayout.railVisible = true;
      desktopSidebarLayout.railWidth = DESKTOP_RAIL_DEFAULT_W;
    }
  );

  attachColResizer(
    document.querySelector<HTMLElement>("#wx-list-resizer"),
    (dx, _startRail, startList) => {
      const raw = startList + dx;
      if (raw < DESKTOP_LIST_COLLAPSE_THRESHOLD) {
        desktopSidebarLayout.listVisible = false;
      } else {
        desktopSidebarLayout.listVisible = true;
        desktopSidebarLayout.listWidth = Math.max(
          DESKTOP_LIST_MIN_W,
          Math.min(DESKTOP_LIST_MAX_W, Math.round(raw))
        );
      }
    },
    () => {
      desktopSidebarLayout.listVisible = true;
      desktopSidebarLayout.listWidth = DESKTOP_LIST_DEFAULT_W;
    }
  );

  document.querySelector("#drawer-group-edit-btn")?.addEventListener("click", async () => {
    const g =
      state.groupChats.find((x) => x.id === state.activeGroupId) ??
      state.groupChats[0];
    if (g) await openEditGroupModal(g);
  });

  document.querySelector("#drawer-group-edit-add-btn")?.addEventListener("click", async () => {
    const g =
      state.groupChats.find((x) => x.id === state.activeGroupId) ??
      state.groupChats[0];
    if (g) await openEditGroupModal(g);
  });

  document.querySelector("#drawer-group-knowledge-btn")?.addEventListener("click", async () => {
    const g =
      state.groupChats.find((x) => x.id === state.activeGroupId) ??
      state.groupChats[0];
    if (g) await openGroupKnowledgeModal(g);
  });

  document.querySelector("#drawer-group-export-btn")?.addEventListener("click", () => {
    const g =
      state.groupChats.find((x) => x.id === state.activeGroupId) ??
      state.groupChats[0];
    if (g && g.messages.length > 0) {
      void exportConversationMarkdown(`${g.name}.md`, t("群聊：{0}", g.name), g.messages);
    }
  });

  document.querySelector("#drawer-group-clear-btn")?.addEventListener("click", async () => {
    const g =
      state.groupChats.find((x) => x.id === state.activeGroupId) ??
      state.groupChats[0];
    if (g) await callCommand("clear_group_messages", { groupId: g.id });
  });

  document.querySelector("#drawer-group-delete-btn")?.addEventListener("click", async () => {
    const g =
      state.groupChats.find((x) => x.id === state.activeGroupId) ??
      state.groupChats[0];
    if (g) await setModal({ kind: "delete-group", group: g });
  });

  document.querySelector("#drawer-ext-edit-btn")?.addEventListener("click", async () => {
    const ext = findExternalAgent(state, state.activeAccount);
    if (ext) await openExternalAgentsModal(ext);
  });

  document.querySelector("#wx-group-target-popover-btn")?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    groupTargetPopoverOpen = !groupTargetPopoverOpen;
    rerenderPreservingScroll();
  });

  document.querySelector("#wx-target-popover-close")?.addEventListener("click", () => {
    groupTargetPopoverOpen = false;
    rerenderPreservingScroll();
  });

  document.querySelector("#community-btn")?.addEventListener("click", () => {
    if (modal.kind !== "none") return;
    void openCommunityModal(false);
  });

  document.querySelector("#update-community-btn")?.addEventListener("click", () => {
    void openCommunityModal(false);
  });

  document.querySelector("#community-refresh-btn")?.addEventListener("click", () => {
    if (modal.kind === "community" && !modal.loading) {
      void openCommunityModal(true);
    }
  });

  document.querySelector("#community-copy-wechat-btn")?.addEventListener("click", (ev) => {
    const btn = ev.currentTarget as HTMLButtonElement;
    const wechatId = btn.dataset.copyWechat ?? "";
    void copyTextWithFlash(wechatId, btn, t("已复制群号"));
  });

  document.querySelector("#community-copy-telegram-btn")?.addEventListener("click", (ev) => {
    const btn = ev.currentTarget as HTMLButtonElement;
    const telegramUrl = btn.dataset.copyTelegram ?? "";
    void copyTextWithFlash(telegramUrl, btn, t("已复制链接"));
  });

  document.querySelector("#community-open-telegram-btn")?.addEventListener("click", async (ev) => {
    const url = (ev.currentTarget as HTMLButtonElement).dataset.telegramUrl;
    if (!url) return;
    await invoke("open_external_url", { url }).catch(() => {});
  });

  document.querySelector("#community-open-github-btn")?.addEventListener("click", async (ev) => {
    const url = (ev.currentTarget as HTMLButtonElement).dataset.githubUrl;
    if (!url) return;
    await invoke("open_external_url", { url }).catch(() => {});
  });

  document.querySelectorAll<HTMLElement>("[data-wx-drag]").forEach((el) => {
    el.addEventListener("mousedown", (ev) => {
      if (isMobilePlatform(state.platform) || ev.button !== 0 || modal.kind !== "none") return;
      const target = ev.target as HTMLElement | null;
      if (
        target?.closest(
          "button, a, input, textarea, select, [role='button'], [role='menu'], .wx-search-box, .wx-mode-seg, .wx-pane-toggle-group, .wx-col-resizer"
        )
      ) {
        return;
      }
      if (ev.detail === 2) {
        void invoke("window_control", { action: "toggle_maximize" }).catch(() => {});
      } else {
        void invoke("window_control", { action: "start_dragging" }).catch(() => {});
      }
    });
  });

  document.querySelector("#win-minimize-btn")?.addEventListener("click", () => {
    void invoke("window_control", { action: "minimize" }).catch(() => {});
  });
  document.querySelector("#win-maximize-btn")?.addEventListener("click", () => {
    void invoke("window_control", { action: "toggle_maximize" }).catch(() => {});
  });
  document.querySelector("#win-close-btn")?.addEventListener("click", () => {
    void invoke("window_control", { action: "close" }).catch(() => {});
  });

  document.querySelector("#group-chat-rail-btn")?.addEventListener("click", async () => {
    if (viewMode === "groups") {
      if (isMobilePlatform(state.platform) && !mobileGroupListOpen) {
        mobileGroupListOpen = true;
        render();
      }
      return;
    }
    if (modal.kind !== "none") {
      await setModal({ kind: "none" });
    }
    viewMode = "groups";
    mobileGroupListOpen = isMobilePlatform(state.platform) && !state.activeGroupId;
    const targetId = state.activeGroupId ?? state.groupChats[0]?.id ?? null;
    await callCommand("select_group_chat", { groupId: targetId });
  });

  document.querySelector("#mobile-group-back-btn")?.addEventListener("click", () => {
    mobileGroupToolsOpen = false;
    mobileGroupListOpen = true;
    render();
  });

  document.querySelector("#mobile-group-tools-toggle-btn")?.addEventListener("click", () => {
    mobileGroupToolsOpen = !mobileGroupToolsOpen;
    rerenderPreservingScroll();
  });

  document.querySelectorAll<HTMLElement>("[data-provider]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const nextId = btn.dataset.provider as ProviderId;
      if (!nextId || (viewMode === "provider" && nextId === state.selectedProviderId)) return;
      if (modal.kind !== "none") {
        await setModal({ kind: "none" });
      }
      viewMode = "provider";
      await callCommand("select_provider", { providerId: nextId });
    });
  });

  const handleOpenCreateGroup = async (ev: Event) => {
    ev.stopPropagation();
    await openCreateGroupModal(state);
  };
  document.querySelector("#create-group-btn")?.addEventListener("click", handleOpenCreateGroup);
  document.querySelector("#stage-create-group-btn")?.addEventListener("click", handleOpenCreateGroup);

  const handleOpenExternalAgents = async (ev: Event) => {
    ev.stopPropagation();
    await openExternalAgentsModal();
  };
  document
    .querySelector("#manage-external-agents-btn")
    ?.addEventListener("click", handleOpenExternalAgents);
  document
    .querySelector("#open-external-agents-from-group-btn")
    ?.addEventListener("click", handleOpenExternalAgents);

  document.querySelectorAll<HTMLElement>("[data-open-ext-agent-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "none") return;
      const eid = btn.dataset.openExtAgentId;
      const ext = (state.externalAgents ?? []).find((a) => a.id === eid);
      if (ext) {
        await openExternalAgentsModal(ext);
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-edit-group-id]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const gid = btn.dataset.editGroupId;
      const g = state.groupChats.find((x) => x.id === gid);
      if (g) {
        await openEditGroupModal(g);
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-delete-group-id]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const gid = btn.dataset.deleteGroupId;
      const g = state.groupChats.find((x) => x.id === gid);
      if (g) {
        await setModal({ kind: "delete-group", group: g });
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-select-group-id]").forEach((row) => {
    row.addEventListener("click", async () => {
      if (modal.kind !== "none") return;
      const gid = row.dataset.selectGroupId;
      if (!gid) return;
      clearUnreadForTarget(unreadKeyForGroup(gid));
      if (isMobilePlatform(state.platform)) {
        viewMode = "groups";
        mobileQuickMenuOpen = false;
      }
      mobileGroupListOpen = false;
      if (gid === state.activeGroupId) {
        render();
        return;
      }
      forceChatScrollBottomKeys.add(`group:${gid}`);
      await callCommand("select_group_chat", { groupId: gid });
    });
  });

  document.querySelector("#group-knowledge-btn")?.addEventListener("click", async () => {
    const activeGroup = state.activeGroupId
      ? state.groupChats.find((g) => g.id === state.activeGroupId)
      : undefined;
    if (activeGroup) {
      await openGroupKnowledgeModal(activeGroup);
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-pin-msg-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "none" || !state.activeGroupId) return;
      const msgId = btn.dataset.pinMsgId;
      const activeGroup = state.groupChats.find((g) => g.id === state.activeGroupId);
      const msg = activeGroup?.messages.find((m) => m.id === msgId);
      if (!msg || !msg.content.trim()) return;
      const prefix =
        msg.role === "user"
          ? t("[用户]")
          : `[${resolveGroupMessageSenderName(state, msg)}]`;
      await callCommand("append_group_shared_context", {
        groupId: state.activeGroupId,
        snippet: `${prefix}: ${msg.content.trim()}`,
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-retry-msg-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "none" || !state.activeGroupId) return;
      const msgId = btn.dataset.retryMsgId;
      if (!msgId) return;
      await callCommand("retry_group_message", {
        groupId: state.activeGroupId,
        msgId,
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-sync-msg-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "none" || !state.activeGroupId || busy) return;
      const msgId = btn.dataset.syncMsgId;
      if (!msgId || syncingMsgIds.has(msgId)) return;
      syncingMsgIds.add(msgId);
      rerenderPreservingScroll();
      try {
        await callCommand("sync_group_message_reply", {
          groupId: state.activeGroupId,
          msgId,
        });
      } finally {
        syncingMsgIds.delete(msgId);
        rerenderPreservingScroll();
      }
    });
  });

  document.querySelector("#group-edit-members-btn")?.addEventListener("click", async () => {
    const activeGroup = state.activeGroupId
      ? state.groupChats.find((g) => g.id === state.activeGroupId)
      : undefined;
    if (activeGroup) {
      await openEditGroupModal(activeGroup);
    }
  });

  document.querySelector("#group-clear-msgs-btn")?.addEventListener("click", async () => {
    if (!state.activeGroupId) return;
    await callCommand("clear_group_messages", { groupId: state.activeGroupId });
  });

  document.querySelector("#group-search-toggle-btn")?.addEventListener("click", () => {
    groupSearchOpen = !groupSearchOpen;
    if (!groupSearchOpen) {
      groupSearchQuery = "";
    }
    rerenderPreservingScroll();
    if (groupSearchOpen) {
      document.querySelector<HTMLInputElement>("#group-search-input")?.focus();
    }
  });

  document.querySelector<HTMLInputElement>("#group-search-input")?.addEventListener("input", (ev) => {
    groupSearchQuery = (ev.currentTarget as HTMLInputElement).value;
    rerenderPreservingScroll();
  });

  document.querySelector("#group-search-clear-btn")?.addEventListener("click", () => {
    groupSearchOpen = false;
    groupSearchQuery = "";
    rerenderPreservingScroll();
  });

  const exportActiveGroup = (format: "md" | "txt") => {
    const activeGroup = state.activeGroupId
      ? state.groupChats.find((g) => g.id === state.activeGroupId)
      : undefined;
    if (!activeGroup || activeGroup.messages.length === 0) return;
    const memberNames = activeGroup.members.map(
      (m) => resolveMemberMeta(state, m).alias
    );
    void exportConversationMarkdown(
      `${activeGroup.name}.${format}`,
      t("群聊：{0}", activeGroup.name),
      activeGroup.messages,
      undefined,
      format,
      memberNames
    );
  };
  document.querySelector("#group-export-md-btn")?.addEventListener("click", () => {
    exportActiveGroup("md");
  });
  document.querySelector("#group-export-txt-btn")?.addEventListener("click", () => {
    exportActiveGroup("txt");
  });

  document.querySelectorAll<HTMLButtonElement>("[data-pin-summary-msg-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gid = state.activeGroupId;
      const mid = btn.dataset.pinSummaryMsgId;
      if (!gid || !mid) return;
      const current = loadPinnedSummaries()[gid];
      savePinnedSummary(gid, current === mid ? null : mid);
      rerenderPreservingScroll();
    });
  });
  document.querySelector("[data-unpin-summary]")?.addEventListener("click", () => {
    if (!state.activeGroupId) return;
    savePinnedSummary(state.activeGroupId, null);
    rerenderPreservingScroll();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-jump-msg-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = document.querySelector(
        `[data-msg-id="${CSS.escape(btn.dataset.jumpMsgId ?? "")}"]`
      );
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  document.querySelector("#group-moderator-btn")?.addEventListener("click", async () => {
    const gid = state.activeGroupId;
    if (!gid) return;
    const input = document.querySelector<HTMLTextAreaElement>("#group-chat-input");
    const note = (input?.value ?? groupDrafts[gid] ?? "").trim();
    if (!note) {
      showQuotaToast(t("请先在输入框写下插话内容。"));
      input?.focus();
      return;
    }
    const ok = await callCommand("queue_group_moderator_note", {
      groupId: gid,
      note,
    });
    if (ok) {
      groupDrafts[gid] = "";
      if (input) input.value = "";
      showQuotaToast(t("插话已排队，将在下一轮转达给 AI。"));
      rerenderPreservingScroll();
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-copy-group-msg-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mid = btn.dataset.copyGroupMsgId;
      const activeGroup = state.activeGroupId
        ? state.groupChats.find((g) => g.id === state.activeGroupId)
        : undefined;
      const msg = activeGroup?.messages.find((m) => m.id === mid);
      if (msg?.content) {
        void copyTextWithFlash(msg.content, null);
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>(".md-copy-code-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const codeEl = btn.closest(".md-code-block")?.querySelector("code");
      if (codeEl?.textContent) {
        void copyTextWithFlash(codeEl.textContent, btn);
      }
    });
  });

  document.querySelector("#group-new-topic-btn")?.addEventListener("click", () => {
    if (modal.kind !== "none" || !state.activeGroupId) return;
    newTopicConfirmGroupId = state.activeGroupId;
    rerenderPreservingScroll();
  });

  document.querySelector("#group-new-topic-cancel-btn")?.addEventListener("click", () => {
    newTopicConfirmGroupId = null;
    rerenderPreservingScroll();
  });

  const startNewTopic = async (keepSharedContext: boolean) => {
    const gid = state.activeGroupId;
    newTopicConfirmGroupId = null;
    if (!gid) return;
    groupDrafts[gid] = "";
    groupTargets[gid] = [];
    groupAutoChannels[gid] = [];
    await callCommand("start_group_new_topic", { groupId: gid, keepSharedContext });
  };

  document.querySelector("#group-new-topic-keep-btn")?.addEventListener("click", () => {
    void startNewTopic(true);
  });

  document.querySelector("#group-new-topic-clean-btn")?.addEventListener("click", () => {
    void startNewTopic(false);
  });

  document.querySelector("#group-pin-round-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none" || !state.activeGroupId) return;
    const activeGroup = state.groupChats.find((g) => g.id === state.activeGroupId);
    if (!activeGroup) return;
    const round = getLatestRoundCompletedReplies(state, activeGroup);
    if (!round) return;
    const head = round.userText
      ? t("已有结论（议题：{0}）", round.userText.replace(/\s+/g, " ").slice(0, 80))
      : t("已有结论");
    const lines = round.replies.map(
      (r, i) => t("- 观点{0}: {1}", i + 1, r.text.replace(/\s+/g, " ").slice(0, 280))
    );
    const snippet = `${head}\n${lines.join("\n")}`.slice(0, 1800);
    await callCommand("append_group_shared_context", {
      groupId: state.activeGroupId,
      snippet,
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-workflow-mode]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "none" || !state.activeGroupId) return;
      const mode = btn.dataset.workflowMode as GroupWorkflowMode | undefined;
      const activeGroup = state.groupChats.find((g) => g.id === state.activeGroupId);
      if (!mode || !activeGroup || (activeGroup.workflowMode ?? "parallel") === mode) return;
      await callCommand("update_group_workflow", {
        groupId: activeGroup.id,
        workflowMode: mode,
        maxRelayHops: activeGroup.maxRelayHops ?? 2,
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-relay-hops]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "none" || !state.activeGroupId) return;
      const hops = Number(btn.dataset.relayHops ?? "2");
      const activeGroup = state.groupChats.find((g) => g.id === state.activeGroupId);
      if (!activeGroup || !Number.isFinite(hops) || (activeGroup.maxRelayHops ?? 2) === hops) {
        return;
      }
      await callCommand("update_group_workflow", {
        groupId: activeGroup.id,
        workflowMode: activeGroup.workflowMode ?? "a2a_relay",
        maxRelayHops: hops,
      });
    });
  });

  document.querySelector("#group-quota-saver-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none" || !state.activeGroupId) return;
    const activeGroup = state.groupChats.find((g) => g.id === state.activeGroupId);
    if (!activeGroup) return;
    await callCommand("set_group_quota_saver", {
      groupId: activeGroup.id,
      enabled: !activeGroup.quotaSaver,
    });
  });

  document.querySelector("#group-stop-relay-btn")?.addEventListener("click", async () => {
    if (!state.activeGroupId) return;
    const ok = await callCommand("stop_group_relay", { groupId: state.activeGroupId });
    if (ok) showQuotaToast(t("AI 对话已停止，当前回复完成后不再接力。"));
  });

  document.querySelector("#group-ai-chat-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none" || !state.activeGroupId) return;
    const activeGroup = state.groupChats.find((g) => g.id === state.activeGroupId);
    if (!activeGroup) return;
    const eligible = activeGroup.members.filter(
      (m) => !resolveMemberMeta(state, m).loggedOut
    );
    if (eligible.length < 2) {
      showQuotaToast(t("AI 聊天至少需要 2 个可用的 AI 账号，请先往群里添加成员。"));
      return;
    }
    const sched = loadDiscussionSchedules()[activeGroup.id];
    await setModal({
      kind: "ai-chat",
      groupId: activeGroup.id,
      topicDraft: "",
      hops: activeGroup.maxRelayHops ?? 5,
      quotaSaver: Boolean(activeGroup.quotaSaver),
      rolePreset: "none",
      summary: Boolean(activeGroup.relaySummary),
      delaySecs: activeGroup.relayDelaySecs ?? 0,
      scheduleEnabled: Boolean(sched?.enabled),
      scheduleTime: sched?.time ?? "09:00",
    });
    document.querySelector<HTMLTextAreaElement>("#ai-chat-topic")?.focus();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ai-chat-hops]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "ai-chat" || modal.sending) return;
      modal.hops = Number(btn.dataset.aiChatHops ?? "5");
      modal.topicDraft =
        document.querySelector<HTMLTextAreaElement>("#ai-chat-topic")?.value ?? modal.topicDraft;
      render();
    });
  });

  const preserveAiChatDraft = () => {
    if (modal.kind !== "ai-chat") return;
    modal.topicDraft =
      document.querySelector<HTMLTextAreaElement>("#ai-chat-topic")?.value ?? modal.topicDraft;
    modal.quotaSaver = Boolean(
      document.querySelector<HTMLInputElement>("#ai-chat-quota-saver")?.checked
    );
    modal.summary = Boolean(
      document.querySelector<HTMLInputElement>("#ai-chat-summary")?.checked
    );
    modal.scheduleEnabled = Boolean(
      document.querySelector<HTMLInputElement>("#ai-chat-schedule-enabled")?.checked
    );
    modal.scheduleTime =
      document.querySelector<HTMLInputElement>("#ai-chat-schedule-time")?.value || modal.scheduleTime;
    const shareEl = document.querySelector<HTMLTextAreaElement>("#ai-chat-preset-share");
    if (shareEl) modal.presetShareDraft = shareEl.value;
  };
  document.querySelectorAll<HTMLButtonElement>("[data-ai-chat-topic-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "ai-chat" || modal.sending) return;
      preserveAiChatDraft();
      modal.topicDraft = t(btn.dataset.aiChatTopicPreset ?? "");
      modal.error = undefined;
      render();
      document.querySelector<HTMLTextAreaElement>("#ai-chat-topic")?.focus();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-ai-chat-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "ai-chat" || modal.sending) return;
      preserveAiChatDraft();
      modal.rolePreset = (btn.dataset.aiChatRole ?? "none") as typeof modal.rolePreset;
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-ai-chat-delay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "ai-chat" || modal.sending) return;
      preserveAiChatDraft();
      modal.delaySecs = Number(btn.dataset.aiChatDelay ?? "0");
      render();
    });
  });

  document.querySelector("#ai-chat-schedule-save-btn")?.addEventListener("click", () => {
    if (modal.kind !== "ai-chat" || modal.sending) return;
    preserveAiChatDraft();
    const topic = modal.topicDraft.trim();
    if (modal.scheduleEnabled && !topic) {
      modal.error = t("请先输入话题。");
      render();
      return;
    }
    if (!/^\d{1,2}:\d{2}$/.test(modal.scheduleTime)) {
      modal.error = t("请选择有效的定时时间。");
      render();
      return;
    }
    const prev = loadDiscussionSchedules()[modal.groupId];
    saveDiscussionSchedule(modal.groupId, {
      enabled: modal.scheduleEnabled,
      time: modal.scheduleTime,
      topic,
      rolePreset: modal.rolePreset,
      hops: modal.hops,
      quotaSaver: modal.quotaSaver,
      summary: modal.summary,
      delaySecs: modal.delaySecs,
      lastRunDate: prev?.lastRunDate,
      lastPromptedDate: prev?.lastPromptedDate,
    });
    modal.error = undefined;
    showQuotaToast(modal.scheduleEnabled ? t("每日定时讨论已保存，到时提醒你确认。") : t("每日定时讨论已关闭。"));
    render();
  });
  document.querySelector("#ai-chat-preset-export-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "ai-chat" || modal.sending) return;
    preserveAiChatDraft();
    const payload = {
      app: "switch-quickly",
      kind: "ai-chat-preset",
      version: 1,
      topic: modal.topicDraft.trim(),
      rolePreset: modal.rolePreset,
      hops: modal.hops,
      quotaSaver: modal.quotaSaver,
      summary: modal.summary,
      delaySecs: modal.delaySecs,
    };
    modal.presetShareDraft = JSON.stringify(payload, null, 2);
    modal.presetShareVisible = true;
    modal.error = undefined;
    render();
    try {
      await navigator.clipboard.writeText(modal.presetShareDraft);
      showQuotaToast(t("预设 JSON 已复制，可分享给他人导入。"));
    } catch {
      showQuotaToast(t("预设 JSON 已生成，请手动复制。"));
    }
  });
  document.querySelector("#ai-chat-preset-import-toggle-btn")?.addEventListener("click", () => {
    if (modal.kind !== "ai-chat" || modal.sending) return;
    preserveAiChatDraft();
    modal.presetShareVisible = !modal.presetShareVisible;
    render();
  });
  document.querySelector("#ai-chat-preset-import-apply-btn")?.addEventListener("click", () => {
    if (modal.kind !== "ai-chat" || modal.sending) return;
    preserveAiChatDraft();
    try {
      const parsed = JSON.parse(modal.presetShareDraft ?? "") as Record<string, unknown>;
      if (parsed.kind !== "ai-chat-preset") throw new Error("kind");
      const roles: AiChatRolePreset[] = ["none", "debate", "creative", "analyst", "voting", "moderator", "meeting", "codereview"];
      if (typeof parsed.topic === "string") modal.topicDraft = parsed.topic.slice(0, 2000);
      if (roles.includes(parsed.rolePreset as AiChatRolePreset)) modal.rolePreset = parsed.rolePreset as AiChatRolePreset;
      if ([1, 2, 3, 5, 10, 20].includes(Number(parsed.hops))) modal.hops = Number(parsed.hops);
      if (typeof parsed.quotaSaver === "boolean") modal.quotaSaver = parsed.quotaSaver;
      if (typeof parsed.summary === "boolean") modal.summary = parsed.summary;
      if ([0, 3, 5, 10].includes(Number(parsed.delaySecs))) modal.delaySecs = Number(parsed.delaySecs);
      modal.error = undefined;
      showQuotaToast(t("预设已导入。"));
    } catch {
      modal.error = t("预设 JSON 无效，请检查后重试。");
    }
    render();
  });

  document.querySelector("#ai-chat-start-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "ai-chat" || modal.sending) return;
    const aiModal = modal;
    const topic =
      document.querySelector<HTMLTextAreaElement>("#ai-chat-topic")?.value.trim() ?? "";
    aiModal.topicDraft = topic;
    aiModal.quotaSaver = Boolean(
      document.querySelector<HTMLInputElement>("#ai-chat-quota-saver")?.checked
    );
    aiModal.summary = Boolean(
      document.querySelector<HTMLInputElement>("#ai-chat-summary")?.checked
    );
    aiModal.scheduleEnabled = Boolean(
      document.querySelector<HTMLInputElement>("#ai-chat-schedule-enabled")?.checked
    );
    aiModal.scheduleTime =
      document.querySelector<HTMLInputElement>("#ai-chat-schedule-time")?.value || aiModal.scheduleTime;
    if (!topic) {
      aiModal.error = t("请先输入话题。");
      render();
      return;
    }
    const group = state.groupChats.find((g) => g.id === aiModal.groupId);
    const eligible = (group?.members ?? []).filter(
      (m) => !resolveMemberMeta(state, m).loggedOut
    );
    if (!group || eligible.length < 2) {
      aiModal.error = t("AI 聊天至少需要 2 个可用的 AI 账号，请先往群里添加成员。");
      render();
      return;
    }
    const names = eligible.map((m) => resolveMemberMeta(state, m).alias);
    aiModal.sending = true;
    aiModal.error = undefined;
    render();
    let ok = false;
    try {
      ok = await callCommand("set_group_quota_saver", {
        groupId: group.id,
        enabled: aiModal.quotaSaver,
      });
      if (ok) {
        ok = await callCommand("set_group_relay_options", {
          groupId: group.id,
          delaySecs: aiModal.delaySecs,
          summary: aiModal.summary,
        });
      }
      if (ok) {
        ok = await callCommand("update_group_workflow", {
          groupId: group.id,
          workflowMode: "a2a_relay",
          maxRelayHops: aiModal.hops,
        });
      }
      if (ok) {
        const roleSets: Record<string, string[]> = {
          debate: ["正方", "反方", "中立主持"],
          creative: ["创意发想", "细节完善", "风险把关"],
          analyst: ["数据分析", "逻辑检验", "结论汇总"],
          meeting: ["会议主持", "方案提出", "风险与跟进"],
          codereview: ["代码审查员", "测试与边界", "修复建议"],
        };
        const isVoting = aiModal.rolePreset === "voting";
        const isModerator = aiModal.rolePreset === "moderator";
        const roles = roleSets[aiModal.rolePreset];
        const roleText = isModerator
          ? "\n" +
            t(
              "角色分配：\n{0}\n请始终保持各自角色。",
              names
                .map((name, i) => t("{0} 担任{1}", name, t(i === 0 ? "主持人" : "讨论成员")))
                .join("\n")
            )
          : isVoting
          ? "\n" +
            t(
              "角色分配：\n{0}\n请始终保持各自角色。",
              names
                .map((name, i) =>
                  t("{0} 担任{1}", name, t(i === names.length - 1 ? "计票员" : "投票成员"))
                )
                .join("\n")
            )
          : roles
            ? "\n" +
              t(
                "角色分配：\n{0}\n请始终保持各自角色。",
                names
                  .map((name, i) => t("{0} 担任{1}", name, t(roles[i % roles.length])))
                  .join("\n")
              )
            : "";
        const starter =
          (isModerator
            ? t(
                "主持人模式：话题是「{0}」。成员：{1}。{2} 是主持人：请用印度尼西亚语开场、保持讨论聚焦、点名邀请还没发言的成员（用 @名字），并在最后总结。其他成员围绕话题互相回应、同意或反驳，不要只回答我。每条回复结尾请 @下一位成员，把对话传下去。",
                topic,
                names.join("、"),
                names[0]
              )
            : isVoting
            ? t(
                "投票决策：话题是「{0}」。成员：{1}。请用印度尼西亚语依次投票：每位成员先明确写出自己的选择，再用一两句说明理由，然后 @下一位成员。所有成员都投完后，最后一位成员负责统计票数、宣布获胜选项和简短结论，不要再 @任何人。",
                topic,
                names.join("、")
              )
            : aiModal.rolePreset === "meeting"
            ? t(
                "工作会议模式：议程是「{0}」。成员：{1}。请用印度尼西亚语开会：主持人先列议程并逐项推进，其他成员提出方案、质疑风险、互相回应，不要只回答我。每条回复结尾请 @下一位成员。所有议程讨论完后，最后一位成员整理会议纪要，格式：决定事项、任务清单（任务—负责人）、未决问题，不要再 @任何人。",
                topic,
                names.join("、")
              )
            : aiModal.rolePreset === "codereview"
            ? t(
                "代码审查模式：要审查的内容是「{0}」。成员：{1}。请用印度尼西亚语审查：先找 bug 和安全/性能风险，再检查边界情况与测试，最后给出具体修复建议（能写代码片段就写）。互相复核对方的发现，不要只回答我。每条回复结尾请 @下一位成员。审查完后，最后一位成员汇总：必须修、建议修、可忽略，并按严重程度排序，不要再 @任何人。",
                topic,
                names.join("、")
              )
            : t(
                "你们现在开始互相聊天。话题：{0}\n成员：{1}。请用印度尼西亚语交流，互相称呼名字，直接回应对方的观点（同意、反驳或补充都可以），不要只回答我。每条回复结尾请 @下一位成员，把对话传下去。",
                topic,
                names.join("、")
              )) + roleText + (aiModal.skillInstruction ? "\n" + aiModal.skillInstruction : "");
        ok = await callCommand("send_group_message", {
          groupId: group.id,
          content: starter,
          targetMembers: [eligible[0]],
          autoChannels: null, autoContent: true,
        });
      }
    } finally {
      aiModal.sending = false;
      if (ok && modal === aiModal) {
        const prev = loadDiscussionSchedules()[aiModal.groupId];
        saveDiscussionSchedule(aiModal.groupId, {
          enabled: aiModal.scheduleEnabled,
          time: aiModal.scheduleTime,
          topic: aiModal.scheduleEnabled ? topic : (prev?.topic ?? topic),
          rolePreset: aiModal.rolePreset,
          hops: aiModal.hops,
          quotaSaver: aiModal.quotaSaver,
          summary: aiModal.summary,
          delaySecs: aiModal.delaySecs,
          lastRunDate: todayKey(),
          lastPromptedDate: prev?.lastPromptedDate,
        });
        if (discussionBannerGroupId === aiModal.groupId) discussionBannerGroupId = null;
        await setModal({ kind: "none" });
      } else if (modal === aiModal) {
        aiModal.error = t("开始 AI 聊天失败，请检查成员登录状态后重试。");
        render();
      }
    }
  });

  document.querySelectorAll<HTMLElement>("[data-jump-provider]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "none") return;
      const pid = btn.dataset.jumpProvider;
      const uuid = btn.dataset.jumpUuid;
      if (!pid || !uuid) return;
      viewMode = "provider";
      const alreadyWarm = state.warmAccounts.some(
        (k) => k.providerId === pid && k.uuid === uuid
      );
      const ok = await callCommand(
        "switch_account",
        { providerId: pid, uuid },
        alreadyWarm ? null : { providerId: pid, uuid }
      );
      if (ok && isMobilePlatform(state.platform)) {
        const refreshed = snapshot?.accounts.find(
          (a) => a.providerId === pid && a.uuid === uuid
        );
        if (usesNativeDirectStage(refreshed)) {
          await setModal({ kind: "cue-auth", providerId: pid as ProviderId, uuid });
        }
      }
    });
  });

  document.querySelector('[data-group-target="all"]')?.addEventListener("click", () => {
    if (!state.activeGroupId) return;
    groupTargets[state.activeGroupId] = [];
    groupAutoChannels[state.activeGroupId] = [];
    rerenderPreservingScroll();
  });

  document.querySelectorAll<HTMLElement>("[data-group-target-auto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gid = state.activeGroupId;
      const catId = btn.dataset.groupTargetAuto;
      if (!gid || !catId) return;
      const currentAuto = [...(groupAutoChannels[gid] ?? [])];
      const idx = currentAuto.indexOf(catId);
      if (idx >= 0) {
        currentAuto.splice(idx, 1);
      } else {
        currentAuto.push(catId);
        // Same-channel mutual exclusion: enabling channel auto clears any @account in that channel
        groupTargets[gid] = (groupTargets[gid] ?? []).filter(
          (t) => resolveMemberCategory(state, t).id !== catId
        );
      }
      groupAutoChannels[gid] = currentAuto;
      rerenderPreservingScroll();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-group-target-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gid = state.activeGroupId;
      const catId = btn.dataset.groupTargetCat;
      if (!gid || !catId) return;
      const activeGroup = state.groupChats.find((g) => g.id === gid);
      if (!activeGroup) return;
      const catMembers = activeGroup.members.filter((m) => {
        const meta = resolveMemberMeta(state, m);
        return !meta.loggedOut && resolveMemberCategory(state, m).id === catId;
      });
      if (catMembers.length === 0) return;
      const current = [...(groupTargets[gid] ?? [])];
      const allSelected = catMembers.every((cm) =>
        current.some((cur) => sameAccountKey(cur, cm))
      );
      if (allSelected) {
        groupTargets[gid] = current.filter(
          (cur) => !catMembers.some((cm) => sameAccountKey(cur, cm))
        );
      } else {
        for (const cm of catMembers) {
          if (!current.some((cur) => sameAccountKey(cur, cm))) {
            current.push({ providerId: cm.providerId, uuid: cm.uuid });
          }
        }
        groupTargets[gid] = current;
        groupAutoChannels[gid] = (groupAutoChannels[gid] ?? []).filter((c) => c !== catId);
      }
      rerenderPreservingScroll();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-group-target-provider]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gid = state.activeGroupId;
      const pid = btn.dataset.groupTargetProvider;
      const uuid = btn.dataset.groupTargetUuid;
      if (!gid || !pid || !uuid) return;
      const current = [...(groupTargets[gid] ?? [])];
      const idx = current.findIndex((k) => k.providerId === pid && k.uuid === uuid);
      if (idx >= 0) {
        current.splice(idx, 1);
      } else {
        current.push({ providerId: pid, uuid });
        const catId = resolveMemberCategory(state, { providerId: pid, uuid }).id;
        groupAutoChannels[gid] = (groupAutoChannels[gid] ?? []).filter((c) => c !== catId);
      }
      groupTargets[gid] = current;
      rerenderPreservingScroll();
    });
  });

  const submitGroupMessage = async () => {
    const gid = state.activeGroupId;
    if (!gid || groupSending) return;
    const raw = (groupDrafts[gid] ?? "").trim();
    if (!raw) return;
    const group = state.groupChats.find((g) => g.id === gid);
    const chosen = (groupTargets[gid] ?? []).filter((t) =>
      group?.members.some((m) => sameAccountKey(m, t))
    );
    const membersForMention = (group?.members ?? []).map((m) => ({
      key: m,
      alias: resolveMemberMeta(state, m).alias,
      providerShort: memberProviderTag(m.providerId),
    }));
    const inline = extractComposerAtMentions(raw, membersForMention);
    let chosenAutoChannels: string[] = [];
    if (!inline.isAll) {
      const explicitForConflict = inline.hasMention ? inline.targets : chosen;
      const conflictCats = new Set(
        explicitForConflict.map((t) => resolveMemberCategory(state, t).id)
      );
      chosenAutoChannels = (groupAutoChannels[gid] ?? []).filter(
        (catId) =>
          !conflictCats.has(catId) &&
          (group?.members ?? []).some((m) => {
            const meta = resolveMemberMeta(state, m);
            return !meta.loggedOut && resolveMemberCategory(state, m).id === catId;
          })
      );
      groupAutoChannels[gid] = chosenAutoChannels;
    }
    groupSending = true;
    forceChatScrollBottomKeys.add(`group:${gid}`);
    groupDrafts[gid] = "";
    render();
    restoreScrollPosition();
    let ok = false;
    try {
      ok = await callCommand("send_group_message", {
        groupId: gid,
        content: raw,
        targetMembers: chosen.length > 0 ? chosen : null,
        autoChannels: chosenAutoChannels.length > 0 ? chosenAutoChannels : null,
      });
      if (ok) {
        forceChatScrollBottomKeys.add(`group:${gid}`);
      }
    } finally {
      groupSending = false;
      if (!ok && !groupDrafts[gid]) {
        groupDrafts[gid] = raw;
      }
      render();
      restoreScrollPosition();
    }
  };

  const bindSlashTemplateMenu = (
    inputEl: HTMLTextAreaElement | null,
    menuEl: HTMLElement | null,
    onDraftChange: (nextVal: string) => void
  ): { isOpen: () => boolean; handleKeyDown: (ev: KeyboardEvent) => boolean } => {
    const templates = state.promptTemplates ?? [];
    let activeStart = -1;
    let activeIdx = 0;
    let filtered: PromptTemplate[] = [];

    const hide = () => {
      activeStart = -1;
      activeIdx = 0;
      filtered = [];
      if (menuEl) {
        menuEl.hidden = true;
        menuEl.innerHTML = "";
      }
    };

    const applyCandidate = (idx: number) => {
      const picked = filtered[idx];
      if (!picked || !inputEl || activeStart < 0) return;
      const cursor = inputEl.selectionStart ?? inputEl.value.length;
      const val = inputEl.value;
      const nextVal = val.slice(0, activeStart) + picked.content + val.slice(cursor);
      inputEl.value = nextVal;
      onDraftChange(nextVal);
      const nextCursor = activeStart + picked.content.length;
      inputEl.setSelectionRange(nextCursor, nextCursor);
      hide();
    };

    const renderMenu = () => {
      if (!menuEl || filtered.length === 0) {
        hide();
        return;
      }
      if (activeIdx >= filtered.length) activeIdx = 0;
      if (activeIdx < 0) activeIdx = filtered.length - 1;
      menuEl.innerHTML =
        `<div class="group-mention-group-title">${tHtml("快捷指令模板（↑↓选择 · Enter插入）")}</div>` +
        filtered
          .map(
            (t, i) => `
          <button class="group-mention-item ${i === activeIdx ? "active" : ""}" data-slash-idx="${i}" type="button">
            <span class="group-mention-item-label">/${escapeHtml(t.shortcut)} · ${escapeHtml(t.title)}</span>
            <span class="group-mention-item-sub">${escapeHtml(t.content.slice(0, 48))}</span>
          </button>
        `
          )
          .join("");
      menuEl.hidden = false;
      menuEl.querySelectorAll<HTMLButtonElement>("[data-slash-idx]").forEach((btn) => {
        btn.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          const idx = Number(btn.dataset.slashIdx ?? "-1");
          if (idx >= 0) applyCandidate(idx);
        });
      });
      menuEl
        .querySelector<HTMLElement>(".group-mention-item.active")
        ?.scrollIntoView({ block: "nearest" });
    };

    const sync = () => {
      if (!inputEl || !menuEl || templates.length === 0) {
        hide();
        return;
      }
      const cursor = inputEl.selectionStart ?? inputEl.value.length;
      const before = inputEl.value.slice(0, cursor);
      const m = /(?:^|\s)\/([^\s]*)$/.exec(before);
      if (!m) {
        hide();
        return;
      }
      const queryLower = m[1].toLowerCase();
      const slashStart = m.index + (m[0].startsWith("/") ? 0 : 1);
      const matched = templates.filter(
        (t) =>
          !queryLower ||
          t.shortcut.toLowerCase().includes(queryLower) ||
          t.title.toLowerCase().includes(queryLower) ||
          t.content.toLowerCase().includes(queryLower)
      );
      if (matched.length === 0) {
        hide();
        return;
      }
      activeStart = slashStart;
      filtered = matched.slice(0, 12);
      activeIdx = 0;
      renderMenu();
    };

    inputEl?.addEventListener("input", sync);
    inputEl?.addEventListener("click", sync);
    inputEl?.addEventListener("blur", () => {
      window.setTimeout(hide, 120);
    });

    return {
      isOpen: () => Boolean(menuEl && !menuEl.hidden && filtered.length > 0),
      handleKeyDown: (ev: KeyboardEvent) => {
        if (!menuEl || menuEl.hidden || filtered.length === 0) return false;
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          activeIdx = (activeIdx + 1) % filtered.length;
          renderMenu();
          return true;
        }
        if (ev.key === "ArrowUp") {
          ev.preventDefault();
          activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
          renderMenu();
          return true;
        }
        if ((ev.key === "Enter" && !ev.isComposing) || ev.key === "Tab") {
          ev.preventDefault();
          applyCandidate(activeIdx);
          return true;
        }
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          hide();
          return true;
        }
        return false;
      },
    };
  };

  const groupInputEl = document.querySelector<HTMLTextAreaElement>("#group-chat-input");
  if (groupInputEl && state.activeGroupId) {
    const activeGid = state.activeGroupId;
    const activeGroup = state.groupChats.find((g) => g.id === activeGid);
    const mentionMenuEl = document.querySelector<HTMLElement>("#group-mention-menu");
    const targetHintEl = document.querySelector<HTMLElement>("#group-target-hint");

    type MentionCandidate = { label: string; sub: string; insert: string; groupLabel?: string; avatarHtml?: string; statusDot?: string };
    const composerAliasCounts = new Map<string, number>();
    for (const m of activeGroup?.members ?? []) {
      const a = resolveMemberMeta(state, m).alias.trim().toLowerCase();
      composerAliasCounts.set(a, (composerAliasCounts.get(a) ?? 0) + 1);
    }
    const composerMembers = (activeGroup?.members ?? []).map((m) => ({
      key: m,
      alias: resolveMemberMeta(state, m).alias,
      providerShort: memberProviderTag(m.providerId),
      categoryId: resolveMemberCategory(state, m).id,
    }));
    const activeWorkflowMode: GroupWorkflowMode = activeGroup?.workflowMode ?? "parallel";
    const activeRelayHops = activeGroup?.maxRelayHops ?? 2;
    const composerCategories = activeGroup
      ? groupByMemberCategory(
          state,
          activeGroup.members
            .filter((m) => !resolveMemberMeta(state, m).loggedOut)
            .map((m) => ({ key: m }))
        )
      : [];
    const mentionCandidates: MentionCandidate[] = activeGroup
      ? [
          {
            label: t("全体成员"),
            sub: t("向全部有效成员转发"),
            insert: getLanguage() === "en" ? "all" : getLanguage() === "id" ? "semua anggota" : "全体成员",
          },
          ...groupByMemberCategory(
            state,
            activeGroup.members.map((m) => ({ key: m }))
          ).flatMap((cat) =>
            cat.items.map(({ key: m }) => {
              const meta = resolveMemberMeta(state, m);
              const tag = memberProviderTag(m.providerId);
              const isDupAlias =
                (composerAliasCounts.get(meta.alias.trim().toLowerCase()) ?? 0) > 1;
              const roleText = (activeGroup.memberRoles ?? []).find((r) =>
                sameAccountKey(r.member, m)
              )?.role;
              const remaining = meta.acc ? accountRemainingQuotaPercent(meta.acc) : null;
              const quotaText =
                remaining !== null ? ` · ${t("剩余额度 {0}%", Math.round(remaining))}` : "";
              return {
                label: isDupAlias ? `${meta.alias}(${tag})` : meta.alias,
                sub:
                  (meta.loggedOut
                    ? t("{0} · 未登录", cat.label)
                    : meta.pageError
                      ? t("{0} · 状态异常", cat.label)
                      : roleText
                        ? `${cat.label} · ${roleText}`
                        : cat.label) + quotaText,
                insert: isDupAlias ? `${meta.alias}(${tag})` : meta.alias,
                groupLabel: cat.label,
                avatarHtml: renderMemberAvatarNode(
                  state,
                  meta.acc,
                  meta.alias,
                  "mention-avatar",
                  meta.ext?.kind
                ),
                statusDot: meta.loggedOut || meta.pageError ? "bad" : meta.warm ? "warm" : "idle",
              };
            })
          ),
        ]
      : [];

    let filteredMentions: MentionCandidate[] = [];
    let activeMentionStart = -1;
    let activeMentionIdx = 0;

    const findActiveAtQuery = (
      val: string,
      cursor: number
    ): { start: number; query: string } | null => {
      const before = val.slice(0, cursor);
      for (let i = before.length - 1; i >= 0; i -= 1) {
        const ch = before[i];
        if (/\s/.test(ch)) return null;
        if (ch === "@") {
          if (i > 0 && isAsciiWordChar(before[i - 1])) return null;
          return { start: i, query: before.slice(i + 1) };
        }
      }
      return null;
    };

    const syncInlineMentionAutoExclusion = () => {
      if (!activeGroup) return;
      const inline = extractComposerAtMentions(groupInputEl.value, composerMembers);
      if (!inline.hasMention) return;
      const prevAuto = groupAutoChannels[activeGid] ?? [];
      if (prevAuto.length === 0) return;

      let nextAuto = prevAuto;
      if (inline.isAll) {
        nextAuto = [];
      } else {
        const conflictCats = new Set(
          inline.targets.map((t) => resolveMemberCategory(state, t).id)
        );
        nextAuto = prevAuto.filter((catId) => !conflictCats.has(catId));
      }

      if (nextAuto.length !== prevAuto.length) {
        groupAutoChannels[activeGid] = nextAuto;
        const removed = prevAuto.filter((c) => !nextAuto.includes(c));
        for (const catId of removed) {
          document
            .querySelector(`[data-group-target-auto="${CSS.escape(catId)}"]`)
            ?.classList.remove("active");
          const catInfo = composerCategories.find((c) => c.id === catId);
          const allSelected = Boolean(
            catInfo &&
              catInfo.items.length > 0 &&
              catInfo.items.every((m) =>
                (groupTargets[activeGid] ?? []).some((t) => sameAccountKey(t, m.key))
              )
          );
          if (!allSelected) {
            document
              .querySelector(`[data-group-target-cat="${CSS.escape(catId)}"]`)
              ?.classList.remove("active");
          }
        }
        const validSelected = (groupTargets[activeGid] ?? []).filter((t) =>
          activeGroup.members.some((m) => sameAccountKey(m, t))
        );
        if (validSelected.length === 0 && nextAuto.length === 0) {
          document.querySelector('[data-group-target="all"]')?.classList.add("active");
        }
      }
    };

    const updateComposerHint = () => {
      if (!targetHintEl || !activeGroup) return;
      const validSelected = (groupTargets[activeGid] ?? []).filter((t) =>
        activeGroup.members.some((m) => sameAccountKey(m, t))
      );
      const validAutoLabels = (groupAutoChannels[activeGid] ?? [])
        .map((id) => {
          const cat = composerCategories.find((c) => c.id === id);
          return cat ? { id: cat.id, label: cat.label } : null;
        })
        .filter((x): x is { id: string; label: string } => Boolean(x));
      targetHintEl.textContent = formatComposerHintText(
        groupInputEl.value,
        validSelected,
        composerMembers,
        activeWorkflowMode,
        activeRelayHops,
        validAutoLabels
      );
    };

    const hideMentionMenu = () => {
      filteredMentions = [];
      activeMentionStart = -1;
      activeMentionIdx = 0;
      if (mentionMenuEl) {
        mentionMenuEl.hidden = true;
        mentionMenuEl.innerHTML = "";
      }
    };

    const applyMentionCandidate = (idx: number) => {
      const picked = filteredMentions[idx];
      if (!picked || activeMentionStart < 0) return;
      const cursor = groupInputEl.selectionStart ?? groupInputEl.value.length;
      const val = groupInputEl.value;
      const inserted = `@${picked.insert} `;
      const nextVal = val.slice(0, activeMentionStart) + inserted + val.slice(cursor);
      groupInputEl.value = nextVal;
      groupDrafts[activeGid] = nextVal;
      const nextCursor = activeMentionStart + inserted.length;
      groupInputEl.setSelectionRange(nextCursor, nextCursor);
      hideMentionMenu();
      syncInlineMentionAutoExclusion();
      updateComposerHint();
    };

    const renderMentionMenu = () => {
      if (!mentionMenuEl || filteredMentions.length === 0) {
        hideMentionMenu();
        return;
      }
      if (activeMentionIdx >= filteredMentions.length) activeMentionIdx = 0;
      if (activeMentionIdx < 0) activeMentionIdx = filteredMentions.length - 1;
      let prevGroup = "";
      mentionMenuEl.innerHTML = filteredMentions
        .map((c, i) => {
          let headerHtml = "";
          if (c.groupLabel && c.groupLabel !== prevGroup) {
            prevGroup = c.groupLabel;
            headerHtml = `<div class="group-mention-group-title">${escapeHtml(c.groupLabel)}</div>`;
          }
          return `
            ${headerHtml}
            <button
              class="group-mention-item ${i === activeMentionIdx ? "active" : ""}"
              data-mention-idx="${i}"
              type="button"
            >
              ${c.avatarHtml ?? `<span class="avatar mention-avatar mention-all-avatar">@</span>`}
              <span class="group-mention-item-label">@${escapeHtml(c.label)}${c.statusDot ? `<span class="mention-status-dot ${c.statusDot}"></span>` : ""}</span>
              <span class="group-mention-item-sub">${escapeHtml(c.sub)}</span>
            </button>
          `;
        })
        .join("");
      mentionMenuEl.hidden = false;
      mentionMenuEl.querySelectorAll<HTMLButtonElement>("[data-mention-idx]").forEach((btn) => {
        btn.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          const idx = Number(btn.dataset.mentionIdx ?? "-1");
          if (idx >= 0) applyMentionCandidate(idx);
        });
      });
      mentionMenuEl
        .querySelector<HTMLElement>(".group-mention-item.active")
        ?.scrollIntoView({ block: "nearest" });
    };

    const syncMentionMenu = () => {
      if (!mentionMenuEl || mentionCandidates.length === 0) {
        hideMentionMenu();
        return;
      }
      const cursor = groupInputEl.selectionStart ?? groupInputEl.value.length;
      const activeAt = findActiveAtQuery(groupInputEl.value, cursor);
      if (!activeAt) {
        hideMentionMenu();
        return;
      }
      const q = activeAt.query.trim().toLowerCase();
      const matched = mentionCandidates.filter(
        (c) =>
          !q ||
          c.label.toLowerCase().includes(q) ||
          c.sub.toLowerCase().includes(q)
      );
      if (matched.length === 0) {
        hideMentionMenu();
        return;
      }
      activeMentionStart = activeAt.start;
      filteredMentions = matched;
      activeMentionIdx = 0;
      renderMentionMenu();
    };

    const groupSlashMenuCtrl = bindSlashTemplateMenu(
      groupInputEl,
      document.querySelector<HTMLElement>("#group-slash-menu"),
      (nextVal) => {
        groupDrafts[activeGid] = nextVal;
      }
    );

    groupInputEl.addEventListener("input", () => {
      groupDrafts[activeGid] = groupInputEl.value;
      syncInlineMentionAutoExclusion();
      updateComposerHint();
      syncMentionMenu();
    });
    groupInputEl.addEventListener("click", () => {
      syncMentionMenu();
    });
    groupInputEl.addEventListener("blur", () => {
      window.setTimeout(hideMentionMenu, 120);
    });
    groupInputEl.addEventListener("keydown", (ev) => {
      if (mentionMenuEl && !mentionMenuEl.hidden && filteredMentions.length > 0) {
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          activeMentionIdx = (activeMentionIdx + 1) % filteredMentions.length;
          renderMentionMenu();
          return;
        }
        if (ev.key === "ArrowUp") {
          ev.preventDefault();
          activeMentionIdx =
            (activeMentionIdx - 1 + filteredMentions.length) % filteredMentions.length;
          renderMentionMenu();
          return;
        }
        if ((ev.key === "Enter" && !ev.isComposing) || ev.key === "Tab") {
          ev.preventDefault();
          applyMentionCandidate(activeMentionIdx);
          return;
        }
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          hideMentionMenu();
          return;
        }
      }
      if (groupSlashMenuCtrl.handleKeyDown(ev)) {
        return;
      }
      if (ev.key === "Enter" && !ev.isComposing && (!ev.shiftKey || ev.metaKey || ev.ctrlKey)) {
        ev.preventDefault();
        void submitGroupMessage();
      }
    });
  }

  document.querySelector("#group-send-btn")?.addEventListener("click", () => {
    void submitGroupMessage();
  });

  document
    .querySelectorAll<HTMLButtonElement>(".group-mention-tag[data-mention-insert]")
    .forEach((tagBtn) => {
      tagBtn.addEventListener("click", () => {
        const input = document.querySelector<HTMLTextAreaElement>("#group-chat-input");
        if (!input) return;
        const insert = tagBtn.dataset.mentionInsert ?? "";
        if (!insert || input.value.includes(insert.trim())) {
          input.focus();
          return;
        }
        const needsSpace = input.value.length > 0 && !/\s$/.test(input.value);
        input.value = `${input.value}${needsSpace ? " " : ""}${insert}`;
        if (state.activeGroupId) groupDrafts[state.activeGroupId] = input.value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      });
    });

  document.querySelector("#theme-toggle-btn")?.addEventListener("click", () => {
    cycleThemeMode();
  });

  document
    .querySelectorAll<HTMLSelectElement>("#desktop-account-sort-select, #mobile-account-sort-select")
    .forEach((sel) => {
      sel.addEventListener("change", () => {
        const v = sel.value;
        if (v === "default" || v === "quota" || v === "recent") {
          setAccountSortMode(v);
        }
      });
    });

  document.querySelector("#force-stop-btn")?.addEventListener("click", () => { void forceStopApp(); });
    document.querySelector("#about-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none") return;
    await setModal({ kind: "about" });
  });
  document.querySelector("#rail-about-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none") return;
    await setModal({ kind: "about" });
  });
  document.querySelector("#about-check-update-btn")?.addEventListener("click", async () => {
    await setModal({ kind: "none" });
    document.querySelector<HTMLButtonElement>("#check-update-btn")?.click();
  });

  const openSettingsModal = async () => {
    if (modal.kind !== "none") return;
    await setModal({
      kind: "settings",
      minimizeToTray: state.settings.minimizeToTray,
      globalShortcut: state.settings.globalShortcut,
      autoApprove: Boolean(state.settings.autoApprove),
      autoApproveUnknown: Boolean(state.settings.autoApproveUnknown),
      isolateSameProxyKeepAlive: state.settings.isolateSameProxyKeepAlive ?? true,
      silentSyncIntervalMins: state.settings.silentSyncIntervalMins ?? 15,
      enableProtocolTransport: state.settings.enableProtocolTransport ?? true,
      uiZoomPercent: clampUiZoomPercent(state.settings.uiZoomPercent),
      replyNotificationEnabled: state.settings.replyNotificationEnabled ?? true,
      replySoundEnabled: state.settings.replySoundEnabled ?? true,
      replySoundPreset: resolveReplySoundPreset(state.settings.replySoundPreset).id,
      replySoundVolume: Math.max(10, Math.min(100, state.settings.replySoundVolume ?? 85)),
      replySoundCustomName: state.settings.replySoundCustomName ?? null,
      replySoundCustomDataUrl: state.settings.replySoundCustomDataUrl ?? null,
      clearReplySoundCustom: false,
      notifyOnlyWhenBackground: Boolean(state.settings.notifyOnlyWhenBackground),
      webviewTheme: state.settings.webviewTheme ?? "system",
      quotaNotificationEnabled: quotaNotificationEnabled(),
      quotaNotificationThreshold: quotaNotificationThreshold(),
      backupReminderEnabled: backupReminderEnabled(),
      backupReminderIntervalDays: backupReminderIntervalDays(),
      pinStage: "idle",
      pinAutoLock: pinAutoLockEnabled(),
      vpnEnabled: Boolean(state.settings.globalVpn?.enabled),
      vpnMode: state.settings.globalVpn?.mode === "override" ? "override" : "default",
      vpnPoolId: state.settings.globalVpn?.poolId ?? "",
      vpnNodeId: state.settings.globalVpn?.nodeId ?? "",
      vpnManualUrl: state.settings.globalVpn?.manualUrl ?? "",
      vpnAutoConnect: state.settings.globalVpn?.autoConnect ?? true,
      vpnKillSwitch: Boolean(state.settings.globalVpn?.killSwitch),
      wgAutoConnect: wgAutoConnectEnabled(),
    });
    void wireGuardAction("status")
      .then((st) => { if (modal.kind === "settings") { modal.wgStatus = st; render(); } })
      .catch(() => {});
  };
  document.querySelector("#settings-btn")?.addEventListener("click", () => void openSettingsModal());
  document.querySelector("#settings-open-vpn-btn")?.addEventListener("click", () => openVpnPage());
  document.querySelector("#vpn-warning-connect-btn")?.addEventListener("click", () => void connectVpnFromWarning());
  document.querySelector("#vpn-warning-settings-btn")?.addEventListener("click", () => {
openVpnPage("status");
  });
  document.querySelector("#vpn-warning-dismiss-btn")?.addEventListener("click", () => {
    vpnWarningDismissedSession = true;
    vpnWarningVisible = false;
    render();
  });

  document.querySelector<HTMLSelectElement>("#modal-webview-theme-global-select")?.addEventListener("change", (event) => {
    if (modal.kind === "settings") modal.webviewTheme = (event.currentTarget as HTMLSelectElement).value;
  });
  document.querySelector<HTMLSelectElement>("#modal-webview-theme-select")?.addEventListener("change", (event) => {
    if (modal.kind === "rename") modal.webviewThemeDraft = (event.currentTarget as HTMLSelectElement).value;
  });
  document.querySelector<HTMLSelectElement>("#modal-language-select")?.addEventListener("change", (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    if (value !== "zh-CN" && value !== "en" && value !== "id") return;
    setLanguage(value);
    void syncNativeLanguage();
    rerenderPreservingScroll();
    document.querySelector<HTMLSelectElement>("#modal-language-select")?.focus({ preventScroll: true });
  });

  const syncZoomControlsDom = (zoomVal: number) => {
    const slider = document.querySelector<HTMLInputElement>("#modal-ui-zoom-slider");
    if (slider) slider.value = String(zoomVal);
    const pctEl = document.querySelector("#modal-ui-zoom-pct");
    if (pctEl) pctEl.textContent = `${zoomVal}%`;
    document.querySelectorAll<HTMLButtonElement>("[data-ui-zoom-preset]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.uiZoomPreset) === zoomVal);
    });
  };
  document.querySelector<HTMLInputElement>("#modal-ui-zoom-slider")?.addEventListener("input", (ev) => {
    if (modal.kind !== "settings") return;
    const val = clampUiZoomPercent(Number((ev.currentTarget as HTMLInputElement).value));
    modal.uiZoomPercent = val;
    syncZoomControlsDom(val);
    void applyFrontendUiZoom(val, false);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-ui-zoom-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "settings" || modal.saving) return;
      const val = clampUiZoomPercent(Number(btn.dataset.uiZoomPreset));
      modal.uiZoomPercent = val;
      syncZoomControlsDom(val);
      void applyFrontendUiZoom(val, false);
    });
  });
  document.querySelector("#modal-ui-zoom-reset-btn")?.addEventListener("click", () => {
    if (modal.kind !== "settings" || modal.saving) return;
    modal.uiZoomPercent = 100;
    syncZoomControlsDom(100);
    void applyFrontendUiZoom(100, false);
  });

  document.querySelector("#sync-btn")?.addEventListener("click", () => {
    void openSyncModal();
  });
  document.querySelector("#backup-btn")?.addEventListener("click", () => {
    void openSyncModal("file", "sync-file-export-pass");
  });
  document.querySelector("#backup-create-btn")?.addEventListener("click", () => {
    void openSyncModal("file", "sync-file-export-pass");
  });
  document.querySelector("#backup-restore-btn")?.addEventListener("click", () => {
    void openSyncModal("file", "sync-file-picker");
  });
  document.querySelector("#backup-reminder-action-btn")?.addEventListener("click", () => {
    backupReminderVisible = false;
    void openSyncModal("file", "sync-file-export-pass");
  });
  document.querySelector("#backup-reminder-close-btn")?.addEventListener("click", () => {
    backupReminderVisible = false;
    render();
  });
  document.querySelector("#discussion-schedule-dismiss-btn")?.addEventListener("click", () => {
    if (discussionBannerGroupId) {
      const sched = loadDiscussionSchedules()[discussionBannerGroupId];
      if (sched) saveDiscussionSchedule(discussionBannerGroupId, { ...sched, lastPromptedDate: todayKey() });
    }
    discussionBannerGroupId = null;
    render();
  });
  document.querySelector("#discussion-schedule-start-btn")?.addEventListener("click", async () => {
    const groupId = discussionBannerGroupId;
    if (!groupId || modal.kind !== "none") return;
    const group = state.groupChats.find((g) => g.id === groupId);
    const sched = loadDiscussionSchedules()[groupId];
    if (!group || !sched) { discussionBannerGroupId = null; render(); return; }
    const eligible = group.members.filter((m) => !resolveMemberMeta(state, m).loggedOut);
    if (eligible.length < 2) {
      showQuotaToast(t("AI 聊天至少需要 2 个可用的 AI 账号，请先往群里添加成员。"));
      return;
    }
    saveDiscussionSchedule(groupId, { ...sched, lastPromptedDate: todayKey() });
    discussionBannerGroupId = null;
    await setModal({
      kind: "ai-chat",
      groupId,
      topicDraft: sched.topic,
      hops: sched.hops,
      quotaSaver: sched.quotaSaver,
      rolePreset: sched.rolePreset,
      summary: sched.summary,
      delaySecs: sched.delaySecs,
      scheduleEnabled: sched.enabled,
      scheduleTime: sched.time,
    });
  });
  document.querySelector("#open-quota-stats-btn")?.addEventListener("click", () => {
    if (modal.kind !== "none") return;
    void setModal({ kind: "quota-stats" });
  });
  document.querySelector<HTMLInputElement>("#modal-backup-reminder-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind !== "settings") return;
    modal.backupReminderEnabled = (ev.currentTarget as HTMLInputElement).checked;
    saveBackupReminderSettings(modal.backupReminderEnabled, modal.backupReminderIntervalDays);
    render();
  });
  document.querySelector<HTMLSelectElement>("#modal-backup-interval-select")?.addEventListener("change", (ev) => {
    if (modal.kind !== "settings") return;
    const v = Number((ev.currentTarget as HTMLSelectElement).value);
    modal.backupReminderIntervalDays = [3, 7, 14, 30].includes(v) ? v : 7;
    saveBackupReminderSettings(modal.backupReminderEnabled, modal.backupReminderIntervalDays);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-vpn-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.vpnTab;
      if (tab !== "wg" && tab !== "proxy" && tab !== "status") return;
      vpnSettingsTab = tab;
      try { localStorage.setItem("maam_vpn_tab_v1", tab); } catch {}
      render();
    });
  });
  document.querySelector("#ip-check-btn")?.addEventListener("click", () => void runIpCheck());
  document.querySelector("#ip-copy-btn")?.addEventListener("click", async () => {
    if (!lastIpCheck) return;
    const txt = `${lastIpCheck.ip} (${lastIpCheck.version}) ${lastIpCheck.country}/${lastIpCheck.city} ${lastIpCheck.isp} ${lastIpCheck.asn}`;
    try { await navigator.clipboard.writeText(txt); showQuotaToast(t("已复制")); } catch {}
  });
  document.querySelector<HTMLInputElement>("#ip-autocheck-checkbox")?.addEventListener("change", (ev) => {
    try { localStorage.setItem("maam_ip_autocheck", (ev.currentTarget as HTMLInputElement).checked ? "1" : "0"); } catch {}
  });
  document.querySelector<HTMLInputElement>("#vpn-warn-disconnected-checkbox")?.addEventListener("change", (ev) => {
    try { localStorage.setItem(VPN_WARN_DISCONNECTED_KEY, (ev.currentTarget as HTMLInputElement).checked ? "1" : "0"); } catch {}
    if (!(ev.currentTarget as HTMLInputElement).checked) { vpnWarningVisible = false; }
  });
  document.querySelector<HTMLInputElement>("#vpn-close-on-disconnect-checkbox")?.addEventListener("change", (ev) => {
    const on = (ev.currentTarget as HTMLInputElement).checked;
    try { localStorage.setItem(VPN_CLOSE_ON_DISCONNECT_KEY, on ? "1" : "0"); } catch {}
    if (!on) cancelVpnCloseCountdown();
  });
  document.querySelector("#vpn-close-cancel-btn")?.addEventListener("click", () => {
    wgWasConnected = false;
    proxyWasConnected = false;
    cancelVpnCloseCountdown();
  });
  document.querySelector("#vpn-close-reconnect-btn")?.addEventListener("click", () => void connectVpnFromWarning());
  document.querySelector<HTMLInputElement>("#tp-vpn-required-checkbox")?.addEventListener("change", (ev) => {
    const on = (ev.currentTarget as HTMLInputElement).checked;
    try { localStorage.setItem(TP_VPN_REQUIRED_KEY, on ? "1" : "0"); } catch {}
    void syncVpnGateNative073();
    if (on) void refreshThirdPartyVpn();
    render();
  });
  const openTpVpnSettings = () => {
    void thirdPartyVpnAction("open-settings").catch(() => {});
    window.setTimeout(() => void refreshThirdPartyVpn(), 1500);
  };
  document.querySelector("#tp-vpn-settings-btn")?.addEventListener("click", openTpVpnSettings);
  document.querySelector("#tp-vpn-gate-settings-btn")?.addEventListener("click", openTpVpnSettings);
  document.querySelector("#tp-vpn-banner-settings-btn")?.addEventListener("click", openTpVpnSettings);
  document.querySelector("#tp-vpn-recheck-btn")?.addEventListener("click", () => void refreshThirdPartyVpn().then(() => render()));
  document.querySelector("#tp-vpn-gate-recheck-btn")?.addEventListener("click", () => void refreshThirdPartyVpn().then(() => runIpCheck()));
  document.querySelector("#tp-vpn-banner-recheck-btn")?.addEventListener("click", () => void refreshThirdPartyVpn().then(() => render()));
  document.querySelector("#tp-vpn-gate-wireguard-btn")?.addEventListener("click", () => {
    tpVpnAllowVpnPage = true;
    openVpnPage("wg");
  });
  document.querySelector("#tp-vpn-gate-bypass-btn")?.addEventListener("click", () => {
    tpVpnBypassOnce = true;
    tpVpnBypassUntil = Date.now() + 10 * 60_000; // sekali = 10 menit / sampai VPN nyala-putus lagi
    try {
      const raw = localStorage.getItem("maam_tp_vpn_bypass_log_v1");
      const log = raw ? (JSON.parse(raw) as unknown[]) : [];
      log.push({ at: Date.now(), error: tpVpnError || "" });
      localStorage.setItem("maam_tp_vpn_bypass_log_v1", JSON.stringify(log.slice(-50)));
    } catch { /* abaikan */ }
    void syncVpnGateNative073();
    render();
  });
  document.querySelector("#tp-vpn-gate-disable-btn")?.addEventListener("click", () => {
    try { localStorage.setItem(TP_VPN_REQUIRED_KEY, "0"); } catch {}
    setZoneLockEnabled(false);
    void syncVpnGateNative073();
    render();
  });
  document.querySelector<HTMLInputElement>("#vpn-zone-lock-checkbox")?.addEventListener("change", (ev) => {
    setZoneLockEnabled((ev.currentTarget as HTMLInputElement).checked);
    void syncVpnGateNative073();
    if ((ev.currentTarget as HTMLInputElement).checked) void runIpCheck();
    render();
  });
  const lockCurrentZone = () => {
    if (!freshIpCheck()) { void runIpCheck(); showQuotaToast(t("Memeriksa IP segar dulu, coba lagi sesaat")); return; }
    if (!lastIpCheck) return;
    const existing = loadLockedZone();
    if (existing && !window.confirm(t("将锁定区域更新为当前出口？"))) return;
    saveLockedZone(zoneFromIpCheck(lastIpCheck));
    recordVpnEgress(lastIpCheck);
    showQuotaToast(t("已锁定当前 VPN 区域"));
    render();
  };
  document.querySelector("#vpn-zone-lock-current-btn")?.addEventListener("click", lockCurrentZone);
  document.querySelector("#tp-vpn-gate-update-zone-btn")?.addEventListener("click", lockCurrentZone);
  document.querySelector("#vpn-zone-unlock-btn")?.addEventListener("click", () => {
    saveLockedZone(null); setZoneLockEnabled(false);
    void syncVpnGateNative073();
    render();
  });
  document.querySelector("#tp-vpn-banner-dismiss-btn")?.addEventListener("click", () => {
    tpVpnDisconnectBanner = false;
    render();
  });
  document.querySelector("#vpn-status-refresh-btn")?.addEventListener("click", () => {
    void wireGuardAction("status").then((st) => { if (vpnPanelState) { vpnPanelState.wgStatus = st; render(); } }).catch(() => render());
  });
  document.querySelector("#vpn-status-test-btn")?.addEventListener("click", async () => {
    await callCommand("connect_global_vpn", {});
    try { if (localStorage.getItem("maam_ip_autocheck") !== "0") void runIpCheck(); } catch {}
    render();
  });
  document.querySelector<HTMLInputElement>("#modal-vpn-enabled-checkbox")?.addEventListener("change", (ev) => {
    if (vpnPanelState) vpnPanelState.vpnEnabled = (ev.currentTarget as HTMLInputElement).checked;
  });
  document.querySelector<HTMLSelectElement>("#modal-vpn-mode-select")?.addEventListener("change", (ev) => {
    if (vpnPanelState) vpnPanelState.vpnMode = (ev.currentTarget as HTMLSelectElement).value;
  });
  document.querySelector<HTMLSelectElement>("#modal-vpn-pool-select")?.addEventListener("change", (ev) => {
    if (!vpnPanelState) return;
    vpnPanelState.vpnPoolId = (ev.currentTarget as HTMLSelectElement).value;
    vpnPanelState.vpnNodeId = "";
    render();
  });
  document.querySelector<HTMLSelectElement>("#modal-vpn-node-select")?.addEventListener("change", (ev) => {
    if (vpnPanelState) vpnPanelState.vpnNodeId = (ev.currentTarget as HTMLSelectElement).value;
  });
  document.querySelector<HTMLInputElement>("#modal-vpn-manual-input")?.addEventListener("input", (ev) => {
    if (vpnPanelState) vpnPanelState.vpnManualUrl = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector<HTMLInputElement>("#modal-vpn-autoconnect-checkbox")?.addEventListener("change", (ev) => {
    if (vpnPanelState) vpnPanelState.vpnAutoConnect = (ev.currentTarget as HTMLInputElement).checked;
  });
  document.querySelector<HTMLInputElement>("#modal-vpn-killswitch-checkbox")?.addEventListener("change", (ev) => {
    if (vpnPanelState) vpnPanelState.vpnKillSwitch = (ev.currentTarget as HTMLInputElement).checked;
  });
  document.querySelector("#vpn-save-btn")?.addEventListener("click", async () => {
    const currentModal = vpnPanelState;
    if (!currentModal || currentModal.vpnBusy) return;
    currentModal.vpnBusy = true;
    currentModal.vpnMessage = undefined;
    currentModal.error = undefined;
    render();
    if (!currentModal.vpnEnabled) markVpnManualDisconnect();
    const ok = await callCommand("update_global_vpn_settings", {
      enabled: currentModal.vpnEnabled,
      mode: currentModal.vpnMode,
      poolId: currentModal.vpnPoolId || null,
      nodeId: currentModal.vpnNodeId || null,
      manualUrl: currentModal.vpnPoolId ? null : currentModal.vpnManualUrl.trim() || null,
      autoConnect: currentModal.vpnAutoConnect,
      killSwitch: currentModal.vpnKillSwitch,
    });
    if (vpnPanelState === currentModal) {
      currentModal.vpnBusy = false;
      if (!ok) currentModal.error = snapshot?.notice ?? currentModal.error;
      render();
    }
  });
  document.querySelector("#vpn-test-btn")?.addEventListener("click", async () => {
    const currentModal = vpnPanelState;
    if (!currentModal || currentModal.vpnBusy) return;
    currentModal.vpnBusy = true;
    render();
    await callCommand("connect_global_vpn", {});
    if (vpnPanelState === currentModal) {
      currentModal.vpnBusy = false;
      render();
    }
  });


  document.querySelector<HTMLTextAreaElement>("#vv-link-input")?.addEventListener("input", (ev) => {
    if (vpnPanelState) vpnPanelState.vvDraft = (ev.currentTarget as HTMLTextAreaElement).value;
  });
  document.querySelector("#vv-import-btn")?.addEventListener("click", async () => {
    const vp = vpnPanelState;
    if (!vp || vp.vvBusy) return;
    const raw = (vp.vvDraft ?? "").trim();
    if (!raw) { vp.vvMessage = t("Tempel link vmess:// atau vless:// dulu"); render(); return; }
    vp.vvBusy = true; vp.vvMessage = undefined; render();
    const results = parseVmessVlessLinks(raw).ok;
    const notes: string[] = [];
    for (const r of results) {
      if (!r.ok) { notes.push(`✗ ${r.reason}`); continue; }
      try {
        const nodes = await invoke<SubscriptionNode[]>("fetch_subscription_nodes", { source: r.profile.link });
        if (!nodes.length) { notes.push(`✗ ${r.profile.name}: backend tidak menghasilkan node`); continue; }
        const profile = upsertVmessProfile(r.profile);
        const existingPool = (snapshot?.proxyPools ?? []).find((pl) =>
          (pl.subscriptionNodes ?? []).some((n) => n.id === nodes[0].id));
        const okSave = await callCommand("save_proxy_pool", {
          id: profile.poolId ?? existingPool?.id ?? null,
          name: `VMess/VLESS · ${r.profile.name}`.slice(0, 80),
          rawProxies: [], timezone: null, accountKeys: [],
          subscriptionUrl: null, nodeFilter: null,
          subscriptionNodes: nodes, bypassTun: true,
        });
        const pool = (snapshot?.proxyPools ?? []).find((pl) =>
          (pl.subscriptionNodes ?? []).some((n) => n.id === nodes[0].id));
        if (okSave && pool) {
          patchVmessProfile(profile.id, { poolId: pool.id, nodeId: nodes[0].id });
          notes.push(`✓ ${r.profile.name} (${r.profile.protocol} ${r.profile.transport}/${r.profile.security}) tersimpan`);
        } else {
          notes.push(`✗ ${r.profile.name}: gagal menyimpan pool — ${snapshot?.notice ?? "coba lagi"}`);
        }
      } catch (e) {
        notes.push(`✗ ${r.profile.name}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    vp.vvBusy = false;
    vp.vvMessage = notes.join("\n");
    if (notes.some((n) => n.startsWith("✓"))) vp.vvDraft = "";
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-vv-apply]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const vp = vpnPanelState;
      const profile = loadVmessProfiles().find((x) => x.id === btn.dataset.vvApply);
      if (!vp || !profile || vp.vvBusy) return;
      vp.vvBusy = true; vp.vvMessage = undefined; render();
      if (!profile.poolId) {
        // Pool hilang (mis. data lama): bangun ulang dari link tersimpan, jangan diam.
        try {
          const nodes = await invoke<SubscriptionNode[]>("fetch_subscription_nodes", { source: profile.link });
          if (!nodes.length) throw new Error("backend tidak menghasilkan node");
          const okSave = await callCommand("save_proxy_pool", { id: null, name: `VMess/VLESS · ${profile.name}`.slice(0, 80), rawProxies: [], timezone: null, accountKeys: [], subscriptionUrl: null, nodeFilter: null, subscriptionNodes: nodes, bypassTun: true });
          const pool = (snapshot?.proxyPools ?? []).find((pl) => (pl.subscriptionNodes ?? []).some((n) => n.id === nodes[0].id));
          if (!okSave || !pool) throw new Error(snapshot?.notice ?? "gagal menyimpan pool");
          patchVmessProfile(profile.id, { poolId: pool.id, nodeId: nodes[0].id });
          profile.poolId = pool.id; profile.nodeId = nodes[0].id;
        } catch (e) {
          vp.vvBusy = false;
          vp.vvMessage = `✗ ${profile.name}: ${e instanceof Error ? e.message : String(e)}`;
          render(); return;
        }
      }
      const ok = await callCommand("update_global_vpn_settings", {
        enabled: true, mode: "override", poolId: profile.poolId,
        nodeId: profile.nodeId ?? null, manualUrl: null,
        autoConnect: true, killSwitch: true,
      });
      vp.vvBusy = false;
      vp.vpnEnabled = true; vp.vpnMode = "override";
      vp.vpnPoolId = profile.poolId; vp.vpnNodeId = profile.nodeId ?? "";
      vp.vpnKillSwitch = true; vp.vpnAutoConnect = true;
      const vs = snapshot?.vpnStatus;
      vp.vvMessage = ok
        ? (vs?.state === "connected"
            ? t("Semua akun wajib lewat {0} — terhubung. {1}", profile.name, vs.message ?? "")
            : t("Semua akun wajib lewat {0}, tetapi probe jalur gagal ({1}): {2} Kill-switch aktif, akun tidak direct.", profile.name, vs?.state ?? "?", vs?.message ?? ""))
        : (snapshot?.notice ?? t("Gagal menerapkan jalur VMess/VLESS"));
      render();
      // Cek IP frontend = egress perangkat, bukan akun; tetap dijalankan untuk
      // panel Status, bukti jalur akun adalah pesan probe di atas.
      if (ok) void runIpCheck();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-vv-delete]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const profile = loadVmessProfiles().find((x) => x.id === btn.dataset.vvDelete);
      if (!profile) return;
      const gv = snapshot?.settings.globalVpn;
      if (profile.poolId && gv?.enabled && gv.poolId === profile.poolId) {
        // Jangan tinggalkan rute wajib menunjuk profil yang sudah dihapus.
        await callCommand("update_global_vpn_settings", {
          enabled: false, mode: "override", poolId: null, nodeId: null,
          manualUrl: null, autoConnect: true, killSwitch: true,
        });
        if (vpnPanelState) {
          vpnPanelState.vpnEnabled = false;
          vpnPanelState.vvMessage = t("Profil dihapus dan wajib-lewat dimatikan.");
        }
      }
      removeVmessProfile(profile.id);
      render();
    });
  });

  const wgRun = async (fn: () => Promise<WireGuardStatus>, okMsg?: string) => {
    if (!vpnPanelState || vpnPanelState.wgBusy) return;
    const m = vpnPanelState;
    m.wgBusy = true; m.wgMessage = undefined; render();
    try {
      m.wgStatus = await fn();
      if (okMsg) m.wgMessage = okMsg;
    } catch (e) {
      m.wgMessage = String(e);
      try { m.wgStatus = await wireGuardAction("status"); } catch { /* abaikan */ }
    } finally {
      m.wgBusy = false;
      if (vpnPanelState === m) render();
    }
  };
  document.querySelector<HTMLInputElement>("#wg-name-input")?.addEventListener("input", (ev) => {
    if (vpnPanelState) vpnPanelState.wgNameDraft = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector<HTMLTextAreaElement>("#wg-config-input")?.addEventListener("input", (ev) => {
    if (vpnPanelState) vpnPanelState.wgConfigDraft = (ev.currentTarget as HTMLTextAreaElement).value;
  });
  document.querySelector<HTMLInputElement>("#wg-file-input")?.addEventListener("change", async (ev) => {
    const file = (ev.currentTarget as HTMLInputElement).files?.[0];
    if (!file || !vpnPanelState) return;
    vpnPanelState.wgConfigDraft = await file.text();
    if (!vpnPanelState.wgNameDraft) vpnPanelState.wgNameDraft = file.name.replace(/\.conf$/i, "");
    render();
  });
  document.querySelector<HTMLInputElement>("#wg-autoconnect-checkbox")?.addEventListener("change", (ev) => {
    if (!vpnPanelState) return;
    vpnPanelState.wgAutoConnect = (ev.currentTarget as HTMLInputElement).checked;
    try { localStorage.setItem(WG_AUTOCONNECT_KEY, vpnPanelState.wgAutoConnect ? "1" : "0"); } catch { /* abaikan */ }
  });
  document.querySelector("#wg-import-btn")?.addEventListener("click", () => {
    if (!vpnPanelState) return;
    const cfg = (vpnPanelState.wgConfigDraft ?? "").trim();
    if (!cfg) { vpnPanelState.wgMessage = t("请先粘贴或选择 .conf 配置"); render(); return; }
    const name = (vpnPanelState.wgNameDraft ?? "").trim();
    const wasConnected = vpnPanelState.wgStatus?.state === "connected";
    if (wasConnected && !window.confirm(
      t("WireGuard sedang terhubung. Impor konfigurasi baru akan menyambung ulang tunnel agar konfigurasi baru berlaku. Lanjutkan?"))) return;
    void wgRun(async () => {
      let st = await wireGuardAction("import", name, cfg);
      if (vpnPanelState) vpnPanelState.wgConfigDraft = "";
      if (wasConnected) {
        // Terapkan konfigurasi baru: putus lalu sambung ulang tunnel.
        try { await wireGuardAction("disconnect"); } catch { /* lanjut connect */ }
        st = await wireGuardAction("connect");
        try { if (st.state === "connected" && localStorage.getItem("maam_ip_autocheck") !== "0") void runIpCheck(); } catch {}
      }
      return st;
    }, wasConnected ? t("Konfigurasi baru diterapkan, tunnel disambung ulang") : t("配置已导入并加密保存"));
  });
  document.querySelector("#wg-connect-btn")?.addEventListener("click", () => void wgRun(async () => {
    const st = await wireGuardAction("connect");
    try { if (st.state === "connected" && localStorage.getItem("maam_ip_autocheck") !== "0") void runIpCheck(); } catch {}
    return st;
  }));
  document.querySelector("#wg-disconnect-btn")?.addEventListener("click", () => { markVpnManualDisconnect(); void wgRun(() => wireGuardAction("disconnect")); });
  document.querySelector("#wg-delete-btn")?.addEventListener("click", () => { markVpnManualDisconnect(); void wgRun(() => wireGuardAction("delete"), t("配置已删除")); });

  document.querySelector("#sync-account-picker-toggle")?.addEventListener("click", () => {
    if (modal.kind !== "sync") return;
    modal.accountPickerExpanded = !modal.accountPickerExpanded;
    render();
  });

  document.querySelector("#sync-account-select-all")?.addEventListener("click", () => {
    if (modal.kind !== "sync") return;
    modal.selectedAccountKeys = state.accounts.map((a) => `${a.providerId}:${a.uuid}`);
    modal.error = undefined;
    render();
  });

  document.querySelector("#sync-account-select-none")?.addEventListener("click", () => {
    if (modal.kind !== "sync") return;
    modal.selectedAccountKeys = [];
    modal.error = undefined;
    render();
  });

  document.querySelectorAll<HTMLInputElement>(".sync-account-pick-cb").forEach((cb) => {
    cb.addEventListener("change", (ev) => {
      if (modal.kind !== "sync") return;
      const el = ev.currentTarget as HTMLInputElement;
      const key = (el.dataset.accountKey || "").trim();
      if (!key) return;
      const lower = key.toLowerCase();
      const next = modal.selectedAccountKeys.filter((k) => k.toLowerCase() !== lower);
      if (el.checked) {
        next.push(key);
      }
      modal.selectedAccountKeys = next;
      modal.error = undefined;
      const countEl = document.querySelector("#sync-account-picker-count");
      if (countEl) {
        const set = new Set(next.map((k) => k.toLowerCase()));
        const total = state.accounts.length;
        const selected = state.accounts.filter((a) =>
          set.has(`${a.providerId}:${a.uuid}`.toLowerCase())
        ).length;
        countEl.textContent =
          selected === total ? t("同步 / 导出账号：全部 {0} 个", total) : t("同步 / 导出账号：已选 {0} / {1} 个", selected, total);
      }
    });
  });

  document.querySelector<HTMLInputElement>("#sync-include-proxy-toggle")?.addEventListener("change", (ev) => {
    if (modal.kind !== "sync") return;
    modal.includeProxy = Boolean((ev.currentTarget as HTMLInputElement).checked);
    modal.error = undefined;
    modal.copyHint = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-relay-toggle")?.addEventListener("change", (ev) => {
    if (modal.kind !== "sync") return;
    modal.relayEnabled = Boolean((ev.currentTarget as HTMLInputElement).checked);
    modal.error = undefined;
    modal.copyHint = undefined;
    render();
  });

  document.querySelector<HTMLInputElement>("#sync-relay-url")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    const val = (ev.currentTarget as HTMLInputElement).value;
    modal.relayUrlDraft = val;
    try {
      const trimmed = val.trim();
      if (trimmed) {
        localStorage.setItem("maam_sync_relay_url", trimmed);
      } else {
        localStorage.removeItem("maam_sync_relay_url");
      }
    } catch {
    }
    modal.error = undefined;
  });

  document.querySelector("#sync-tab-lan")?.addEventListener("click", () => {
    if (modal.kind !== "sync") return;
    modal.tab = "lan";
    modal.error = undefined;
    modal.copyHint = undefined;
    modal.webdavHint = undefined;
    render();
  });

  document.querySelector("#sync-tab-webdav")?.addEventListener("click", () => {
    if (modal.kind !== "sync") return;
    modal.tab = "webdav";
    modal.error = undefined;
    modal.copyHint = undefined;
    modal.webdavHint = undefined;
    render();
  });

  document.querySelector("#sync-tab-file")?.addEventListener("click", () => {
    if (modal.kind !== "sync") return;
    modal.tab = "file";
    modal.error = undefined;
    modal.copyHint = undefined;
    modal.webdavHint = undefined;
    render();
  });

  document.querySelector<HTMLInputElement>("#sync-webdav-url")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavUrlDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
    modal.webdavHint = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-webdav-user")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavUserDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-webdav-pass")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavPassDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-webdav-filename")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavFilenameDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-webdav-sync-pass")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavSyncPassDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector("#sync-webdav-test-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.webdavTestBusy) return;
    cur.webdavTestBusy = true;
    cur.error = undefined;
    cur.webdavHint = undefined;
    render();
    try {
      const res = await invoke<WebDavTestResult>("test_webdav_sync", {
        url: cur.webdavUrlDraft.trim(),
        username: cur.webdavUserDraft.trim(),
        password: cur.webdavPassDraft,
        filename: cur.webdavFilenameDraft.trim() || null,
      });
      if (modal === cur) {
        cur.webdavHint = res.message;
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.webdavTestBusy = false;
        render();
      }
    }
  });

  document.querySelector("#sync-webdav-push-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.webdavPushBusy || cur.webdavPullBusy) return;
    if ((snapshot?.accounts.length ?? 0) > 0 && cur.selectedAccountKeys.length === 0) {
      cur.error = t("请至少选择一个要同步的账号");
      render();
      return;
    }
    cur.webdavPushBusy = true;
    cur.error = undefined;
    cur.webdavHint = undefined;
    cur.importSummary = null;
    render();
    try {
      const res = await invoke<WebDavPushResult>("push_webdav_sync", {
        url: cur.webdavUrlDraft.trim(),
        username: cur.webdavUserDraft.trim(),
        password: cur.webdavPassDraft,
        filename: cur.webdavFilenameDraft.trim() || null,
        passphrase: cur.webdavSyncPassDraft,
        includeProxy: cur.includeProxy,
        accountKeys: cur.selectedAccountKeys,
      });
      if (modal === cur) {
        const kb = Math.max(1, Math.round(res.sizeBytes / 1024));
        cur.webdavHint = t("已加密上传 {0} 个账号（含 {1} 个登录态，约 {2} KB）至 WebDAV", res.accountCount, res.cookieAccountCount, kb);
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.webdavPushBusy = false;
        render();
      }
    }
  });

  document.querySelector("#sync-webdav-pull-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.webdavPullBusy || cur.webdavPushBusy) return;
    cur.webdavPullBusy = true;
    cur.error = undefined;
    cur.webdavHint = undefined;
    cur.importSummary = null;
    render();
    try {
      const res = await invoke<ImportSyncBundleResponse>("pull_webdav_sync", {
        url: cur.webdavUrlDraft.trim(),
        username: cur.webdavUserDraft.trim(),
        password: cur.webdavPassDraft,
        filename: cur.webdavFilenameDraft.trim() || null,
        passphrase: cur.webdavSyncPassDraft,
        includeProxy: cur.includeProxy,
      });
      snapshot = res.snapshot;
      syncViewModeFromSnapshot(snapshot);
      if (modal === cur) {
        cur.importSummary = res.summary;
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.webdavPullBusy = false;
        render();
      }
    }
  });

  document.querySelector<HTMLInputElement>("#sync-webdav-auto-enabled")?.addEventListener("change", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavAutoEnabled = (ev.currentTarget as HTMLInputElement).checked;
  });
  document.querySelector<HTMLInputElement>("#sync-webdav-auto-pull")?.addEventListener("change", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavAutoPullStartup = (ev.currentTarget as HTMLInputElement).checked;
  });
  document.querySelector<HTMLInputElement>("#sync-webdav-auto-proxy")?.addEventListener("change", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavAutoIncludeProxy = (ev.currentTarget as HTMLInputElement).checked;
  });
  document.querySelector<HTMLSelectElement>("#sync-webdav-auto-interval")?.addEventListener("change", (ev) => {
    if (modal.kind !== "sync") return;
    modal.webdavAutoIntervalMins = Number((ev.currentTarget as HTMLSelectElement).value) || 15;
  });
  document.querySelector("#sync-webdav-auto-save-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.webdavAutoSaving) return;
    cur.webdavAutoSaving = true;
    cur.error = undefined;
    cur.webdavHint = undefined;
    render();
    try {
      snapshot = await invoke<ManagerSnapshot>("update_webdav_auto_sync", {
        url: cur.webdavUrlDraft.trim(),
        username: cur.webdavUserDraft.trim(),
        password: cur.webdavPassDraft,
        filename: cur.webdavFilenameDraft.trim() || null,
        syncPassphrase: cur.webdavSyncPassDraft,
        autoSyncEnabled: cur.webdavAutoEnabled,
        autoPullOnStartup: cur.webdavAutoPullStartup,
        autoPushIntervalMins: cur.webdavAutoIntervalMins,
        autoIncludeProxy: cur.webdavAutoIncludeProxy,
      });
      syncViewModeFromSnapshot(snapshot);
      if (modal === cur) {
        cur.webdavHint = t("自动同步设置已保存");
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.webdavAutoSaving = false;
        render();
      }
    }
  });

  document.querySelector<HTMLInputElement>("#sync-lan-share-pass")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.lanSharePassDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-lan-pull-addr")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    const val = (ev.currentTarget as HTMLInputElement).value;
    modal.lanPullAddrDraft = val;
    const hashIdx = val.indexOf("#");
    if (val.trim().startsWith("maam-sync://") && hashIdx > 0) {
      const addrPart = val.slice(0, hashIdx).trim();
      const frag = val.slice(hashIdx + 1).trim();
      if (frag) {
        try {
          modal.lanPullAddrDraft = addrPart;
          modal.lanPullPassDraft = decodeURIComponent(frag);
          (ev.currentTarget as HTMLInputElement).value = modal.lanPullAddrDraft;
          const passEl = document.querySelector<HTMLInputElement>("#sync-lan-pull-pass");
          if (passEl) passEl.value = modal.lanPullPassDraft;
        } catch {
        }
      }
    }
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-lan-pull-pass")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.lanPullPassDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-file-export-pass")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.fileExportPassDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-file-import-pass")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.fileImportPassDraft = (ev.currentTarget as HTMLInputElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLTextAreaElement>("#sync-file-import-json")?.addEventListener("input", (ev) => {
    if (modal.kind !== "sync") return;
    modal.fileImportJsonDraft = (ev.currentTarget as HTMLTextAreaElement).value;
    modal.error = undefined;
  });

  document.querySelector<HTMLInputElement>("#sync-file-picker")?.addEventListener("change", async (ev) => {
    const cur = modal;
    if (cur.kind !== "sync") return;
    const inputEl = ev.currentTarget as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (modal !== cur) return;
      cur.fileImportFileName = file.name;
      cur.fileImportJsonDraft = text;
      cur.error = undefined;
      render();
    } catch (err) {
      if (modal !== cur) return;
      cur.error = t("读取备份文件失败: {0}", String(err));
      render();
    }
  });

  document.querySelector("#sync-lan-start-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.lanShareBusy) return;
    if ((snapshot?.accounts.length ?? 0) > 0 && cur.selectedAccountKeys.length === 0) {
      cur.error = t("请至少选择一个要同步的账号");
      render();
      return;
    }
    cur.lanShareBusy = true;
    cur.error = undefined;
    cur.copyHint = undefined;
    render();
    try {
      const info = cur.relayEnabled
        ? await invoke<LanSyncShareInfo>("start_relay_sync_share", {
            relayUrl: cur.relayUrlDraft.trim() || null,
            includeProxy: cur.includeProxy,
            accountKeys: cur.selectedAccountKeys,
          })
        : await invoke<LanSyncShareInfo>("start_lan_sync_share", {
            passphrase: cur.lanSharePassDraft.trim() || null,
            includeProxy: cur.includeProxy,
            accountKeys: cur.selectedAccountKeys,
          });
      if (modal === cur) {
        cur.lanShareInfo = info;
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.lanShareBusy = false;
        render();
      }
    }
  });

  document.querySelector("#sync-lan-stop-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync") return;
    await invoke("stop_lan_sync_share").catch(() => {});
    if (modal === cur) {
      cur.lanShareInfo = null;
      cur.copyHint = undefined;
      render();
    }
  });

  document.querySelector("#sync-lan-copy-uri-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || !cur.lanShareInfo) return;
    try {
      await navigator.clipboard.writeText(cur.lanShareInfo.syncUri);
      cur.copyHint = t("已复制同步串（可在另一台设备地址栏直接粘贴）");
    } catch {
      cur.copyHint = t("复制失败，请手动抄录地址与口令");
    }
    render();
  });

  document.querySelector("#sync-lan-scan-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.lanScanBusy || cur.lanPullBusy) return;
    cur.lanScanBusy = true;
    cur.error = undefined;
    cur.copyHint = undefined;
    cur.importSummary = null;
    render();
    try {
      const scanned = await invoke<ScanQrResult>("scan_sync_qr_code");
      if (modal !== cur || scanned.cancelled) return;
      const raw = (scanned.content || "").trim();
      if (!raw) {
        cur.error = t("未识别到有效的同步二维码内容");
        return;
      }
      let parsedAddr = raw;
      let parsedPass = cur.lanPullPassDraft.trim();
      const hashIdx = raw.indexOf("#");
      if (hashIdx > 0) {
        parsedAddr = raw.slice(0, hashIdx).trim();
        const frag = raw.slice(hashIdx + 1).trim();
        if (frag) {
          try {
            parsedPass = decodeURIComponent(frag);
          } catch {
            parsedPass = frag;
          }
        }
      }
      cur.lanPullAddrDraft = parsedAddr;
      if (parsedPass) {
        cur.lanPullPassDraft = parsedPass;
      }
      if (!parsedPass) {
        cur.copyHint = t("已识别同步地址，请补充输入口令后点击「拉取并合并」");
        return;
      }
      cur.lanPullBusy = true;
      render();
      const res = await invoke<ImportSyncBundleResponse>("pull_lan_sync_share", {
        address: parsedAddr,
        passphrase: parsedPass,
        includeProxy: cur.includeProxy,
      });
      snapshot = res.snapshot;
      syncViewModeFromSnapshot(snapshot);
      if (modal === cur) {
        cur.importSummary = res.summary;
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.lanScanBusy = false;
        cur.lanPullBusy = false;
        render();
      }
    }
  });

  document.querySelector("#sync-lan-pull-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.lanPullBusy) return;
    cur.lanPullBusy = true;
    cur.error = undefined;
    cur.importSummary = null;
    render();
    try {
      const res = await invoke<ImportSyncBundleResponse>("pull_lan_sync_share", {
        address: cur.lanPullAddrDraft.trim(),
        passphrase: cur.lanPullPassDraft.trim(),
        includeProxy: cur.includeProxy,
      });
      snapshot = res.snapshot;
      syncViewModeFromSnapshot(snapshot);
      if (modal === cur) {
        cur.importSummary = res.summary;
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.lanPullBusy = false;
        render();
      }
    }
  });

  document.querySelector("#sync-file-export-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.fileExportBusy) return;
    if ((snapshot?.accounts.length ?? 0) > 0 && cur.selectedAccountKeys.length === 0) {
      cur.error = t("请至少选择一个要同步的账号");
      render();
      return;
    }
    cur.fileExportBusy = true;
    cur.error = undefined;
    cur.copyHint = undefined;
    render();
    try {
      const res = await invoke<ExportSyncBundleResponse>("export_sync_bundle", {
        passphrase: cur.fileExportPassDraft,
        includeProxy: cur.includeProxy,
        accountKeys: cur.selectedAccountKeys,
      });
      markBackupDone();
      if (modal === cur) {
        cur.fileExportResult = res;
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.fileExportBusy = false;
        render();
      }
    }
  });

  document.querySelector("#sync-file-reveal-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "sync" || modal.fileExportResult?.downloadId == null) return;
    await invoke("reveal_downloaded_file", {
      downloadId: modal.fileExportResult.downloadId,
    }).catch(() => {});
  });

  document.querySelector("#sync-file-download-btn")?.addEventListener("click", () => {
    if (modal.kind !== "sync" || !modal.fileExportResult) return;
    const res = modal.fileExportResult;
    const blob = new Blob([res.bundleJson], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.querySelector("#sync-file-copy-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || !cur.fileExportResult) return;
    try {
      await navigator.clipboard.writeText(cur.fileExportResult.bundleJson);
      cur.copyHint = t("已复制密文备份内容");
    } catch {
      cur.copyHint = t("复制失败，请点击保存 .maam 文件");
    }
    render();
  });

  document.querySelector("#sync-file-import-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "sync" || cur.fileImportBusy) return;
    cur.fileImportBusy = true;
    cur.error = undefined;
    cur.importSummary = null;
    render();
    try {
      const res = await invoke<ImportSyncBundleResponse>("import_sync_bundle", {
        bundleJson: cur.fileImportJsonDraft,
        passphrase: cur.fileImportPassDraft,
        includeProxy: cur.includeProxy,
      });
      snapshot = res.snapshot;
      syncViewModeFromSnapshot(snapshot);
      if (modal === cur) {
        cur.importSummary = res.summary;
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.fileImportBusy = false;
        render();
      }
    }
  });

  const defaultProxyPoolSourceTab = (pool?: ProxyPool): "sub" | "manual" => {
    if (isMobilePlatform(state.platform)) return "manual";
    if (!pool) return "sub";
    const hasSub =
      (pool.subscriptionNodes?.length ?? 0) > 0 || Boolean(pool.subscriptionUrl?.trim());
    if (hasSub || pool.proxies.length === 0) return "sub";
    return "manual";
  };

  const openProxyPoolModal = async () => {
    const pools = state.proxyPools ?? [];
    const firstPool: ProxyPool | undefined = pools[0];
    const selectedAccounts = firstPool
      ? state.accounts
          .filter((a) => a.proxyPoolId === firstPool.id)
          .map((a) => ({ providerId: a.providerId, uuid: a.uuid }))
      : [];
    const relayCfg = state.settings.relayProxy;
    await setModal({
      kind: "proxy-pool",
      poolId: firstPool ? firstPool.id : null,
      nameDraft: firstPool ? firstPool.name : t("默认代理池"),
      proxiesDraft: firstPool ? firstPool.proxies.join("\n") : "",
      timezoneDraft: firstPool?.timezone ?? "",
      bypassTunDraft: firstPool?.bypassTun ?? true,
      selectedAccounts,
      sourceTab: defaultProxyPoolSourceTab(firstPool),
      subUrlDraft: firstPool?.subscriptionUrl ?? "",
      subFilterDraft: firstPool?.nodeFilter ?? "",
      subNodes: (firstPool?.subscriptionNodes ?? []).map((n) => ({ ...n })),
      relayEnabledDraft: Boolean(relayCfg?.enabled),
      relayPoolIdDraft: relayCfg?.poolId ?? "",
      relayNodeIdDraft: relayCfg?.nodeId ?? "",
      relayManualUrlDraft: relayCfg?.manualUrl ?? "",
      relayBypassTunDraft: relayCfg?.bypassTun ?? true,
    });
  };

  document.querySelector("#proxy-pool-btn")?.addEventListener("click", openProxyPoolModal);
  document.querySelector("#settings-open-proxy-pool-btn")?.addEventListener("click", openProxyPoolModal);

  if (modal.kind === "proxy-pool") {
    document.querySelector<HTMLInputElement>("#relay-enabled-checkbox")?.addEventListener("change", (ev) => {
      if (modal.kind !== "proxy-pool" || modal.relaySaving) return;
      modal.relayEnabledDraft = (ev.currentTarget as HTMLInputElement).checked;
      modal.relayError = undefined;
      modal.relaySavedMsg = undefined;
      render();
    });
    document.querySelector<HTMLSelectElement>("#relay-pool-select")?.addEventListener("change", (ev) => {
      if (modal.kind !== "proxy-pool" || modal.relaySaving) return;
      modal.relayPoolIdDraft = (ev.currentTarget as HTMLSelectElement).value;
      modal.relayNodeIdDraft = "";
      modal.relayError = undefined;
      modal.relaySavedMsg = undefined;
      render();
    });
    document.querySelector<HTMLSelectElement>("#relay-node-select")?.addEventListener("change", (ev) => {
      if (modal.kind !== "proxy-pool" || modal.relaySaving) return;
      modal.relayNodeIdDraft = (ev.currentTarget as HTMLSelectElement).value;
      modal.relayError = undefined;
      modal.relaySavedMsg = undefined;
    });
    document.querySelector<HTMLInputElement>("#relay-manual-url-input")?.addEventListener("input", (ev) => {
      if (modal.kind !== "proxy-pool" || modal.relaySaving) return;
      modal.relayManualUrlDraft = (ev.currentTarget as HTMLInputElement).value;
      modal.relayError = undefined;
      modal.relaySavedMsg = undefined;
    });
    document.querySelector<HTMLInputElement>("#relay-bypass-tun-checkbox")?.addEventListener("change", (ev) => {
      if (modal.kind !== "proxy-pool" || modal.relaySaving) return;
      modal.relayBypassTunDraft = (ev.currentTarget as HTMLInputElement).checked;
      modal.relayError = undefined;
      modal.relaySavedMsg = undefined;
    });
    document.querySelector("#relay-save-btn")?.addEventListener("click", async () => {
      const cur = modal;
      if (cur.kind !== "proxy-pool" || cur.relaySaving) return;
      cur.relaySaving = true;
      cur.relayError = undefined;
      cur.relaySavedMsg = undefined;
      render();
      try {
        const nextState = await invoke<ManagerSnapshot>("update_relay_proxy_settings", {
          enabled: cur.relayEnabledDraft,
          poolId: cur.relayPoolIdDraft.trim() || null,
          nodeId: cur.relayPoolIdDraft.trim() ? (cur.relayNodeIdDraft.trim() || null) : null,
          manualUrl: cur.relayPoolIdDraft.trim() ? null : (cur.relayManualUrlDraft.trim() || null),
          bypassTun: cur.relayBypassTunDraft,
        });
        snapshot = nextState;
        if (modal === cur) {
          cur.relaySavedMsg = t("全局前置线路已保存");
        }
      } catch (err) {
        if (modal === cur) {
          cur.relayError = String(err);
        }
      } finally {
        cur.relaySaving = false;
        if (modal === cur) {
          render();
        }
      }
    });

    document.querySelectorAll<HTMLButtonElement>("[data-select-pool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (modal.kind !== "proxy-pool" || modal.saving || modal.subFetching) return;
        const pid = btn.dataset.selectPool;
        const found = (state.proxyPools ?? []).find((p) => p.id === pid);
        if (!found) return;
        modal = {
          kind: "proxy-pool",
          poolId: found.id,
          nameDraft: found.name,
          proxiesDraft: found.proxies.join("\n"),
          timezoneDraft: found.timezone ?? "",
          bypassTunDraft: found.bypassTun ?? true,
          selectedAccounts: state.accounts
            .filter((a) => a.proxyPoolId === found.id)
            .map((a) => ({ providerId: a.providerId, uuid: a.uuid })),
          sourceTab: defaultProxyPoolSourceTab(found),
          subUrlDraft: found.subscriptionUrl ?? "",
          subFilterDraft: found.nodeFilter ?? "",
          subNodes: (found.subscriptionNodes ?? []).map((n) => ({ ...n })),
          relayEnabledDraft: modal.relayEnabledDraft,
          relayPoolIdDraft: modal.relayPoolIdDraft,
          relayNodeIdDraft: modal.relayNodeIdDraft,
          relayManualUrlDraft: modal.relayManualUrlDraft,
          relayBypassTunDraft: modal.relayBypassTunDraft,
          relaySavedMsg: modal.relaySavedMsg,
        };
        render();
      });
    });

    document.querySelector("#pool-new-tab-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool" || modal.saving || modal.subFetching) return;
      modal = {
        kind: "proxy-pool",
        poolId: null,
        nameDraft: t("代理池 {0}", (state.proxyPools ?? []).length + 1),
        proxiesDraft: "",
        timezoneDraft: "",
        bypassTunDraft: true,
        selectedAccounts: [],
        sourceTab: defaultProxyPoolSourceTab(),
        subUrlDraft: "",
        subFilterDraft: "",
        subNodes: [],
        relayEnabledDraft: modal.relayEnabledDraft,
        relayPoolIdDraft: modal.relayPoolIdDraft,
        relayNodeIdDraft: modal.relayNodeIdDraft,
        relayManualUrlDraft: modal.relayManualUrlDraft,
        relayBypassTunDraft: modal.relayBypassTunDraft,
        relaySavedMsg: modal.relaySavedMsg,
      };
      render();
    });

    document.querySelectorAll<HTMLButtonElement>("[data-pool-source-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (modal.kind !== "proxy-pool" || modal.saving || modal.testing || modal.subFetching) {
          return;
        }
        const tab = btn.dataset.poolSourceTab === "manual" ? "manual" : "sub";
        if (modal.sourceTab === tab) return;
        modal.sourceTab = tab;
        modal.error = undefined;
        render();
      });
    });

    document.querySelector<HTMLInputElement>("#pool-sub-url-input")?.addEventListener("input", (ev) => {
      if (modal.kind === "proxy-pool") {
        modal.subUrlDraft = (ev.currentTarget as HTMLInputElement).value;
        modal.subError = undefined;
        modal.error = undefined;
      }
    });
    document.querySelector<HTMLInputElement>("#pool-sub-filter-input")?.addEventListener("input", (ev) => {
      if (modal.kind !== "proxy-pool") return;
      modal.subFilterDraft = (ev.currentTarget as HTMLInputElement).value;
      render();
    });
    document.querySelector("#pool-sub-fetch-btn")?.addEventListener("click", async () => {
      const cur = modal;
      if (cur.kind !== "proxy-pool" || cur.subFetching || cur.saving || cur.testing) return;
      const source = cur.subUrlDraft.trim();
      if (!source) {
        cur.subError = t("请先输入订阅链接或分享节点内容");
        render();
        return;
      }
      cur.subFetching = true;
      cur.subError = undefined;
      cur.error = undefined;
      render();
      try {
        const fetched = await invoke<SubscriptionNode[]>("fetch_subscription_nodes", { source });
        const terms = cur.subFilterDraft
          .split(/[|,，\s]+/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const mapped = fetched.map((n, idx) => ({
          ...n,
          enabled:
            terms.length > 0
              ? terms.some((t) => n.name.toLowerCase().includes(t))
              : idx < 40,
        }));
        if (modal === cur) {
          cur.subNodes = mapped;
          cur.subTestMap = undefined;
        }
      } catch (err) {
        if (modal === cur) cur.subError = String(err);
      } finally {
        if (modal === cur) {
          cur.subFetching = false;
          render();
        }
      }
    });
    document.querySelector("#pool-sub-select-matched-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      const terms = modal.subFilterDraft
        .split(/[|,，\s]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      modal.subNodes = modal.subNodes.map((n) => ({
        ...n,
        enabled:
          terms.length === 0 || terms.some((t) => n.name.toLowerCase().includes(t)),
      }));
      render();
    });
    document.querySelector("#pool-sub-select-all-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      modal.subNodes = modal.subNodes.map((n) => ({ ...n, enabled: true }));
      render();
    });
    document.querySelector("#pool-sub-clear-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      modal.subNodes = modal.subNodes.map((n) => ({ ...n, enabled: false }));
      render();
    });
    document.querySelector("#pool-sub-keep-ok-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      const map = modal.subTestMap ?? {};
      modal.subNodes = modal.subNodes.map((n) => ({
        ...n,
        enabled: Boolean(map[n.id]?.ok),
      }));
      render();
    });
    document.querySelector("#pool-sub-sort-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      const map = modal.subTestMap ?? {};
      const rank = (n: SubscriptionNode) => {
        const r = map[n.id];
        if (!r) return Number.MAX_SAFE_INTEGER;
        if (!r.ok) return Number.MAX_SAFE_INTEGER - 1;
        return r.latencyMs;
      };
      modal.subNodes = [...modal.subNodes].sort((a, b) => rank(a) - rank(b));
      render();
    });
    document.querySelectorAll<HTMLInputElement>("[data-sub-node-id]").forEach((cb) => {
      cb.addEventListener("change", () => {
        if (modal.kind !== "proxy-pool") return;
        const nid = cb.dataset.subNodeId;
        const node = modal.subNodes.find((n) => n.id === nid);
        if (node) {
          node.enabled = cb.checked;
        }
        render();
      });
    });

    document.querySelector<HTMLInputElement>("#pool-name-input")?.addEventListener("input", (e) => {
      if (modal.kind === "proxy-pool") {
        modal.nameDraft = (e.currentTarget as HTMLInputElement).value;
      }
    });
    document.querySelector<HTMLTextAreaElement>("#pool-proxies-input")?.addEventListener("input", (e) => {
      if (modal.kind === "proxy-pool") {
        modal.proxiesDraft = (e.currentTarget as HTMLTextAreaElement).value;
        modal.testResults = undefined;
        const cntEl = document.querySelector("#pool-manual-count");
        if (cntEl) {
          const cnt = modal.proxiesDraft
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter((s) => s && !s.startsWith("#")).length;
          cntEl.textContent = `(${cnt})`;
        }
      }
    });
    document.querySelector<HTMLInputElement>("#pool-timezone-input")?.addEventListener("input", (e) => {
      if (modal.kind === "proxy-pool") {
        modal.timezoneDraft = (e.currentTarget as HTMLInputElement).value;
      }
    });
    document
      .querySelector<HTMLInputElement>("#pool-bypass-tun-checkbox")
      ?.addEventListener("change", (e) => {
        if (modal.kind === "proxy-pool") {
          modal.bypassTunDraft = (e.currentTarget as HTMLInputElement).checked;
        }
      });
    document.querySelectorAll<HTMLButtonElement>("[data-pool-timezone-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (modal.kind !== "proxy-pool") return;
        modal.timezoneDraft = btn.dataset.poolTimezonePreset ?? "";
        render();
      });
    });

    document.querySelector("#pool-select-all-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      modal.selectedAccounts = state.accounts.map((a) => ({
        providerId: a.providerId,
        uuid: a.uuid,
      }));
      render();
    });
    document.querySelector("#pool-select-unassigned-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      modal.selectedAccounts = state.accounts
        .filter((a) => !a.proxyPoolId && !a.proxyUrl)
        .map((a) => ({ providerId: a.providerId, uuid: a.uuid }));
      render();
    });
    document.querySelector("#pool-clear-select-btn")?.addEventListener("click", () => {
      if (modal.kind !== "proxy-pool") return;
      modal.selectedAccounts = [];
      render();
    });

    document.querySelectorAll<HTMLInputElement>("[data-pool-account-uuid]").forEach((cb) => {
      cb.addEventListener("change", () => {
        if (modal.kind !== "proxy-pool") return;
        const uuid = cb.dataset.poolAccountUuid ?? "";
        const pid = (cb.dataset.poolAccountProvider as ProviderId) || provider.id;
        const key: AccountKey = { providerId: pid, uuid };
        if (cb.checked) {
          if (!modal.selectedAccounts.some((k) => k.providerId === key.providerId && k.uuid === key.uuid)) {
            modal.selectedAccounts = [...modal.selectedAccounts, key];
          }
        } else {
          modal.selectedAccounts = modal.selectedAccounts.filter(
            (k) => !(k.providerId === key.providerId && k.uuid === key.uuid)
          );
        }
        render();
      });
    });

    document.querySelector("#pool-test-btn")?.addEventListener("click", async () => {
      const cur = modal;
      if (cur.kind !== "proxy-pool" || cur.testing || cur.subFetching) return;
      const targetTab: "sub" | "manual" = isMobilePlatform(state.platform) ? "manual" : cur.sourceTab;
      if (targetTab === "sub") {
        if (!cur.subNodes.some((n) => n.enabled)) {
          cur.subError = t("请先勾选至少 1 个订阅节点");
          render();
          return;
        }
      } else {
        const lines = cur.proxiesDraft
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter((s) => s && !s.startsWith("#"));
        if (lines.length === 0) {
          cur.error = t("请先输入至少一条代理地址");
          render();
          return;
        }
      }
      const targetProviderId = resolveProxyPoolTestProviderId(
        cur.selectedAccounts,
        provider.id,
        targetTab === "sub",
        state.providers
      );
      cur.testing = true;
      cur.error = undefined;
      if (targetTab === "sub") {
        cur.subError = undefined;
      }
      render();
      try {
        if (targetTab === "sub") {
          const res = await invoke<ProxyPoolNodeTestResult[]>("test_proxy_pool", {
            providerId: targetProviderId,
            rawProxies: [],
            subscriptionNodes: cur.subNodes,
            bypassTun: cur.bypassTunDraft,
          });
          if (modal === cur) {
            const nextMap: Record<string, ProxyPoolSubLatency> = {};
            for (const r of res) {
              if (r.nodeId) {
                nextMap[r.nodeId] = {
                  ok: r.ok,
                  latencyMs: r.latencyMs,
                  message: r.message,
                };
              }
            }
            cur.subTestMap = nextMap;
          }
        } else {
          const lines = cur.proxiesDraft.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
          const res = await invoke<ProxyPoolNodeTestResult[]>("test_proxy_pool", {
            providerId: targetProviderId,
            rawProxies: lines,
            subscriptionNodes: null,
            bypassTun: cur.bypassTunDraft,
          });
          if (modal === cur) {
            cur.testResults = res;
          }
        }
      } catch (err) {
        if (modal === cur) {
          if (targetTab === "sub") {
            cur.subError = String(err);
          } else {
            cur.error = String(err);
          }
        }
      } finally {
        if (modal === cur) {
          cur.testing = false;
          render();
        }
      }
    });

    document.querySelector("#pool-delete-btn")?.addEventListener("click", async () => {
      if (modal.kind !== "proxy-pool" || !modal.poolId || modal.saving) return;
      modal.saving = true;
      render();
      const ok = await callCommand("delete_proxy_pool", { poolId: modal.poolId });
      if (ok) {
        await setModal({ kind: "none" });
      } else if (modal.kind === "proxy-pool") {
        modal.saving = false;
        render();
      }
    });
  }

  const handleSmartSwitchProvider = async (targetPid: ProviderId) => {
    if (modal.kind !== "none" || state.conflicts.length > 0) return;
    const candidates = state.accounts.filter((a) => a.providerId === targetPid);
    if (candidates.length === 0) return;
    const ranked = [...candidates]
      .filter((a) => scoreAccountAvailability(a, findAccountPageError(state, a)).available)
      .sort((a, b) => compareAccountAvailability(a, b, state));
    const best = ranked[0];
    if (!best) {
      if (snapshot) {
        snapshot = { ...snapshot, notice: t("暂无可用在线账号，请先登录或等待同步") };
        rerenderPreservingScroll();
      }
      return;
    }
    if (isSameKey(state.activeAccount, best)) {
      if (snapshot) {
        snapshot = {
          ...snapshot,
          notice: t("当前账号已是可用余量最多的账号"),
        };
        rerenderPreservingScroll();
      }
      return;
    }
    const alreadyWarm = state.warmAccounts.some(
      (k) => k.providerId === best.providerId && k.uuid === best.uuid
    );
    await callCommand(
      "switch_account",
      { providerId: best.providerId, uuid: best.uuid },
      alreadyWarm ? null : { providerId: best.providerId, uuid: best.uuid }
    );
  };

  document.querySelector("#smart-switch-btn")?.addEventListener("click", async () => {
    await handleSmartSwitchProvider(provider.id);
  });

  document.querySelectorAll<HTMLElement>("[data-smart-switch-provider]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const targetPid = (btn.dataset.smartSwitchProvider as ProviderId) || provider.id;
      await handleSmartSwitchProvider(targetPid);
    });
  });

  document.querySelector("#sort-quota-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none" || state.conflicts.length > 0) return;
    const candidates = state.accounts.filter((a) => a.providerId === provider.id);
    if (candidates.length <= 1) return;
    const sorted = [...candidates].sort((a, b) => compareAccountAvailability(a, b, state));
    const orderedUuids = sorted.map((a) => a.uuid);
    const changed = orderedUuids.some((u, idx) => u !== candidates[idx].uuid);
    if (!changed) {
      if (snapshot) {
        snapshot = {
          ...snapshot,
          notice: t("当前已是按可用余量降序排列"),
        };
        rerenderPreservingScroll();
      }
      return;
    }
    await callCommand("reorder_accounts", {
      providerId: provider.id,
      orderedUuids,
    });
  });

  const openOfficial = async () => {
    await callCommand("open_official_site", { providerId: provider.id });
  };
  document.querySelector("#open-site-btn")?.addEventListener("click", openOfficial);
  document.querySelector("#stage-open-site-btn")?.addEventListener("click", openOfficial);

  document.querySelector("#sync-all-btn")?.addEventListener("click", async () => {
    const btn = document.querySelector("#sync-all-btn");
    btn?.classList.add("spinning");
    try {
      await callCommand("trigger_quota_sync");
    } finally {
      setTimeout(() => btn?.classList.remove("spinning"), 650);
    }
  });

  const openAddModal = async () => {
    await setModal({ kind: "add", providerId: provider.id, draft: "", proxyDraft: "", proxyViaRelayDraft: false, proxyPoolIdDraft: "", proxyPoolNodeIdDraft: "", timezoneDraft: "", cookieDraft: "" });
  };
  document.querySelector("#add-account-btn")?.addEventListener("click", openAddModal);
  document.querySelector("#stage-add-btn")?.addEventListener("click", openAddModal);

  const cueAuthModal = modal.kind === "cue-auth" ? modal : null;
  const activeDirectTarget = (() => {
    if (cueAuthModal) {
      const pid = cueAuthModal.providerId ?? "cue";
      if (pid === "api" || pid === "cli") {
        const ext = (state.externalAgents ?? []).find((e) => e.id === cueAuthModal.uuid);
        return ext
          ? {
              providerId: pid as ProviderId,
              uuid: ext.id,
              displayName: ext.name,
              isExternal: true,
              externalAgent: ext,
            }
          : null;
      }
      const acc = state.accounts.find((a) => a.providerId === pid && a.uuid === cueAuthModal.uuid);
      return acc
        ? {
            providerId: acc.providerId,
            uuid: acc.uuid,
            displayName: acc.alias,
            isExternal: false,
            account: acc,
          }
        : null;
    }
    if (!state.activeAccount) return null;
    if (state.activeAccount.providerId === "api" || state.activeAccount.providerId === "cli") {
      const ext = (state.externalAgents ?? []).find((e) => e.id === state.activeAccount?.uuid);
      return ext
        ? {
            providerId: state.activeAccount.providerId,
            uuid: ext.id,
            displayName: ext.name,
            isExternal: true,
            externalAgent: ext,
          }
        : null;
    }
    const candidate = state.accounts.find(
      (a) =>
        a.providerId === state.activeAccount?.providerId &&
        a.uuid === state.activeAccount?.uuid
    );
    if (!candidate) return null;
    if (candidate.providerId === "cue" || candidate.providerId === "xiaodou" || usesNativeDirectStage(candidate)) {
      return {
        providerId: candidate.providerId,
        uuid: candidate.uuid,
        displayName: candidate.alias,
        isExternal: false,
        account: candidate,
      };
    }
    return null;
  })();

  if (activeDirectTarget) {
    const activeCueUuid = activeDirectTarget.uuid;
    const activeDirectPid = activeDirectTarget.providerId;
    const activeDraftKey = `${activeDirectPid}:${activeCueUuid}`;
    const runCueStageAction = async (fn: () => Promise<void>) => {
      if (cueStageBusy) return;
      cueStageBusy = true;
      cueStageError = "";
      rerenderPreservingScroll();
      try {
        await fn();
      } catch (err) {
        cueStageError = String(err);
      } finally {
        cueStageBusy = false;
        rerenderPreservingScroll();
      }
    };

    document.querySelector("#direct-search-toggle-btn")?.addEventListener("click", () => {
      directSearchOpen = !directSearchOpen;
      if (!directSearchOpen) {
        directSearchQuery = "";
      }
      rerenderPreservingScroll();
      if (directSearchOpen) {
        document.querySelector<HTMLInputElement>("#direct-search-input")?.focus();
      }
    });
    document.querySelector<HTMLInputElement>("#direct-search-input")?.addEventListener("input", (ev) => {
      directSearchQuery = (ev.currentTarget as HTMLInputElement).value;
      rerenderPreservingScroll();
    });
    document.querySelector("#direct-search-clear-btn")?.addEventListener("click", () => {
      directSearchOpen = false;
      directSearchQuery = "";
      rerenderPreservingScroll();
    });
    document.querySelector("#direct-export-md-btn")?.addEventListener("click", () => {
      const chat = (state.cueDirectChats ?? []).find(
        (c) => (c.providerId ?? "cue") === activeDirectPid && c.accountUuid === activeCueUuid
      );
      if (!chat || chat.messages.length === 0) return;
      void exportConversationMarkdown(
        t("{0}-对话记录.md", activeDirectTarget.displayName),
        t("{0} 单聊记录", activeDirectTarget.displayName),
        chat.messages,
        (err) => {
          cueStageError = err;
          rerenderPreservingScroll();
        }
      );
    });
    document.querySelectorAll<HTMLButtonElement>("[data-copy-direct-msg-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.copyDirectMsgId;
        const chat = (state.cueDirectChats ?? []).find(
          (c) => (c.providerId ?? "cue") === activeDirectPid && c.accountUuid === activeCueUuid
        );
        const msg = chat?.messages.find((m) => m.id === mid);
        if (msg?.content) {
          void copyTextWithFlash(msg.content, btn);
        }
      });
    });
    document.querySelector("#ext-direct-edit-btn")?.addEventListener("click", async () => {
      if (activeDirectTarget.externalAgent) {
        await openExternalAgentsModal(activeDirectTarget.externalAgent);
      }
    });

    const readFileBase64 = (file: File): Promise<{ dataUrl: string; base64: string }> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === "string" ? reader.result : "";
          const comma = dataUrl.indexOf(",");
          resolve({
            dataUrl,
            base64: comma >= 0 ? dataUrl.slice(comma + 1) : "",
          });
        };
        reader.onerror = () => reject(reader.error ?? new Error("read_failed"));
        reader.readAsDataURL(file);
      });

    const appendDirectFiles = async (files: FileList | File[] | null) => {
      if (!files || files.length === 0) return;
      const canBinary = activeDirectPid === "hark" || activeDirectPid === "muse";
      const maxSize = canBinary ? 8 * 1024 * 1024 : 60 * 1024;
      const current = directAttachedFiles[activeDraftKey] ?? [];
      for (const file of Array.from(files)) {
        if (current.length >= 5) {
          cueStageError = t("单次最多附加 5 个文件");
          break;
        }
        if (file.size > maxSize) {
          cueStageError = t("文件「{0}」超过 {1} 限制", file.name, canBinary ? "8MB" : "60KB");
          continue;
        }
        const mime = (file.type || "application/octet-stream").trim();
        const isImg = mime.startsWith("image/");
        try {
          if (isImg && canBinary) {
            const { dataUrl, base64 } = await readFileBase64(file);
            current.push({
              name: file.name || `image-${Date.now()}.png`,
              mimeType: mime,
              size: file.size,
              isBinary: true,
              dataBase64: base64,
              previewDataUrl: file.size <= 4 * 1024 * 1024 ? dataUrl : undefined,
            });
            continue;
          }
          if (file.size <= 60 * 1024 && !isImg) {
            const text = await file.text();
            if (!text.includes("\u0000")) {
              current.push({
                name: file.name,
                mimeType: mime,
                size: file.size,
                isBinary: false,
                textContent: text,
              });
              continue;
            }
          }
          if (!canBinary) {
            cueStageError = t("「{0}」为二进制文件，当前仅支持代码/文本附件", file.name);
            continue;
          }
          const { base64 } = await readFileBase64(file);
          current.push({
            name: file.name || `file-${Date.now()}.bin`,
            mimeType: mime,
            size: file.size,
            isBinary: true,
            dataBase64: base64,
          });
        } catch {
          cueStageError = t("读取文件「{0}」失败", file.name);
        }
      }
      directAttachedFiles[activeDraftKey] = current;
      rerenderPreservingScroll();
    };
    document.querySelector("#direct-attach-btn")?.addEventListener("click", () => {
      document.querySelector<HTMLInputElement>("#direct-file-input")?.click();
    });
    document.querySelector<HTMLInputElement>("#direct-file-input")?.addEventListener("change", (ev) => {
      const input = ev.currentTarget as HTMLInputElement;
      void appendDirectFiles(input.files);
      input.value = "";
    });
    document.querySelectorAll<HTMLButtonElement>("[data-remove-attach-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.removeAttachIdx ?? "-1");
        const arr = directAttachedFiles[activeDraftKey] ?? [];
        if (idx >= 0 && idx < arr.length) {
          arr.splice(idx, 1);
          directAttachedFiles[activeDraftKey] = arr;
          rerenderPreservingScroll();
        }
      });
    });

    document.querySelectorAll("#cue-browser-login-btn").forEach((el) => el.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("start_cue_browser_login", {
          uuid: activeCueUuid,
        });
      });
    }));

    document.querySelector("#cue-open-ext-btn")?.addEventListener("click", async () => {
      try {
        await invoke<void>("open_external_url", {
          url: "https://cue.im/login",
        });
      } catch (err) {
        cueStageError = String(err);
        rerenderPreservingScroll();
      }
    });

    const cueTokenInput = document.querySelector<HTMLTextAreaElement>("#cue-token-input");
    cueTokenInput?.addEventListener("input", () => {
      cueTokenDraft = cueTokenInput.value;
      cueStageError = "";
    });

    document.querySelector("#cue-import-token-btn")?.addEventListener("click", () => {
      const raw = cueTokenDraft.trim();
      if (!raw) {
        cueStageError = t("请先粘贴 Cue Token、回调链接或 Cookie");
        rerenderPreservingScroll();
        return;
      }
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("import_cue_token_or_cookies", {
          uuid: activeCueUuid,
          rawInput: raw,
        });
        cueTokenDraft = "";
        cueShowTokenPaste = false;
      });
    });

    document.querySelectorAll("#cue-toggle-paste-btn").forEach((el) => el.addEventListener("click", () => {
      cueShowTokenPaste = !cueShowTokenPaste;
      cueStageError = "";
      rerenderPreservingScroll();
    }));

    document.querySelector("#cue-refresh-status-btn")?.addEventListener("click", () => {
      void runCueStageAction(async () => {
        if (activeDirectPid === "cue") {
          snapshot = await invoke<ManagerSnapshot>("refresh_cue_account_status", {
            uuid: activeCueUuid,
          });
        } else {
          snapshot = await invoke<ManagerSnapshot>("reload_account", {
            providerId: activeDirectPid,
            uuid: activeCueUuid,
          });
        }
      });
    });

    const switchBackToWebView = async () => {
      if (modal.kind === "cue-auth") {
        await setModal({ kind: "none" });
      }
      await runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("set_account_lightweight_chat", {
          providerId: activeDirectPid,
          uuid: activeCueUuid,
          enabled: false,
        });
      });
    };

    document.querySelector("#direct-switch-webview-btn")?.addEventListener("click", () => {
      void switchBackToWebView();
    });
    document.querySelectorAll<HTMLButtonElement>(".direct-switch-webview-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        void switchBackToWebView();
      });
    });

    const cancelDirectMsg = (msgId: string) => {
      if (!msgId) return;
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("cancel_direct_message", {
          providerId: activeDirectPid,
          uuid: activeCueUuid,
          msgId,
        });
      });
    };
    document.querySelector("#cue-direct-stop-btn")?.addEventListener("click", (ev) => {
      const msgId = (ev.currentTarget as HTMLButtonElement).dataset.stopMsgId ?? "";
      cancelDirectMsg(msgId);
    });
    document.querySelectorAll<HTMLButtonElement>("[data-direct-cancel-msg-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cancelDirectMsg(btn.dataset.directCancelMsgId ?? "");
      });
    });
    document.querySelectorAll<HTMLButtonElement>("[data-direct-retry-msg-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const msgId = btn.dataset.directRetryMsgId ?? "";
        if (!msgId) return;
        void runCueStageAction(async () => {
          snapshot = await invoke<ManagerSnapshot>("retry_direct_message", {
            providerId: activeDirectPid,
            uuid: activeCueUuid,
            msgId,
          });
        });
      });
    });
    document.querySelectorAll<HTMLButtonElement>("[data-approve-msg-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const msgId = btn.dataset.approveMsgId ?? "";
        const decision = btn.dataset.approveDecision ?? "";
        if (!msgId || !decision) return;
        void runCueStageAction(async () => {
          snapshot = await invoke<ManagerSnapshot>("resolve_direct_approval", {
            providerId: activeDirectPid,
            uuid: activeCueUuid,
            msgId,
            decision,
          });
        });
      });
    });

    document.querySelector("#cue-goto-group-btn")?.addEventListener("click", async () => {
      if (modal.kind === "cue-auth") {
        await setModal({ kind: "none" });
      }
      if (isMobilePlatform(state.platform)) {
        mobileTab = "messages";
        mobileGroupListOpen = true;
      }
      viewMode = "groups";
      rerenderPreservingScroll();
    });

    document.querySelector("#cue-cancel-waiting-btn")?.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("cancel_cue_browser_waiting", {
          uuid: activeCueUuid,
        });
      });
    });

    document.querySelector("#cue-toggle-paste-btn-close")?.addEventListener("click", () => {
      cueShowTokenPaste = false;
      cueStageError = "";
      rerenderPreservingScroll();
    });

    document.querySelectorAll("#cue-logout-btn").forEach((el) => el.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("logout_cue_account", {
          uuid: activeCueUuid,
        });
      });
    }));

    document.querySelector("#cue-sync-agents-btn")?.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("sync_cue_agents", {
          uuid: activeCueUuid,
        });
      });
    });

    document.querySelector("#cue-toggle-role-form-btn")?.addEventListener("click", () => {
      cueRoleComposerOpen = !cueRoleComposerOpen;
      cueStageError = "";
      rerenderPreservingScroll();
    });

    document.querySelector("#cue-role-cancel-btn")?.addEventListener("click", () => {
      cueRoleComposerOpen = false;
      cueRoleNameDraft = "";
      cueRoleSessionDraft = "";
      cueRolePromptDraft = "";
      rerenderPreservingScroll();
    });

    document.querySelector<HTMLInputElement>("#cue-role-name-input")?.addEventListener("input", (ev) => {
      cueRoleNameDraft = (ev.currentTarget as HTMLInputElement).value;
    });
    document.querySelector<HTMLSelectElement>("#cue-role-session-select")?.addEventListener("change", (ev) => {
      cueRoleSessionDraft = (ev.currentTarget as HTMLSelectElement).value;
    });
    document.querySelector<HTMLTextAreaElement>("#cue-role-prompt-input")?.addEventListener("input", (ev) => {
      cueRolePromptDraft = (ev.currentTarget as HTMLTextAreaElement).value;
    });

    document.querySelector("#cue-role-save-btn")?.addEventListener("click", () => {
      const roleName = cueRoleNameDraft.trim();
      if (!roleName) {
        cueStageError = t("角色名称不能为空");
        rerenderPreservingScroll();
        return;
      }
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("save_cue_custom_role", {
          uuid: activeCueUuid,
          roleId: null,
          name: roleName,
          sessionUid: cueRoleSessionDraft.trim() || null,
          rolePrompt: cueRolePromptDraft.trim() || null,
        });
        cueRoleComposerOpen = false;
        cueRoleNameDraft = "";
        cueRoleSessionDraft = "";
        cueRolePromptDraft = "";
      });
    });

    document.querySelectorAll<HTMLButtonElement>("[data-select-cue-agent]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const agentUid = btn.dataset.selectCueAgent;
        if (!agentUid) return;
        void runCueStageAction(async () => {
          snapshot = await invoke<ManagerSnapshot>("select_cue_agent", {
            uuid: activeCueUuid,
            agentUid,
          });
        });
      });
    });

    document.querySelectorAll<HTMLButtonElement>("[data-delete-cue-role]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const roleId = btn.dataset.deleteCueRole;
        if (!roleId) return;
        void runCueStageAction(async () => {
          snapshot = await invoke<ManagerSnapshot>("delete_cue_custom_role", {
            uuid: activeCueUuid,
            roleId,
          });
        });
      });
    });

    document.querySelectorAll("#xiaodou-logout-btn").forEach((el) => el.addEventListener("click", () => {
      void runCueStageAction(async () => {
        clearXiaodouAuthDrafts();
        snapshot = await invoke<ManagerSnapshot>("logout_xiaodou_account", {
          uuid: activeCueUuid,
        });
      });
    }));

    document.querySelectorAll<HTMLButtonElement>("[data-xiaodou-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.xiaodouTab as "sms" | "qr" | "cookie" | undefined;
        if (!tab || xiaodouLoginTab === tab) return;
        xiaodouLoginTab = tab;
        cueStageError = "";
        rerenderPreservingScroll();
      });
    });

    document.querySelector("#xiaodou-sso-login-btn")?.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("open_xiaodou_sso_login", {
          uuid: activeCueUuid,
        });
        xiaodouSmsHint = t("已打开小豆官方认证窗口，完成手机号验证码登录后将自动同步");
      });
    });

    document.querySelector("#xiaodou-check-login-btn")?.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("check_xiaodou_login_status", {
          uuid: activeCueUuid,
        });
        const synced = snapshot.accounts.find(
          (a) => a.providerId === "xiaodou" && a.uuid === activeCueUuid
        );
        if (synced?.authState === "authenticated") {
          clearXiaodouAuthDrafts();
        }
      });
    });

    document.querySelector("#xiaodou-qr-refresh-btn")?.addEventListener("click", () => {
      void loadXiaodouQrCode(activeCueUuid);
    });

    const xdCookieInput = document.querySelector<HTMLTextAreaElement>("#xiaodou-cookie-input");
    xdCookieInput?.addEventListener("input", () => {
      xiaodouCookieDraft = xdCookieInput.value;
      cueStageError = "";
    });

    document.querySelector("#xiaodou-import-cookie-btn")?.addEventListener("click", () => {
      const raw = xiaodouCookieDraft.trim();
      if (!raw) {
        cueStageError = t("请先粘贴包含 sessionid / sid_tt 的 Cookie");
        rerenderPreservingScroll();
        return;
      }
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("import_account_cookies", {
          providerId: "xiaodou",
          uuid: activeCueUuid,
          rawCookies: raw,
        });
        clearXiaodouAuthDrafts();
      });
    });

    document.querySelectorAll("#dot-browser-login-btn").forEach((el) => el.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("start_dot_browser_login", {
          uuid: activeCueUuid,
        });
      });
    }));

    document.querySelector("#dot-cancel-waiting-btn")?.addEventListener("click", () => {
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("cancel_dot_browser_login", {
          uuid: activeCueUuid,
        });
      });
    });

    document.querySelector("#dot-copy-oauth-url-btn")?.addEventListener("click", async () => {
      const url = snapshot?.dotOauthAuthorizeUrl;
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
        if (snapshot) {
          snapshot = { ...snapshot, notice: t("已复制 OpenAI 授权链接，可粘贴到无痕窗口登录") };
          rerenderPreservingScroll();
        }
      } catch (err) {
        cueStageError = String(err);
        rerenderPreservingScroll();
      }
    });

    document.querySelectorAll("#dot-toggle-paste-btn").forEach((el) => el.addEventListener("click", () => {
      dotShowManualPaste = !dotShowManualPaste;
      cueStageError = "";
      rerenderPreservingScroll();
    }));

    const dotCallbackInput = document.querySelector<HTMLTextAreaElement>("#dot-callback-input");
    dotCallbackInput?.addEventListener("input", () => {
      dotCallbackDraft = dotCallbackInput.value;
      cueStageError = "";
    });

    document.querySelector("#dot-complete-callback-btn")?.addEventListener("click", () => {
      const raw = dotCallbackDraft.trim();
      if (!raw) {
        cueStageError = t("请先粘贴回调 URL 或 OpenAI Access Token");
        rerenderPreservingScroll();
        return;
      }
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("complete_dot_oauth_callback", {
          uuid: activeCueUuid,
          input: raw,
        });
        dotCallbackDraft = "";
        dotShowManualPaste = false;
      });
    });

    document.querySelectorAll("#dot-logout-btn").forEach((el) => el.addEventListener("click", () => {
      void runCueStageAction(async () => {
        dotCallbackDraft = "";
        dotShowManualPaste = false;
        snapshot = await invoke<ManagerSnapshot>("logout_dot_account", {
          uuid: activeCueUuid,
        });
      });
    }));

    const cueDirectInput = document.querySelector<HTMLTextAreaElement>("#cue-direct-input");
    const submitCueDirect = async () => {
      if (cueDirectSending || document.querySelector("#cue-direct-stop-btn")) return;
      const baseText = (cueDirectDrafts[activeDraftKey] ?? cueDirectInput?.value ?? "").trim();
      const files = directAttachedFiles[activeDraftKey] ?? [];
      if (!baseText && files.length === 0) return;
      const textFiles = files.filter((f) => !f.isBinary && f.textContent != null);
      const binFiles = files.filter((f) => f.isBinary && f.dataBase64);
      const attachBlock = textFiles
        .map((f) => {
          const ext = f.name.includes(".") ? f.name.split(".").pop()?.toLowerCase() ?? "text" : "text";
          return `${t("[附件: {0}]", f.name)}\n\`\`\`${ext}\n${(f.textContent ?? "").trimEnd()}\n\`\`\``;
        })
        .join("\n\n");
      const text = [baseText, attachBlock].filter(Boolean).join("\n\n");
      const uploadAttachments: DirectUploadAttachment[] = binFiles.map((f) => ({
        name: f.name,
        mimeType: f.mimeType,
        dataBase64: f.dataBase64!,
        size: f.size,
      }));
      const directScrollKey = `direct:${activeDirectPid}:${activeCueUuid}`;
      cueDirectSending = true;
      cueStageError = "";
      forceChatScrollBottomKeys.add(directScrollKey);
      rerenderPreservingScroll();
      try {
        snapshot = await invoke<ManagerSnapshot>("send_direct_message", {
          providerId: activeDirectPid,
          uuid: activeCueUuid,
          content: text,
          attachments: uploadAttachments.length > 0 ? uploadAttachments : undefined,
        });
        forceChatScrollBottomKeys.add(directScrollKey);
        cueDirectDrafts[activeDraftKey] = "";
        directAttachedFiles[activeDraftKey] = [];
      } catch (err) {
        cueStageError = String(err);
      } finally {
        cueDirectSending = false;
        rerenderPreservingScroll();
      }
    };

    cueDirectInput?.addEventListener("input", () => {
      cueDirectDrafts[activeDraftKey] = cueDirectInput.value;
    });
    cueDirectInput?.addEventListener("dragover", (e) => {
      e.preventDefault();
    });
    cueDirectInput?.addEventListener("drop", (e) => {
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        void appendDirectFiles(e.dataTransfer.files);
      }
    });
    cueDirectInput?.addEventListener("paste", (e) => {
      const cd = e.clipboardData;
      if (!cd) return;
      const pasted: File[] = [];
      if (cd.files?.length) {
        pasted.push(...Array.from(cd.files));
      } else if (cd.items?.length) {
        for (const item of Array.from(cd.items)) {
          if (item.kind === "file") {
            const f = item.getAsFile();
            if (f) pasted.push(f);
          }
        }
      }
      if (pasted.length > 0 && (activeDirectPid === "hark" || activeDirectPid === "muse")) {
        e.preventDefault();
        void appendDirectFiles(pasted);
      }
    });
    const cueSlashCtrl = bindSlashTemplateMenu(
      cueDirectInput,
      document.querySelector<HTMLElement>("#direct-slash-menu"),
      (nextVal) => {
        cueDirectDrafts[activeDraftKey] = nextVal;
      }
    );
    cueDirectInput?.addEventListener("keydown", (e) => {
      if (cueSlashCtrl.handleKeyDown(e)) {
        return;
      }
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        void submitCueDirect();
      }
    });
    document.querySelector("#cue-direct-send-btn")?.addEventListener("click", () => {
      void submitCueDirect();
    });
    document.querySelector("#direct-topics-toggle-btn")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      directTopicsOpen = !directTopicsOpen;
      rerenderPreservingScroll();
    });
    document.querySelector("#direct-topics-close-btn")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      directTopicsOpen = false;
      rerenderPreservingScroll();
    });
    document.querySelectorAll<HTMLElement>("[data-switch-topic-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const topicId = btn.dataset.switchTopicId;
        if (!topicId) return;
        directTopicsOpen = false;
        void runCueStageAction(async () => {
          snapshot = await invoke<ManagerSnapshot>("switch_direct_chat_topic", {
            providerId: activeDirectPid,
            uuid: activeCueUuid,
            topicId,
          });
        });
      });
    });
    document.querySelectorAll<HTMLElement>("[data-delete-topic-id]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const topicId = btn.dataset.deleteTopicId;
        if (!topicId) return;
        void runCueStageAction(async () => {
          snapshot = await invoke<ManagerSnapshot>("delete_direct_chat_topic", {
            providerId: activeDirectPid,
            uuid: activeCueUuid,
            topicId,
          });
          if (topicId === "__current__") {
            directTopicsOpen = false;
          }
        });
      });
    });
    document.querySelector("#cue-direct-new-topic-btn")?.addEventListener("click", () => {
      directTopicsOpen = false;
      void runCueStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("clear_direct_chat", {
          providerId: activeDirectPid,
          uuid: activeCueUuid,
        });
      });
    });
  }

  ensureXiaodouQrLifecycle(activeDirectTarget);

  const activeHarkUuid =
    provider.id === "hark" && state.activeAccount?.providerId === "hark"
      ? state.activeAccount.uuid
      : null;

  if (activeHarkUuid) {
    const runHarkStageAction = async (fn: () => Promise<void>) => {
      if (harkStageBusy) return;
      harkStageBusy = true;
      harkStageError = "";
      rerenderPreservingScroll();
      try {
        await fn();
      } catch (err) {
        harkStageError = String(err);
      } finally {
        harkStageBusy = false;
        rerenderPreservingScroll();
      }
    };

    document.querySelector("#hark-reopen-browser-btn")?.addEventListener("click", () => {
      void runHarkStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("reopen_hark_browser_login", {
          uuid: activeHarkUuid,
        });
      });
    });

    document.querySelector("#hark-cancel-waiting-btn")?.addEventListener("click", () => {
      void runHarkStageAction(async () => {
        snapshot = await invoke<ManagerSnapshot>("cancel_hark_browser_waiting", {
          uuid: activeHarkUuid,
        });
      });
    });
  }

  document.querySelector("#dismiss-notice-btn")?.addEventListener("click", () => {
    dismissDesktopNoticeNow();
  });

  const topToastEl = document.querySelector("#wx-top-toast");
  if (topToastEl) {
    topToastEl.addEventListener("mouseenter", () => {
      desktopNoticeHovering = true;
      clearDesktopNoticeTimer();
    });
    topToastEl.addEventListener("mouseleave", () => {
      desktopNoticeHovering = false;
      const cur = snapshot?.notice?.trim();
      if (cur) {
        scheduleDesktopNoticeDismiss(cur);
      }
    });
  }

  const toastEl = document.querySelector("#download-toast");
  if (toastEl) {
    toastEl.addEventListener("mouseenter", () => {
      clearDownloadToastTimer();
    });
    toastEl.addEventListener("mouseleave", () => {
      scheduleDownloadToastDismiss();
    });
  }
  document.querySelector<HTMLButtonElement>("#download-reveal-btn")?.addEventListener("click", async (ev) => {
    const rawId = (ev.currentTarget as HTMLButtonElement).dataset.downloadId;
    const downloadId = rawId ? Number(rawId) : NaN;
    if (!Number.isFinite(downloadId)) return;
    try {
      await invoke<void>("reveal_downloaded_file", { downloadId });
    } catch (err) {
      if (snapshot) {
        snapshot = { ...snapshot, notice: String(err) };
        rerenderPreservingScroll();
      }
    }
  });
  document.querySelector("#download-close-btn")?.addEventListener("click", () => {
    clearDownloadToastTimer();
    downloadToast = null;
    rerenderPreservingScroll();
  });
  document.querySelector("#quota-toast-close-btn")?.addEventListener("click", () => {
    if (quotaToastTimer !== undefined) window.clearTimeout(quotaToastTimer);
    quotaToastTimer = undefined;
    quotaToast = null;
    rerenderPreservingScroll();
  });

  document.querySelector("#check-update-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none") return;
    await setModal({ kind: "update" });
    const stale =
      !updateState.result ||
      (!updateState.result.hasUpdate && Date.now() - updateState.lastCheckedAt > 5 * 60 * 1000);
    if (stale && !updateState.checking && !updateState.installing) {
      await runCheckForUpdates(false);
    }
  });

  document.querySelector("#update-recheck-btn")?.addEventListener("click", async () => {
    await runCheckForUpdates(false);
  });

  document.querySelector("#update-install-btn")?.addEventListener("click", async () => {
    await runDownloadAndInstall();
  });

  document.querySelector("#update-open-page-btn")?.addEventListener("click", async () => {
    const pageUrl = updateState.result?.releasePageUrl;
    if (!pageUrl) return;
    try {
      await invoke("open_external_url", { url: pageUrl });
    } catch (err) {
      updateState.error = String(err);
      rerenderPreservingScroll();
    }
  });

  document.querySelectorAll<HTMLElement>("[data-resolve-uuid]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uuid = btn.dataset.resolveUuid;
      const keepProviderId = btn.dataset.resolveProvider;
      if (uuid && keepProviderId) {
        await callCommand("resolve_uuid_conflict", { keepProviderId, uuid });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-copy-cookie-uuid]").forEach((button) => {
    let feedbackTimer: number | undefined;
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      const uuid = button.dataset.copyCookieUuid;
      if (!uuid) return;
      const targetPid = resolveElementProviderId(button, provider.id);
      const copyKey = `${targetPid}:${uuid}`;
      if (copyingCookies.has(copyKey)) return;
      copyingCookies.add(copyKey);
      window.clearTimeout(feedbackTimer);
      const isIconBtn = button.classList.contains("copy-cookie-btn");
      const defaultText = button.dataset.origLabel ?? (button.textContent?.trim() || t("复制 Cookie"));
      if (!isIconBtn && !button.dataset.origLabel) {
        button.dataset.origLabel = defaultText;
      }
      button.classList.remove("copied");
      button.dataset.copyLabel = t("复制中…");
      if (!isIconBtn) button.textContent = t("复制中…");
      try {
        await invoke<void>("copy_account_cookie", { providerId: targetPid, uuid });
        button.dataset.copyLabel = t("已复制 Cookie");
        if (!isIconBtn) button.textContent = t("已复制 Cookie");
        button.classList.add("copied");
        feedbackTimer = window.setTimeout(() => {
          button.classList.remove("copied");
          button.dataset.copyLabel = t("复制 Cookie");
          if (!isIconBtn) button.textContent = defaultText;
        }, 1800);
      } catch (err) {
        button.dataset.copyLabel = t("复制 Cookie");
        if (!isIconBtn) button.textContent = defaultText;
        if (snapshot) {
          snapshot = { ...snapshot, notice: String(err) };
          rerenderPreservingScroll();
        }
      } finally {
        copyingCookies.delete(copyKey);
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-reload-uuid]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const uuid = btn.dataset.reloadUuid;
      if (!uuid) return;
      const targetPid = resolveElementProviderId(btn, provider.id);
      const isActive =
        snapshot?.activeAccount?.providerId === targetPid &&
        snapshot?.activeAccount?.uuid === uuid;
      const optimistic = isActive ? { providerId: targetPid, uuid } : null;
      await callCommand("reload_account", { providerId: targetPid, uuid }, optimistic);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-relogin-uuid]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const uuid = btn.dataset.reloginUuid;
      if (!uuid) return;
      const targetPid = resolveElementProviderId(btn, provider.id);
      if (!window.confirm(t("重置此账号会话？将清除本机登录状态，需要重新登录。"))) return;
      await callCommand(
        "clear_account_data",
        { providerId: targetPid, uuid },
        { providerId: targetPid, uuid }
      );
    });
  });

  document.querySelectorAll<HTMLElement>("[data-rename-uuid]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const uuid = btn.dataset.renameUuid;
      const targetPid = resolveElementProviderId(btn, provider.id);
      const acc = state.accounts.find((a) => a.providerId === targetPid && a.uuid === uuid);
      if (acc) {
        await setModal({
          kind: "rename",
          account: acc,
          draft: acc.autoAlias ? "" : acc.alias,
          proxyDraft: acc.proxyUrl ?? "",
          proxyViaRelayDraft: Boolean(acc.proxyViaRelay),
          proxyPoolIdDraft: acc.proxyPoolId ?? "",
          proxyPoolNodeIdDraft: acc.proxyPoolNodeId ?? "",
          timezoneDraft: acc.timezone ?? "",
          webviewThemeDraft: acc.webviewTheme ?? "",
          cookieDraft: "",
          lightweightChat: Boolean(acc.lightweightChat),
        });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-toggle-lightweight-uuid]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const uuid = btn.dataset.toggleLightweightUuid;
      if (!uuid) return;
      const targetPid = resolveElementProviderId(btn, provider.id);
      const enabled = btn.dataset.lightweightEnabled !== "1";
      cueStageError = "";
      await callCommand("set_account_lightweight_chat", {
        providerId: targetPid,
        uuid,
        enabled,
      });
    });
  });

  document.querySelectorAll<HTMLElement>("[data-remove-uuid]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const uuid = btn.dataset.removeUuid;
      const targetPid = resolveElementProviderId(btn, provider.id);
      const acc = state.accounts.find((a) => a.providerId === targetPid && a.uuid === uuid);
      if (acc) {
        await setModal({ kind: "remove", account: acc });
      }
    });
  });

  document.querySelectorAll<HTMLElement>(".row-ops").forEach((ops) => {
    ops.addEventListener("click", (ev) => {
      ev.stopPropagation();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-move-uuid]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      if (modal.kind !== "none" || state.conflicts.length > 0) return;
      const uuid = btn.dataset.moveUuid;
      const dir = btn.dataset.moveDir;
      if (!uuid || (dir !== "up" && dir !== "down")) return;
      const ordered = state.accounts
        .filter((a) => a.providerId === provider.id)
        .map((a) => a.uuid);
      const idx = ordered.indexOf(uuid);
      if (idx === -1) return;
      const targetIdx = dir === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= ordered.length) return;
      [ordered[idx], ordered[targetIdx]] = [ordered[targetIdx], ordered[idx]];
      await callCommand("reorder_accounts", {
        providerId: provider.id,
        orderedUuids: ordered,
      });
    });
  });

  document.querySelectorAll<HTMLElement>("[data-switch-uuid]").forEach((row) => {
    row.addEventListener("dragstart", (ev) => {
      if (
        row.getAttribute("draggable") !== "true" ||
        isMobilePlatform(state.platform) ||
        modal.kind !== "none" ||
        state.conflicts.length > 0 ||
        busy
      ) {
        ev.preventDefault();
        return;
      }
      const uuid = row.dataset.switchUuid;
      if (!uuid) {
        ev.preventDefault();
        return;
      }
      draggingAccountUuid = uuid;
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = "move";
        ev.dataTransfer.setData("text/plain", uuid);
      }
      requestAnimationFrame(() => row.classList.add("dragging"));
    });

    row.addEventListener("dragover", (ev) => {
      if (!draggingAccountUuid) return;
      const targetUuid = row.dataset.switchUuid;
      if (!targetUuid || targetUuid === draggingAccountUuid) return;
      ev.preventDefault();
      if (ev.dataTransfer) {
        ev.dataTransfer.dropEffect = "move";
      }
      const rect = row.getBoundingClientRect();
      const insertBefore = ev.clientY < rect.top + rect.height / 2;
      row.classList.toggle("drag-over-top", insertBefore);
      row.classList.toggle("drag-over-bottom", !insertBefore);
    });

    row.addEventListener("dragleave", (ev) => {
      if (row.contains(ev.relatedTarget as Node | null)) return;
      row.classList.remove("drag-over-top", "drag-over-bottom");
    });

    row.addEventListener("drop", async (ev) => {
      if (!draggingAccountUuid) return;
      ev.preventDefault();
      ev.stopPropagation();
      const srcUuid = draggingAccountUuid;
      const targetUuid = row.dataset.switchUuid;
      const insertBefore = row.classList.contains("drag-over-top");
      row.classList.remove("drag-over-top", "drag-over-bottom");
      if (!targetUuid || targetUuid === srcUuid) return;
      const ordered = state.accounts
        .filter((a) => a.providerId === provider.id)
        .map((a) => a.uuid);
      const fromIdx = ordered.indexOf(srcUuid);
      if (fromIdx === -1) return;
      ordered.splice(fromIdx, 1);
      const toIdx = ordered.indexOf(targetUuid);
      if (toIdx === -1) return;
      ordered.splice(insertBefore ? toIdx : toIdx + 1, 0, srcUuid);
      draggingAccountUuid = null;
      await callCommand("reorder_accounts", {
        providerId: provider.id,
        orderedUuids: ordered,
      });
    });

    row.addEventListener("dragend", () => {
      draggingAccountUuid = null;
      document
        .querySelectorAll<HTMLElement>(".account-row.dragging, .account-row.drag-over-top, .account-row.drag-over-bottom")
        .forEach((el) => {
          el.classList.remove("dragging", "drag-over-top", "drag-over-bottom");
        });
    });

    row.addEventListener("click", async () => {
      const uuid = row.dataset.switchUuid;
      if (!uuid) return;
      const targetPid = resolveElementProviderId(row, provider.id);
      await openAccountSession(targetPid, uuid);
    });
  });


  // ---- 0.6.2: floating dock / lightbox / dock setting ----
  {
    const dockEl = document.querySelector<HTMLElement>("#floating-dock");
    const fab = document.querySelector<HTMLButtonElement>("#floating-dock-toggle");
    let dockDragMoved = false;
    let dockLongPressed = false;
    if (!dockScrollListenerBound) {
      dockScrollListenerBound = true;
      let lastY = window.scrollY; let hideTimer = 0;
      window.addEventListener("scroll", () => {
        if (!loadDockPrefs().hideOnScroll) return;
        const y = window.scrollY;
        if (Math.abs(y - lastY) > 24 && !dockScrollHidden) { dockScrollHidden = true; const d=document.querySelector<HTMLElement>("#floating-dock"); if(d) d.style.visibility="hidden"; }
        lastY = y;
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => { if (dockScrollHidden) { dockScrollHidden = false; const d=document.querySelector<HTMLElement>("#floating-dock"); if(d) d.style.visibility=""; } }, 900);
      }, { passive: true, capture: true });
    }
    dockArmIdle();
    fab?.addEventListener("pointerdown", (ev) => {
      if (!dockEl) return;
      if (dockMiniIdle) { dockMiniIdle = false; dockArmIdle(); rerenderPreservingScroll(); }
      dockDragMoved = false; dockLongPressed = false;
      const startX = ev.clientX;
      const startAt = Date.now();
      const longTimer = window.setTimeout(() => {
        if (!dockDragMoved) { dockLongPressed = true; dockQuickMenuOpen = !dockQuickMenuOpen; floatingDockOpen = false; rerenderPreservingScroll(); }
      }, 550);
      const startY = ev.clientY;
      const startBottom = parseFloat(dockEl.style.bottom || "24") || 24;
      const onMove = (mv: PointerEvent) => {
        const dy = startY - mv.clientY;
        if (Math.abs(dy) > 6) dockDragMoved = true;
        if (dockDragMoved) {
          const next = Math.max(8, Math.min(window.innerHeight - 80, startBottom + dy));
          dockEl.style.bottom = `${Math.round(next)}px`;
          // Panel terbuka ikut menyusut selama drag, jangan keluar layar atas.
          dockEl.style.setProperty("--fd-panel-max", `${Math.max(48, Math.round(window.innerHeight - next - (fab?.offsetHeight || 52) - 10 - 12))}px`);
        }
      };
      const onUp = (upEv: PointerEvent) => {
        window.clearTimeout(longTimer);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        if (dockDragMoved) {
          const dx = upEv.clientX - startX;
          const dy = startY - upEv.clientY;
          const quickSwipe = Date.now() - startAt < 450 && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6;
          if (quickSwipe) {
            // swipe kiri = akun berikutnya, kanan = sebelumnya
            const enabledIds = new Set(state.providers.filter((p) => p.enabled).map((p) => p.id));
            const accs = state.accounts.filter((a) => enabledIds.has(a.providerId));
            const idx = accs.findIndex((a) => isSameKey(state.activeAccount, a));
            if (accs.length > 1 && idx >= 0) {
              const next = accs[(idx + (dx < 0 ? 1 : -1) + accs.length) % accs.length];
              const pr = loadDockPrefs();
              pr.recentKeys = [`${next.providerId}:${next.uuid}`, ...pr.recentKeys.filter((k) => k !== `${next.providerId}:${next.uuid}`)].slice(0, 12);
              saveDockPrefs(pr);
              void openAccountSession(next.providerId, next.uuid);
              return;
            }
          }
          const prefs = loadDockPrefs();
          prefs.bottomPx = Math.round(parseFloat(dockEl.style.bottom || "24") || 24);
          if (Math.abs(dx) > 48) prefs.side = upEv.clientX < window.innerWidth / 2 ? "left" : "right"; // snap ke tepi terdekat
          saveDockPrefs(prefs);
          rerenderPreservingScroll();
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
    fab?.addEventListener("click", () => {
      if (dockDragMoved || dockLongPressed) { dockDragMoved = false; dockLongPressed = false; return; }
      floatingDockOpen = !floatingDockOpen;
      dockQuickMenuOpen = false;
      if (floatingDockOpen) dockMarkSeen(state);
      dockArmIdle();
      rerenderPreservingScroll();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-dock-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const action = btn.dataset.dockAction;
        floatingDockOpen = false; dockQuickMenuOpen = false;
        if (action === "hide") { const pr = loadDockPrefs(); pr.enabled = false; saveDockPrefs(pr); render(); }
        else if (action === "quota") { void setModal({ kind: "quota-stats" }); }
        else if (action === "vpn") { void refreshThirdPartyVpn(); openVpnPage("status"); }
        else if (action === "group") { dockMarkSeen(state); viewMode = "groups"; mobileTab = "messages"; mobileGroupListOpen = true; render(); }
        else if (action === "copy-last") {
          const last = dockLastAnswer(state);
          if (last) {
            let copied = false;
            try { await navigator.clipboard.writeText(last.content); copied = true; } catch {
              const ta = document.createElement("textarea");
              ta.value = last.content; ta.style.position = "fixed"; ta.style.opacity = "0";
              document.body.appendChild(ta); ta.select();
              try { copied = document.execCommand("copy"); } catch { copied = false; }
              ta.remove();
            }
            dockVoiceMsg = copied ? t("已复制最后回复（备用方式）") : t("复制失败，请长按手动复制");
          }
          floatingDockOpen = true; rerenderPreservingScroll();
        }
        else if (action === "stock-last") {
          const last = dockLastAnswer(state);
          if (last) {
            saveContentStock([{ id: newLocalId("stock"), title: last.content.slice(0, 60), body: last.content, tags: [last.senderName], updatedAtMs: Date.now() }, ...loadContentStock()]);
            dockVoiceMsg = t("已存入内容库存");
          }
          floatingDockOpen = true; rerenderPreservingScroll();
        }
        else if (action === "voice") {
          floatingDockOpen = true;
          const SR = (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition
            ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
          if (!SR) { dockVoiceMsg = t("此设备不支持语音识别，请用键盘输入"); rerenderPreservingScroll(); return; }
          dockVoiceMsg = t("正在聆听，请说话…"); rerenderPreservingScroll();
          try {
            const rec = new (SR as new () => {
              lang: string; interimResults: boolean;
              onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
              onerror: (() => void) | null; start: () => void;
            })();
            rec.lang = "id-ID"; rec.interimResults = false;
            rec.onresult = (e) => {
              const text = e.results?.[0]?.[0]?.transcript?.trim() ?? "";
              dockVoiceMsg = text ? "" : t("没有听清，请重试");
              rerenderPreservingScroll();
              window.setTimeout(() => { const inp = document.querySelector<HTMLInputElement>("#dock-broadcast-input"); if (inp && text) { inp.value = text; inp.focus(); } }, 60);
            };
            rec.onerror = () => { dockVoiceMsg = t("语音识别失败，请用键盘输入"); rerenderPreservingScroll(); };
            rec.start();
          } catch { dockVoiceMsg = t("语音识别失败，请用键盘输入"); rerenderPreservingScroll(); }
        }
        else if (action === "ganti-ip") { openVpnPage("proxy"); }
        else if (action === "cek-ip") { openVpnPage("status"); void runIpCheck(); }
        else if (action === "hub") { void setModal({ kind: "hub-radar", search: "" }); }
        else if (action === "vpn-toggle") {
          // VPN bawaan WireGuard bisa di-toggle; VPN eksternal tidak bisa
          // dikendalikan aplikasi lain -> buka halaman VPN.
          try {
            const wg = await wireGuardAction("status");
            if (wg.state === "connected") { await wireGuardAction("disconnect"); dockVoiceMsg = t("VPN mati"); }
            else if (wg.hasConfig) { await wireGuardAction("connect"); dockVoiceMsg = t("VPN hidup"); }
            else { openVpnPage("wg"); return; }
          } catch { openVpnPage("wg"); return; }
          floatingDockOpen = true; rerenderPreservingScroll();
        }
        else if (action === "sleep-idle") { const n = sleepIdleAccounts078(state, loadDockPrefs().recentKeys); dockVoiceMsg = t("{0} akun idle ditidurkan (aktif/pin/3 terakhir tetap bangun).", n); floatingDockOpen = true; rerenderPreservingScroll(); }
        else if (action === "wake-all") { wakeAllAccounts078(); dockVoiceMsg = t("Semua akun dibangunkan."); floatingDockOpen = true; rerenderPreservingScroll(); }
        else if (action === "focus") { const pr = loadDockPrefs(); pr.focusHide = pr.focusHide.length ? [] : ["vpn", "me", "contacts", "groups"]; saveDockPrefs(pr); floatingDockOpen = true; rerenderPreservingScroll(); }
        else if (action === "mini") { const pr = loadDockPrefs(); pr.miniMode = !pr.miniMode; saveDockPrefs(pr); dockMiniIdle = false; floatingDockOpen = true; rerenderPreservingScroll(); }
        else if (action === "force-stop") { void forceStopApp(); }
        else if (action === "search") { viewMode = "provider"; mobileTab = "messages"; mobileGroupListOpen = true; render(); window.setTimeout(() => document.querySelector<HTMLInputElement>("#desktop-search-input, #mobile-messages-search")?.focus(), 60); }
      });
    });
    document.querySelector("#dock-broadcast-btn")?.addEventListener("click", async () => {
      const input = document.querySelector<HTMLInputElement>("#dock-broadcast-input");
      const content = (input?.value ?? "").trim();
      const group = state.groupChats.find((g) => g.id === state.activeGroupId) ?? state.groupChats[0];
      if (!content || !group) return;
      floatingDockOpen = false; viewMode = "groups"; mobileTab = "messages";
      await callCommand("send_group_message", { groupId: group.id, content, targetMembers: null, autoChannels: null });
      render();
    });
    document.querySelector("#floating-dock-side-btn")?.addEventListener("click", () => {
      const prefs = loadDockPrefs();
      prefs.side = prefs.side === "right" ? "left" : "right";
      saveDockPrefs(prefs);
      rerenderPreservingScroll();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-dock-uuid]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uuid = btn.dataset.dockUuid;
        const pid = btn.dataset.dockProvider as ProviderId | undefined;
        if (!uuid || !pid) return;
        floatingDockOpen = false;
        const pr = loadDockPrefs();
        pr.recentKeys = [`${pid}:${uuid}`, ...pr.recentKeys.filter((k) => k !== `${pid}:${uuid}`)].slice(0, 12);
        saveDockPrefs(pr);
        await openAccountSession(pid, uuid);
      });
    });
    document.querySelector<HTMLInputElement>("#modal-floating-dock-checkbox")?.addEventListener("change", (ev) => {
      const prefs = loadDockPrefs();
      prefs.enabled = (ev.currentTarget as HTMLInputElement).checked;
      if (!prefs.enabled) floatingDockOpen = false;
      saveDockPrefs(prefs);
      rerenderPreservingScroll();
    });
    document.querySelector<HTMLInputElement>("#modal-dock-opacity-range")?.addEventListener("input", (ev) => {
      const prefs = loadDockPrefs(); prefs.opacity = Number((ev.currentTarget as HTMLInputElement).value) / 100; saveDockPrefs(prefs);
    });
    document.querySelector<HTMLInputElement>("#modal-dock-size-range")?.addEventListener("input", (ev) => {
      const prefs = loadDockPrefs(); prefs.sizePx = Number((ev.currentTarget as HTMLInputElement).value); saveDockPrefs(prefs);
    });
    document.querySelector<HTMLInputElement>("#modal-dock-hide-scroll-checkbox")?.addEventListener("change", (ev) => {
      const prefs = loadDockPrefs(); prefs.hideOnScroll = (ev.currentTarget as HTMLInputElement).checked; saveDockPrefs(prefs);
    });
    document.querySelector<HTMLInputElement>("#modal-dock-mini-checkbox")?.addEventListener("change", (ev) => {
      const prefs = loadDockPrefs(); prefs.miniMode = (ev.currentTarget as HTMLInputElement).checked; saveDockPrefs(prefs);
      dockMiniIdle = false; dockArmIdle(); rerenderPreservingScroll();
    });
    document.querySelectorAll<HTMLInputElement>("[data-dock-focus]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const prefs = loadDockPrefs(); const k = cb.dataset.dockFocus ?? "";
        prefs.focusHide = cb.checked ? [...new Set([...prefs.focusHide, k])] : prefs.focusHide.filter((x) => x !== k);
        saveDockPrefs(prefs); rerenderPreservingScroll();
      });
    });
    document.querySelector<HTMLInputElement>("#modal-overlay-bubble-checkbox")?.addEventListener("change", async (ev) => {
      const prefs = loadDockPrefs();
      prefs.overlayEnabled = (ev.currentTarget as HTMLInputElement).checked;
      saveDockPrefs(prefs);
      overlaySyncHash = "";
      try {
        if (prefs.overlayEnabled) {
          const st = await overlayAction("status");
          if (st.supported && !st.canDrawOverlays) await overlayAction("request-permission");
          else if (snapshot) await syncOverlayBubble(snapshot, true);
        } else {
          await overlayAction("stop");
        }
      } catch (e) { dockVoiceMsg = e instanceof Error ? e.message : String(e); }
      rerenderPreservingScroll();
    });
    document.querySelector("#overlay-permission-btn")?.addEventListener("click", async () => {
      try { await overlayAction("request-permission"); } catch {}
      window.setTimeout(() => { void overlayAction("status").then(() => rerenderPreservingScroll()).catch(() => {}); }, 800);
    });
    document.querySelector("#overlay-stop-btn")?.addEventListener("click", async () => {
      const prefs = loadDockPrefs(); prefs.overlayEnabled = false; saveDockPrefs(prefs);
      try { await overlayAction("stop"); } catch {}
      rerenderPreservingScroll();
    });
    document.querySelectorAll<HTMLElement>("[data-lightbox-url]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        const url = el.dataset.lightboxUrl;
        if (!url) return;
        ev.preventDefault();
        ev.stopPropagation();
        imageLightbox = { url, name: el.dataset.lightboxName || "" };
        rerenderPreservingScroll();
      });
    });
    document.querySelector("#image-lightbox")?.addEventListener("click", (ev) => {
      if ((ev.target as HTMLElement).closest(".image-lightbox-img")) return;
      imageLightbox = null;
      rerenderPreservingScroll();
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-shortcut-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "settings" || modal.saving) return;
      modal.globalShortcut = btn.dataset.shortcutPreset ?? "";
      modal.error = undefined;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-timezone-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if ((modal.kind !== "add" && modal.kind !== "rename") || modal.saving) return;
      modal.timezoneDraft = btn.dataset.timezonePreset ?? "";
      modal.error = undefined;
      render();
    });
  });

  document.querySelector<HTMLSelectElement>("#modal-proxy-pool-select")?.addEventListener("change", (ev) => {
    if (modal.kind !== "add" && modal.kind !== "rename") return;
    modal.proxyPoolIdDraft = (ev.currentTarget as HTMLSelectElement).value;
    modal.proxyPoolNodeIdDraft = "";
    modal.proxyTestResult = null;
    modal.error = undefined;
    render();
  });

  document.querySelector<HTMLSelectElement>("#modal-proxy-pool-node-select")?.addEventListener("change", (ev) => {
    if (modal.kind !== "add" && modal.kind !== "rename") return;
    modal.proxyPoolNodeIdDraft = (ev.currentTarget as HTMLSelectElement).value;
    modal.proxyTestResult = null;
    modal.error = undefined;
    render();
  });

  document.querySelector<HTMLInputElement>("#modal-proxy-via-relay-toggle")?.addEventListener("change", (ev) => {
    if (modal.kind !== "add" && modal.kind !== "rename") return;
    modal.proxyViaRelayDraft = (ev.currentTarget as HTMLInputElement).checked;
    modal.proxyTestResult = null;
    modal.error = undefined;
    render();
  });

  document.querySelector("#proxy-test-btn")?.addEventListener("click", async () => {
    const currentModal = modal;
    if (currentModal.kind !== "add" && currentModal.kind !== "rename") return;
    if (currentModal.saving || currentModal.proxyTesting) return;
    const pid =
      currentModal.kind === "add" ? currentModal.providerId : currentModal.account.providerId;
    currentModal.proxyTesting = true;
    currentModal.proxyTestResult = null;
    currentModal.error = undefined;
    render();
    try {
      const res = await invoke<ProxyTestResult>("test_account_proxy", {
        providerId: pid,
        proxyUrl: currentModal.proxyDraft.trim(),
        accountUuid: currentModal.kind === "rename" ? currentModal.account.uuid : null,
        proxyPoolId: currentModal.proxyPoolIdDraft.trim() || null,
        proxyPoolNodeId: currentModal.proxyPoolNodeIdDraft.trim() || null,
        proxyViaRelay: Boolean(currentModal.proxyViaRelayDraft),
      });
      if (modal === currentModal) {
        currentModal.proxyTestResult = res;
      }
    } catch (err) {
      if (modal === currentModal) {
        currentModal.error = String(err);
      }
    } finally {
      currentModal.proxyTesting = false;
      if (modal === currentModal) {
        render();
      }
    }
  });

  document.querySelector("#modal-clear-data-btn")?.addEventListener("click", async () => {
    const currentModal = modal;
    if (currentModal.kind !== "rename" || currentModal.saving) return;
    if (!currentModal.confirmClear) {
      currentModal.confirmClear = true;
      render();
      return;
    }
    currentModal.error = undefined;
    currentModal.saving = true;
    render();
    let cleared = false;
    try {
      cleared = await callCommand("clear_account_data", {
        providerId: currentModal.account.providerId,
        uuid: currentModal.account.uuid,
      });
    } finally {
      currentModal.saving = false;
      if (modal === currentModal && !cleared) {
        currentModal.confirmClear = false;
        render();
      }
    }
    if (cleared && modal === currentModal) {
      await setModal({ kind: "none" });
    }
  });

  document.querySelector<HTMLInputElement>("#modal-tray-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.minimizeToTray = (ev.currentTarget as HTMLInputElement).checked;
    }
  });

  document.querySelector<HTMLInputElement>("#modal-auto-approve-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.autoApprove = (ev.currentTarget as HTMLInputElement).checked;
      render();
    }
  });
  document.querySelector<HTMLInputElement>("#modal-auto-approve-unknown-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.autoApproveUnknown = (ev.currentTarget as HTMLInputElement).checked;
    }
  });

  document.querySelector<HTMLInputElement>("#modal-isolate-proxy-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.isolateSameProxyKeepAlive = (ev.currentTarget as HTMLInputElement).checked;
    }
  });
  document.querySelector<HTMLInputElement>("#modal-protocol-transport-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.enableProtocolTransport = (ev.currentTarget as HTMLInputElement).checked;
    }
  });
  document.querySelector<HTMLInputElement>("#modal-reply-notification-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.replyNotificationEnabled = (ev.currentTarget as HTMLInputElement).checked;
    }
  });
  document.querySelector<HTMLInputElement>("#modal-quota-notification-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.quotaNotificationEnabled = (ev.currentTarget as HTMLInputElement).checked;
      saveQuotaNotificationSettings(modal.quotaNotificationEnabled, modal.quotaNotificationThreshold);
      if (modal.quotaNotificationEnabled && snapshot) checkQuotaNotifications(snapshot);
    }
  });
  document.querySelector<HTMLSelectElement>("#modal-quota-threshold-select")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      const v = Number((ev.currentTarget as HTMLSelectElement).value);
      modal.quotaNotificationThreshold = v === 10 || v === 30 ? v : 20;
      saveQuotaNotificationSettings(modal.quotaNotificationEnabled, modal.quotaNotificationThreshold);
      if (snapshot) checkQuotaNotifications(snapshot);
    }
  });
  const startPinStage = (stage: PinStage) => {
    if (modal.kind !== "settings" || modal.saving) return;
    modal.pinStage = stage;
    modal.pinDraft = "";
    modal.pinFirst = undefined;
    modal.pinError = undefined;
    modal.pinMessage = undefined;
    render();
    document.querySelector<HTMLInputElement>("#modal-pin-input")?.focus({ preventScroll: true });
  };
  document.querySelector("#pin-set-btn")?.addEventListener("click", () => startPinStage("set-new"));
  document.querySelector("#pin-change-btn")?.addEventListener("click", () => startPinStage("change-current"));
  document.querySelector("#pin-remove-btn")?.addEventListener("click", () => startPinStage("remove-current"));
  document.querySelector("#pin-recovery-btn")?.addEventListener("click", () => startPinStage("recovery-current"));
  document.querySelector("#pin-cancel-btn")?.addEventListener("click", () => {
    if (modal.kind !== "settings") return;
    modal.pinStage = "idle";
    modal.pinDraft = "";
    modal.pinFirst = undefined;
    modal.pinError = undefined;
    render();
  });
  document.querySelectorAll(".pin-lock-now-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind === "settings") await setModal({ kind: "none" });
      lockPinNow();
    });
  });
  document.querySelector<HTMLInputElement>("#modal-pin-autolock-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind !== "settings") return;
    modal.pinAutoLock = (ev.currentTarget as HTMLInputElement).checked;
    savePinAutoLockEnabled(modal.pinAutoLock);
    pinLastActivityAt = Date.now();
  });
  document.querySelector<HTMLInputElement>("#modal-pin-input")?.addEventListener("input", (ev) => {
    if (modal.kind !== "settings") return;
    const input = ev.currentTarget as HTMLInputElement;
    input.value = input.value.replace(/\D/g, "").slice(0, 6);
    modal.pinDraft = input.value;
  });
  const submitPinStage = async () => {
    if (modal.kind !== "settings" || modal.pinBusy) return;
    const currentModal = modal;
    const stage = currentModal.pinStage ?? "idle";
    const draft = (currentModal.pinDraft ?? "").trim();
    const fail = (message: string) => {
      currentModal.pinError = message;
      currentModal.pinDraft = "";
      render();
      document.querySelector<HTMLInputElement>("#modal-pin-input")?.focus({ preventScroll: true });
    };
    if (!/^\d{4,6}$/.test(draft)) {
      fail(t("PIN 必须为 4-6 位数字"));
      return;
    }
    currentModal.pinBusy = true;
    currentModal.pinError = undefined;
    render();
    try {
      if (stage === "change-current" || stage === "remove-current" || stage === "recovery-current") {
        if (!(await verifyPin(draft))) {
          currentModal.pinBusy = false;
          fail(t("当前 PIN 错误"));
          return;
        }
        if (stage === "recovery-current") {
          const code = await regenerateRecoveryCode();
          currentModal.pinStage = "idle";
          currentModal.pinDraft = "";
          currentModal.pinBusy = false;
          if (modal === currentModal) render();
          if (code) await showRecoveryCodeModal(code);
          currentModal.pinMessage = t("恢复码已更新，旧恢复码已失效。");
        } else if (stage === "remove-current") {
          removePin();
          currentModal.pinStage = "idle";
          currentModal.pinDraft = "";
          currentModal.pinMessage = t("PIN 已移除");
        } else {
          currentModal.pinStage = "change-new";
          currentModal.pinDraft = "";
        }
      } else if (stage === "set-new" || stage === "change-new") {
        currentModal.pinFirst = draft;
        currentModal.pinStage = stage === "set-new" ? "set-confirm" : "change-confirm";
        currentModal.pinDraft = "";
      } else if (stage === "set-confirm" || stage === "change-confirm") {
        if (draft !== currentModal.pinFirst) {
          currentModal.pinBusy = false;
          currentModal.pinStage = stage === "set-confirm" ? "set-new" : "change-new";
          currentModal.pinFirst = undefined;
          fail(t("两次输入的 PIN 不一致，请重新设置"));
          return;
        }
        const recoveryCode = await savePin(draft);
        currentModal.pinStage = "idle";
        currentModal.pinDraft = "";
        currentModal.pinFirst = undefined;
        currentModal.pinBusy = false;
        if (modal === currentModal) render();
        await showRecoveryCodeModal(recoveryCode);
        currentModal.pinMessage = t("PIN 已保存");
      }
    } catch {
      currentModal.pinError = t("PIN 保存失败，请重试");
    } finally {
      currentModal.pinBusy = false;
      if (modal === currentModal) {
        render();
        document.querySelector<HTMLInputElement>("#modal-pin-input")?.focus({ preventScroll: true });
      }
    }
  };
  document.querySelector("#pin-submit-btn")?.addEventListener("click", () => {
    void submitPinStage();
  });
  document.querySelector<HTMLInputElement>("#modal-pin-input")?.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      void submitPinStage();
    }
  });
  document.querySelector<HTMLInputElement>("#modal-reply-sound-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.replySoundEnabled = (ev.currentTarget as HTMLInputElement).checked;
      if (modal.replySoundEnabled) ensureNotifyAudioContext();
    }
  });
  document.querySelector<HTMLInputElement>("#modal-reply-sound-volume")?.addEventListener("input", (ev) => {
    if (modal.kind !== "settings") return;
    const val = Math.max(10, Math.min(100, Number((ev.currentTarget as HTMLInputElement).value) || 85));
    modal.replySoundVolume = val;
    const pctEl = document.querySelector("#modal-reply-sound-volume-pct");
    if (pctEl) pctEl.textContent = `${val}%`;
  });
  document.querySelectorAll<HTMLButtonElement>("[data-reply-sound-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "settings" || modal.saving) return;
      const presetId = resolveReplySoundPreset(btn.dataset.replySoundPreset).id;
      modal.replySoundPreset = presetId;
      modal.replySoundCustomName = null;
      modal.replySoundCustomDataUrl = null;
      modal.clearReplySoundCustom = true;
      modal.replySoundEnabled = true;
      modal.error = undefined;
      ensureNotifyAudioContext();
      render();
      playReplyNotificationSound(true, {
        volume: modal.replySoundVolume,
        preset: presetId,
        customDataUrl: null,
      });
    });
  });
  document.querySelector("#modal-preview-sound-btn")?.addEventListener("click", () => {
    if (modal.kind !== "settings") return;
    ensureNotifyAudioContext();
    playReplyNotificationSound(true, {
      volume: modal.replySoundVolume,
      preset: modal.replySoundPreset,
      customDataUrl: modal.replySoundCustomDataUrl,
    });
  });
  document.querySelector("#modal-pick-sound-btn")?.addEventListener("click", () => {
    if (modal.kind !== "settings" || modal.saving) return;
    document.querySelector<HTMLInputElement>("#modal-reply-sound-file")?.click();
  });
  document.querySelector<HTMLInputElement>("#modal-reply-sound-file")?.addEventListener("change", (ev) => {
    const input = ev.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    const currentModal = modal;
    if (!file || currentModal.kind !== "settings") return;
    const isAudioMime = file.type.toLowerCase().startsWith("audio/");
    const hasAudioExt = /\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i.test(file.name);
    if (!isAudioMime && !hasAudioExt) {
      currentModal.error = t("请选择 MP3 / WAV / OGG / M4A 等常见音频文件");
      render();
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      currentModal.error = t("自定义通知音文件过大，请选择 2MB 以内的音频");
      render();
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (modal !== currentModal) return;
      const result = typeof reader.result === "string" ? reader.result : "";
      const b64Idx = result.indexOf(",");
      if (!result.startsWith("data:") || b64Idx === -1) {
        currentModal.error = t("读取音频文件失败，请重试");
        render();
        return;
      }
      let normalized = result;
      if (!result.startsWith("data:audio/")) {
        const ext = file.name.split(".").pop()?.toLowerCase();
        const mime =
          ext === "wav"
            ? "audio/wav"
            : ext === "ogg" || ext === "opus"
              ? "audio/ogg"
              : ext === "m4a"
                ? "audio/mp4"
                : ext === "flac"
                  ? "audio/flac"
                  : ext === "webm"
                    ? "audio/webm"
                    : "audio/mpeg";
        normalized = `data:${mime};base64,${result.slice(b64Idx + 1)}`;
      }
      currentModal.error = undefined;
      currentModal.replySoundCustomName = file.name;
      currentModal.replySoundCustomDataUrl = normalized;
      currentModal.clearReplySoundCustom = false;
      currentModal.replySoundEnabled = true;
      render();
      playReplyNotificationSound(true, {
        volume: currentModal.replySoundVolume,
        customDataUrl: normalized,
      });
    };
    reader.onerror = () => {
      if (modal !== currentModal) return;
      currentModal.error = t("读取音频文件失败，请重试");
      render();
    };
    reader.readAsDataURL(file);
  });
  document.querySelector("#modal-clear-sound-btn")?.addEventListener("click", () => {
    if (modal.kind !== "settings" || modal.saving) return;
    modal.replySoundCustomName = null;
    modal.replySoundCustomDataUrl = null;
    modal.clearReplySoundCustom = true;
    modal.error = undefined;
    render();
  });
  document.querySelector<HTMLInputElement>("#modal-notify-background-only-checkbox")?.addEventListener("change", (ev) => {
    if (modal.kind === "settings") {
      modal.notifyOnlyWhenBackground = (ev.currentTarget as HTMLInputElement).checked;
    }
  });
  document.querySelector("#modal-test-notify-btn")?.addEventListener("click", async () => {
    const currentModal = modal;
    if (currentModal.kind !== "settings" || currentModal.saving) return;
    currentModal.error = undefined;
    if (currentModal.replySoundEnabled) {
      ensureNotifyAudioContext();
      playReplyNotificationSound(true, {
        volume: currentModal.replySoundVolume,
        preset: currentModal.replySoundPreset,
        customDataUrl: currentModal.replySoundCustomDataUrl,
      });
    }
    try {
      await invoke("test_reply_notification", {
        enablePopup: currentModal.replyNotificationEnabled,
        enableSound: false,
      });
    } catch (err) {
      if (modal === currentModal) {
        currentModal.error = String(err);
        render();
      }
    }
  });
  document.querySelector<HTMLInputElement>("#modal-proto-capture-checkbox")?.addEventListener("change", async (ev) => {
    const enabled = (ev.currentTarget as HTMLInputElement).checked;
    await callCommand("set_protocol_capture_enabled", { enabled });
  });
  document.querySelector("#modal-export-proto-capture-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "settings" || modal.saving) return;
    modal.saving = true;
    modal.error = undefined;
    render();
    try {
      const res = await invoke<{
        filename: string;
        savedPath: string | null;
        appDataPath: string;
        entryCount: number;
        scriptHintCount: number;
      }>("export_protocol_capture");
      if (snapshot) {
        snapshot.notice = t("已导出抓包（{0} 条请求/帧，{1} 条脚本线索）：{2}", res.entryCount, res.scriptHintCount, res.savedPath || res.appDataPath);
      }
      await setModal({ kind: "none" });
    } catch (err) {
      if (modal.kind === "settings") {
        modal.error = String(err);
      }
    } finally {
      if (modal.kind === "settings") {
        modal.saving = false;
        render();
      }
    }
  });

  document.querySelector<HTMLInputElement>("#modal-sync-interval-input")?.addEventListener("input", (ev) => {
    if (modal.kind === "settings") {
      const parsed = Number.parseInt((ev.currentTarget as HTMLInputElement).value, 10);
      modal.silentSyncIntervalMins = Number.isFinite(parsed)
        ? Math.min(120, Math.max(0, parsed))
        : 0;
    }
  });

  document.querySelectorAll<HTMLElement>("[data-sync-interval-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "settings" || modal.saving) return;
      const parsed = Number.parseInt(btn.dataset.syncIntervalPreset ?? "15", 10);
      modal.silentSyncIntervalMins = Number.isFinite(parsed)
        ? Math.min(120, Math.max(0, parsed))
        : 15;
      const input = document.querySelector<HTMLInputElement>("#modal-sync-interval-input");
      if (input) input.value = String(modal.silentSyncIntervalMins);
    });
  });

  document.querySelector<HTMLTextAreaElement>("#modal-cookie-import-input")?.addEventListener("input", (ev) => {
    if (modal.kind === "add" || modal.kind === "rename") {
      modal.cookieDraft = (ev.currentTarget as HTMLTextAreaElement).value;
      if (modal.error) {
        modal.error = undefined;
        document.querySelector("#modal-error-box")?.remove();
      }
    }
  });

  document.querySelector("#modal-import-cookie-btn")?.addEventListener("click", async () => {
    const currentModal = modal;
    if (currentModal.kind !== "rename" || currentModal.saving || currentModal.cookieImporting) return;
    const raw = (currentModal.cookieDraft ?? "").trim();
    if (!raw) {
      currentModal.error = t("请先粘贴要导入的 Cookie 内容");
      render();
      return;
    }
    currentModal.error = undefined;
    currentModal.saving = true;
    currentModal.cookieImporting = true;
    render();
    let imported = false;
    try {
      const attemptImport = (allowDuplicateEmail: boolean) =>
        callCommand("import_account_cookies", {
          providerId: currentModal.account.providerId,
          uuid: currentModal.account.uuid,
          rawCookies: raw,
          allowDuplicateEmail,
        });
      imported = await attemptImport(false);
      if (!imported && (currentModal.error ?? "").startsWith("DUPLICATE_EMAIL::")) {
        const msg = (currentModal.error ?? "").slice("DUPLICATE_EMAIL::".length);
        currentModal.error = undefined;
        if (window.confirm(`${msg}\n\n${t("Tetap impor cookie duplikat ini?")}`)) {
          imported = await attemptImport(true);
        } else {
          currentModal.error = msg;
        }
      }
    } finally {
      currentModal.saving = false;
      currentModal.cookieImporting = false;
      if (modal === currentModal && !imported) {
        render();
      }
    }
    if (imported && modal === currentModal) {
      await setModal({ kind: "none" });
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-toggle-group-member]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "group" || modal.saving) return;
      const pid = btn.dataset.memberProvider;
      const uuid = btn.dataset.memberUuid;
      if (!pid || !uuid) return;
      const idx = modal.selectedMembers.findIndex(
        (m) => m.providerId === pid && m.uuid === uuid
      );
      let nowChecked = false;
      if (idx >= 0) {
        modal.selectedMembers.splice(idx, 1);
        nowChecked = false;
      } else {
        if (modal.selectedMembers.length >= 30) {
          modal.error = t("单个群聊最多支持 30 个成员");
          rerenderPreservingScroll();
          return;
        }
        modal.selectedMembers.push({ providerId: pid, uuid });
        nowChecked = true;
      }
      modal.error = undefined;
      btn.classList.toggle("selected", nowChecked);
      const checkBoxEl = btn.querySelector<HTMLElement>(".group-check-box");
      if (checkBoxEl) {
        checkBoxEl.textContent = nowChecked ? "✓" : "";
      }
      const hintEl = document.querySelector<HTMLElement>("#modal-group-hint");
      if (hintEl) {
        const extCount = (state.externalAgents ?? []).length;
        const eligibleCount =
          state.accounts.filter((a) => isAccountGroupEligible(state, a)).length + extCount;
        const ineligibleCount = state.accounts.length + extCount - eligibleCount;
        hintEl.textContent = formatGroupPickerHint(
          eligibleCount,
          ineligibleCount,
          modal.selectedMembers.length,
          true
        );
      }
      const confirmBtn = document.querySelector<HTMLButtonElement>("#modal-confirm-btn");
      if (confirmBtn) {
        confirmBtn.disabled = modal.selectedMembers.length === 0;
      }
      document.querySelector("#modal-error-box")?.remove();
    });
  });

  const commitKnowledgeSkillDraft = (
    kModal: Extract<ModalMode, { kind: "group-knowledge" }>
  ): boolean => {
    const name = kModal.skillNameDraft.trim();
    const desc = kModal.skillDescDraft.trim();
    const content = kModal.skillContentDraft.trim();
    if (!name || !content) {
      kModal.error = !name ? t("请填写技能名称") : t("请填写技能指令内容");
      return false;
    }
    if (kModal.editingSkillId) {
      const idx = kModal.skillsDraft.findIndex((s) => s.id === kModal.editingSkillId);
      if (idx >= 0) {
        kModal.skillsDraft[idx] = {
          ...kModal.skillsDraft[idx],
          name,
          description: desc,
          content,
        };
      }
    } else {
      if (kModal.skillsDraft.length >= 30) {
        kModal.error = t("单个群聊最多支持 30 个共享技能");
        return false;
      }
      kModal.skillsDraft.push({
        id: `skill_${Date.now()}_${kModal.skillsDraft.length}`,
        name,
        description: desc,
        content,
        enabled: true,
      });
    }
    kModal.skillNameDraft = "";
    kModal.skillDescDraft = "";
    kModal.skillContentDraft = "";
    kModal.editingSkillId = null;
    kModal.error = undefined;
    return true;
  };

  document.querySelectorAll<HTMLButtonElement>("[data-knowledge-tab]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "group-knowledge" || modal.saving) return;
      const nextTab = btn.dataset.knowledgeTab as
        | "context"
        | "skills"
        | "roles"
        | "adapters"
        | undefined;
      if (nextTab && modal.tab !== nextTab) {
        modal.tab = nextTab;
        modal.error = undefined;
        render();
        if (nextTab === "adapters" && !modal.adaptersLoaded) {
          const currentModal = modal;
          try {
            const snap = await invoke<SiteAdaptersSnapshot>("get_site_adapters");
            if (modal === currentModal) {
              currentModal.adaptersSnap = snap;
              currentModal.adaptersJsonDraft = snap.overrideJson ?? "";
              currentModal.adaptersLoaded = true;
              render();
            }
          } catch (err) {
            if (modal === currentModal) {
              currentModal.error = String(err);
              currentModal.adaptersLoaded = true;
              render();
            }
          }
        }
      }
    });
  });

  const contextInputEl = document.querySelector<HTMLTextAreaElement>("#modal-group-context-input");
  contextInputEl?.addEventListener("input", () => {
    if (modal.kind !== "group-knowledge") return;
    modal.contextDraft = contextInputEl.value;
    const countEl = document.querySelector<HTMLElement>("#modal-group-context-count");
    if (countEl) {
      countEl.textContent = String(contextInputEl.value.length);
    }
    if (modal.error) {
      modal.error = undefined;
      document.querySelector("#modal-error-box")?.remove();
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-add-skill-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "group-knowledge" || modal.saving) return;
      const idx = Number(btn.dataset.addSkillPreset ?? "-1");
      const preset = GROUP_SKILL_PRESETS[idx];
      if (!preset) return;
      if (
        modal.skillsDraft.some((s) => s.name === preset.name || s.name === t(preset.name))
      )
        return;
      if (modal.skillsDraft.length >= 30) {
        modal.error = t("单个群聊最多支持 30 个共享技能");
        render();
        return;
      }
      modal.skillsDraft.push({
        id: `skill_${Date.now()}_${idx}`,
        name: t(preset.name),
        description: t(preset.description),
        content: t(preset.content),
        enabled: true,
      });
      modal.error = undefined;
      render();
    });
  });

  document.querySelectorAll<HTMLInputElement>("[data-toggle-skill-id]").forEach((cb) => {
    cb.addEventListener("change", () => {
      if (modal.kind !== "group-knowledge" || modal.saving) return;
      const sid = cb.dataset.toggleSkillId;
      const target = modal.skillsDraft.find((s) => s.id === sid);
      if (target) {
        target.enabled = cb.checked;
        modal.error = undefined;
        render();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-edit-skill-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "group-knowledge" || modal.saving) return;
      const sid = btn.dataset.editSkillId;
      const target = modal.skillsDraft.find((s) => s.id === sid);
      if (!target) return;
      modal.editingSkillId = target.id;
      modal.skillNameDraft = target.name;
      modal.skillDescDraft = target.description;
      modal.skillContentDraft = target.content;
      modal.error = undefined;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-delete-skill-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "group-knowledge" || modal.saving) return;
      const sid = btn.dataset.deleteSkillId;
      modal.skillsDraft = modal.skillsDraft.filter((s) => s.id !== sid);
      if (modal.editingSkillId === sid) {
        modal.editingSkillId = null;
        modal.skillNameDraft = "";
        modal.skillDescDraft = "";
        modal.skillContentDraft = "";
      }
      modal.error = undefined;
      render();
    });
  });

  document
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "#modal-skill-name-input, #modal-skill-desc-input, #modal-skill-content-input"
    )
    .forEach((el) => {
      el.addEventListener("input", () => {
        if (modal.kind !== "group-knowledge") return;
        if (el.id === "modal-skill-name-input") modal.skillNameDraft = el.value;
        else if (el.id === "modal-skill-desc-input") modal.skillDescDraft = el.value;
        else modal.skillContentDraft = el.value;
        if (modal.error) {
          modal.error = undefined;
          document.querySelector("#modal-error-box")?.remove();
        }
      });
    });

  document.querySelector("#modal-skill-save-btn")?.addEventListener("click", () => {
    if (modal.kind !== "group-knowledge" || modal.saving) return;
    commitKnowledgeSkillDraft(modal);
    render();
  });

  document.querySelector("#modal-skill-cancel-edit-btn")?.addEventListener("click", () => {
    if (modal.kind !== "group-knowledge" || modal.saving) return;
    modal.editingSkillId = null;
    modal.skillNameDraft = "";
    modal.skillDescDraft = "";
    modal.skillContentDraft = "";
    modal.error = undefined;
    render();
  });

  document.querySelectorAll<HTMLInputElement>("[data-role-provider]").forEach((input) => {
    input.addEventListener("input", () => {
      if (modal.kind !== "group-knowledge") return;
      const pid = input.dataset.roleProvider;
      const uuid = input.dataset.roleUuid;
      if (!pid || !uuid) return;
      const key: AccountKey = { providerId: pid, uuid };
      const existing = modal.rolesDraft.find((r) => sameAccountKey(r.member, key));
      if (existing) {
        existing.role = input.value;
      } else {
        modal.rolesDraft.push({ member: key, role: input.value, cueAgentUid: null });
      }
      if (modal.error) {
        modal.error = undefined;
        document.querySelector("#modal-error-box")?.remove();
      }
    });
  });

  document.querySelectorAll<HTMLSelectElement>("[data-role-cue-agent-provider]").forEach((sel) => {
    sel.addEventListener("change", () => {
      if (modal.kind !== "group-knowledge") return;
      const pid = sel.dataset.roleCueAgentProvider;
      const uuid = sel.dataset.roleCueAgentUuid;
      if (!pid || !uuid) return;
      const key: AccountKey = { providerId: pid, uuid };
      const nextUid = sel.value.trim() || null;
      const existing = modal.rolesDraft.find((r) => sameAccountKey(r.member, key));
      if (existing) {
        existing.cueAgentUid = nextUid;
      } else {
        modal.rolesDraft.push({ member: key, role: "", cueAgentUid: nextUid });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-reset-thread-provider]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "group-knowledge" || modal.saving) return;
      const providerId = btn.dataset.resetThreadProvider;
      const uuid = btn.dataset.resetThreadUuid;
      if (!providerId || !uuid) return;
      const currentModal = modal;
      currentModal.saving = true;
      currentModal.error = undefined;
      render();
      try {
        await callCommand("reset_group_thread_binding", {
          groupId: currentModal.group.id,
          member: { providerId, uuid },
        });
      } finally {
        currentModal.saving = false;
        render();
      }
    });
  });

  const adaptersJsonEl = document.querySelector<HTMLTextAreaElement>("#modal-adapters-json-input");
  adaptersJsonEl?.addEventListener("input", () => {
    if (modal.kind !== "group-knowledge") return;
    modal.adaptersJsonDraft = adaptersJsonEl.value;
    if (modal.error) {
      modal.error = undefined;
      document.querySelector("#modal-error-box")?.remove();
    }
  });

  document.querySelector("#modal-adapters-reset-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "group-knowledge" || modal.saving) return;
    const currentModal = modal;
    currentModal.saving = true;
    currentModal.error = undefined;
    render();
    try {
      const snap = await invoke<SiteAdaptersSnapshot>("reset_site_adapter_overrides");
      if (modal === currentModal) {
        currentModal.adaptersSnap = snap;
        currentModal.adaptersJsonDraft = snap.overrideJson ?? "";
      }
    } catch (err) {
      if (modal === currentModal) {
        currentModal.error = String(err);
      }
    } finally {
      currentModal.saving = false;
      render();
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ext-kind]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "external-agents" || modal.saving) return;
      const nextKind = btn.dataset.extKind as ExternalAgentKind | undefined;
      if (nextKind && modal.formKind !== nextKind) {
        modal.formKind = nextKind;
        modal.error = undefined;
        render();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ext-preset-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "external-agents" || modal.saving) return;
      const idx = Number(btn.dataset.extPresetIdx ?? "-1");
      const preset = EXTERNAL_AGENT_PRESETS[idx];
      if (!preset) return;
      modal.formKind = preset.kind;
      modal.nameDraft = preset.name;
      modal.baseUrlDraft = preset.baseUrl ?? "";
      modal.modelDraft = preset.model ?? "";
      modal.commandDraft = preset.command ?? "";
      modal.argsDraft = preset.args ?? "";
      modal.error = undefined;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ext-direct-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "external-agents" || modal.saving) return;
      const eid = btn.dataset.extDirectId;
      const ext = (state.externalAgents ?? []).find((a) => a.id === eid);
      if (!ext) return;
      const pid: ProviderId = ext.kind === "openai_api" ? "api" : "cli";
      cueStageError = "";
      viewMode = "provider";
      await setModal({ kind: "none" });
      const ok = await callCommand("switch_account", { providerId: pid, uuid: ext.id }, null);
      if (ok && isMobilePlatform(state.platform)) {
        await setModal({ kind: "cue-auth", providerId: pid, uuid: ext.id });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-edit-ext-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "external-agents" || modal.saving) return;
      const eid = btn.dataset.editExtId;
      const ext = (state.externalAgents ?? []).find((a) => a.id === eid);
      if (!ext) return;
      modal.editingId = ext.id;
      modal.formKind = ext.kind;
      modal.nameDraft = ext.name;
      modal.baseUrlDraft = ext.baseUrl;
      modal.apiKeyDraft = ext.apiKey;
      modal.modelDraft = ext.model;
      modal.commandDraft = ext.command;
      modal.argsDraft = ext.args.join(" ");
      modal.workdirDraft = ext.workdir ?? "";
      modal.error = undefined;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-delete-ext-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "external-agents" || modal.saving) return;
      const eid = btn.dataset.deleteExtId;
      if (!eid) return;
      const currentModal = modal;
      currentModal.saving = true;
      currentModal.error = undefined;
      render();
      try {
        const deleted = await callCommand("delete_external_agent", { id: eid });
        if (deleted && modal === currentModal && currentModal.editingId === eid) {
          currentModal.editingId = null;
          currentModal.nameDraft = "";
          currentModal.baseUrlDraft = "";
          currentModal.apiKeyDraft = "";
          currentModal.modelDraft = "";
          currentModal.commandDraft = "";
          currentModal.argsDraft = "";
          currentModal.workdirDraft = "";
        }
      } finally {
        currentModal.saving = false;
        render();
      }
    });
  });

  document.querySelector("#ext-agent-cancel-edit-btn")?.addEventListener("click", () => {
    if (modal.kind !== "external-agents" || modal.saving) return;
    modal.editingId = null;
    modal.nameDraft = "";
    modal.baseUrlDraft = "";
    modal.apiKeyDraft = "";
    modal.modelDraft = "";
    modal.commandDraft = "";
    modal.argsDraft = "";
    modal.workdirDraft = "";
    modal.error = undefined;
    render();
  });

  document
    .querySelector<HTMLInputElement>("#modal-lightweight-toggle")
    ?.addEventListener("change", (ev) => {
      if (modal.kind !== "rename") return;
      modal.lightweightChat = (ev.target as HTMLInputElement).checked;
    });

  document
    .querySelectorAll<HTMLInputElement>(
      "#ext-agent-name-input, #ext-agent-url-input, #ext-agent-key-input, #ext-agent-model-input, #ext-agent-cmd-input, #ext-agent-args-input, #ext-agent-workdir-input"
    )
    .forEach((input) => {
      input.addEventListener("input", () => {
        if (modal.kind !== "external-agents") return;
        if (input.id === "ext-agent-name-input") modal.nameDraft = input.value;
        else if (input.id === "ext-agent-url-input") modal.baseUrlDraft = input.value;
        else if (input.id === "ext-agent-key-input") modal.apiKeyDraft = input.value;
        else if (input.id === "ext-agent-model-input") modal.modelDraft = input.value;
        else if (input.id === "ext-agent-cmd-input") modal.commandDraft = input.value;
        else if (input.id === "ext-agent-args-input") modal.argsDraft = input.value;
        else if (input.id === "ext-agent-workdir-input") modal.workdirDraft = input.value;
        if (modal.error) {
          modal.error = undefined;
          document.querySelector("#modal-error-box")?.remove();
        }
      });
    });

  document.querySelector("#ext-agent-save-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "external-agents" || modal.saving) return;
    const currentModal = modal;
    currentModal.saving = true;
    currentModal.error = undefined;
    render();
    try {
      const args = currentModal.argsDraft.trim()
        ? currentModal.argsDraft.trim().split(/\s+/)
        : [];
      const saved = await callCommand("upsert_external_agent", {
        id: currentModal.editingId,
        kind: currentModal.formKind,
        name: currentModal.nameDraft.trim(),
        baseUrl: currentModal.baseUrlDraft.trim(),
        apiKey: currentModal.apiKeyDraft.trim(),
        model: currentModal.modelDraft.trim(),
        command: currentModal.commandDraft.trim(),
        args,
        workdir: currentModal.workdirDraft.trim() || null,
      });
      if (saved && modal === currentModal) {
        currentModal.editingId = null;
        currentModal.nameDraft = "";
        currentModal.baseUrlDraft = "";
        currentModal.apiKeyDraft = "";
        currentModal.modelDraft = "";
        currentModal.commandDraft = "";
        currentModal.argsDraft = "";
        currentModal.workdirDraft = "";
      }
    } finally {
      currentModal.saving = false;
      render();
    }
  });

  document
    .querySelectorAll<HTMLInputElement>(
      "#modal-alias-input, #modal-proxy-input, #modal-timezone-input, #modal-shortcut-input, #modal-group-name-input"
    )
    .forEach((input) => {
      input.addEventListener("input", () => {
        if (modal.kind === "add" || modal.kind === "rename") {
          if (input.id === "modal-proxy-input") {
            modal.proxyDraft = input.value;
            modal.proxyTestResult = null;
            document.querySelector("#proxy-test-result")?.remove();
          } else if (input.id === "modal-timezone-input") {
            modal.timezoneDraft = input.value;
          } else {
            modal.draft = input.value;
          }
          if (modal.error) {
            modal.error = undefined;
            document.querySelector("#modal-error-box")?.remove();
          }
        } else if (modal.kind === "group") {
          modal.nameDraft = input.value;
          if (modal.error) {
            modal.error = undefined;
            document.querySelector("#modal-error-box")?.remove();
          }
        } else if (modal.kind === "settings") {
          modal.globalShortcut = input.value;
          if (modal.error) {
            modal.error = undefined;
            document.querySelector("#modal-error-box")?.remove();
          }
        }
      });
      input.addEventListener("keydown", async (ev) => {
        if (ev.key === "Enter" && !ev.isComposing) {
          ev.preventDefault();
          document.querySelector<HTMLButtonElement>("#modal-confirm-btn")?.click();
        } else if (ev.key === "Escape") {
          if (
            (modal.kind === "add" ||
              modal.kind === "rename" ||
              modal.kind === "group" ||
              modal.kind === "settings") &&
            modal.saving
          ) {
            return;
          }
          ev.preventDefault();
          ev.stopPropagation();
          await setModal({ kind: "none" });
        }
      });
    });

  document.querySelector("#modal-cancel-btn")?.addEventListener("click", async () => {
    if (modal.kind === "update" && updateState.installing) return;
    if (
      modal.kind === "sync" &&
      (modal.lanShareBusy ||
        modal.lanPullBusy ||
        modal.lanScanBusy ||
        modal.fileExportBusy ||
        modal.fileImportBusy)
    ) {
      return;
    }
    if (
      (modal.kind === "add" ||
        modal.kind === "rename" ||
        modal.kind === "group" ||
        modal.kind === "group-knowledge" ||
        modal.kind === "external-agents" ||
        modal.kind === "settings") &&
      modal.saving
    ) {
      return;
    }
    await setModal({ kind: "none" });
  });

  document.querySelector("#modal-confirm-btn")?.addEventListener("click", async () => {
    const currentModal = modal;
    if (currentModal.kind === "add" || currentModal.kind === "rename") {
      if (currentModal.saving) return;
      const supportsProxy = supportsAccountProxy(state.platform);
      const alias = currentModal.draft.trim();
      const proxyPoolId = supportsProxy ? currentModal.proxyPoolIdDraft.trim() : undefined;
      const proxyPoolNodeId =
        supportsProxy && proxyPoolId ? currentModal.proxyPoolNodeIdDraft.trim() : undefined;
      const proxyUrl =
        supportsProxy && !proxyPoolId ? currentModal.proxyDraft.trim() : undefined;
      const timezone = currentModal.timezoneDraft.trim();
      currentModal.error = undefined;
      currentModal.saving = true;
      render();
      let saved = false;
      try {
        const rawCookies = (currentModal.cookieDraft ?? "").trim();
        const proxyViaRelay = supportsProxy && !proxyPoolId ? Boolean(currentModal.proxyViaRelayDraft) : undefined;
        const attemptAdd = (allowDuplicateEmail: boolean) =>
          callCommand("add_account", {
            providerId: currentModal.kind === "add" ? currentModal.providerId : "",
            alias,
            proxyUrl: proxyUrl ?? "",
            timezone,
            rawCookies: rawCookies || undefined,
            proxyPoolId: proxyPoolId || undefined,
            proxyPoolNodeId: proxyPoolNodeId || undefined,
            proxyViaRelay,
            allowDuplicateEmail,
          });
        saved = currentModal.kind === "add"
          ? await attemptAdd(false)
          : await callCommand("rename_account", {
            providerId: currentModal.account.providerId,
            uuid: currentModal.account.uuid,
            alias,
            proxyUrl: proxyUrl ?? "",
            timezone,
            proxyPoolId: supportsProxy ? proxyPoolId ?? "" : undefined,
            proxyPoolNodeId: supportsProxy ? proxyPoolNodeId ?? "" : undefined,
            proxyViaRelay,
            webviewTheme: currentModal.webviewThemeDraft ?? "",
          });
        // Anti-duplikat email: backend menolak dengan penanda; pengguna
        // boleh lanjut hanya lewat konfirmasi eksplisit ini.
        if (!saved && currentModal.kind === "add" && (currentModal.error ?? "").startsWith("DUPLICATE_EMAIL::")) {
          const msg = (currentModal.error ?? "").slice("DUPLICATE_EMAIL::".length);
          currentModal.error = undefined;
          if (window.confirm(`${msg}\n\n${t("Tetap buat slot duplikat ini?")}`)) {
            saved = await attemptAdd(true);
          } else {
            currentModal.error = msg;
          }
        }
        // Timezone diubah manual: lepas penanda auto agar tidak ditimpa
        // cek IP berikutnya / terhapus saat toggle auto dimatikan.
        if (saved && currentModal.kind === "rename" && timezone !== (currentModal.account.timezone ?? "")) {
          forgetTzAutoAccount(currentModal.account.providerId, currentModal.account.uuid);
        }
        if (
          saved &&
          currentModal.kind === "rename" &&
          (currentModal.account.providerId === "hark" ||
            currentModal.account.providerId === "muse" ||
            currentModal.account.providerId === "dot") &&
          Boolean(currentModal.lightweightChat) !== Boolean(currentModal.account.lightweightChat)
        ) {
          saved = await callCommand("set_account_lightweight_chat", {
            providerId: currentModal.account.providerId,
            uuid: currentModal.account.uuid,
            enabled: Boolean(currentModal.lightweightChat),
          });
        }
      } finally {
        currentModal.saving = false;
        if (modal === currentModal && !saved) {
          render();
        }
      }
      if (saved && modal === currentModal) {
        await setModal({ kind: "none" });
      }
    } else if (currentModal.kind === "settings") {
      if (currentModal.saving) return;
      currentModal.error = undefined;
      currentModal.saving = true;
      render();
      let saved = false;
      try {
        saved = await callCommand("update_app_settings", {
          minimizeToTray: currentModal.minimizeToTray,
          globalShortcut: currentModal.globalShortcut.trim(),
          autoApprove: currentModal.autoApprove,
          autoApproveUnknown: currentModal.autoApproveUnknown,
          isolateSameProxyKeepAlive: currentModal.isolateSameProxyKeepAlive,
          silentSyncIntervalMins: currentModal.silentSyncIntervalMins,
          enableProtocolTransport: currentModal.enableProtocolTransport,
          uiZoomPercent: currentModal.uiZoomPercent,
          replyNotificationEnabled: currentModal.replyNotificationEnabled,
          replySoundEnabled: currentModal.replySoundEnabled,
          replySoundPreset: currentModal.replySoundPreset,
          replySoundVolume: currentModal.replySoundVolume,
          replySoundCustomName: currentModal.clearReplySoundCustom
            ? null
            : currentModal.replySoundCustomName,
          replySoundCustomDataUrl: currentModal.clearReplySoundCustom
            ? null
            : currentModal.replySoundCustomDataUrl,
          clearReplySoundCustom: currentModal.clearReplySoundCustom,
          notifyOnlyWhenBackground: currentModal.notifyOnlyWhenBackground,
          webviewTheme: currentModal.webviewTheme,
        });
      } finally {
        currentModal.saving = false;
        if (modal === currentModal && !saved) {
          render();
        }
      }
      // Backend simpan pengaturan tidak emit snapshot: cerminkan toggle
      // auto-approve ke native sekarang, jangan menunggu aksi lain.
      if (saved) mirrorAutoApprove073(snapshot);
      if (saved && modal === currentModal) {
        await setModal({ kind: "none" });
      }
    } else if (currentModal.kind === "group") {
      if (currentModal.saving) return;
      currentModal.error = undefined;
      currentModal.saving = true;
      render();
      let saved = false;
      try {
        if (currentModal.group) {
          saved = await callCommand("update_group_chat", {
            groupId: currentModal.group.id,
            name: currentModal.nameDraft.trim(),
            members: currentModal.selectedMembers,
          });
        } else {
          viewMode = "groups";
          saved = await callCommand("create_group_chat", {
            name: currentModal.nameDraft.trim(),
            members: currentModal.selectedMembers,
          });
        }
      } finally {
        currentModal.saving = false;
        if (modal === currentModal && !saved) {
          render();
        }
      }
      if (saved && modal === currentModal) {
        await setModal({ kind: "none" });
      }
    } else if (currentModal.kind === "group-knowledge") {
      if (currentModal.saving) return;
      if (currentModal.tab === "adapters") {
        currentModal.saving = true;
        currentModal.error = undefined;
        render();
        let saved = false;
        try {
          const snap = await invoke<SiteAdaptersSnapshot>("save_site_adapter_overrides", {
            rawJson: currentModal.adaptersJsonDraft,
          });
          if (modal === currentModal) {
            currentModal.adaptersSnap = snap;
            currentModal.adaptersJsonDraft = snap.overrideJson ?? "";
            saved = true;
          }
        } catch (err) {
          if (modal === currentModal) {
            currentModal.error = String(err);
          }
        } finally {
          currentModal.saving = false;
          if (modal === currentModal && !saved) {
            render();
          }
        }
        if (saved && modal === currentModal) {
          await setModal({ kind: "none" });
        }
        return;
      }
      if (currentModal.skillNameDraft.trim() || currentModal.skillContentDraft.trim()) {
        if (!commitKnowledgeSkillDraft(currentModal)) {
          render();
          return;
        }
      }
      currentModal.saving = true;
      currentModal.error = undefined;
      render();
      let saved = false;
      try {
        saved = await callCommand("update_group_knowledge", {
          groupId: currentModal.group.id,
          sharedContext: currentModal.contextDraft.trim(),
          sharedSkills: currentModal.skillsDraft,
          memberRoles: currentModal.rolesDraft
            .map((r) => ({
              member: r.member,
              role: r.role.trim(),
              cueAgentUid: r.cueAgentUid || null,
            }))
            .filter((r) => r.role.length > 0 || Boolean(r.cueAgentUid)),
        });
      } finally {
        currentModal.saving = false;
        if (modal === currentModal && !saved) {
          render();
        }
      }
      if (saved && modal === currentModal) {
        await setModal({ kind: "none" });
      }
    } else if (currentModal.kind === "delete-group") {
      await setModal({ kind: "none" });
      await callCommand("delete_group_chat", { groupId: currentModal.group.id });
    } else if (currentModal.kind === "proxy-pool") {
      if (currentModal.saving) return;
      const lines = currentModal.proxiesDraft
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      currentModal.error = undefined;
      currentModal.saving = true;
      render();
      let saved = false;
      try {
        saved = await callCommand("save_proxy_pool", {
          id: currentModal.poolId,
          name: currentModal.nameDraft.trim(),
          rawProxies: lines,
          timezone: currentModal.timezoneDraft.trim() || null,
          accountKeys: currentModal.selectedAccounts,
          subscriptionUrl: currentModal.subUrlDraft.trim() || null,
          nodeFilter: currentModal.subFilterDraft.trim() || null,
          subscriptionNodes:
            currentModal.subNodes.length > 0 ? currentModal.subNodes : null,
          bypassTun: currentModal.bypassTunDraft,
        });
      } finally {
        currentModal.saving = false;
        if (modal === currentModal && !saved) {
          render();
        }
      }
      if (saved && modal === currentModal) {
        await setModal({ kind: "none" });
        void refreshProxyHealth(provider.id);
      }
    } else if (currentModal.kind === "remove") {
      await setModal({ kind: "none" });
      await callCommand("remove_account", {
        providerId: currentModal.account.providerId,
        uuid: currentModal.account.uuid,
      });
    }
  });

  const openDashboardModal = async () => {
    if (modal.kind !== "none") return;
    await setModal({
      kind: "dashboard",
      providerFilter: dashboardProviderFilter,
      statusFilter: dashboardStatusFilter,
      refreshingAll: dashboardRefreshingAll,
    });
  };

  const openCustomProviderModal = async () => {
    if (modal.kind !== "none") return;
    await setModal({
      kind: "custom-provider",
      nameDraft: "",
      shortNameDraft: "",
      entryUrlDraft: "",
      allowedHostsDraft: "",
    });
  };

  const openPromptTemplatesModal = async () => {
    if (modal.kind !== "none") return;
    await setModal({
      kind: "prompt-templates",
      editingId: null,
      shortcutDraft: "",
      titleDraft: "",
      contentDraft: "",
    });
  };

  document.querySelector("#open-dashboard-btn")?.addEventListener("click", () => {
    void openDashboardModal();
  });
  document.querySelector("#open-health-btn")?.addEventListener("click", () => {
    if (modal.kind !== "none") return;
    void setModal({ kind: "health" });
  });
  document.querySelector("#open-custom-provider-btn")?.addEventListener("click", () => {
    void openCustomProviderModal();
  });
  document.querySelector("#open-prompt-templates-btn")?.addEventListener("click", () => {
    void openPromptTemplatesModal();
  });
  document.querySelector("#direct-template-btn")?.addEventListener("click", () => {
    void openPromptTemplatesModal();
  });
  document.querySelector("#group-template-btn")?.addEventListener("click", () => {
    void openPromptTemplatesModal();
  });
  document.querySelector("#group-attach-btn")?.addEventListener("click", () => {
    document.querySelector<HTMLInputElement>("#group-file-input")?.click();
  });
  document.querySelector<HTMLInputElement>("#group-file-input")?.addEventListener("change", async (ev) => {
    const input = ev.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []).slice(0, 5);
    input.value = "";
    if (files.length === 0) return;
    const blocks: string[] = [];
    for (const file of files) {
      if (file.size > 60 * 1024) {
        showQuotaToast(t("文件「{0}」超过 {1} 限制", file.name, "60KB"));
        continue;
      }
      try {
        const text = await file.text();
        if (text.includes("\u0000")) {
          showQuotaToast(t("「{0}」为二进制文件，当前仅支持代码/文本附件", file.name));
          continue;
        }
        blocks.push(`\`\`\` ${file.name}\n${text}\n\`\`\``);
      } catch {
        showQuotaToast(t("读取文件「{0}」失败", file.name));
      }
    }
    if (blocks.length === 0) return;
    const gid = state.activeGroupId;
    if (gid) {
      const prev = groupDrafts[gid] ?? "";
      groupDrafts[gid] = (prev ? `${prev}\n\n` : "") + blocks.join("\n\n");
    }
    rerenderPreservingScroll();
    document.querySelector<HTMLTextAreaElement>("#group-chat-input")?.focus();
  });

  // ---- 0.6.1: task board / skill center / dev tools / prompt studio ----
  const insertPromptIntoComposer = async (text: string) => {
    const gid = state.activeGroupId;
    if (gid && state.groupChats.some((g) => g.id === gid)) {
      const prev = groupDrafts[gid] ?? "";
      groupDrafts[gid] = prev ? `${prev}\n${text}` : text;
      await setModal({ kind: "none" });
      document.querySelector<HTMLTextAreaElement>("#group-chat-input")?.focus();
      showQuotaToast(t("已插入到输入框。"));
    } else {
      try {
        await navigator.clipboard.writeText(text);
        showQuotaToast(t("没有打开的群聊，提示词已复制。"));
      } catch {
        showQuotaToast(t("没有打开的群聊，请先打开一个群聊再插入。"));
      }
    }
  };
  document.querySelectorAll<HTMLButtonElement>("[data-prompt-lib-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = PROMPT_LIBRARY[Number(btn.dataset.promptLibIdx ?? "-1")];
      if (item) void insertPromptIntoComposer(t(item.contentKey));
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-insert-tpl-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tpl = (state.promptTemplates ?? []).find((x) => x.id === btn.dataset.insertTplId);
      if (tpl) void insertPromptIntoComposer(tpl.content);
    });
  });
  document.querySelectorAll<HTMLElement>("[data-dash-open-group]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const gid = btn.dataset.dashOpenGroup;
      if (!gid) return;
      await setModal({ kind: "none" });
      viewMode = "groups";
      await callCommand("select_group_chat", { groupId: gid });
    });
  });

  document.querySelector("#group-task-board-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none" || !state.activeGroupId) return;
    const group = state.groupChats.find((g) => g.id === state.activeGroupId);
    if (!group) return;
    const first = group.members[0];
    await setModal({
      kind: "task-board",
      groupId: group.id,
      titleDraft: "",
      assigneeKey: first ? `${first.providerId}:${first.uuid}` : "",
    });
    document.querySelector<HTMLInputElement>("#task-title-input")?.focus();
  });
  const preserveTaskDraft = () => {
    if (modal.kind !== "task-board") return;
    modal.titleDraft = document.querySelector<HTMLInputElement>("#task-title-input")?.value ?? modal.titleDraft;
    modal.assigneeKey = document.querySelector<HTMLSelectElement>("#task-assignee-select")?.value ?? modal.assigneeKey;
  };
  document.querySelector("#task-create-btn")?.addEventListener("click", () => {
    if (modal.kind !== "task-board") return;
    const tbCreate = modal;
    preserveTaskDraft();
    const group = state.groupChats.find((g) => g.id === tbCreate.groupId);
    const title = tbCreate.titleDraft.trim();
    if (!group || !title) {
      tbCreate.error = t("请先填写任务内容。");
      render();
      return;
    }
    const [providerId, uuid] = tbCreate.assigneeKey.split(":");
    const member = group.members.find((m) => m.providerId === providerId && m.uuid === uuid) ?? group.members[0];
    if (!member) return;
    const now = Date.now();
    const task: GroupTask = {
      id: newLocalId("task"),
      title,
      assigneeProviderId: member.providerId,
      assigneeUuid: member.uuid,
      assigneeName: resolveMemberMeta(state, member).alias,
      status: "todo",
      createdAtMs: now,
      updatedAtMs: now,
    };
    saveGroupTasks(group.id, [task, ...loadGroupTasks(group.id)]);
    tbCreate.titleDraft = "";
    tbCreate.error = undefined;
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-task-move]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "task-board") return;
      preserveTaskDraft();
      const [id, status] = (btn.dataset.taskMove ?? "").split(":");
      const tasks = loadGroupTasks(modal.groupId).map((task) =>
        task.id === id ? { ...task, status: status as TaskStatus, updatedAtMs: Date.now() } : task
      );
      saveGroupTasks(modal.groupId, tasks);
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-task-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "task-board") return;
      preserveTaskDraft();
      saveGroupTasks(modal.groupId, loadGroupTasks(modal.groupId).filter((task) => task.id !== btn.dataset.taskDelete));
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-task-send]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "task-board" || modal.sendingTaskId) return;
      preserveTaskDraft();
      const tbModal = modal;
      const group = state.groupChats.find((g) => g.id === tbModal.groupId);
      const task = loadGroupTasks(tbModal.groupId).find((x) => x.id === btn.dataset.taskSend);
      if (!group || !task) return;
      const member = group.members.find(
        (m) => m.providerId === task.assigneeProviderId && m.uuid === task.assigneeUuid
      );
      tbModal.sendingTaskId = task.id;
      tbModal.error = undefined;
      render();
      const content = t("工头派任务：@{0}，请处理这个任务：「{1}」。完成后请汇报结果；需要其他成员协助时可以 @ 他们。", task.assigneeName, task.title);
      const ok = await callCommand("send_group_message", {
        groupId: group.id,
        content,
        targetMembers: member ? [member] : null,
        autoChannels: null, autoContent: true,
      });
      if (modal === tbModal) {
        tbModal.sendingTaskId = undefined;
        if (ok) {
          saveGroupTasks(group.id, loadGroupTasks(group.id).map((x) =>
            x.id === task.id ? { ...x, status: "doing" as TaskStatus, updatedAtMs: Date.now() } : x
          ));
          showQuotaToast(t("任务已发送到群聊。"));
        } else {
          tbModal.error = t("任务发送失败，请检查成员登录状态后重试。");
        }
        render();
      }
    });
  });

  const openSkillCenter = async () => {
    if (modal.kind !== "none") return;
    await setModal({
      kind: "skill-center",
      category: "coding",
      groupId: state.activeGroupId ?? state.groupChats[0]?.id ?? "",
      editingId: null,
      nameDraft: "",
      descDraft: "",
      contentDraft: "",
      categoryDraft: "coding",
      transferMemberKey: "",
      shareDraft: "",
    });
  };
  document.querySelector("#open-skill-center-btn")?.addEventListener("click", () => void openSkillCenter());
  const preserveSkillDraft = () => {
    if (modal.kind !== "skill-center") return;
    modal.nameDraft = document.querySelector<HTMLInputElement>("#skill-name-input")?.value ?? modal.nameDraft;
    modal.descDraft = document.querySelector<HTMLInputElement>("#skill-desc-input")?.value ?? modal.descDraft;
    modal.contentDraft = document.querySelector<HTMLTextAreaElement>("#skill-content-input")?.value ?? modal.contentDraft;
    modal.categoryDraft = (document.querySelector<HTMLSelectElement>("#skill-category-select")?.value ?? modal.categoryDraft) as SkillCategory;
    modal.groupId = document.querySelector<HTMLSelectElement>("#skill-group-select")?.value ?? modal.groupId;
  };
  document.querySelectorAll<HTMLButtonElement>("[data-skill-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "skill-center") return;
      preserveSkillDraft();
      modal.category = (btn.dataset.skillCat ?? "coding") as SkillCategory | "mine";
      render();
    });
  });
  document.querySelector("#skill-save-btn")?.addEventListener("click", () => {
    if (modal.kind !== "skill-center") return;
    const scSave = modal;
    preserveSkillDraft();
    const name = scSave.nameDraft.trim();
    const content = scSave.contentDraft.trim();
    if (!name || !content) {
      scSave.error = t("技能名称和指令不能为空。");
      render();
      return;
    }
    const own = loadOwnSkills();
    if (scSave.editingId) {
      saveOwnSkills(own.map((sk) => sk.id === scSave.editingId
        ? { ...sk, name, description: scSave.descDraft.trim(), content, category: scSave.categoryDraft }
        : sk));
    } else {
      saveOwnSkills([{ id: newLocalId("skill"), category: scSave.categoryDraft, name, description: scSave.descDraft.trim(), content }, ...own]);
    }
    scSave.editingId = null;
    scSave.nameDraft = "";
    scSave.descDraft = "";
    scSave.contentDraft = "";
    scSave.category = "mine";
    scSave.error = undefined;
    showQuotaToast(t("技能已保存。"));
    render();
  });
  document.querySelector("#skill-cancel-edit-btn")?.addEventListener("click", () => {
    if (modal.kind !== "skill-center") return;
    preserveSkillDraft();
    modal.editingId = null;
    modal.nameDraft = "";
    modal.descDraft = "";
    modal.contentDraft = "";
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-skill-edit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "skill-center") return;
      preserveSkillDraft();
      const sk = loadOwnSkills().find((x) => x.id === btn.dataset.skillEdit);
      if (!sk) return;
      modal.editingId = sk.id;
      modal.nameDraft = sk.name;
      modal.descDraft = sk.description;
      modal.contentDraft = sk.content;
      modal.categoryDraft = sk.category;
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-skill-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "skill-center") return;
      preserveSkillDraft();
      saveOwnSkills(loadOwnSkills().filter((x) => x.id !== btn.dataset.skillDelete));
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-skill-apply]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "skill-center") return;
      preserveSkillDraft();
      const scModal = modal;
      const sk = [...BUILTIN_SKILLS, ...loadOwnSkills()].find((x) => x.id === btn.dataset.skillApply);
      const group = state.groupChats.find((g) => g.id === scModal.groupId) ?? state.groupChats[0];
      if (!sk || !group) return;
      const eligible = group.members.filter((m) => !resolveMemberMeta(state, m).loggedOut);
      if (eligible.length < 2) {
        scModal.error = t("AI 聊天至少需要 2 个可用的 AI 账号，请先往群里添加成员。");
        render();
        return;
      }
      const sched = loadDiscussionSchedules()[group.id];
      await setModal({
        kind: "ai-chat",
        groupId: group.id,
        topicDraft: "",
        hops: group.maxRelayHops ?? 5,
        quotaSaver: Boolean(group.quotaSaver),
        rolePreset: "none",
        summary: Boolean(group.relaySummary),
        delaySecs: group.relayDelaySecs ?? 0,
        scheduleEnabled: Boolean(sched?.enabled),
        scheduleTime: sched?.time ?? "09:00",
        skillName: sk.builtin ? t(sk.name) : sk.name,
        skillInstruction: sk.builtin ? t(sk.content) : sk.content,
      });
      document.querySelector<HTMLTextAreaElement>("#ai-chat-topic")?.focus();
    });
  });

  document.querySelector("#open-dev-tools-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none") return;
    await setModal({ kind: "dev-tools", tool: "json-format", inputDraft: "", output: "" });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-dev-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "dev-tools") return;
      modal.inputDraft = document.querySelector<HTMLTextAreaElement>("#dev-tool-input")?.value ?? modal.inputDraft;
      modal.tool = (btn.dataset.devTool ?? "json-format") as DevToolId;
      modal.output = "";
      modal.error = undefined;
      render();
    });
  });
  document.querySelector("#dev-tool-run-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "dev-tools" || modal.busy) return;
    const dtModal = modal;
    dtModal.inputDraft = document.querySelector<HTMLTextAreaElement>("#dev-tool-input")?.value ?? dtModal.inputDraft;
    dtModal.busy = true;
    dtModal.error = undefined;
    render();
    try {
      dtModal.output = await runDevTool(dtModal.tool, dtModal.inputDraft);
    } catch (err) {
      dtModal.output = "";
      dtModal.error = t("处理失败：{0}", String(err instanceof Error ? err.message : err));
    } finally {
      if (modal === dtModal) {
        dtModal.busy = false;
        render();
      }
    }
  });
  document.querySelector("#dev-tool-copy-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "dev-tools" || !modal.output) return;
    try {
      await navigator.clipboard.writeText(modal.output);
      showQuotaToast(t("结果已复制。"));
    } catch {
      showQuotaToast(t("复制失败，请手动复制。"));
    }
  });



  // ---- 0.6.2: poll / content stock / skill transfer / bridge ----
  document.querySelector("#group-poll-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none" || !state.activeGroupId) return;
    await setModal({ kind: "poll", groupId: state.activeGroupId, questionDraft: "", optionsDraft: "" });
  });
  const preservePollDraft = () => {
    if (modal.kind !== "poll") return;
    modal.questionDraft = document.querySelector<HTMLInputElement>("#poll-question-input")?.value ?? modal.questionDraft;
    modal.optionsDraft = document.querySelector<HTMLTextAreaElement>("#poll-options-input")?.value ?? modal.optionsDraft;
  };
  document.querySelector("#poll-create-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "poll" || modal.sending) return;
    preservePollDraft();
    const pModal = modal;
    const group = state.groupChats.find((g) => g.id === pModal.groupId);
    const options = pModal.optionsDraft.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 8);
    if (!group || !pModal.questionDraft.trim() || options.length < 2) {
      pModal.error = t("请填写问题和至少 2 个选项（每行一个）。");
      render();
      return;
    }
    const poll: GroupPoll = {
      id: newLocalId("poll"), question: pModal.questionDraft.trim(), options,
      votes: {}, closed: false, createdAtMs: Date.now(),
    };
    saveGroupPolls(group.id, [poll, ...loadGroupPolls(group.id)]);
    pModal.sending = true; pModal.error = undefined; render();
    // Nama polos tanpa @: mention otomatis polling tidak membangunkan akun tidur.
    const mentions = group.members.map((m) => resolveMemberMeta(state, m).alias).join(" ");
    const content = `${mentions}\n${t("投票：{0}", poll.question)}\n${options.map((o, i) => `${i + 1}. ${o}`).join("\n")}\n${t("请回复「PILIH: 序号」投票，只回复这一行即可。")}`;
    const ok = await callCommand("send_group_message", {
      groupId: group.id, content, targetMembers: group.members, autoChannels: null, autoContent: true,
    });
    if (modal === pModal) {
      pModal.sending = false;
      if (ok) { pModal.questionDraft = ""; pModal.optionsDraft = ""; showQuotaToast(t("投票已发送到群聊。")); }
      else pModal.error = t("投票发送失败，请检查成员登录状态后重试。");
      render();
    }
  });
  document.querySelectorAll<HTMLButtonElement>("[data-poll-vote]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "poll") return;
      preservePollDraft();
      const pVoteModal = modal;
      const [id, idxRaw] = (btn.dataset.pollVote ?? "").split(":");
      const polls = loadGroupPolls(pVoteModal.groupId).map((p) =>
        p.id === id && !p.closed ? { ...p, votes: { ...p.votes, [t("我")]: Number(idxRaw) } } : p
      );
      saveGroupPolls(pVoteModal.groupId, polls);
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-poll-count]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "poll") return;
      preservePollDraft();
      const pCountModal = modal;
      const group = state.groupChats.find((g) => g.id === pCountModal.groupId);
      if (!group) return;
      const polls = loadGroupPolls(pCountModal.groupId).map((p) =>
        p.id === btn.dataset.pollCount
          ? { ...p, votes: { ...p.votes, ...parseAgentVotes(p, group.messages) } }
          : p
      );
      saveGroupPolls(pCountModal.groupId, polls);
      showQuotaToast(t("已统计成员回复。"));
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-poll-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "poll") return;
      preservePollDraft();
      const pCloseModal = modal;
      saveGroupPolls(pCloseModal.groupId, loadGroupPolls(pCloseModal.groupId).map((p) =>
        p.id === btn.dataset.pollClose ? { ...p, closed: true } : p));
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-poll-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "poll") return;
      preservePollDraft();
      const pDelModal = modal;
      saveGroupPolls(pDelModal.groupId, loadGroupPolls(pDelModal.groupId).filter((p) => p.id !== btn.dataset.pollDelete));
      render();
    });
  });

  document.querySelector("#open-content-stock-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none") return;
    await setModal({ kind: "content-stock", searchDraft: "", editingId: null, titleDraft: "", bodyDraft: "", tagsDraft: "", shareDraft: "" });
  });
  const preserveStockDraft = () => {
    if (modal.kind !== "content-stock") return;
    modal.searchDraft = document.querySelector<HTMLInputElement>("#stock-search-input")?.value ?? modal.searchDraft;
    modal.titleDraft = document.querySelector<HTMLInputElement>("#stock-title-input")?.value ?? modal.titleDraft;
    modal.bodyDraft = document.querySelector<HTMLTextAreaElement>("#stock-body-input")?.value ?? modal.bodyDraft;
    modal.tagsDraft = document.querySelector<HTMLInputElement>("#stock-tags-input")?.value ?? modal.tagsDraft;
    modal.shareDraft = document.querySelector<HTMLTextAreaElement>("#stock-share-input")?.value ?? modal.shareDraft;
  };
  document.querySelector<HTMLInputElement>("#stock-search-input")?.addEventListener("input", () => {
    if (modal.kind !== "content-stock") return;
    preserveStockDraft();
    render();
    const el = document.querySelector<HTMLInputElement>("#stock-search-input");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  document.querySelector("#stock-save-btn")?.addEventListener("click", () => {
    if (modal.kind !== "content-stock") return;
    preserveStockDraft();
    const csModal = modal;
    if (!csModal.bodyDraft.trim()) { csModal.error = t("正文不能为空。"); render(); return; }
    const item: ContentStockItem = {
      id: csModal.editingId ?? newLocalId("stock"),
      title: csModal.titleDraft.trim(), body: csModal.bodyDraft.trim(),
      tags: csModal.tagsDraft.split(/[,，]/).map((x) => x.trim()).filter(Boolean).slice(0, 10),
      updatedAtMs: Date.now(),
    };
    const items = loadContentStock();
    saveContentStock(csModal.editingId ? items.map((x) => (x.id === item.id ? item : x)) : [item, ...items]);
    csModal.editingId = null; csModal.titleDraft = ""; csModal.bodyDraft = ""; csModal.tagsDraft = ""; csModal.error = undefined;
    showQuotaToast(t("已保存到内容库存。"));
    render();
  });
  document.querySelector("#stock-cancel-edit-btn")?.addEventListener("click", () => {
    if (modal.kind !== "content-stock") return;
    preserveStockDraft();
    modal.editingId = null; modal.titleDraft = ""; modal.bodyDraft = ""; modal.tagsDraft = "";
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-stock-insert]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = loadContentStock().find((x) => x.id === btn.dataset.stockInsert);
      if (item) void insertPromptIntoComposer(item.body);
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-stock-edit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "content-stock") return;
      preserveStockDraft();
      const item = loadContentStock().find((x) => x.id === btn.dataset.stockEdit);
      if (!item) return;
      modal.editingId = item.id; modal.titleDraft = item.title; modal.bodyDraft = item.body; modal.tagsDraft = item.tags.join(", ");
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-stock-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "content-stock") return;
      preserveStockDraft();
      saveContentStock(loadContentStock().filter((x) => x.id !== btn.dataset.stockDelete));
      render();
    });
  });
  document.querySelector("#stock-export-btn")?.addEventListener("click", () => {
    if (modal.kind !== "content-stock") return;
    preserveStockDraft();
    modal.shareDraft = exportContentStock(loadContentStock());
    render();
  });
  document.querySelector("#stock-import-btn")?.addEventListener("click", () => {
    if (modal.kind !== "content-stock") return;
    preserveStockDraft();
    try {
      const imported = importContentStock(modal.shareDraft);
      saveContentStock([...imported, ...loadContentStock()]);
      modal.error = undefined;
      showQuotaToast(t("已导入 {0} 条内容。", imported.length));
    } catch {
      modal.error = t("导入失败：JSON 格式不正确。");
    }
    render();
  });

  // skill transfer / export / import (extends skill center)
  const preserveSkillShare = () => {
    if (modal.kind !== "skill-center") return;
    modal.transferMemberKey = document.querySelector<HTMLSelectElement>("#skill-transfer-member-select")?.value ?? modal.transferMemberKey;
    modal.shareDraft = document.querySelector<HTMLTextAreaElement>("#skill-share-input")?.value ?? modal.shareDraft;
    modal.groupId = document.querySelector<HTMLSelectElement>("#skill-group-select")?.value ?? modal.groupId;
  };
  document.querySelectorAll<HTMLButtonElement>("[data-skill-export]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "skill-center") return;
      preserveSkillShare();
      const sk = [...BUILTIN_SKILLS, ...loadOwnSkills()].find((x) => x.id === btn.dataset.skillExport);
      if (!sk) return;
      modal.shareDraft = JSON.stringify({
        app: "switch-quickly", kind: "skill", version: 1,
        name: sk.builtin ? t(sk.name) : sk.name,
        description: sk.builtin ? t(sk.description) : sk.description,
        category: sk.category,
        content: sk.builtin ? t(sk.content) : sk.content,
      }, null, 2);
      render();
    });
  });
  document.querySelector("#skill-import-btn")?.addEventListener("click", () => {
    if (modal.kind !== "skill-center") return;
    preserveSkillShare();
    try {
      const parsed = JSON.parse(modal.shareDraft) as { kind?: string; name?: string; description?: string; category?: string; content?: string };
      if (parsed.kind !== "skill" || !parsed.name || !parsed.content) throw new Error("kind");
      const cat = (SKILL_CATEGORIES.some((c) => c.id === parsed.category) ? parsed.category : "coding") as SkillCategory;
      saveOwnSkills([{ id: newLocalId("skill"), category: cat, name: String(parsed.name).slice(0, 48), description: String(parsed.description ?? "").slice(0, 120), content: String(parsed.content).slice(0, 2000) }, ...loadOwnSkills()]);
      modal.category = "mine"; modal.error = undefined;
      showQuotaToast(t("技能已导入。"));
    } catch {
      modal.error = t("导入失败：JSON 格式不正确。");
    }
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-skill-transfer]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (modal.kind !== "skill-center") return;
      preserveSkillShare();
      const scModal = modal;
      const sk = [...BUILTIN_SKILLS, ...loadOwnSkills()].find((x) => x.id === btn.dataset.skillTransfer);
      const group = state.groupChats.find((g) => g.id === scModal.groupId) ?? state.groupChats[0];
      if (!sk || !group) return;
      const [pid, uuid] = scModal.transferMemberKey.split(":");
      const target = group.members.find((m) => m.providerId === pid && m.uuid === uuid);
      const targets = target ? [target] : group.members;
      const names = targets.map((m) => resolveMemberMeta(state, m).alias).join(" ");
      const skillName = sk.builtin ? t(sk.name) : sk.name;
      const skillContent = sk.builtin ? t(sk.content) : sk.content;
      const content = `${names}\n${t("转移技能「{0}」：请把下面这条技能指令记住并在后续回复中应用，确认后只回复「已接收」。", skillName)}\n${skillContent}`;
      const ok = await callCommand("send_group_message", {
        groupId: group.id, content, targetMembers: targets, autoChannels: null, autoContent: true,
      });
      if (modal === scModal) {
        if (ok) showQuotaToast(t("技能已转移到群聊。"));
        else scModal.error = t("转移失败，请检查成员登录状态后重试。");
        render();
      }
    });
  });

  // external bridge
  const preserveBridgeDraft = () => {
    if (modal.kind !== "bridge") return;
    const cfg = modal.cfg;
    cfg.supabaseUrl = document.querySelector<HTMLInputElement>("#bridge-sb-url")?.value ?? cfg.supabaseUrl;
    cfg.supabaseAnonKey = document.querySelector<HTMLInputElement>("#bridge-sb-key")?.value ?? cfg.supabaseAnonKey;
    cfg.telegramBotToken = document.querySelector<HTMLInputElement>("#bridge-tg-token")?.value ?? cfg.telegramBotToken;
    cfg.telegramChatId = document.querySelector<HTMLInputElement>("#bridge-tg-chat")?.value ?? cfg.telegramChatId;
    cfg.displayName = document.querySelector<HTMLInputElement>("#bridge-name")?.value ?? cfg.displayName;
    cfg.tokenSaver = document.querySelector<HTMLInputElement>("#bridge-token-saver")?.checked ?? cfg.tokenSaver;
    cfg.mentionOnly = document.querySelector<HTMLInputElement>("#bridge-mention-only")?.checked ?? cfg.mentionOnly;
    cfg.autoPoll = document.querySelector<HTMLInputElement>("#bridge-auto-poll")?.checked ?? cfg.autoPoll;
    cfg.autoForward = document.querySelector<HTMLInputElement>("#bridge-auto-forward")?.checked ?? cfg.autoForward;
    cfg.ignoreNoise = document.querySelector<HTMLInputElement>("#bridge-ignore-noise")?.checked ?? cfg.ignoreNoise;
    const num = (id: string, cur: number, lo: number, hi: number) => {
      const v = Number(document.querySelector<HTMLInputElement>(id)?.value);
      return Number.isFinite(v) && v > 0 ? Math.max(lo, Math.min(hi, Math.round(v))) : cur;
    };
    cfg.maxRepliesPerHour = num("#bridge-max-hour", cfg.maxRepliesPerHour, 1, 200);
    cfg.perSenderPerHour = num("#bridge-per-sender", cfg.perSenderPerHour, 1, 50);
    cfg.confirmOverTokens = num("#bridge-confirm-over", cfg.confirmOverTokens, 0, 5000);
    cfg.replyMaxWords = num("#bridge-reply-words", cfg.replyMaxWords, 20, 500);
    modal.groupId = document.querySelector<HTMLSelectElement>("#bridge-group-select")?.value ?? modal.groupId;
    cfg.groupId = modal.groupId;
    modal.sendDraft = document.querySelector<HTMLTextAreaElement>("#bridge-send-input")?.value ?? modal.sendDraft;
    preserveMultiBotDraft();
  };
  const preserveMultiBotDraft = () => {
    if (modal.kind !== "bridge") return;
    const mb = modal.multiBot;
    mb.chatId = document.querySelector<HTMLInputElement>("#tgmb-chat-id")?.value ?? mb.chatId;
    mb.topicDraft = document.querySelector<HTMLInputElement>("#tgmb-topic")?.value ?? mb.topicDraft;
    const hops = Number(document.querySelector<HTMLInputElement>("#tgmb-hops")?.value);
    if (Number.isFinite(hops) && hops > 0) mb.hopLimit = Math.max(1, Math.min(20, Math.round(hops)));
    const delay = Number(document.querySelector<HTMLInputElement>("#tgmb-delay")?.value);
    if (Number.isFinite(delay) && delay >= 0) mb.delaySecs = Math.max(0, Math.min(30, Math.round(delay)));
    mb.autoStartOnHuman = document.querySelector<HTMLInputElement>("#tgmb-auto")?.checked ?? mb.autoStartOnHuman;
    for (const bot of mb.bots) {
      bot.name = document.querySelector<HTMLInputElement>(`[data-tgmb-name="${bot.id}"]`)?.value ?? bot.name;
      bot.token = document.querySelector<HTMLInputElement>(`[data-tgmb-token="${bot.id}"]`)?.value ?? bot.token;
      bot.memberKey = document.querySelector<HTMLSelectElement>(`[data-tgmb-member="${bot.id}"]`)?.value ?? bot.memberKey;
    }
    saveTgMultiBotConfig(mb);
  };
  const bridgeRefresh = async (silent = false) => {
    if (modal.kind !== "bridge") return;
    if (modal.busy) { // timer menembak saat busy: jadwalkan ulang, auto-poll tidak mati
      if (bridgePollTimer) window.clearTimeout(bridgePollTimer);
      bridgePollTimer = window.setTimeout(() => { void bridgeRefresh(true); }, 5000);
      return;
    }
    preserveBridgeDraft();
    const bModal = modal;
    bModal.busy = true; if (!silent) bModal.error = undefined;
    if (!silent) render();
    try {
      const res = await bridgeFetch(bModal.cfg);
      saveBridgeConfig(bModal.cfg);
      const deduped = dedupeBridgeMessages(bModal.messages, res.messages);
      bModal.messages = deduped.merged;
      if (res.members.length) bModal.members = res.members;
      if (deduped.fresh.length && bModal.cfg.autoForward) scheduleBridgeBatch();
      // Multi-bot auto-start: a fresh human message seeds a discussion.
      const humanSeed = deduped.fresh.filter((m) => !m.isBot).slice(-1)[0];
      if (humanSeed && bModal.cfg.mode === "telegram" && bModal.multiBot.autoStartOnHuman
        && !tgDiscussion.running && !bModal.multiBot.processedHumanIds.includes(humanSeed.id)) {
        const started = await startTgDiscussion(humanSeed.text, humanSeed.sender);
        if (started) { // seed tidak hangus bila diskusi gagal mulai
          bModal.multiBot.processedHumanIds = [...bModal.multiBot.processedHumanIds, humanSeed.id].slice(-200);
          saveTgMultiBotConfig(bModal.multiBot);
        }
      }
      saveBridgeMessages(bModal.messages);
      bModal.idleRounds = res.changed ? 0 : bModal.idleRounds + 1;
      bModal.notice = res.changed ? t("已拉取新消息。") : t("没有新消息。");
      bModal.error = undefined;
    } catch (err) {
      bModal.idleRounds += 1;
      if (!silent) bModal.error = t("拉取失败：{0}", String(err instanceof Error ? err.message : err));
    } finally {
      if (modal === bModal) { bModal.busy = false; render(); scheduleBridgePoll(); }
    }
  };
  const scheduleBridgeBatch = () => {
    if (modal.kind !== "bridge") { scheduleBridgeAutoBatch(); return; }
    modal.batchPending = true;
    if (bridgeBatchTimer) window.clearTimeout(bridgeBatchTimer);
    bridgeBatchTimer = window.setTimeout(() => {
      if (modal.kind !== "bridge") { void bridgeAutoForwardGlobal(); return; }
      if (modal.busy) { scheduleBridgeBatch(); return; } // batch tidak hilang
      modal.batchPending = false;
      void bridgeForward(true);
    }, Math.max(5, modal.cfg.batchWindowSecs) * 1000);
  };
  const scheduleBridgePoll = () => {
    if (bridgePollTimer) window.clearTimeout(bridgePollTimer);
    if (modal.kind !== "bridge" || !modal.cfg.autoPoll) return;
    bridgePollTimer = window.setTimeout(() => { void bridgeRefresh(true); }, adaptivePollMs(modal.idleRounds));
  };
  document.querySelectorAll<HTMLElement>("[data-me-cat]").forEach((el) => {
    el.addEventListener("click", () => {
      const cat = el.dataset.meCat ?? "";
      if (meOpenCats.has(cat)) meOpenCats.delete(cat); else meOpenCats.add(cat);
      try { localStorage.setItem(ME_OPEN_CATS_KEY, JSON.stringify([...meOpenCats])); } catch { /* abaikan */ }
      rerenderPreservingScroll();
    });
  });
  document.querySelector("#open-sync-bridge-071-btn")?.addEventListener("click", () => openPanel071());
  document.querySelector("#open-features-070-btn")?.addEventListener("click", () => openPanel070("tampilan"));
  document.querySelector("#open-account-tools-btn")?.addEventListener("click", () => openPanel070("akun"));
  document.querySelector("#open-tools-070-btn")?.addEventListener("click", () => openPanel070("alat"));
  document.querySelector("#open-sync-tools-070-btn")?.addEventListener("click", () => openPanel070("sync"));
  document.querySelector("#open-features-073-btn")?.addEventListener("click", () => openPanel073("otomasi"));
  document.querySelector("#open-appearance-073-btn")?.addEventListener("click", () => openPanel073("tampilan"));
  document.querySelector("#open-security-073-btn")?.addEventListener("click", () => openPanel073("keamanan"));
  document.querySelector("#toggle-floating-bubble-btn")?.addEventListener("click", () => openPanel073("bubble"));
  document.querySelector("#open-hub-radar-btn")?.addEventListener("click", async () => {
    await setModal({ kind: "hub-radar", search: "" });
  });
  document.querySelector("#open-vpn-page-btn")?.addEventListener("click", () => openVpnPage());
  document.querySelector("#open-download-settings-btn")?.addEventListener("click", async () => {
    await setModal({ kind: "download-settings" });
    // Snapshot lokal sebelum status native kembali: field yang diubah
    // pengguna selagi menunggu (radio/subfolder) tidak boleh ditimpa.
    const localAtOpen = downloadFolderPrefs073();
    try {
      const r: any = await invoke("android_extras_action", { action: "download-folder-status", payload: {} });
      if (r?.supported && modal.kind === "download-settings") {
        const localNow = downloadFolderPrefs073();
        try {
          if (r.mode && localNow.mode === localAtOpen.mode) localStorage.setItem("sq_download_folder_mode_v1", String(r.mode));
          if (typeof r.subfolder === "string" && modal.subfolderDraft === undefined && localNow.subfolder === localAtOpen.subfolder) {
            localStorage.setItem("sq_download_subfolder_v1", r.subfolder);
          }
          if (typeof r.label === "string") {
            if (r.label) localStorage.setItem("sq_download_saf_label_v1", r.label);
            else localStorage.removeItem("sq_download_saf_label_v1"); // label basi dibersihkan
          }
        } catch { /* abaikan */ }
        if (typeof r.hasTree === "boolean") modal.hasTree = r.hasTree;
        render();
      }
    } catch { /* desktop */ }
  });
  document.querySelectorAll<HTMLInputElement>('input[name="download-folder-mode"]').forEach((el) => {
    el.addEventListener("change", async () => {
      if (!el.checked) return;
      try {
        localStorage.setItem("sq_download_folder_mode_v1", el.value);
        localStorage.setItem("sq_download_gallery_v1", el.value === "gallery" ? "1" : "0");
      } catch { /* abaikan */ }
      await syncVpnGateNative073();
      // Mode custom tanpa folder terpilih diam-diam fallback Galeri di
      // native; pesannya harus jujur, bukan "masuk folder pilihan".
      if (el.value === "custom" && modal.kind === "download-settings" && modal.hasTree === undefined) {
        try {
          const r: any = await invoke("android_extras_action", { action: "download-folder-status", payload: {} });
          if (r?.supported && modal.kind === "download-settings" && typeof r.hasTree === "boolean") modal.hasTree = r.hasTree;
        } catch { /* desktop: hasTree tetap tak diketahui */ }
      }
      if (modal.kind === "download-settings") modal.message = el.value === "gallery"
        ? t("Foto/video berikutnya masuk Galeri.")
        : el.value === "downloads" ? t("Semua download berikutnya masuk folder Unduhan.")
        : modal.hasTree === false
          ? t("Folder pilihan belum dipilih — download akan masuk Galeri sampai folder dipilih lewat tombol di bawah.")
          : t("Download berikutnya masuk folder pilihan.");
      render();
    });
  });
  // Simpan saat mengetik (bukan hanya blur/change): tutup modal tanpa blur
  // tidak kehilangan ketikan. Draft mentah dipertahankan agar "/" di tengah
  // ketikan tidak dibersihkan paksa; sinkron native di-debounce.
  document.querySelector<HTMLInputElement>("#download-subfolder-input")?.addEventListener("input", (ev) => {
    const raw = (ev.currentTarget as HTMLInputElement).value;
    if (modal.kind === "download-settings") modal.subfolderDraft = raw;
    try { localStorage.setItem("sq_download_subfolder_v1", sanitizeDownloadSubfolder073(raw)); } catch { /* abaikan */ }
    if (downloadSubfolderSyncTimer !== undefined) window.clearTimeout(downloadSubfolderSyncTimer);
    downloadSubfolderSyncTimer = window.setTimeout(() => {
      downloadSubfolderSyncTimer = undefined;
      void syncVpnGateNative073();
    }, 400);
  });
  document.querySelector<HTMLInputElement>("#download-subfolder-input")?.addEventListener("change", async (ev) => {
    const clean = sanitizeDownloadSubfolder073((ev.currentTarget as HTMLInputElement).value);
    try { localStorage.setItem("sq_download_subfolder_v1", clean); } catch { /* abaikan */ }
    if (downloadSubfolderSyncTimer !== undefined) { window.clearTimeout(downloadSubfolderSyncTimer); downloadSubfolderSyncTimer = undefined; }
    await syncVpnGateNative073();
    if (modal.kind === "download-settings") {
      modal.subfolderDraft = clean; // tampilkan hasil sanitasi apa adanya
      modal.message = clean
        ? t("Subfolder download: {0}", clean) : t("Tanpa subfolder download.");
    }
    render();
  });
  document.querySelector("#download-folder-pick-btn")?.addEventListener("click", async () => {
    try {
      const r: any = await invoke("android_extras_action", { action: "download-folder-pick", payload: {} });
      if (r?.picked) {
        try {
          localStorage.setItem("sq_download_folder_mode_v1", "custom");
          localStorage.setItem("sq_download_gallery_v1", "0");
          if (r.label) localStorage.setItem("sq_download_saf_label_v1", String(r.label));
        } catch { /* abaikan */ }
        if (modal.kind === "download-settings") {
          modal.hasTree = true;
          modal.message = t("Folder download dipilih: {0}", String(r.label || ""));
        }
      } else if (modal.kind === "download-settings") {
        modal.message = t("Pemilihan folder dibatalkan.");
      }
    } catch (e) {
      if (modal.kind === "download-settings") modal.message = String((e as Error)?.message || e);
    }
    render();
  });
  document.querySelector<HTMLInputElement>("#hub-search-input")?.addEventListener("input", (ev) => {
    if (modal.kind !== "hub-radar") return;
    modal.search = (ev.currentTarget as HTMLInputElement).value;
    const pos = (ev.currentTarget as HTMLInputElement).selectionStart;
    render();
    const el = document.querySelector<HTMLInputElement>("#hub-search-input");
    el?.focus(); if (pos !== null) el?.setSelectionRange(pos, pos);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-hub-pin]").forEach((btn) => {
    btn.addEventListener("click", () => { if (btn.dataset.hubPin) { togglePinned078(btn.dataset.hubPin); desktopPinnedIds.clear(); for (const id of loadStringSetStorage(DESKTOP_PINNED_IDS_KEY)) desktopPinnedIds.add(id); } render(); });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-hub-sleep]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.hubSleep; if (!k) return;
      const isSleeping = loadPrefs073().sleeping.includes(k);
      // setSleeping073 lewat sleepIdle/wake helpers tidak cukup per-akun:
      const prefs = loadPrefs073();
      prefs.sleeping = isSleeping ? prefs.sleeping.filter((x) => x !== k) : [...prefs.sleeping, k];
      try { localStorage.setItem("sq073_prefs_v1", JSON.stringify(prefs)); } catch { /* abaikan */ }
      render();
    });
  });
  document.querySelector("#hub-sleep-idle-btn")?.addEventListener("click", () => {
    if (modal.kind !== "hub-radar" || !snapshot) return;
    const n = sleepIdleAccounts078(snapshot, loadDockPrefs().recentKeys);
    modal.message = t("{0} akun idle ditidurkan (aktif/pin/3 terakhir tetap bangun).", n);
    render();
  });
  document.querySelector("#hub-wake-all-btn")?.addEventListener("click", () => {
    wakeAllAccounts078();
    if (modal.kind === "hub-radar") modal.message = t("Semua akun dibangunkan.");
    render();
  });
  document.querySelector("#hub-trim-btn")?.addEventListener("click", async () => {
    const msg = await trimMemory078();
    if (modal.kind === "hub-radar") modal.message = msg; else alert(msg);
    render();
  });
  document.querySelector("#hub-update-btn")?.addEventListener("click", async () => {
    await setModal({ kind: "update" });
    void runCheckForUpdates(false);
  });
  document.querySelector("#hub-sidebar-btn")?.addEventListener("click", () => {
    desktopSidebarLayout.railVisible = !desktopSidebarLayout.railVisible;
    saveDesktopSidebarLayout();
    render();
  });
  document.querySelector("#hub-leak-btn")?.addEventListener("click", () => void runIpCheck());
  document.querySelector<HTMLInputElement>("#tz-auto-checkbox")?.addEventListener("change", (ev) => {
    const on = (ev.currentTarget as HTMLInputElement).checked;
    try { localStorage.setItem(TZ_AUTO_KEY, on ? "1" : "0"); } catch {}
    if (on) {
      const f = freshIpCheck();
      if (f && validIanaTimezone((f.timezone ?? "").trim())) void applyAutoTimezone(f.timezone ?? "");
      else if (f) showQuotaToast(t("Cek IP berhasil, tapi timezone tidak didapat — timezone akun tidak diubah."));
      else void runIpCheck();
    }
    else void clearAutoTimezone();
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-hub-approve]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const [providerId, uuid, msgId, decision] = (btn.dataset.hubApprove ?? "").split("|").map(decodeURIComponent);
      if (!providerId || !uuid || !msgId || !decision) return;
      try {
        snapshot = await invoke<ManagerSnapshot>("resolve_direct_approval", { providerId, uuid, msgId, decision });
      } catch (e) {
        if (modal.kind === "hub-radar") modal.message = String(e);
      }
      render();
    });
  });
  document.querySelector("#wg-oneclick-btn")?.addEventListener("click", async () => {
    const vp = vpnPanelState; if (!vp || vp.wgBusy) return;
    vp.wgBusy = true; render();
    try {
      vp.wgStatus = await wireGuardAction("connect");
      vp.vvMessage = vp.wgStatus.state === "connected"
        ? t("WireGuard terhubung. Memeriksa IP keluar…")
        : t("WireGuard belum terhubung ({0}).", vp.wgStatus.state);
      if (vp.wgStatus.state === "connected") void runIpCheck();
    } catch (e) { vp.vvMessage = String(e); }
    vp.wgBusy = false; render();
  });
  document.querySelector("#open-bridge-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "none") return;
    await setModal({
      kind: "bridge", cfg: loadBridgeConfig(), messages: loadBridgeMessages(), members: [],
      sendDraft: "", groupId: state.activeGroupId ?? state.groupChats[0]?.id ?? "", idleRounds: 0,
      multiBot: loadTgMultiBotConfig(),
    });
    scheduleBridgePoll();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-bridge-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "bridge") return;
      preserveBridgeDraft();
      modal.cfg.mode = btn.dataset.bridgeMode === "telegram" ? "telegram" : "supabase";
      render();
    });
  });
  document.querySelector("#bridge-save-btn")?.addEventListener("click", () => {
    if (modal.kind !== "bridge") return;
    preserveBridgeDraft();
    saveBridgeConfig(modal.cfg);
    modal.notice = t("桥接配置已保存到本机。");
    modal.error = undefined;
    render();
    scheduleBridgePoll();
  });
  document.querySelector("#bridge-refresh-btn")?.addEventListener("click", () => void bridgeRefresh(false));
  document.querySelector("#bridge-tutorial-btn")?.addEventListener("click", () => {
    if (modal.kind !== "bridge") return;
    preserveBridgeDraft(); modal.tutorialOpen = !modal.tutorialOpen; render();
  });
  document.querySelector("#bridge-copy-sql-btn")?.addEventListener("click", async () => {
    const sql = document.querySelector<HTMLTextAreaElement>("#bridge-sql")?.value ?? "";
    try { await navigator.clipboard.writeText(sql); showQuotaToast(t("已复制")); } catch {}
  });
  document.querySelector("#bridge-test-btn")?.addEventListener("click", () => void bridgeRefresh(false));
  document.querySelector("#bridge-send-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "bridge" || modal.busy) return;
    preserveBridgeDraft();
    const bModal = modal;
    const text = bModal.sendDraft.trim();
    if (!text) return;
    bModal.busy = true; bModal.error = undefined; render();
    try {
      await bridgePost(bModal.cfg, text);
      saveBridgeConfig(bModal.cfg);
      bModal.messages = [...bModal.messages, { id: newLocalId("bridge"), sender: bModal.cfg.displayName || t("我"), text, ts: Date.now() }].slice(-100);
      saveBridgeMessages(bModal.messages);
      bModal.sendDraft = ""; bModal.idleRounds = 0;
      bModal.notice = t("已发送到外部群聊。");
    } catch (err) {
      bModal.error = t("发送失败：{0}", String(err instanceof Error ? err.message : err));
    } finally {
      if (modal === bModal) { bModal.busy = false; render(); scheduleBridgePoll(); }
    }
  });
  const bridgeForward = async (automatic = false) => {
    if (modal.kind !== "bridge") { if (automatic) void bridgeAutoForwardGlobal(); return; }
    if (modal.busy) { if (automatic) scheduleBridgeBatch(); return; }
    preserveBridgeDraft();
    const bModal = modal;
    const group = state.groupChats.find((g) => g.id === bModal.groupId);
    if (!group) return;
    const aliases = group.members.map((m) => resolveMemberMeta(state, m).alias);
    const plan0 = planBridgeForward(bModal.messages, bModal.cfg, aliases);
    let targets0 = group.members;
    if (bModal.cfg.mentionOnly && plan0.mentionedAliases.length) {
      targets0 = group.members.filter((m) => plan0.mentionedAliases.includes(resolveMemberMeta(state, m).alias));
    }
    const plan = planBridgeForward(bModal.messages, bModal.cfg, aliases, Date.now(),
      Math.max(1, targets0.length));
    if (plan.blocked === "budget") {
      bModal.error = t("已达每小时回复预算（{0} 次），稍后再转发。", bModal.cfg.maxRepliesPerHour);
      render(); return;
    }
    if (plan.blocked === "mention") {
      if (!automatic) { bModal.error = t("没有成员被 @，已按「仅被 @ 的成员回复」跳过转发。"); render(); }
      return;
    }
    if (!plan.delta.length) {
      if (!automatic) { bModal.notice = t("没有未转发的新消息。"); render(); }
      return;
    }
    // Ambang konfirmasi berlaku juga untuk auto-forward: tahan sampai user konfirmasi.
    if (automatic && bModal.cfg.confirmOverTokens > 0 && plan.estTokens > bModal.cfg.confirmOverTokens) {
      bModal.notice = t("预计约 {0} Token，超过确认阈值，再点一次确认转发。", plan.estTokens);
      render(); return;
    }
    if (!automatic && bModal.cfg.confirmOverTokens > 0 && plan.estTokens > bModal.cfg.confirmOverTokens && bModal.confirmEst !== plan.estTokens) {
      bModal.confirmEst = plan.estTokens;
      bModal.notice = t("预计约 {0} Token，超过确认阈值，再点一次确认转发。", plan.estTokens);
      render(); return;
    }
    bModal.confirmEst = undefined;
    const targets = targets0;
    // Nama polos + netralkan @ di konteks: forward otomatis tidak membangunkan akun tidur.
    const names = targets.map((m) => resolveMemberMeta(state, m).alias).join(" ");
    const limit = bModal.cfg.tokenSaver ? `\n${t("请简短回复（{0} 字以内），不要复述上下文。", bModal.cfg.replyMaxWords)}` : "";
    const content = `${names}\n${t("外部群聊新消息：")}\n${neutralizeAutoMentions073(plan.context, aliases)}${limit}`;
    bModal.busy = true; bModal.error = undefined; render();
    const ok = await callCommand("send_group_message", {
      groupId: group.id, content, targetMembers: targets, autoChannels: null, autoContent: true,
    });
    if (modal === bModal) {
      bModal.busy = false;
      if (ok) {
        recordBridgeForward(bModal.cfg, plan.delta, Date.now(), Math.max(1, targets.length));
        saveBridgeConfig(bModal.cfg);
        bModal.notice = t("已转发 {0} 条新消息到本地群聊（约 {1} Token）。", plan.delta.length, estimateTokens(content));
      } else bModal.error = t("转发失败，请检查成员登录状态后重试。");
      render();
    }
  };
  document.querySelector("#bridge-forward-btn")?.addEventListener("click", () => {
    if (bridgeBatchTimer) { window.clearTimeout(bridgeBatchTimer); bridgeBatchTimer = undefined; }
    if (modal.kind === "bridge") modal.batchPending = false;
    void bridgeForward(false);
  });

  // ---- Telegram multi-bot discussion orchestrator ----
  // Bots cannot read each other; this app asks each linked local agent in
  // turn with compressed context (topic + last turn <=300 chars) and posts
  // the reply via that bot's token. App must stay open.
  const tgLog = (line: string) => {
    tgDiscussion.log = [...tgDiscussion.log, line].slice(-40);
    if (modal.kind === "bridge") render();
  };
  const tgSleep = async (ms: number) => {
    const end = Date.now() + ms;
    while (Date.now() < end && !tgDiscussion.stop) {
      await new Promise((r) => window.setTimeout(r, Math.min(500, end - Date.now())));
    }
  };
  const waitTgReply = async (
    groupId: string, member: AccountKey, beforeIds: Set<string>, prompt: string, sentAt: number
  ): Promise<{ text: string; id: string } | { fail: string }> => {
    const deadline = Date.now() + 240_000;
    while (Date.now() < deadline && !tgDiscussion.stop) {
      const group = snapshot?.groupChats.find((g) => g.id === groupId);
      const promptIdx = group ? group.messages.findIndex((m) =>
        m.role === "user" && !beforeIds.has(m.id) && m.createdAtMs >= sentAt - 5000
        && (m.content === prompt || m.content.includes(prompt.slice(0, 60)))) : -1;
      if (group && promptIdx >= 0) {
        const msg = group.messages.slice(promptIdx + 1).find((m) =>
          m.role === "assistant" && m.sender && sameAccountKey(m.sender, member)
          && !beforeIds.has(m.id)
          && (m.status === "done" || m.status === "error" || m.status === "needs_auth"));
        if (msg) {
          if (msg.status === "done" && msg.content.trim()) return { text: msg.content.trim(), id: msg.id };
          return { fail: msg.status === "needs_auth" ? t("需要重新登录") : t("回复出错") };
        }
      }
      await new Promise((r) => window.setTimeout(r, 1500));
    }
    return { fail: t("等待回复超时") };
  };
  const startTgDiscussion = async (seedText: string, seedSender: string | null): Promise<boolean> => {
    if (modal.kind !== "bridge" || tgDiscussion.running) return false;
    preserveBridgeDraft();
    const bModal = modal;
    const mb = bModal.multiBot;
    if (!mb.chatId.trim()) mb.chatId = bModal.cfg.telegramChatId;
    const group = state.groupChats.find((g) => g.id === bModal.groupId);
    const bots = readyTgBots(mb);
    if (!group) { bModal.error = t("请先选择一个本地群聊，并把机器人绑定到群成员。"); render(); return false; }
    if (bots.length < 2 || !mb.chatId.trim()) {
      bModal.error = t("至少需要 2 个已填 Token 并绑定成员的机器人，且共享 Chat ID 不能为空。");
      render(); return false;
    }
    const memberOf = (bot: TgDiscussionBot) =>
      group.members.find((m) => `${m.providerId}:${m.uuid}` === bot.memberKey);
    const usable = bots.filter((b) => memberOf(b));
    if (usable.length < 2) {
      bModal.error = t("请先选择一个本地群聊，并把机器人绑定到群成员。");
      render(); return false;
    }
    const aliasOf = (bot: TgDiscussionBot) => {
      const member = memberOf(bot);
      return member ? resolveMemberMeta(state, member).alias : bot.name;
    };
    const order = tgTurnOrder(usable, seedText, aliasOf);
    const topic = seedSender ? `${seedSender}: ${seedText}` : seedText;
    const sessionId = ++tgSessionSeq;
    tgDiscussion = { running: true, stop: false, turn: 0, totalEst: 0, log: [] };
    bModal.error = undefined;
    render();
    let lastSpeaker: string | null = seedSender;
    let lastText: string | null = seedSender ? seedText : null;
    let completed = 0;
    void (async () => {
    try {
      for (let hop = 0; hop < mb.hopLimit && !tgDiscussion.stop; hop += 1) {
        // Reuse the bridge hourly budget across all bot turns.
        const hourAgo = Date.now() - 3600_000;
        bModal.cfg.replyLog = bModal.cfg.replyLog.filter((ts) => ts > hourAgo);
        if (bModal.cfg.tokenSaver && bModal.cfg.replyLog.length >= Math.max(1, bModal.cfg.maxRepliesPerHour)) {
          tgLog(t("已达每小时回复预算，讨论停止。"));
          break;
        }
        const bot = order[hop % order.length];
        const member = memberOf(bot);
        if (!member) continue;
        tgDiscussion.turn = hop + 1;
        const prompt = buildTgTurnPrompt({
          alias: aliasOf(bot), topic, lastSpeaker, lastText,
          maxWords: bModal.cfg.replyMaxWords,
          labels: {
            header: t("[Telegram 多机器人讨论]"),
            topic: t("主题："),
            lastTurn: t("上一轮发言"),
            instruction: t("请以你的身份回应上一轮观点（第一轮则先发表看法），{0} 字以内，不要 @ 任何人，不要复述上下文。"),
          },
        });
        const est = tgTurnEstimate(prompt);
        tgDiscussion.totalEst += est;
        tgLog(t("第 {0} 轮 {1}：提问中（约 {2} Token）…", hop + 1, bot.name, est));
        const sentAt = Date.now();
        const beforeIds = new Set(
          (snapshot?.groupChats.find((g) => g.id === group.id)?.messages ?? []).map((m) => m.id)
        );
        const ok = await callCommand("send_group_message", {
          groupId: group.id, content: prompt, targetMembers: [member], autoChannels: null, autoContent: true,
        });
        if (!ok) { tgLog(t("第 {0} 轮 {1}：成员未回复（{2}），跳过。", hop + 1, bot.name, t("回复出错"))); continue; }
        bModal.cfg.replyLog = [...bModal.cfg.replyLog, Date.now()].slice(-200);
        saveBridgeConfig(bModal.cfg);
        const reply = await waitTgReply(group.id, member, beforeIds, prompt, sentAt);
        if (tgDiscussion.stop) break;
        if ("fail" in reply) {
          tgLog(t("第 {0} 轮 {1}：成员未回复（{2}），跳过。", hop + 1, bot.name, reply.fail));
          continue;
        }
        const dedupeKey = `${sessionId}:${group.id}:${bot.id}:${reply.id}`;
        if (!mb.postedReplyIds.includes(dedupeKey)) {
          try {
            await telegramSendAsBot(bot.token, mb.chatId, reply.text);
            mb.postedReplyIds = [...mb.postedReplyIds, dedupeKey].slice(-200);
            saveTgMultiBotConfig(mb);
          } catch (err) {
            tgLog(t("发送到 Telegram 失败：{0}", String(err instanceof Error ? err.message : err)));
            break;
          }
        }
        completed += 1;
        lastSpeaker = bot.name;
        lastText = reply.text;
        tgLog(t("第 {0} 轮 {1}：已发到 Telegram 群。", hop + 1, bot.name));
        if (hop + 1 < mb.hopLimit && mb.delaySecs > 0) await tgSleep(mb.delaySecs * 1000);
      }
    } finally {
      const wasStopped = tgDiscussion.stop;
      tgDiscussion.running = false;
      tgDiscussion.stop = false;
      tgLog(wasStopped
        ? t("讨论已停止。")
        : t("讨论完成，共 {0} 轮，预计约 {1} Token。", completed, tgDiscussion.totalEst));
      if (modal === bModal) render();
    }
    })();
    return true;
  };
  document.querySelector("#tgmb-add-btn")?.addEventListener("click", () => {
    if (modal.kind !== "bridge") return;
    preserveBridgeDraft();
    if (modal.multiBot.bots.length < MAX_TG_BOTS) modal.multiBot.bots.push(emptyTgBot());
    saveTgMultiBotConfig(modal.multiBot);
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-tgmb-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "bridge" || tgDiscussion.running) return;
      preserveBridgeDraft();
      modal.multiBot.bots = modal.multiBot.bots.filter((b) => b.id !== btn.dataset.tgmbDel);
      saveTgMultiBotConfig(modal.multiBot);
      render();
    });
  });
  // Keep drafts in config while typing so snapshot re-renders don't lose them.
  document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    "#tgmb-chat-id, #tgmb-topic, #tgmb-hops, #tgmb-delay, #tgmb-auto, [data-tgmb-name], [data-tgmb-token], [data-tgmb-member]"
  ).forEach((el) => el.addEventListener("input", () => preserveMultiBotDraft()));
  document.querySelector("#tgmb-start-btn")?.addEventListener("click", () => {
    if (modal.kind !== "bridge") return;
    preserveBridgeDraft();
    void startTgDiscussion(modal.multiBot.topicDraft.trim(), null);
  });
  document.querySelector("#tgmb-human-btn")?.addEventListener("click", async () => {
    if (modal.kind !== "bridge" || tgDiscussion.running) return;
    preserveBridgeDraft();
    const bModal = modal;
    if (!bModal.multiBot.chatId.trim()) bModal.multiBot.chatId = bModal.cfg.telegramChatId;
    try {
      const fresh = (await telegramFetchHuman(bModal.multiBot))
        .filter((m) => !bModal.multiBot.processedHumanIds.includes(m.id));
      saveTgMultiBotConfig(bModal.multiBot);
      const seed = fresh.slice(-1)[0];
      if (!seed) { bModal.notice = t("没有新的真人消息。"); render(); return; }
      const started = await startTgDiscussion(seed.text, seed.sender);
      if (started) {
        bModal.multiBot.processedHumanIds = [...bModal.multiBot.processedHumanIds, seed.id].slice(-200);
        saveTgMultiBotConfig(bModal.multiBot);
      }
    } catch (err) {
      bModal.error = t("拉取失败：{0}", String(err instanceof Error ? err.message : err));
      render();
    }
  });
  document.querySelector("#tgmb-stop-btn")?.addEventListener("click", () => {
    tgDiscussion.stop = true;
    tgLog(t("讨论已停止。"));
  });

  document.querySelectorAll<HTMLElement>("[data-delete-custom-provider]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const providerId = btn.dataset.deleteCustomProvider;
      if (!providerId) return;
      if (modal.kind === "custom-provider") {
        if (modal.saving) return;
        modal.saving = true;
        modal.error = undefined;
        render();
        try {
          snapshot = await invoke<ManagerSnapshot>("delete_custom_provider", { providerId });
          syncViewModeFromSnapshot(snapshot);
        } catch (err) {
          if (modal.kind === "custom-provider") modal.error = String(err);
        } finally {
          if (modal.kind === "custom-provider") {
            modal.saving = false;
            render();
          }
        }
      } else {
        await callCommand("delete_custom_provider", { providerId });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-custom-site-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "custom-provider" || modal.saving) return;
      const idx = Number(btn.dataset.customSitePreset ?? "-1");
      const preset = CUSTOM_SITE_PRESETS[idx];
      if (!preset) return;
      modal.nameDraft = preset.name;
      modal.shortNameDraft = preset.shortName;
      modal.entryUrlDraft = preset.entryUrl;
      modal.allowedHostsDraft = preset.allowedHosts;
      modal.error = undefined;
      render();
    });
  });
  document.querySelector<HTMLInputElement>("#custom-site-name")?.addEventListener("input", (ev) => {
    if (modal.kind === "custom-provider") modal.nameDraft = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector<HTMLInputElement>("#custom-site-short")?.addEventListener("input", (ev) => {
    if (modal.kind === "custom-provider") modal.shortNameDraft = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector<HTMLInputElement>("#custom-site-url")?.addEventListener("input", (ev) => {
    if (modal.kind === "custom-provider") modal.entryUrlDraft = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector<HTMLInputElement>("#custom-site-hosts")?.addEventListener("input", (ev) => {
    if (modal.kind === "custom-provider") modal.allowedHostsDraft = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector("#custom-site-save-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "custom-provider" || cur.saving) return;
    cur.saving = true;
    cur.error = undefined;
    render();
    try {
      const hosts = cur.allowedHostsDraft
        .split(/[\s,，]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      snapshot = await invoke<ManagerSnapshot>("add_custom_provider", {
        name: cur.nameDraft.trim(),
        shortName: cur.shortNameDraft.trim(),
        entryUrl: cur.entryUrlDraft.trim(),
        allowedHosts: hosts,
      });
      syncViewModeFromSnapshot(snapshot);
      if (modal === cur) {
        cur.nameDraft = "";
        cur.shortNameDraft = "";
        cur.entryUrlDraft = "";
        cur.allowedHostsDraft = "";
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.saving = false;
        render();
      }
    }
  });

  document.querySelector<HTMLInputElement>("#tpl-shortcut-input")?.addEventListener("input", (ev) => {
    if (modal.kind === "prompt-templates") modal.shortcutDraft = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector<HTMLInputElement>("#tpl-title-input")?.addEventListener("input", (ev) => {
    if (modal.kind === "prompt-templates") modal.titleDraft = (ev.currentTarget as HTMLInputElement).value;
  });
  document.querySelector<HTMLTextAreaElement>("#tpl-content-input")?.addEventListener("input", (ev) => {
    if (modal.kind === "prompt-templates") modal.contentDraft = (ev.currentTarget as HTMLTextAreaElement).value;
  });
  document.querySelector("#tpl-cancel-edit-btn")?.addEventListener("click", () => {
    if (modal.kind !== "prompt-templates" || modal.saving) return;
    modal.editingId = null;
    modal.shortcutDraft = "";
    modal.titleDraft = "";
    modal.contentDraft = "";
    modal.error = undefined;
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-edit-tpl-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "prompt-templates" || modal.saving) return;
      const tpl = (state.promptTemplates ?? []).find((t) => t.id === btn.dataset.editTplId);
      if (!tpl) return;
      modal.editingId = tpl.id;
      modal.shortcutDraft = tpl.shortcut;
      modal.titleDraft = tpl.title;
      modal.contentDraft = tpl.content;
      modal.error = undefined;
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-delete-tpl-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const cur = modal;
      if (cur.kind !== "prompt-templates" || cur.saving) return;
      const id = btn.dataset.deleteTplId;
      if (!id) return;
      cur.saving = true;
      cur.error = undefined;
      render();
      try {
        snapshot = await invoke<ManagerSnapshot>("delete_prompt_template", { id });
        if (cur.editingId === id) {
          cur.editingId = null;
          cur.shortcutDraft = "";
          cur.titleDraft = "";
          cur.contentDraft = "";
        }
      } catch (err) {
        if (modal === cur) cur.error = String(err);
      } finally {
        if (modal === cur) {
          cur.saving = false;
          render();
        }
      }
    });
  });
  document.querySelector("#tpl-save-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "prompt-templates" || cur.saving) return;
    cur.saving = true;
    cur.error = undefined;
    render();
    try {
      snapshot = await invoke<ManagerSnapshot>("save_prompt_template", {
        id: cur.editingId,
        shortcut: cur.shortcutDraft.trim(),
        title: cur.titleDraft.trim(),
        content: cur.contentDraft.trim(),
      });
      if (modal === cur) {
        cur.editingId = null;
        cur.shortcutDraft = "";
        cur.titleDraft = "";
        cur.contentDraft = "";
      }
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.saving = false;
        render();
      }
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-dash-status]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "dashboard") return;
      const next = btn.dataset.dashStatus as "all" | "alerts" | "available" | undefined;
      if (!next) return;
      dashboardStatusFilter = next;
      modal.statusFilter = next;
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-dash-provider]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (modal.kind !== "dashboard") return;
      const next = btn.dataset.dashProvider ?? "all";
      dashboardProviderFilter = next;
      modal.providerFilter = next;
      render();
    });
  });
  document.querySelector("#health-check-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "health" || cur.checking) return;
    cur.checking = true;
    cur.error = undefined;
    render();
    try {
      snapshot = await invoke<ManagerSnapshot>("trigger_quota_sync");
      syncViewModeFromSnapshot(snapshot);
      if (modal === cur) cur.lastCheckedAt = Date.now();
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.checking = false;
        render();
      }
    }
  });
  document.querySelector("#quota-stats-check-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "quota-stats" || cur.checking) return;
    cur.checking = true;
    cur.error = undefined;
    render();
    try {
      snapshot = await invoke<ManagerSnapshot>("trigger_quota_sync");
      syncViewModeFromSnapshot(snapshot);
      cur.lastCheckedAt = Date.now();
      try { localStorage.setItem(QUOTA_STATS_LAST_CHECKED_KEY, String(cur.lastCheckedAt)); } catch {}
    } catch (err) {
      if (modal === cur) cur.error = String(err);
    } finally {
      if (modal === cur) {
        cur.checking = false;
        render();
      }
    }
  });
  document.querySelector("#dash-refresh-all-btn")?.addEventListener("click", async () => {
    const cur = modal;
    if (cur.kind !== "dashboard" || cur.refreshingAll) return;
    dashboardRefreshingAll = true;
    cur.refreshingAll = true;
    render();
    try {
      snapshot = await invoke<ManagerSnapshot>("trigger_quota_sync");
    } catch {
    } finally {
      dashboardRefreshingAll = false;
      if (modal === cur) {
        cur.refreshingAll = false;
        render();
      }
    }
  });
  document.querySelectorAll<HTMLElement>("[data-dash-switch-provider]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pid = btn.dataset.dashSwitchProvider as ProviderId | undefined;
      const uuid = btn.dataset.dashSwitchUuid;
      if (!pid || !uuid) return;
      await setModal({ kind: "none" });
      viewMode = "provider";
      clearUnreadForTarget(unreadKeyForAccount(pid, uuid));
      const ok = await callCommand("switch_account", { providerId: pid, uuid });
      if (ok && isMobilePlatform(state.platform)) {
        const refreshed = snapshot?.accounts.find((a) => a.providerId === pid && a.uuid === uuid);
        if (usesNativeDirectStage(refreshed)) {
          await setModal({ kind: "cue-auth", providerId: pid, uuid });
        }
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-jump-hit-group]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const gid = btn.dataset.jumpHitGroup;
      const msgId = btn.dataset.jumpMsgId;
      if (!gid || !msgId) return;
      pendingScrollMessageId = msgId;
      desktopSearchQuery = "";
      mobileMessagesQuery = "";
      clearUnreadForTarget(unreadKeyForGroup(gid));
      if (isMobilePlatform(state.platform)) {
        viewMode = "groups";
        mobileGroupListOpen = false;
      }
      await callCommand("select_group_chat", { groupId: gid });
    });
  });
  document.querySelectorAll<HTMLElement>("[data-jump-hit-provider]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pid = btn.dataset.jumpHitProvider as ProviderId | undefined;
      const uuid = btn.dataset.jumpHitUuid;
      const topicId = btn.dataset.jumpHitTopic;
      const msgId = btn.dataset.jumpMsgId;
      if (!pid || !uuid || !msgId) return;
      pendingScrollMessageId = msgId;
      desktopSearchQuery = "";
      mobileMessagesQuery = "";
      clearUnreadForTarget(unreadKeyForAccount(pid, uuid));
      directTopicsOpen = false;
      if (topicId) {
        try {
          snapshot = await invoke<ManagerSnapshot>("switch_direct_chat_topic", {
            providerId: pid,
            uuid,
            topicId,
          });
        } catch {
        }
      }
      await callCommand("switch_account", { providerId: pid, uuid });
      if (isMobilePlatform(state.platform)) {
        const refreshed = snapshot?.accounts.find((a) => a.providerId === pid && a.uuid === uuid);
        const ext = (snapshot?.externalAgents ?? []).find((e) => e.id === uuid);
        if (usesNativeDirectStage(refreshed) || ext) {
          await setModal({ kind: "cue-auth", providerId: pid, uuid });
        }
      }
    });
  });
}

function groupModalVisualSignature(s: ManagerSnapshot): string {
  return JSON.stringify({
    selectedProviderId: s.selectedProviderId,
    activeGroupId: s.activeGroupId,
    notice: s.notice,
    conflicts: s.conflicts,
    providers: s.providers.map((p) => [p.id, p.enabled, p.shortName]),
    accounts: s.accounts.map((a) => [
      a.providerId,
      a.uuid,
      a.alias,
      a.authState,
      a.avatarUrl,
      a.cookieExpiresAtMs,
      a.cookieSessionOnly,
    ]),
    accountErrors: s.accountErrors,
    externalAgents: (s.externalAgents ?? []).map((e) => [
      e.id,
      e.kind,
      e.name,
      e.model,
      e.command,
    ]),
    groupChats: s.groupChats.map((g) => {
      const lastMsg = g.messages[g.messages.length - 1];
      return [
        g.id,
        g.name,
        g.members.length,
        g.messages.length,
        lastMsg ? [lastMsg.id, lastMsg.status, lastMsg.content.length] : null,
      ];
    }),
  });
}


// ---- Splash / loading screen ----
let splashShownAt = 0;
let splashDismissed = false;

function showSplashScreen(): void {
  if (document.querySelector("#app-splash")) return;
  splashShownAt = Date.now();
  const el = document.createElement("div");
  el.id = "app-splash";
  el.className = "app-splash";
  el.setAttribute("role", "status");
  el.setAttribute("aria-label", "Switch Quickly");
  el.innerHTML = `
    <img class="app-splash-logo" src="/logos/app-logo.png" alt="" draggable="false" />
    <div class="app-splash-name">Switch Quickly</div>
    <div class="app-splash-watermark">by Fery Ananda</div>
    <div class="app-splash-bar"><div class="app-splash-bar-fill"></div></div>
  `;
  document.body.appendChild(el);
}

function dismissSplashScreen(): void {
  if (splashDismissed) return;
  splashDismissed = true;
  const el = document.querySelector<HTMLElement>("#app-splash");
  if (!el) return;
  const wait = Math.max(0, 650 - (Date.now() - splashShownAt));
  window.setTimeout(() => {
    el.classList.add("is-hiding");
    window.setTimeout(() => el.remove(), 420);
  }, wait);
}


// --- WireGuard bawaan (Android) ---
interface WireGuardStatus {
  supported: boolean;
  hasConfig: boolean;
  name: string;
  endpoint: string;
  state: string;
  error: string;
}
const WG_AUTOCONNECT_KEY = "maam_wireguard_autoconnect_v1";
function wgAutoConnectEnabled(): boolean {
  try { return localStorage.getItem(WG_AUTOCONNECT_KEY) !== "0"; } catch { return true; }
}
async function wireGuardAction(action: string, name?: string, config?: string): Promise<WireGuardStatus> {
  return invoke<WireGuardStatus>("wireguard_action", { action, name: name ?? null, config: config ?? null });
}

// Cerminkan toggle auto approve ke localStorage agar payload native
// (features073) mengirimnya ke WebView akun Android; tanpa ini toggle
// hanya sampai backend protokol, hook di dalam akun tidak pernah nyala.
function mirrorAutoApprove073(snap: ManagerSnapshot | null): void {
  if (!snap?.settings) return;
  try {
    const a = snap.settings.autoApprove ? "1" : "0";
    const u = snap.settings.autoApproveUnknown ? "1" : "0";
    if (localStorage.getItem("sq_auto_approve_v1") !== a || localStorage.getItem("sq_auto_approve_unknown_v1") !== u) {
      localStorage.setItem("sq_auto_approve_v1", a);
      localStorage.setItem("sq_auto_approve_unknown_v1", u);
      void syncVpnGateNative073();
    }
  } catch { /* abaikan */ }
}
async function bootstrap(): Promise<void> {
  initFeatures070({ getSnapshot: () => snapshot });
  initFeatures071();
  initFeatures073({
    getSnapshot: () => snapshot, toast: showQuotaToast,
    getVpnGateState: () => ({
      vpnRequired: tpVpnRequiredEnabled() || zoneLockEnabled(),
      vpnBypass: tpVpnBypassOnce && Date.now() < tpVpnBypassUntil,
      vpnBypassUntilMs: tpVpnBypassOnce ? tpVpnBypassUntil : 0,
    }),
  });
  void syncVpnGateNative073();
  window.addEventListener("sq073-overlay-enable", () => {
    overlaySyncHash = "";
    if (snapshot) void syncOverlayBubble(snapshot, true);
  });
  startBridgeAutoRuntime();
  window.addEventListener("sq073-rerender", () => rerenderPreservingScroll());
  await listen<ManagerSnapshot>("manager-state-changed", (event) => {
    const prevSnapshot = snapshot;
    const nextSnapshot = event.payload;
    mirrorAutoApprove073(nextSnapshot);
    if (
      modal.kind === "group" &&
      !modal.saving &&
      prevSnapshot &&
      groupModalVisualSignature(prevSnapshot) === groupModalVisualSignature(nextSnapshot)
    ) {
      snapshot = nextSnapshot;
      syncViewModeFromSnapshot(snapshot);
      if (snapshot.activeAccount || !snapshot.switchingAccount) {
        optimisticSwitching = null;
      }
      return;
    }
    saveScrollPosition();
    snapshot = nextSnapshot;
    syncAndroidDocumentZoom(clampUiZoomPercent(snapshot.settings.uiZoomPercent));
    syncViewModeFromSnapshot(snapshot);
    if (snapshot.activeAccount || !snapshot.switchingAccount) {
      optimisticSwitching = null;
    }
    render();
    restoreScrollPosition();
  });

  await listen<DownloadNoticeEvent>("download-event", (event) => {
    downloadToast = event.payload;
    clearDownloadToastTimer();
    rerenderPreservingScroll();
    scheduleDownloadToastDismiss();
  });

  const navigateNotificationTarget = async (target: NotificationClickTarget) => {
    if (!target) return;
    if (modal.kind !== "none") {
      await setModal({ kind: "none" });
    }
    if (target.kind === "group" && target.groupId) {
      clearUnreadForTarget(unreadKeyForGroup(target.groupId));
      viewMode = "groups";
      if (snapshot && isMobilePlatform(snapshot.platform)) {
        mobileTab = "messages";
        mobileGroupListOpen = false;
      } else {
        desktopTab = "chats";
      }
      forceChatScrollBottomKeys.add(`group:${target.groupId}`);
      await callCommand("select_group_chat", { groupId: target.groupId });
      return;
    }
    if (target.kind === "direct" && target.providerId && target.accountUuid) {
      const pid = target.providerId as ProviderId;
      clearUnreadForTarget(unreadKeyForAccount(pid, target.accountUuid));
      viewMode = "provider";
      directTopicsOpen = false;
      if (snapshot && !isMobilePlatform(snapshot.platform)) {
        desktopTab = "chats";
      }
      const ok = await callCommand("switch_account", {
        providerId: pid,
        uuid: target.accountUuid,
      });
      if (ok && snapshot && isMobilePlatform(snapshot.platform)) {
        const refreshed = snapshot.accounts.find(
          (a) => a.providerId === pid && a.uuid === target.accountUuid
        );
        const ext = (snapshot.externalAgents ?? []).find((e) => e.id === target.accountUuid);
        if (usesNativeDirectStage(refreshed) || ext) {
          await setModal({ kind: "cue-auth", providerId: pid, uuid: target.accountUuid });
        }
      }
    }
  };

  // WireGuard: hubungkan otomatis saat aplikasi dibuka (bila ada konfigurasi).
  const wgStartupPromise: Promise<unknown> | null = wgAutoConnectEnabled()
    ? wireGuardAction("status")
        .then((st) => (st.supported && st.hasConfig && st.state !== "connected" ? wireGuardAction("connect") : null))
        .catch(() => null)
    : null;

  await listen<NotificationClickTarget>("notification-open-target", (event) => {
    void navigateNotificationTarget(event.payload);
  });

  await listen<AiReplyNotificationPayload>("ai-reply-notify", (event) => {
    const p = event.payload;
    const isFocused = document.hasFocus();
    const viewingSameGroup = Boolean(
      snapshot &&
        p.kind === "group" &&
        p.groupId &&
        viewMode === "groups" &&
        snapshot.activeGroupId === p.groupId &&
        (!isMobilePlatform(snapshot.platform) || !mobileGroupListOpen)
    );
    const viewingSameDirect = Boolean(
      snapshot &&
        p.kind === "direct" &&
        p.providerId &&
        p.accountUuid &&
        viewMode === "provider" &&
        snapshot.activeAccount?.providerId === p.providerId &&
        snapshot.activeAccount?.uuid === p.accountUuid &&
        (!isMobilePlatform(snapshot.platform) || modal.kind === "cue-auth")
    );
    if (p.kind !== "test") {
      const shouldAddUnread =
        p.kind === "group"
          ? !(isFocused && viewingSameGroup)
          : p.kind === "direct"
            ? !(isFocused && viewingSameDirect)
            : false;
      if (shouldAddUnread) {
        if (p.kind === "group" && p.groupId) {
          incrementUnreadForTarget(unreadKeyForGroup(p.groupId));
          rerenderPreservingScroll();
        } else if (p.kind === "direct" && p.providerId && p.accountUuid) {
          incrementUnreadForTarget(unreadKeyForAccount(p.providerId, p.accountUuid));
          rerenderPreservingScroll();
        }
      }
    }
    if (p.kind !== "test" && p.onlyWhenBackground && isFocused && (viewingSameGroup || viewingSameDirect)) {
      return;
    }
    if (p.playSound) {
      playReplyNotificationSound(p.kind === "test");
    }
  });

  await listen<UpdateProgressEvent>("update-progress", (event) => {
    const evt = event.payload;
    updateState.progress = evt;
    if (evt.stage === "error") {
      updateState.error = evt.message;
    }
    if (modal.kind !== "update") {
      return;
    }
    const barEl = document.querySelector<HTMLElement>("#update-progress-bar");
    const textEl = document.querySelector<HTMLElement>("#update-progress-text");
    const pctEl = document.querySelector<HTMLElement>("#update-progress-pct");
    if (barEl && textEl && pctEl && lastRenderedUpdateStage === evt.stage && evt.stage !== "error") {
      textEl.textContent = evt.message;
      pctEl.textContent = formatProgressSummary(evt);
      if (evt.percent === null) {
        barEl.classList.add("indeterminate");
        barEl.style.width = "";
      } else {
        barEl.classList.remove("indeterminate");
        barEl.style.width = `${Math.max(0, Math.min(100, evt.percent))}%`;
      }
      return;
    }
    lastRenderedUpdateStage = evt.stage;
    rerenderPreservingScroll();
  });

  document.addEventListener("click", (ev) => {
    const target = ev.target as HTMLElement | null;
    const anchor = target?.closest<HTMLAnchorElement>("a.md-link[href], a.group-media-file[href], a.group-media-img-link[href]");
    if (!anchor) return;
    const href = anchor.getAttribute("href") ?? "";
    if (/^https?:\/\//i.test(href)) {
      ev.preventDefault();
      void invoke("open_external_url", { url: href });
    }
  });

  window.addEventListener("keydown", async (ev) => {
    if (pinLocked) {
      ev.preventDefault();
      return;
    }
    if (
      snapshot &&
      !isMobilePlatform(snapshot.platform) &&
      (ev.metaKey || ev.ctrlKey) &&
      !ev.altKey
    ) {
      const isZoomIn =
        ev.key === "=" || ev.key === "+" || ev.code === "Equal" || ev.code === "NumpadAdd";
      const isZoomOut =
        ev.key === "-" || ev.key === "_" || ev.code === "Minus" || ev.code === "NumpadSubtract";
      const isZoomReset = ev.key === "0" || ev.code === "Digit0" || ev.code === "Numpad0";
      if ((isZoomIn || isZoomOut || isZoomReset) && (!ev.shiftKey || isZoomIn)) {
        ev.preventDefault();
        const baseZoom =
          modal.kind === "settings"
            ? modal.uiZoomPercent
            : clampUiZoomPercent(snapshot.settings.uiZoomPercent);
        const nextZoom = isZoomReset
          ? 100
          : clampUiZoomPercent(baseZoom + (isZoomIn ? UI_ZOOM_STEP : -UI_ZOOM_STEP));
        if (modal.kind === "settings") {
          modal.uiZoomPercent = nextZoom;
          const slider = document.querySelector<HTMLInputElement>("#modal-ui-zoom-slider");
          if (slider) slider.value = String(nextZoom);
          const pctEl = document.querySelector("#modal-ui-zoom-pct");
          if (pctEl) pctEl.textContent = `${nextZoom}%`;
          document.querySelectorAll<HTMLButtonElement>("[data-ui-zoom-preset]").forEach((btn) => {
            btn.classList.toggle("active", Number(btn.dataset.uiZoomPreset) === nextZoom);
          });
        }
        void applyFrontendUiZoom(nextZoom, true);
        return;
      }
    }
    if (ev.key === "Escape" && imageLightbox) {
      ev.preventDefault();
      imageLightbox = null;
      rerenderPreservingScroll();
      return;
    }
    if (modal.kind !== "none") {
      if (
        ev.key === "Escape" &&
        !(modal.kind === "add" && modal.saving) &&
        !(modal.kind === "rename" && modal.saving) &&
        !(modal.kind === "group" && modal.saving) &&
        !(modal.kind === "group-knowledge" && modal.saving) &&
        !(modal.kind === "external-agents" && modal.saving) &&
        !(modal.kind === "custom-provider" && modal.saving) &&
        !(modal.kind === "prompt-templates" && modal.saving) &&
        !(modal.kind === "settings" && modal.saving) &&
        !(
          modal.kind === "sync" &&
          (modal.lanShareBusy ||
            modal.lanPullBusy ||
            modal.lanScanBusy ||
            modal.webdavAutoSaving ||
            modal.fileExportBusy ||
            modal.fileImportBusy)
        ) &&
        !(modal.kind === "update" && updateState.installing)
      ) {
        ev.preventDefault();
        await setModal({ kind: "none" });
      }
      return;
    }
    const target = ev.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }
    if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey) {
      const digit = parseInt(ev.key, 10);
      if (!isNaN(digit) && digit >= 1 && digit <= 9) {
        ev.preventDefault();
        if (!snapshot) return;
        const providerAccounts = snapshot.accounts.filter(
          (a) => a.providerId === snapshot!.selectedProviderId
        );
        const targetAcc = providerAccounts[digit - 1];
        if (targetAcc && !isSameKey(snapshot.activeAccount, targetAcc)) {
          const alreadyWarm = snapshot.warmAccounts.some(
            (k) =>
              k.providerId === targetAcc.providerId && k.uuid === targetAcc.uuid
          );
          await callCommand(
            "switch_account",
            { providerId: targetAcc.providerId, uuid: targetAcc.uuid },
            alreadyWarm ? null : { providerId: targetAcc.providerId, uuid: targetAcc.uuid }
          );
        }
        return;
      }
      if (
        ev.key === "ArrowUp" ||
        ev.key === "ArrowDown" ||
        ev.key === "[" ||
        ev.key === "]"
      ) {
        ev.preventDefault();
        if (!snapshot) return;
        const providerAccounts = snapshot.accounts.filter(
          (a) => a.providerId === snapshot!.selectedProviderId
        );
        if (providerAccounts.length <= 1) return;
        const curIdx = providerAccounts.findIndex((a) =>
          isSameKey(snapshot!.activeAccount, a)
        );
        const delta = ev.key === "ArrowUp" || ev.key === "[" ? -1 : 1;
        const nextIdx =
          (curIdx + delta + providerAccounts.length) % providerAccounts.length;
        const targetAcc = providerAccounts[nextIdx];
        if (targetAcc && !isSameKey(snapshot.activeAccount, targetAcc)) {
          const alreadyWarm = snapshot.warmAccounts.some(
            (k) =>
              k.providerId === targetAcc.providerId && k.uuid === targetAcc.uuid
          );
          await callCommand(
            "switch_account",
            { providerId: targetAcc.providerId, uuid: targetAcc.uuid },
            alreadyWarm ? null : { providerId: targetAcc.providerId, uuid: targetAcc.uuid }
          );
        }
      }
    }
  });

  snapshot = await invoke<ManagerSnapshot>("get_manager_state");
  mirrorAutoApprove073(snapshot); // snapshot awal: toggle jangan telat nyala/mati
  document.documentElement.dataset.platform = snapshot.platform;
  syncAndroidDocumentZoom(clampUiZoomPercent(snapshot.settings.uiZoomPercent));
  applyTheme();
  await syncNativeLanguage();
  syncViewModeFromSnapshot(snapshot);
  if (isMobilePlatform(snapshot.platform)) {
    const syncIosViewport = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      const keyboardVisible = vv.height < window.innerHeight - 80;
      if (keyboardVisible) {
        document.documentElement.style.setProperty("--ios-vv-height", `${Math.round(vv.height)}px`);
        document.documentElement.style.setProperty(
          "--ios-vv-top",
          `${Math.max(0, Math.round(vv.offsetTop))}px`
        );
      } else {
        document.documentElement.style.removeProperty("--ios-vv-height");
        document.documentElement.style.removeProperty("--ios-vv-top");
      }
    };
    const handleRotateOrResize = () => {
      window.scrollTo(0, 0);
      syncIosViewport();
    };
    syncIosViewport();
    window.visualViewport?.addEventListener("resize", syncIosViewport);
    window.visualViewport?.addEventListener("scroll", syncIosViewport);
    window.addEventListener("resize", handleRotateOrResize);
    window.addEventListener("orientationchange", () => {
      handleRotateOrResize();
      window.setTimeout(handleRotateOrResize, 120);
      window.setTimeout(handleRotateOrResize, 350);
    });
    document.addEventListener("focusout", () => {
      window.setTimeout(handleRotateOrResize, 60);
    });
  }
  render();
  dismissSplashScreen();
  void checkVpnWarningOnStartup(wgStartupPromise);
  startVpnDisconnectMonitor();
  startThirdPartyVpnMonitor();
  startOverlayBubblePoll();
  syncDesktopLeftPaneWidthToBackend(true);
  scheduleDesktopLayoutSyncAfterZoom();
  let lastDesktopDrawerEligible = canShowDesktopDrawer();
  const handleDesktopLayoutChange = () => {
    if (!snapshot || isMobilePlatform(snapshot.platform)) return;
    const nextEligible = canShowDesktopDrawer();
    if (nextEligible !== lastDesktopDrawerEligible) {
      lastDesktopDrawerEligible = nextEligible;
      rerenderPreservingScroll();
    } else {
      applyDesktopSidebarDom(false);
    }
    syncDesktopLeftPaneWidthToBackend(false);
  };
  window.addEventListener("resize", handleDesktopLayoutChange);
  window.visualViewport?.addEventListener("resize", handleDesktopLayoutChange);
  void refreshProxyHealth(snapshot.selectedProviderId);
  setTimeout(() => {
    void runCheckForUpdates(true);
  }, 3000);
  window.setInterval(() => {
    void maybeAutoCheckForUpdates();
  }, 30 * 60 * 1000);
  window.addEventListener("focus", () => {
    if (clearUnreadForActiveSelection(snapshot)) {
      rerenderPreservingScroll();
    }
    void maybeAutoCheckForUpdates();
  });
  window.addEventListener("blur", () => {
    hideQuotaHoverPopover();
  });
  document.addEventListener("mousedown", () => {
    hideQuotaHoverPopover();
  });
  document.addEventListener(
    "scroll",
    (ev) => {
      if (!activeQuotaHoverKey || Date.now() < suppressQuotaScrollHideUntil) return;
      const target = ev.target as HTMLElement | null;
      if (target && target.closest?.(".wx-list-scroll, .account-list")) {
        hideQuotaHoverPopover();
      }
    },
    true
  );
  document.addEventListener("mouseover", (ev) => {
    if (!snapshot || isMobilePlatform(snapshot.platform)) return;
    const strip = (ev.target as HTMLElement | null)?.closest<HTMLElement>(
      "[data-quota-hover-provider][data-quota-hover-uuid]"
    );
    if (!strip) return;
    showQuotaHoverPopover(strip);
  });
  document.addEventListener("mouseout", (ev) => {
    if (!activeQuotaHoverKey) return;
    const strip = (ev.target as HTMLElement | null)?.closest<HTMLElement>(
      "[data-quota-hover-provider][data-quota-hover-uuid]"
    );
    if (!strip || !strip.isConnected) return;
    const rel = ev.relatedTarget as HTMLElement | null;
    if (rel && strip.contains(rel)) return;
    hideQuotaHoverPopover();
  });

  window.addEventListener("online", () => {
    void maybeAutoCheckForUpdates();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      if (clearUnreadForActiveSelection(snapshot)) {
        rerenderPreservingScroll();
      }
      void maybeAutoCheckForUpdates();
    }
  });
}

showSplashScreen();
void bootstrap().catch(() => dismissSplashScreen());
window.setTimeout(() => dismissSplashScreen(), 15000);
