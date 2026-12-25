/** Display labels for generated UI. Report fields are not translated here. */

export const labels = {
  news: "News",
  polfin: "Politics & Finance",
  concepts: "Concepts",
  meaning: "Meaning",
  origin: "Origin",
  represents: "Represents",
  whyNow: "Why now",
  noConcepts: "No qualifying concept terms this week.",
  papers: "Papers",
  appendix: "Appendix",
  morning: "Morning",
  afternoon: "Afternoon",
  trending: "Trending",
  newcomers: "Newcomers",
  summary: "Summary",
  financialDecisions: "Financial Decisions",
  thisWeek: "This week",
  today: "Today",
  read: "Read",
  top: "Top",
  backToTop: "Back to top",
  theme: "Theme",
  noEntries: "No entries yet.",
  updated: "Updated",
  source: "Source",
  sources: "Sources",
  sections: "Sections",
  wave: "Wave",
  hotThisWave: "Hot this wave",
  filterNewsByTopic: "Filter news by topic",
  filterAll: "All",
  filterAiTech: "AI & Tech",
  filterThreatIntel: "Threat Intel",
  noMatchingNews: "No matching news in this wave.",
  otherPoints: "Other points",
  otherPapers: "Other papers",
  otherRepos: "Other repositories",
  dayTotal: "Day total",
  dailyBriefing: "Daily briefing",
  weeklyBriefing: "Weekly briefing",
  status: "Status",
  hardGate: "Hard gate",
  basis: "Basis",
  saActions: "SA actions",
  finalJudgment: "Final judgment",
  background: "Background",
  facts: "Facts",
  whyItMatters: "Why it matters",
  architectureImpact: "Architecture impact",
  channel: "Channel",
  firstSeen: "First seen",
  links: "Links",
  domain: "Domain",
  title: "Title",
  angle: "Angle",
  section: "Section",
  shortName: "Short",
  what: "What",
  points: "Points",
  whyRead: "Why read",
  judgment: "Judgment",
  controlDomains: "Control domains",
  costTradeoff: "Cost tradeoff",
  whyItRose: "Why it rose",
  windowDelta: "+N/window",
  stars: "Stars",
  launched: "Launched",
  seen: "Seen",
  perDay: "+/day",
  date: "Date",
  homeRelated: "Home-related",
  window: "Window",
  shell: "Shell",
  shellValue: "Six columns · no TOC",
  link: "Link",
  organization: "Organization",
  individual: "Individual",
  other: "Other",
  products: "AI products & tech",
  aiSecurity: "AI security",
  otherSecurity: "Other security",
};

export const ANGLES = {
  sanctions: "Sanctions",
  regulation: "Regulation",
  election: "Election",
  industrial_policy: "Industrial policy",
  geo_finance: "Geofinance",
  other: "Other",
};

export function entryCount(count) {
  const n = Math.max(0, Number(count) || 0);
  return `${n} ${n === 1 ? "entry" : "entries"}`;
}

export function showMoreLabel(remaining) {
  return `Show more (${remaining})`;
}

export function textLang(value) {
  return /[\u3400-\u9fff]/.test(String(value ?? "")) ? "zh-Hans" : "";
}

function countText(value) {
  const text = String(value ?? "").replace(/\s*\(sample\)\s*$/i, "").trim();
  if (!text || text === "—" || text === "0") return "";
  return text;
}

function shortWeekRange(value) {
  const dates = [...String(value ?? "").matchAll(/\d{4}-(\d{2})-(\d{2})/g)];
  if (dates.length < 2) return "";
  return `${dates[0][1]}-${dates[0][2]}–${dates[1][1]}-${dates[1][2]}`;
}

function isWaveLabel(value) {
  const text = String(value ?? "").trim();
  if (!text || text === "—") return false;
  if (/\d{4}-\d{2}-\d{2}/.test(text) || /T\d{2}:\d{2}/.test(text)) return false;
  return true;
}

export function metricsLine(rows) {
  const byLabel = new Map((rows || []).filter((row) => row && row.label).map((row) => [row.label, row.value]));
  const parts = [];
  if (byLabel.has(labels.window)) {
    const range = shortWeekRange(byLabel.get(labels.window));
    if (range) parts.push(range);
    const news = countText(byLabel.get(labels.thisWeek));
    if (news) parts.push(`${labels.news} ${news}`);
  } else {
    const wave = byLabel.get(labels.updated);
    if (isWaveLabel(wave)) parts.push(String(wave).trim());
    const news = countText(byLabel.get(labels.news));
    if (news) parts.push(`${labels.news} ${news}`);
  }
  const polfin = countText(byLabel.get(labels.polfin));
  if (polfin) parts.push(`${labels.polfin} ${polfin}`);
  if (byLabel.has(labels.concepts)) {
    const concepts = String(byLabel.get(labels.concepts) ?? "").trim();
    if (concepts !== "" && concepts !== "—") parts.push(`${labels.concepts} ${concepts}`);
  }
  if (!byLabel.has(labels.window)) {
    const papers = countText(byLabel.get(labels.papers));
    if (papers) parts.push(`${labels.papers} ${papers}`);
  }
  return parts.join(" · ");
}
