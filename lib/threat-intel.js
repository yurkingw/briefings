/** Deterministic threat-intel classifier. Rules match render_daily_canvas.py. */

export const VALID_THREAT_KINDS = ["在野漏洞", "数据泄露", "CTI 研报", "AI 安全", "安全事件"];

export const THREAT_TAG_TOKENS = [
  "威胁情报",
  "threat-intel",
  "threat_intel",
  "cve",
  "kev",
  "hibp",
  "cti",
  "零日",
  "0day",
  "0-day",
  "数据泄露",
  "勒索",
  "在野利用",
];

export const TITLE_HARD_THREAT_RE =
  /(【\s*Tier\s*1\s*威胁情报|\bCVE-\d{4}-\d+\b|\bCISA\s*KEV\b|\bHIBP\b|在野利用|在野入侵|零日|0-?day|勒索团伙|数据泄露|未授权访问|静默盗刷|窃卡)/i;

export const VULN_KIND_RE =
  /(\bCVE(?:-\d{4}-\d+)?\b|\bCISA\s*KEV\b|\bKEV\b|零日|0-?day|在野利用|在野入侵|\bCVSS\b|高危漏洞|未修补.{0,12}漏洞|远程代码执行|\bRCE\b|DNSSEC.{0,8}缺陷)/i;

export const CTI_KIND_RE =
  /(\bCTI\b|Unit\s*42|Mandiant|Google\s*Threat\s*Intelligence|\bTalos\b|Group-IB|威胁情报研报|APT\s*研报|威胁报告)/i;

export const AI_SEC_KIND_RE =
  /(AI\s*Agent\s*攻击|AI\s*自动化攻击|AI\s*安全|恶意仓库|提示注入|prompt\s*injection|LLM\s*越狱|模型投毒)/i;

export const BREACH_KIND_RE =
  /(数据泄露|信息泄露|资料.{0,6}泄露|\bHIBP\b|盗刷|窃卡|窃密|窃取.{0,8}凭据|未授权访问|data\s*breach)/i;

const VALID_KIND_SET = new Set(VALID_THREAT_KINDS);

export function threatKindTone(kind) {
  if (kind === "在野漏洞" || kind === "数据泄露") return "danger";
  if (kind === "CTI 研报") return "cti";
  if (kind === "AI 安全" || kind === "安全事件") return "warn";
  return "warn";
}

function inferKind(item) {
  const domain = String(item?.domain || "").trim();
  const category = String(item?.category || "").trim();
  const title = String(item?.title || "").trim();
  const summary = String(item?.summary || "").trim();
  const rawTags = item?.tags;
  const tags = Array.isArray(rawTags) ? rawTags.map((tag) => String(tag).trim()).filter(Boolean) : [];
  const blob = [domain, category, title, summary, tags.join(" ")].join(" ");
  if (VULN_KIND_RE.test(blob)) return "在野漏洞";
  if (CTI_KIND_RE.test(blob)) return "CTI 研报";
  if (domain === "AI 安全" || category === "AI 安全" || AI_SEC_KIND_RE.test(blob)) return "AI 安全";
  if (BREACH_KIND_RE.test(blob)) return "数据泄露";
  return "安全事件";
}

function explicitKindOf(item) {
  const raw = item?.threat_kind;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return VALID_KIND_SET.has(trimmed) ? trimmed : null;
}

/** @returns {[boolean, string|null]} */
export function classifyThreatIntel(item) {
  const source = item && typeof item === "object" ? item : {};
  const explicitFlag = source.threat_intel;
  const explicitKind = explicitKindOf(source);

  if (typeof explicitFlag === "boolean") {
    if (!explicitFlag) return [false, null];
    return [true, explicitKind || inferKind(source)];
  }

  if (explicitKind) return [true, explicitKind];

  const domain = String(source.domain || "").trim();
  const category = String(source.category || "").trim();
  const title = String(source.title || "").trim();
  const rawTags = source.tags;
  const tags = Array.isArray(rawTags) ? rawTags.map((tag) => String(tag).trim()).filter(Boolean) : [];
  const domainCat = `${domain} ${category}`;
  const isSecDomain = ["安全", "威胁情报", "网络安全"].some((token) => domainCat.includes(token));
  const hasThreatTag = tags.some((tag) => {
    const lowered = tag.toLowerCase();
    return THREAT_TAG_TOKENS.some((token) => lowered.includes(token));
  });
  const hasHardTitle = TITLE_HARD_THREAT_RE.test(title);

  if (isSecDomain || hasThreatTag || hasHardTitle) return [true, inferKind(source)];
  return [false, null];
}

export function applyThreatIntel(item) {
  if (!item || typeof item !== "object") return item;
  const [flag, kind] = classifyThreatIntel(item);
  item.threat_intel = flag;
  if (flag) {
    item.threat_kind = kind || "安全事件";
    item.threat_tone = threatKindTone(item.threat_kind);
  } else {
    delete item.threat_kind;
    delete item.threat_tone;
  }
  return item;
}

export function isThreatIntelItem(item) {
  if (item && typeof item.threat_intel === "boolean") return item.threat_intel;
  return classifyThreatIntel(item)[0];
}

export function newsTopicCounts(items) {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  const threat = list.filter((item) => isThreatIntelItem(item)).length;
  return { all: list.length, tech: list.length - threat, threat };
}

export function filterNewsByTopic(items, topic) {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  if (topic === "threat" || topic === "threat-intel") {
    return list.filter((item) => isThreatIntelItem(item));
  }
  if (topic === "tech" || topic === "ai-tech") {
    return list.filter((item) => !isThreatIntelItem(item));
  }
  return list;
}
