// 0.6.1 feature data/helpers: task board, skill center, prompt studio, dev tools.
// All persistence is local (localStorage); nothing here talks to a backend.

export type TaskStatus = "todo" | "doing" | "done";
export interface GroupTask {
  id: string;
  title: string;
  assigneeProviderId: string;
  assigneeUuid: string;
  assigneeName: string;
  status: TaskStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

const TASKS_KEY = "maam_group_tasks_v1";
const SKILLS_KEY = "maam_skill_center_v1";

export function newLocalId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

function loadRecord<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, T>;
      }
    }
  } catch {}
  return {};
}

export function loadGroupTasks(groupId: string): GroupTask[] {
  const all = loadRecord<GroupTask[]>(TASKS_KEY);
  const list = Array.isArray(all[groupId]) ? all[groupId] : [];
  return list.filter(
    (task) =>
      task &&
      typeof task.id === "string" &&
      typeof task.title === "string" &&
      (task.status === "todo" || task.status === "doing" || task.status === "done")
  );
}

export function saveGroupTasks(groupId: string, tasks: GroupTask[]): void {
  try {
    const all = loadRecord<GroupTask[]>(TASKS_KEY);
    all[groupId] = tasks;
    localStorage.setItem(TASKS_KEY, JSON.stringify(all));
  } catch {}
}

export function countOpenTasks(groupId: string): number {
  return loadGroupTasks(groupId).filter((task) => task.status !== "done").length;
}

export type SkillCategory = "coding" | "video" | "design" | "marketing" | "business";
export const SKILL_CATEGORIES: Array<{ id: SkillCategory; labelKey: string }> = [
  { id: "coding", labelKey: "编程开发" },
  { id: "video", labelKey: "视频内容" },
  { id: "design", labelKey: "视觉设计" },
  { id: "marketing", labelKey: "市场营销" },
  { id: "business", labelKey: "商业经营" },
];

export interface SkillPreset {
  id: string;
  category: SkillCategory;
  name: string;
  description: string;
  content: string;
  builtin?: boolean;
}

// name/description/content are i18n keys (Chinese source strings).
export const BUILTIN_SKILLS: SkillPreset[] = [
  { id: "builtin-code-review", category: "coding", builtin: true, name: "代码审查专家", description: "找 bug、风险与可改进之处", content: "技能指令：你是一名资深代码审查专家。先找 bug 与安全/性能风险，再检查边界情况，最后给出具体修改建议（能写代码片段就写），并按严重程度排序。" },
  { id: "builtin-debug", category: "coding", builtin: true, name: "调试排障", description: "系统化定位问题根源", content: "技能指令：你是一名调试专家。先复述现象与假设，再给出最小复现步骤和排查顺序，最后给出修复方案与验证方法，不要跳步猜测。" },
  { id: "builtin-video-script", category: "video", builtin: true, name: "短视频脚本", description: "钩子、节奏与留存结构", content: "技能指令：你是一名短视频编剧。用强钩子开场，每 5-10 秒给一个新信息点或情绪变化，结尾留互动问题；输出分镜式脚本（画面/台词/字幕）。" },
  { id: "builtin-video-title", category: "video", builtin: true, name: "标题与封面文案", description: "高点击标题备选", content: "技能指令：你是一名内容标题专家。给出 10 个标题备选，标注各自的钩子类型（好奇/利益/冲突/数字），并推荐封面大字文案（不超过 8 个字）。" },
  { id: "builtin-design-critique", category: "design", builtin: true, name: "设计点评", description: "层级、对比与一致性", content: "技能指令：你是一名视觉设计顾问。从视觉层级、对比、间距、一致性和可读性点评设计，给出按优先级排序的具体修改建议。" },
  { id: "builtin-brand", category: "design", builtin: true, name: "品牌视觉方向", description: "配色、字体与风格关键词", content: "技能指令：你是一名品牌设计师。给出 3 个视觉方向，每个包含风格关键词、配色建议、字体气质和适用场景，并说明取舍。" },
  { id: "builtin-copywriting", category: "marketing", builtin: true, name: "营销文案", description: "卖点提炼与行动号召", content: "技能指令：你是一名营销文案专家。先提炼目标人群与核心卖点，再写 3 个版本文案（短/中/长），每版带明确行动号召，避免夸大承诺。" },
  { id: "builtin-social-plan", category: "marketing", builtin: true, name: "社媒内容计划", description: "一周选题与发布节奏", content: "技能指令：你是一名社媒运营。给出 7 天内容计划表：每天的选题、形式、钩子句和互动设计，并说明复用素材的方法。" },
  { id: "builtin-business-plan", category: "business", builtin: true, name: "商业模式梳理", description: "客户、价值与收入", content: "技能指令：你是一名商业顾问。用商业模式画布梳理：客户细分、价值主张、渠道、收入来源、成本结构，并指出最脆弱的假设和验证方法。" },
  { id: "builtin-pricing", category: "business", builtin: true, name: "定价策略", description: "锚点、梯度与毛利", content: "技能指令：你是一名定价顾问。分析成本、竞品锚点和用户支付意愿，给出三档定价梯度及每档包含内容，并估算毛利影响。" },
];

export function loadOwnSkills(): SkillPreset[] {
  try {
    const raw = localStorage.getItem(SKILLS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (s): s is SkillPreset =>
            Boolean(s) &&
            typeof (s as SkillPreset).id === "string" &&
            typeof (s as SkillPreset).name === "string" &&
            typeof (s as SkillPreset).content === "string"
        );
      }
    }
  } catch {}
  return [];
}

export function saveOwnSkills(skills: SkillPreset[]): void {
  try {
    localStorage.setItem(SKILLS_KEY, JSON.stringify(skills));
  } catch {}
}

export interface PromptLibraryItem {
  categoryKey: string;
  titleKey: string;
  contentKey: string;
}

export const PROMPT_LIBRARY: PromptLibraryItem[] = [
  { categoryKey: "编程开发", titleKey: "解释这段代码", contentKey: "请用通俗的话解释下面这段代码在做什么，并指出潜在问题：\n" },
  { categoryKey: "编程开发", titleKey: "写单元测试", contentKey: "请为下面的函数写单元测试，覆盖正常、边界和异常情况：\n" },
  { categoryKey: "视频内容", titleKey: "视频钩子开头", contentKey: "请为这个主题写 5 个短视频开头钩子（前 3 秒），主题是：" },
  { categoryKey: "视频内容", titleKey: "脚本改口播", contentKey: "请把下面的文字改成自然口播稿，句子短、口语化，保留关键信息：\n" },
  { categoryKey: "视觉设计", titleKey: "配色方案", contentKey: "请为这个品牌/产品给出 3 套配色方案，并说明每套的情绪与适用场景：" },
  { categoryKey: "市场营销", titleKey: "产品卖点提炼", contentKey: "请提炼下面产品的 5 个核心卖点，每个卖点配一句用户能听懂的话：\n" },
  { categoryKey: "市场营销", titleKey: "朋友圈文案", contentKey: "请写 3 条朋友圈/社媒文案推广这个产品，风格真实不硬广：" },
  { categoryKey: "商业经营", titleKey: "竞品分析框架", contentKey: "请用表格分析这几个竞品：定位、价格、优势、短板，并给出我们的切入点：" },
  { categoryKey: "商业经营", titleKey: "会议纪要整理", contentKey: "请把下面的会议记录整理成纪要：决定事项、任务清单（任务—负责人）、未决问题。\n" },
  { categoryKey: "通用", titleKey: "总结要点", contentKey: "请总结下面内容的要点，用条目列出，并标注最重要的一条：\n" },
  { categoryKey: "通用", titleKey: "翻译并润色", contentKey: "请把下面的文字翻译成自然流畅的英文，并保留原意和语气：\n" },
  { categoryKey: "通用", titleKey: "头脑风暴清单", contentKey: "请围绕这个主题头脑风暴 15 个点子，先求多不求好，最后标出你最看好的 3 个：" },
];

export type DevToolId =
  | "json-format"
  | "json-validate"
  | "base64-encode"
  | "base64-decode"
  | "url-encode"
  | "url-decode"
  | "uuid"
  | "sha256";

export const DEV_TOOLS: Array<{ id: DevToolId; labelKey: string; needsInput: boolean }> = [
  { id: "json-format", labelKey: "JSON 格式化", needsInput: true },
  { id: "json-validate", labelKey: "JSON 校验", needsInput: true },
  { id: "base64-encode", labelKey: "Base64 编码", needsInput: true },
  { id: "base64-decode", labelKey: "Base64 解码", needsInput: true },
  { id: "url-encode", labelKey: "URL 编码", needsInput: true },
  { id: "url-decode", labelKey: "URL 解码", needsInput: true },
  { id: "uuid", labelKey: "生成 UUID", needsInput: false },
  { id: "sha256", labelKey: "SHA-256 哈希", needsInput: true },
];

function base64EncodeUnicode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function base64DecodeUnicode(text: string): string {
  const bin = atob(text.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function runDevTool(tool: DevToolId, input: string): Promise<string> {
  switch (tool) {
    case "json-format":
      return JSON.stringify(JSON.parse(input), null, 2);
    case "json-validate": {
      const parsed = JSON.parse(input) as unknown;
      const kind = Array.isArray(parsed) ? "array" : parsed === null ? "null" : typeof parsed;
      return `OK · ${kind}`;
    }
    case "base64-encode":
      return base64EncodeUnicode(input);
    case "base64-decode":
      return base64DecodeUnicode(input);
    case "url-encode":
      return encodeURIComponent(input);
    case "url-decode":
      return decodeURIComponent(input.trim());
    case "uuid":
      return newLocalId("").replace(/^-/, "");
    case "sha256": {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  }
}
