import fs from "node:fs";
import path from "node:path";
import { excerpt } from "../lib/excerpt.js";
import { FOLD_STEP, bindArchiveFolds, nextFoldCount } from "../src/js/fold.js";
import { loadBriefings } from "../lib/load-briefings.js";
import { isoWeekId, selectStage, shanghaiDate } from "../lib/stage.js";
import {
  compactStars,
  dailyPropertyRows,
  detailCards,
  defaultWave,
  displayWave,
  unmappedCjkWaves,
  displayTitle,
  finalJudgments,
  ghSeenValue,
  ghWindowValue,
  isoWeekRangeLabel,
  remainderNews,
  saSteps,
  selectHot,
  boardInsight,
  dailyGithubMetrics,
  weeklyPropertyRows,
  weeklyNewsLead,
  linkViews,
} from "../lib/pages-parity.js";
import { absoluteUrl } from "../lib/site.js";
import { labels as uiLabels, metricsLine } from "../lib/ui-labels.js";
import {
  annotateUnconfirmed,
  findForbidden,
  stripText,
} from "../lib/strip-public.js";
import { SYNTHETIC_LONG_TITLE, syntheticTitleStats } from "../test/fixtures/long-title.mjs";
import { auditDetailTitles } from "./report-en-r2-titles.mjs";
import { renderStressPages } from "./render-stress-pages.mjs";

const root = path.resolve(import.meta.dirname, "..");
const failures = [];

function fail(message) {
  failures.push(message);
}

function read(rel) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    fail(`missing ${rel}`);
    return "";
  }
  return fs.readFileSync(file, "utf8");
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function assertClean(rel, text) {
  const hits = findForbidden(text);
  if (hits.length) fail(`${rel} contains forbidden public text: ${hits.join(", ")}`);
}

const cases = [
  ["/", "https://yurkingw.github.io/briefings/"],
  ["/daily/2026-11-05/", "https://yurkingw.github.io/briefings/daily/2026-11-05/"],
  ["/briefings/weekly/2026-W45/", "https://yurkingw.github.io/briefings/weekly/2026-W45/"],
  ["/briefings/briefings/daily/2026-11-05/", "https://yurkingw.github.io/briefings/daily/2026-11-05/"],
];
for (const [input, expected] of cases) {
  const actual = absoluteUrl(input);
  if (actual !== expected) fail(`absoluteUrl(${input}) => ${actual}, expected ${expected}`);
}

const stripped = stripText(
  "canvas_id=abc /workspace/secret Home 12 页内未见强簇 约 133 万曝光 rising-enriched intraday-x.tsx",
);
if (findForbidden(stripped).length) fail(`stripText left forbidden text: ${stripped}`);
const marked = annotateUnconfirmed("约 $133M，不确认精确数字");
if (!/unconfirmed/i.test(marked)) fail("uncertain amount was not marked unconfirmed");
const stated = annotateUnconfirmed("API 成本约 $1,213,430");
if (/unconfirmed/i.test(stated)) fail("stated amount was marked unconfirmed");
const tableRow = annotateUnconfirmed("| 14 | 加密 | 约 $133M 不确定 | 是 |");
if (!tableRow.endsWith("|") || !tableRow.includes("（unconfirmed）|")) {
  fail(`table-row annotation escaped the cell: ${tableRow}`);
}
if (displayTitle({ id: 1, domain: "AI产品", title: "#1 · AI产品 · Hello" }) !== "Hello") {
  fail("displayTitle did not strip a baked #N · domain prefix");
}
if (displayTitle({ title: "Plain title" }) !== "Plain title") {
  fail("displayTitle changed a title that has no #N prefix");
}

const dailyJson = JSON.parse(read("content/daily/2026-11-05.json"));
const weeklyJson = JSON.parse(read("content/weekly/2026-W45.json"));
if (dailyJson.schema !== "qianji.briefing.daily.v1") fail("daily schema missing");
if (weeklyJson.schema !== "qianji.briefing.weekly.v1") fail("weekly schema missing");
if (!Array.isArray(dailyJson.news) || dailyJson.news.length < 1) fail("daily news missing");
if (!Array.isArray(weeklyJson.decisions) || weeklyJson.decisions.length < 1) fail("weekly decisions missing");
if (weeklyJson.updated_at !== "2026-11-06T18:27:49+08:00") fail("W45 updated_at drifted from export");
const exportDigest = "8 条要点表（非整周合订）。主线：银行/BFSI 硬门槛（Arkéa · CRAFTY FALCON · DarkSword）｜Agent/模型供给（Images 2.6 · GPT-6 Cyber · Claude Finance/Hooks · ARTEX）｜币安提现恢复簇。政经角见「政治金融」。";
if (weeklyJson.news_digest !== exportDigest) fail("W45 news_digest missing or drifted from export");

for (const file of walk(path.join(root, "content"))) {
  if (!/\.(json|md)$/.test(file)) continue;
  assertClean(path.relative(root, file), fs.readFileSync(file, "utf8"));
}

const pages = {
  "home": "_site/index.html",
  "daily": "_site/daily/2026-11-05/index.html",
  "daily-2026-11-06": "_site/daily/2026-11-06/index.html",
  "weekly": "_site/weekly/2026-W45/index.html",
};
const html = {};
for (const [name, rel] of Object.entries(pages)) html[name] = read(rel);

if (html.home && !html.home.includes("https://yurkingw.github.io/briefings/")) {
  fail("home canonical is missing the baseUrl");
}
if (html.home && !html.home.includes("/briefings/daily/2026-11-05/")) {
  fail("home is missing the daily pathPrefix link");
}
if (html.home && !html.home.includes("/briefings/daily/2026-11-06/")) {
  fail("home is missing the 2026-11-06 daily path");
}
if (html.home && !html.home.includes("/briefings/weekly/2026-W45/")) {
  fail("home is missing the weekly pathPrefix link");
}
if (html.daily && !html.daily.includes("https://yurkingw.github.io/briefings/daily/2026-11-05/")) {
  fail("daily absolute URL is missing the baseUrl");
}
if (html["daily-2026-11-06"] && !html["daily-2026-11-06"].includes("https://yurkingw.github.io/briefings/daily/2026-11-06/")) {
  fail("2026-11-06 absolute URL is missing the baseUrl");
}
if (html.weekly && !html.weekly.includes("https://yurkingw.github.io/briefings/weekly/2026-W45/")) {
  fail("weekly absolute URL is missing the baseUrl");
}
for (const [name, text] of Object.entries(html)) {
  if (!text) continue;
  if (text.includes("/briefings/briefings/")) fail(`${name} doubled the pathPrefix`);
  if (!text.includes('href="/briefings/css/site.css"') && !text.includes("href='/briefings/css/site.css'")) {
    fail(`${name} stylesheet is not under the pathPrefix`);
  }
  assertClean(pages[name], text);
}

const css = path.join(root, "_site/css/site.css");
if (!fs.existsSync(css)) fail("missing _site/css/site.css");

const todayPage = html["daily-2026-11-06"];
if (todayPage) {
  assertNoToc("2026-11-06", todayPage);
  for (const label of ["Today", "News", "Politics & Finance", "Papers", "GitHub"]) {
    if (!decodeEntities(todayPage).includes(label)) fail(`2026-11-06 page missing label ${label}`);
  }
  if (decodeEntities(todayPage).includes(">Appendix<") || todayPage.includes('id="tab-appendix"') || todayPage.includes('id="panel-appendix"')) {
    fail("2026-11-06 still renders Appendix");
  }
  if (!todayPage.includes("Morning") || !todayPage.includes("Afternoon")) fail("2026-11-06 page dropped a wave tab");
  if (!JSON.parse(read("content/daily/2026-11-06.json")).news.some((item) => item.wave === "晨间")) {
    fail("2026-11-06 JSON lost the stored morning wave");
  }
  if (!todayPage.includes('datetime="2026-11-06T13:58:00+08:00"')) {
    fail("2026-11-06 updated_at drifted");
  }
  if (!/News<\/dt>\s*<dd[^>]*>27<\/dd>/.test(todayPage) || !/Politics &amp; Finance<\/dt>\s*<dd[^>]*>7<\/dd>/.test(todayPage)) {
    fail("2026-11-06 news or polfin count drifted");
  }
  if (!todayPage.includes("pf-20261106-01")) fail("2026-11-06 polfin row is not on the page");
  if ((todayPage.includes("€100") || todayPage.includes("$133")) && !/unconfirmed/i.test(todayPage)) {
    fail("2026-11-06 states an unconfirmed amount without the unconfirmed marker");
  }
}
if (html.daily) {
  for (const label of ["Today", "News", "Papers", "Hot this wave"]) {
    if (!html.daily.includes(label)) fail(`daily page missing label ${label}`);
  }
  if (html.daily.includes(">Appendix<") || html.daily.includes('id="tab-appendix"') || html.daily.includes('id="panel-appendix"')) {
    fail("daily page still renders Appendix");
  }
  if (!html.daily.includes("午间")) fail("daily page dropped original-language body text");
  if ((html.daily.includes("$133") || html.daily.includes("€1.18") || html.daily.includes("1.33")) && !/unconfirmed/i.test(html.daily)) {
    fail("daily page states an unconfirmed amount without the unconfirmed marker");
  }
}
if (html.weekly) {
  for (const label of ["This week", "News", "Financial Decisions", "Final judgment"]) {
    if (!html.weekly.includes(label)) fail(`weekly page missing label ${label}`);
  }
  if (!/unconfirmed/i.test(html.weekly)) fail("weekly page missing unconfirmed amount marker");
}
if (html.home && !html.home.includes("No daily briefings yet.") && !html.home.includes("/briefings/daily/")) {
  fail("home is missing the daily list and the empty state");
}

for (const file of walk(path.join(root, "_site"))) {
  if (!file.endsWith(".html")) continue;
  assertClean(path.relative(root, file), fs.readFileSync(file, "utf8"));
}

function sliceBetween(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker);
  if (start < 0) return "";
  const end = endMarker ? text.indexOf(endMarker, start + startMarker.length) : text.length;
  return text.slice(start, end < 0 ? text.length : end);
}

function htmlEscape(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const cssSource = read("src/css/site.css");
const baseSource = read("src/_includes/base.njk");
for (const token of ["--s-1: 4px", "--s-2: 8px", "--s-3: 12px", "--s-4: 16px", "--s-5: 24px", "--s-6: 32px", "--s-7: 48px", "--s-8: 64px"]) {
  if (!cssSource.includes(token)) fail(`site.css missing spacing token ${token}`);
}
if (!cssSource.includes("--measure: 40rem")) fail("briefing text measure must stay 40rem");
if (!cssSource.includes("--measure-index: 960px")) fail("desktop shell must use the 960px index width");
if (cssSource.includes("68rem") || cssSource.includes("#0b3d91") || /gradient\s*\(/i.test(cssSource)) {
  fail("site.css still has the old wide measure, blue links, or a gradient");
}
if (!cssSource.includes('font-family: "Inter"') || /openai\s+sans/i.test(cssSource)) {
  fail("Inter stack missing or OpenAI Sans referenced");
}
const spacingDecls = cssSource.replace(/\/\*[\s\S]*?\*\//g, "").match(/(?:margin|padding|gap)(?:-[a-z]+)*\s*:[^;]+;/g) || [];
for (const decl of spacingDecls) {
  if (/rem/.test(decl)) fail(`spacing uses rem outside the scale: ${decl}`);
  for (const token of decl.match(/(\d+)px/g) || []) {
    if (token !== "6px" && token !== "2px") fail(`spacing uses a pixel value outside the scale: ${decl}`);
  }
}
const remValues = [...cssSource.matchAll(/(\d*\.\d+|\d+)rem/g)].map((match) => match[1]);
if (remValues.some((value) => value !== "40")) fail(`unexpected rem in site.css: ${remValues.join(", ")}`);

if (!baseSource.includes('localStorage.getItem("brf-theme")') || !baseSource.includes('var storageKey = "brf-theme"')) {
  fail("theme key must be brf-theme");
}
if (baseSource.includes("xgr-theme") || baseSource.includes("ygh-theme")) {
  fail("theme key must stay separate from xgr-theme and ygh-theme");
}
if (!baseSource.includes('class="seg theme-switch"') || !baseSource.includes('aria-label="Color theme"')) {
  fail("theme control must be the shared .seg");
}
if (/<button\b[^>]*data-theme-set="(?:system|day|night)"[^>]*\baria-label=/.test(baseSource)) {
  fail("theme buttons must keep the visible Auto/Day/Night text as the accessible name");
}
if (!baseSource.includes('aria-pressed="true"') || !baseSource.includes('aria-pressed="false"')) {
  fail("theme buttons must keep aria-pressed");
}

for (const [name, text] of Object.entries(html)) {
  if (!text) continue;
  if (!text.includes('class="seg theme-switch"') || !text.includes("brf-theme")) {
    fail(`${name} is missing the theme segment or brf-theme`);
  }
  if (text.includes("#0b3d91")) fail(`${name} still uses the blue link color`);
  if (!text.includes("Public mirror. The briefing in chat (Canvas) remains authoritative.")) {
    fail(`${name} dropped the mirror line`);
  }
}

if (shanghaiDate(new Date("2026-11-05T15:59:00Z")) !== "2026-11-05") {
  fail("Asia/Shanghai date must stay on Nov 5 before 16:00Z");
}
if (shanghaiDate(new Date("2026-11-05T16:30:00Z")) !== "2026-11-06") {
  fail("Asia/Shanghai date must roll to Nov 6 at 16:30Z");
}
for (const [date, week] of [
  ["2026-11-02", "2026-W45"],
  ["2026-11-05", "2026-W45"],
  ["2026-11-08", "2026-W45"],
  ["2026-11-09", "2026-W46"],
  ["2025-12-29", "2026-W01"],
  ["2026-01-01", "2026-W01"],
]) {
  if (isoWeekId(date) !== week) fail(`iso week of ${date} was ${isoWeekId(date)}, expected ${week}`);
}
if (FOLD_STEP !== 7) fail("archive More step must be 7");
function foldHarness(count) {
  const rows = Array.from({ length: count }, (_value, index) => ({
    index,
    classList: {
      names: new Set(),
      add(name) { this.names.add(name); },
      contains(name) { return this.names.has(name); },
    },
  }));
  const more = { hidden: false, listener: null, addEventListener(_type, fn) { this.listener = fn; } };
  const list = {
    parentElement: { querySelector(sel) { return sel === ".more" ? more : null; } },
    querySelectorAll(sel) { return sel === ".entry" ? rows : []; },
  };
  const root = { querySelectorAll(sel) { return sel === "[data-fold]" ? [list] : []; } };
  return { rows, more, root };
}
const foldedFew = foldHarness(2);
bindArchiveFolds(foldedFew.root);
if (!foldedFew.more.hidden) fail("an archive of 2 must hide More because the first page is already visible");
if (foldedFew.rows.some((row) => row.classList.contains("is-open"))) {
  fail("the first archive page must not depend on is-open");
}
const foldedMany = foldHarness(12);
bindArchiveFolds(foldedMany.root);
if (foldedMany.more.hidden) fail("an archive of 12 must keep More for the rows after seven");
foldedMany.more.listener();
const secondPage = foldedMany.rows.filter((row) => row.classList.contains("is-open")).map((row) => row.index);
if (secondPage.join(",") !== "7,8,9,10,11") fail(`More must open the next seven rows, opened ${secondPage.join(",")}`);
if (foldedMany.more.hidden !== true) fail("More must hide after the last archive page");
if (!/\.entry \.cta\s*\{[^}]*background:\s*var\(--cta\)/.test(cssSource)) {
  fail("the current reading task needs a solid --cta control");
}
if (/\.more\s*\{[^}]*background:\s*var\(--cta\)/.test(cssSource)) fail("More must stay a secondary control");
for (const [shown, total, expectedShown, more] of [
  [0, 12, 7, true],
  [7, 12, 12, false],
  [0, 16, 7, true],
  [7, 16, 14, true],
  [14, 16, 16, false],
  [0, 1, 1, false],
  [0, 0, 0, false],
]) {
  const page = nextFoldCount(shown, total);
  if (page.shown !== expectedShown || page.more !== more) {
    fail(`fold ${shown}/${total} => ${page.shown} more=${page.more}, expected ${expectedShown} more=${more}`);
  }
}

const briefings = loadBriefings(path.join(root, "content"));
const stage = selectStage(briefings, new Date("2026-11-05T04:00:00Z"));
if (!stage.daily || stage.daily.date !== "2026-11-05" || stage.week !== "2026-W45" || stage.weekly) {
  fail(`stage selector missed the sample day: ${JSON.stringify({ date: stage.date, week: stage.week, daily: stage.daily && stage.daily.date, weekly: stage.weekly && stage.weekly.week })}`);
}
const openedDay = selectStage(briefings, new Date("2026-11-06T04:00:00Z"));
if (!openedDay.daily || openedDay.daily.date !== "2026-11-06" || openedDay.week !== "2026-W45" || openedDay.weekly) {
  fail("stage selector should surface 2026-11-06 without a current-week weekly row");
}
const missedDay = selectStage(briefings, new Date("2026-11-07T04:00:00Z"));
if (missedDay.daily || missedDay.weekly || missedDay.week !== "2026-W45") {
  fail("stage selector should stay daily-only when today's daily is missing");
}
const sampleWeekBriefings = {
  daily: briefings.daily.filter((item) => item.date === "2026-11-05" || item.date === "2026-11-06"),
  weekly: briefings.weekly.filter((item) => item.week === "2026-W45"),
};
const missedBoth = selectStage(sampleWeekBriefings, new Date("2099-06-15T04:00:00Z"));
const probeHasContent = sampleWeekBriefings.daily.some((item) => item.date === missedBoth.date)
  || sampleWeekBriefings.weekly.some((item) => item.week === missedBoth.week);
if (probeHasContent) fail("off-sample probe must be a day and week absent from the sample input");
if (missedBoth.daily || missedBoth.weekly) fail("stage selector should be empty off the sample week");

const builtStage = selectStage(briefings);
const indexSource = read("src/index.njk");
const emptyCopy = {
  daily: "No daily briefing for today yet.",
};
if (!indexSource.includes(emptyCopy.daily)) fail(`index template missing empty copy: ${emptyCopy.daily}`);
if (indexSource.includes("No weekly briefing for this week yet.") || indexSource.includes("No briefing for today or this week yet.")) {
  fail("index template still has weekly Now empty copy");
}
if (indexSource.includes("stage.weekly")) fail("index template still renders a current-week weekly stage row");
if (indexSource.includes("Latest")) fail("index must not keep a Latest section beside the stage");
if (!indexSource.includes(">Now<")) fail("stage heading must be Now");
if (!html.home.includes('id="now-heading"') || !html.home.includes(">Now<")) {
  fail("home is missing the Now stage");
}
if (html.home.includes('id="latest"') || html.home.includes("Latest daily") || html.home.includes("Latest weekly")) {
  fail("Latest must be replaced by the Now stage, not kept as a third block");
}
const stageHtml = sliceBetween(html.home, 'id="now-heading"', 'id="daily"');
if (!stageHtml) fail("Now stage must sit above the Daily archive");
if (html.home.indexOf('id="now-heading"') > html.home.indexOf('id="daily"')) {
  fail("Now stage must sit above the Daily archive");
}
if (html.home.indexOf('id="daily"') > html.home.indexOf('id="weekly"')) {
  fail("archive anchors must stay Daily then Weekly");
}

function assertEntry(slice, label, href, blurb, meta) {
  const open = `<a class="entry hit-row" href="${href}">`;
  const start = slice.indexOf(open);
  const end = start < 0 ? -1 : slice.indexOf("</a>", start);
  const row = start < 0 || end < 0 ? "" : slice.slice(start, end);
  if (!row) {
    fail(`entry row is missing or not a whole-row link: ${label}`);
    return;
  }
  if (!row.includes(`class="entry-title">${label}</span>`)) fail(`entry title missing: ${label}`);
  if (meta && !row.includes(meta)) fail(`entry meta missing ${meta} on ${label}`);
  if (!row.includes(htmlEscape(blurb))) fail(`entry is missing the conclusion excerpt: ${label}`);
}

if (builtStage.daily) {
  assertEntry(
    stageHtml,
    builtStage.daily.date,
    `/briefings/daily/${builtStage.daily.date}/`,
    excerpt(builtStage.daily.summary, 150),
    "Today",
  );
  if (builtStage.daily.date === "2026-11-06" && !stageHtml.includes(builtStage.daily.wave)) {
    fail("home Now stage dropped today's wave");
  }
} else if (!stageHtml.includes(emptyCopy.daily)) {
  fail("missing daily stage row has no empty state");
}
if (stageHtml.includes("/briefings/weekly/") || stageHtml.includes("This week") || stageHtml.includes("No weekly briefing for this week yet.")) {
  fail("Now stage still renders a weekly row or weekly empty state");
}
if (builtStage.daily && html.home.includes(emptyCopy.daily)) {
  fail("stage showed the daily empty state while today's daily exists");
}
if (!builtStage.daily && !stageHtml.includes(emptyCopy.daily)) {
  fail("daily miss copy missing");
}

const dailyArchive = sliceBetween(html.home, 'id="daily"', 'id="weekly"');
const weeklyArchive = sliceBetween(html.home, 'id="weekly"', "</main>");
if (!dailyArchive.includes(">Daily<") || !weeklyArchive.includes(">Weekly<")) {
  fail("archive headings must stay on #daily and #weekly");
}
for (const item of briefings.daily) {
  const href = `/briefings/daily/${item.date}/`;
  if (!dailyArchive.includes(`href="${href}"`)) fail(`archive dropped daily ${item.date}`);
  const occurrences = html.home.split(href).length - 1;
  const onStage = builtStage.daily && builtStage.daily.date === item.date;
  if (onStage && occurrences < 2) fail(`today's daily must stay in the archive as well as the stage`);
}
for (const item of briefings.weekly) {
  const href = `/briefings/weekly/${item.week}/`;
  if (!weeklyArchive.includes(`href="${href}"`)) fail(`archive dropped weekly ${item.week}`);
  const occurrences = html.home.split(href).length - 1;
  if (occurrences !== 1) fail(`weekly ${item.week} must appear only in the archive`);
}
if (!weeklyArchive.includes('class="archive-note"') || !weeklyArchive.includes("Archived · Ended at 2026-W51")) {
  fail("weekly archive is missing the archived note");
}
if (!html.home.includes('content="Public mirror of daily briefings, with archived weekly editions through 2026-W51. The in-chat Canvas remains authoritative."')) {
  fail("home meta description drifted from the daily-only copy");
}
if (html.home.includes("Daily and weekly intelligence") || html.home.includes("No weekly briefing for this week yet.")) {
  fail("home still has daily-and-weekly or weekly Now empty copy");
}
const note = "Enable JavaScript to load more.";
if (briefings.daily.length > 7) {
  if (!dailyArchive.includes(note)) fail("daily no-JS fold note missing");
} else if (dailyArchive.includes(note)) {
  fail("daily fold note should appear only when more than 7 rows exist");
}
if (briefings.weekly.length > 7) {
  if (!weeklyArchive.includes(note)) fail("weekly no-JS fold note missing");
} else if (weeklyArchive.includes(note)) {
  fail("weekly fold note should appear only when more than 7 rows exist");
}
if (indexSource.includes("<noscript")) fail("no-JS degradation is the static five-row cap, not a noscript list");
const moreCount = (html.home.match(/class="more"/g) || []).length;
const expectedMore = (briefings.daily.length ? 1 : 0) + (briefings.weekly.length ? 1 : 0);
if (moreCount !== expectedMore) fail(`expected ${expectedMore} More controls, found ${moreCount}`);
if (!html.home.includes('data-fold="daily"') || !html.home.includes('data-fold="weekly"')) {
  fail("Daily and Weekly archives must fold independently");
}
if (!html.home.includes("/briefings/js/fold.js")) fail("home is missing the archive fold script");
if (!baseSource.includes('classList.add("js")')) fail("js class must be set before first paint");

const narrowStart = cssSource.indexOf("@media (max-width: 390px)");
const narrowEnd = cssSource.indexOf("@media", narrowStart + 10);
const narrow = narrowStart < 0 ? "" : cssSource.slice(narrowStart, narrowEnd < 0 ? undefined : narrowEnd);
if (!narrow) fail("missing the 390px header breakpoint");
for (const piece of ["height: auto", "flex-wrap: wrap", "row-gap: var(--s-2)", "min-height: 44px"]) {
  if (!narrow.includes(piece)) fail(`390 header missing ${piece}`);
}
if (!narrow.includes(".seg") || !/flex:\s*1\s*0\s*100%/.test(narrow)) {
  fail("at 390px .seg must sit on its own full row");
}
if (/overflow\s*:\s*hidden/.test(narrow)) fail("390 layout must not clip Night with overflow:hidden");
for (const banned of ["#2f5f9e", "#b54a4a", "#EFE6DA", "#F8F4ED", "#1A1613", "#82807E", "#8C8A88", "#B2B0AF", "#6B6967"]) {
  if (cssSource.toLowerCase().includes(banned.toLowerCase())) fail(`retired Flint color leaked: ${banned}`);
}
if (/--accent\s*:/.test(cssSource)) fail("colorful --accent must stay out of the Flint shell");
if (/backdrop-filter\s*:/.test(cssSource)) fail("Flint shell must not use backdrop-filter");
const tiTokens = [
  ["--ti-danger-bg", "#F6E6E5", "#3E2424"],
  ["--ti-danger-border", "#DFB7B5", "rgba(244, 152, 148, 0.32)"],
  ["--ti-danger-ink", "#8C1D18", "#F5B2AE"],
  ["--ti-cti-bg", "#E6EDF5", "#223040"],
  ["--ti-cti-border", "#B8CBE0", "rgba(146, 188, 232, 0.32)"],
  ["--ti-cti-ink", "#1F456E", "#A8CCF0"],
  ["--ti-warn-bg", "#F5ECDC", "#3B2E1E"],
  ["--ti-warn-border", "#DCC69F", "rgba(235, 191, 114, 0.32)"],
  ["--ti-warn-ink", "#7A4B00", "#EBC47A"],
];
const dayTheme = cssSource.slice(cssSource.indexOf(":root,"), cssSource.indexOf("[data-theme=\"night\"]"));
const nightTheme = cssSource.slice(cssSource.indexOf("[data-theme=\"night\"]"), cssSource.indexOf("@media (prefers-color-scheme: dark)"));
const autoNightStart = cssSource.indexOf("@media (prefers-color-scheme: dark)");
const autoNight = cssSource.slice(autoNightStart, cssSource.indexOf("@media (min-width: 640px)"));
for (const [token, dayValue, nightValue] of tiTokens) {
  if (!dayTheme.includes(`${token}: ${dayValue}`)) fail(`day theme missing ${token}: ${dayValue}`);
  if (!nightTheme.includes(`${token}: ${nightValue}`)) fail(`night theme missing ${token}: ${nightValue}`);
  if (!autoNight.includes(`${token}: ${nightValue}`)) fail(`prefers-color-scheme night missing ${token}: ${nightValue}`);
}
for (const tone of ["danger", "cti", "warn"]) {
  for (const part of ["bg", "border", "ink"]) {
    const needle = `var(--ti-${tone}-${part})`;
    const uses = cssSource.split(needle).length - 1;
    if (uses < 1) fail(`site.css never uses ${needle}`);
  }
}
if (!/\.ti-badge--danger\s*\{[^}]*var\(--ti-danger-bg\)/.test(cssSource)) {
  fail(".ti-badge--danger must use the danger background token");
}
if (/\.brf-callout[^{]*\{[^}]*--ti-/.test(cssSource) || /\.seg[^{]*\{[^}]*--ti-/.test(cssSource)) {
  fail("threat-intel tokens must stay on .ti-badge, not callout or segmented controls");
}
if (!cssSource.includes("--ground: #E8E6E5") || !cssSource.includes("--ground: #1E1C1B")) {
  fail("Flint --ground missing");
}
if (!cssSource.includes("--card: #F8F7F6") || !cssSource.includes("--card: #2B2928")) {
  fail("Flint --card missing");
}
if (!cssSource.includes("--card-hover: #F1EFEE") || !cssSource.includes("--card-hover: #242221")) {
  fail("Flint --card-hover missing");
}
if (!cssSource.includes("--body: #4A4846") || !cssSource.includes("--body: #B8B6B4")) {
  fail("Flint --body missing");
}
if (!cssSource.includes("--meta: #5C5A58") || !cssSource.includes("--meta: #9C9A98")) {
  fail("Flint --meta missing");
}
if (!cssSource.includes("--pill: #D3D1CF") || !cssSource.includes("--pill: #373533")) {
  fail("Flint --pill missing");
}
if (!cssSource.includes("--pill-hover: #C5C3C1") || !cssSource.includes("--pill-hover: #444240")) {
  fail("Flint --pill-hover missing");
}
if (!cssSource.includes("--bg: #E8E6E5") || !cssSource.includes("--bg: #1E1C1B")) {
  fail("Flint page ground --bg missing");
}
if (!cssSource.includes("--surface: #F8F7F6") || !cssSource.includes("--surface: #2B2928")) {
  fail("Flint --surface missing");
}
if (!cssSource.includes("--surface-raised: #F8F7F6") || !cssSource.includes("--surface-raised: #2B2928")) {
  fail("Flint --surface-raised missing");
}
if (!cssSource.includes("--surface-soft: #F1EFEE") || !cssSource.includes("--surface-soft: #242221")) {
  fail("Flint callout --surface-soft missing");
}
if (!cssSource.includes("--ink: #242221") || !cssSource.includes("--ink: #E8E6E5")) {
  fail("Flint --ink missing");
}
if (!cssSource.includes("--muted: #5C5A58") || !cssSource.includes("--muted: #9C9A98")) {
  fail("Flint --muted missing");
}
if (!cssSource.includes("--line: #D3D1CF") || !cssSource.includes("--line: rgba(232, 230, 229, 0.12)")) {
  fail("Flint --line missing");
}
if (!cssSource.includes("--line-strong: #D3D1CF") || !cssSource.includes("--line-strong: rgba(232, 230, 229, 0.12)")) {
  fail("Flint --line-strong missing");
}
if (!cssSource.includes("--cta: #242221") || !cssSource.includes("--cta-contrast: #F8F7F6")) {
  fail("Flint day --cta missing");
}
if (!cssSource.includes("--cta: #E8E6E5") || !cssSource.includes("--cta-contrast: #1E1C1B")) {
  fail("Flint night --cta missing");
}
if (!cssSource.includes("--radius-sm: 10px") || !cssSource.includes("--radius-md: 16px") || !cssSource.includes("--radius-lg: 20px") || !cssSource.includes("--radius-pill: 999px")) {
  fail("Flint radii missing");
}
if (!cssSource.includes("--shadow-card: 0 1px 2px rgba(36, 34, 33, 0.04), 0 10px 28px rgba(36, 34, 33, 0.06)")) {
  fail("day --shadow-card missing");
}
if (!cssSource.includes("--shadow-card: 0 0 0 1px rgba(232, 230, 229, 0.10), 0 16px 40px rgba(0, 0, 0, 0.40)")) {
  fail("night --shadow-card missing");
}
if (/--shadow-card\s*:\s*none\b/.test(cssSource)) fail("--shadow-card must not be none");
if (!cssSource.includes("--shadow-soft: 0 1px 2px rgba(36, 34, 33, 0.04), 0 10px 28px rgba(36, 34, 33, 0.06)")) fail("day --shadow-soft missing");
if (!cssSource.includes("--shadow-soft: 0 0 0 1px rgba(232, 230, 229, 0.10), 0 16px 40px rgba(0, 0, 0, 0.40)")) fail("night --shadow-soft missing");
if (!cssSource.includes('"Cormorant Garamond"') || !cssSource.includes('"Plus Jakarta Sans"') || !cssSource.includes('"Noto Sans SC"')) {
  fail("Flint font stack missing");
}
if (!/\.sheet\s*\{[^}]*background:\s*var\(--surface\)/.test(cssSource)) fail("sheet is missing --surface");
if (!/\.sheet\s*\{[^}]*border-radius:\s*var\(--radius-lg\)/.test(cssSource)) fail("sheet is missing radius-lg");
if (!/\.sheet\s*\{[^}]*box-shadow:\s*var\(--shadow-card\)/.test(cssSource)) fail("sheet is missing --shadow-card");
if (!/\.sheet\s*\{[^}]*padding:\s*var\(--inset-card\)/.test(cssSource)) fail("sheet is missing inset-card");
const pageTopRule = cssSource.match(/#page-top\s*\{[^}]*\}/);
if (!pageTopRule || !/padding-top:\s*var\(--inset-card\)/.test(pageTopRule[0])) {
  fail("#page-top padding-top must use --inset-card so the id rule does not undercut .sheet");
}
if (/#page-top\s*\{[^}]*padding-top:\s*var\(--s-[1-4]\)/.test(cssSource)) {
  fail("#page-top padding-top undercuts the sheet inset");
}
if (!cssSource.includes("translateY(6px)") || !cssSource.includes("prefers-reduced-motion: reduce")) {
  fail("sheet entrance motion is missing or not reduced-motion gated");
}
if (/brf-callout[^{]*\{[^}]*background:\s*(var\(--accent\)|var\(--cta\))/.test(cssSource)) {
  fail("callout background is an accent wash");
}
if (!cssSource.includes("background: var(--surface-soft)")) fail("callout must stay on neutral --surface-soft");
if (!cssSource.includes("height: 44px")) fail("theme hit target must stay 44px");
if (!cssSource.includes("border-bottom: 1px solid var(--line)")) fail("header hairline must stay 1px --line");
if (cssSource.includes("#111")) fail("header must not bring back a thick #111 bar");
if (!cssSource.includes(":nth-child(n + 8)") || !cssSource.includes("html.js") || !cssSource.includes(".is-open")) {
  fail("archive fold CSS must hide rows after seven without JS and reveal .is-open with JS");
}
if (!cssSource.includes(".archive-note") || !cssSource.includes("color: var(--meta)") || !/\.archive-note\s*\{[^}]*font-size:\s*13px/.test(cssSource)) {
  fail("archive-note must stay a quiet meta line");
}

if (!html.home.includes('class="lede"') || !html.home.includes("Daily intelligence, mirrored for the public web.")) {
  fail("home lede is missing");
}
for (const name of ["home", "daily", "daily-2026-11-06", "weekly"]) {
  const text = html[name];
  if (!text) continue;
  if (!/class="[^"]*\bsheet\b/.test(text)) fail(`${name} main column is missing a float sheet`);
}
assertChrome("home", html.home);
if (!html.home.includes('id="daily"') || !html.home.includes('id="weekly"') || !html.home.includes(">Daily<") || !html.home.includes(">Weekly<")) {
  fail("home archive headings must stay");
}
const stackStart = cssSource.indexOf("@media (max-width: 640px)");
const stackEnd = cssSource.indexOf("@media", stackStart + 10);
const stack = stackStart < 0 ? "" : cssSource.slice(stackStart, stackEnd < 0 ? undefined : stackEnd);
if (!/th,\s*\ntd\s*\{[^}]*padding-left:\s*var\(--s-4\)/.test(cssSource) || !/th,\s*\ntd\s*\{[^}]*padding-right:\s*var\(--s-4\)/.test(cssSource)) {
  fail("E5 desktop table cells are missing 16px inline padding");
}
if (!stack.includes("padding-inline: var(--inset-row)")) fail("E6 stacked tables are missing inset-row");
if (/padding:\s*var\(--s-2\)\s+0/.test(stack)) fail("E6 stacked td still has zero inline padding");
const deskTableStart = cssSource.indexOf("@media (min-width: 641px)");
const deskTable = deskTableStart < 0 ? "" : cssSource.slice(deskTableStart, cssSource.indexOf("@media", deskTableStart + 10) < 0 ? undefined : cssSource.indexOf("@media", deskTableStart + 10));
if (!deskTable.includes("white-space: nowrap")) fail("desktop compact columns must stay on one line");
for (const label of ["First seen", "Stars", "+N", "Section", "Channel", "finsec"]) {
  if (!deskTable.includes(`data-label="${label}"`)) fail(`desktop nowrap missing ${label}`);
}
if (deskTable.includes("padding-inline: 0") || deskTable.includes("padding: 0")) {
  fail("desktop table fix must not clear cell padding");
}
if (html.home) {
  const homeTops = html.home.match(/class="back-to-top"/g) || [];
  if (homeTops.length !== 1 || !html.home.includes(">Top</button>")) fail("home must have exactly one Top control");
  if (!html.home.includes('aria-label="Back to top"') || !html.home.includes('title="Back to top"')) {
    fail("home Top accessible name must be Back to top");
  }
  if (html.home.includes("回顶") || html.home.includes("回到顶部") || html.home.includes(">TOP</button>")) {
    fail("home Top label drifted");
  }
}

function assertOrder(name, text, markers) {
  let cursor = -1;
  for (const marker of markers) {
    const at = text.indexOf(marker, cursor + 1);
    if (at < 0) {
      fail(`${name} is missing ${marker}`);
      return;
    }
    if (at <= cursor) {
      fail(`${name} order failed at ${marker}`);
      return;
    }
    cursor = at;
  }
}

function firstBlock(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker);
  if (start < 0) return "";
  const end = text.indexOf(endMarker, start + startMarker.length);
  return text.slice(start, end < 0 ? text.length : end);
}

function decodeEntities(value) {
  return String(value)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function propertyPairs(text) {
  const block = firstBlock(text, 'id="metrics"', "</dl>");
  const labels = [...block.matchAll(/<dt>([^<]*)<\/dt>/g)].map((match) => decodeEntities(match[1]));
  const values = [...block.matchAll(/<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((match) =>
    decodeEntities(match[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()),
  );
  return { labels, values };
}

function tabLabels(bar) {
  return [...bar.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((match) =>
    decodeEntities(match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()),
  );
}

function tabName(label) {
  return String(label || "").replace(/\s+\d+$/, "");
}

function openingTag(text, id) {
  const at = text.indexOf(`id="${id}"`);
  if (at < 0) return "";
  const start = text.lastIndexOf("<", at);
  const end = text.indexOf(">", at);
  return text.slice(start, end + 1);
}

function calloutLeads(panelHtml) {
  return [...panelHtml.matchAll(/<p class="brf-callout-lead">([^<]*)<\/p>/g)].map((match) => match[1].trim());
}

function calloutBodies(panelHtml) {
  return [...panelHtml.matchAll(/<p class="brf-callout-body"[^>]*>([\s\S]*?)<\/p>/g)].map((match) =>
    match[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(),
  );
}

function assertLeadAbsent(name, panelHtml, banned) {
  for (const lead of calloutLeads(panelHtml)) {
    if (banned.includes(lead)) fail(`${name} brf-callout-lead is ${lead}`);
  }
}

function assertNoToc(name, text) {
  for (const marker of [
    '<nav class="toc"',
    "toc-sections",
    'aria-label="On this page"',
    ">On this page<",
    "toc-group",
    "toc-index",
    "TableOfContents",
  ]) {
    if (text.includes(marker)) fail(`${name} still renders an in-page TOC (${marker})`);
  }
}

function spanText(row, className) {
  const match = row.match(new RegExp(`<span class="${className}"[^>]*>([\\s\\S]*?)</span>`));
  return match ? match[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "";
}

function assertGithubRows(name, panelHtml, rows, idPrefix, daily = false) {
  const cards = [...panelHtml.matchAll(/<a class="brf-row hit-row"[\s\S]*?<\/a>/g)].map((match) => match[0]);
  if (cards.length !== rows.length) fail(`${name} row count ${cards.length} != ${rows.length}`);
  const details = panelHtml.match(/<article class="gh-detail"[\s\S]*?<\/article>/g) || [];
  if (details.length !== rows.length) fail(`${name} detail count ${details.length} != ${rows.length}`);
  rows.forEach((item, index) => {
    const row = cards[index] || "";
    const title = spanText(row, "brf-row-title");
    const detail = spanText(row, "brf-row-detail");
    const slogan = (item.slogan || "—").replace(/\s+/g, " ").trim();
    if (title !== item.repo) fail(`${name} title ${index + 1} is "${title}"`);
    if (detail !== slogan) fail(`${name} slogan ${index + 1} is "${detail}"`);
    if (item.slogan && item.slogan !== item.repo && title.includes(item.slogan)) {
      fail(`${name} slogan is glued into the title`);
    }
    if (item.what && title.includes(item.what)) fail(`${name} what is glued into the title`);
    if (item.why && title.includes(item.why)) fail(`${name} why is glued into the title`);
    const breakLabel = item.break === true ? "破星" : item.break;
    if (item.break && (!row.includes('data-tone="danger"') || !row.includes(String(breakLabel)))) {
      fail(`${name} break status missing for ${item.repo}`);
    }
    if (!row.includes('class="brf-status"')) fail(`${name} row is missing a status pill`);
    if (!row.includes('class="brf-row-meta"')) fail(`${name} row is missing meta`);
    const card = details[index] || "";
    if (!card.includes(`id="${idPrefix}-${item.rank}"`)) fail(`${name} detail id missing for ${item.repo}`);
    const kind = String(idPrefix).includes("newcomer") ? "newcomer" : "rising";
    const windowValue = ghWindowValue(item, kind);
    const launched = ghSeenValue(item);
    if (daily) {
      const dailyFields = [
        ["Owner", item.owner || ""],
        ["Slogan", item.slogan || ""],
        ["What", item.what || ""],
        ["Why it rose", item.why || ""],
        ["Links", item.url || ""],
      ];
      for (const [key, value] of dailyFields) {
        const text = String(value ?? "").trim();
        const present = card.includes(`>${key}<`);
        if (!text && present && key !== "Owner") fail(`${name} ${item.repo} shows empty ${key}`);
        if (text && !present) fail(`${name} detail missing ${key}`);
      }
    } else {
    const detailFields = [
      ["What", item.what || item.slogan || ""],
      ["Why it rose", item.why || ""],
      ["+N/window", windowValue === "—" ? "" : windowValue],
      ["Stars", item.stars == null || item.stars === "" ? "" : String(item.stars)],
      ["Launched", launched === "—" ? "" : launched],
      ["Links", item.url || ""],
    ];
    for (const [key, value] of detailFields) {
      const text = String(value ?? "").trim();
      const present = card.includes(`>${key}<`);
      if (!text && present) fail(`${name} ${item.repo} shows empty ${key}`);
      if (text && !present) fail(`${name} detail missing ${key}`);
    }
    }
    const heading = daily
      ? ((card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1] || "").replace(/<[^>]+>/g, "")
      : ((card.match(/<h3>([^<]*)<\/h3>/) || [])[1] || "");
    if (item.slogan && heading.includes(item.slogan) && heading.trim() !== item.repo) fail(`${name} detail heading glues the slogan`);
    if (item.url && !card.includes(item.url)) fail(`${name} detail dropped the repo URL`);
  });
}

if (ghWindowValue({ gained_week_approx: 1200 }, "rising") !== "+1,200") {
  fail("ghWindowValue ignored gained_week_approx");
}
if (dailyGithubMetrics({ gained: 5, gained_week_approx: 9, stars: 10 }, "rising") !== "+5/day · 10 Stars") {
  fail("dailyGithubMetrics did not prefer daily gained");
}
if (dailyGithubMetrics({ gained_week_approx: 1200, stars: 10 }, "rising").includes("/day")) {
  fail("dailyGithubMetrics labeled a weekly approximation as a daily gain");
}
if (dailyGithubMetrics({ gained_week_approx: 1200, stars: 10 }, "rising") !== "+1,200/week · 10 Stars") {
  fail("dailyGithubMetrics did not keep a weekly approximation on a weekly label");
}
if (ghWindowValue({ gained: 5, gained_week_approx: 9 }, "rising") !== "+5") {
  fail("ghWindowValue did not prefer gained");
}
if (ghWindowValue({ age_h: 40 }, "newcomer") !== "40h") {
  fail("ghWindowValue did not fall back to age_h for newcomers");
}
if (compactStars(15008) !== "15k" || compactStars(4892) !== "4.9k" || compactStars(96483) !== "96.5k" || compactStars(6563) !== "6.6k") {
  fail(`compactStars mismatch ${[compactStars(15008), compactStars(4892), compactStars(96483), compactStars(6563)].join(" ")}`);
}
if (isoWeekRangeLabel("2026-W45", "Asia/Shanghai") !== "2026-11-02 Mon → 2026-11-08 Sun (Asia/Shanghai)") {
  fail(`week window was ${isoWeekRangeLabel("2026-W45", "Asia/Shanghai")}`);
}

const dailyProps = dailyPropertyRows(dailyJson);
const weeklyProps = weeklyPropertyRows(weeklyJson);
if (dailyProps.map((row) => row.label).join("|") !== "Date|Updated|News|Day total|finsec|Papers|Home-related|GitHub") {
  fail("daily property key order drifted");
}
if (weeklyProps.map((row) => row.label).join("|") !== "Window|This week|Politics & Finance|Concepts|AI products & tech|AI security|Other security|Shell") {
  fail("weekly property key order drifted");
}
const zeroConceptsLine = metricsLine([
  { label: uiLabels.window, value: "2026-11-23 Mon → 2026-11-29 Sun (Asia/Shanghai)" },
  { label: uiLabels.thisWeek, value: "10" },
  { label: uiLabels.polfin, value: 10 },
  { label: uiLabels.concepts, value: 0 },
]);
if (zeroConceptsLine !== "11-23–11-29 · News 10 · Politics & Finance 10 · Concepts 0") {
  fail(`weekly metrics line dropped a zero Concepts count: ${zeroConceptsLine}`);
}
const fourConceptsLine = metricsLine([
  { label: uiLabels.window, value: "2026-11-23 Mon → 2026-11-29 Sun (Asia/Shanghai)" },
  { label: uiLabels.thisWeek, value: "10" },
  { label: uiLabels.polfin, value: 10 },
  { label: uiLabels.concepts, value: 4 },
]);
if (!fourConceptsLine.endsWith("Politics & Finance 10 · Concepts 4")) {
  fail(`weekly metrics line Concepts count is out of order: ${fourConceptsLine}`);
}
const dailyMetricsLine = metricsLine([
  { label: uiLabels.updated, value: "Afternoon" },
  { label: uiLabels.news, value: 27 },
  { label: uiLabels.polfin, value: 7 },
  { label: uiLabels.papers, value: 8 },
]);
if (dailyMetricsLine.includes(uiLabels.concepts)) fail(`daily metrics line includes Concepts: ${dailyMetricsLine}`);
const weeklySteps = saSteps(weeklyJson.decisions);
if (!weeklySteps.length || weeklySteps[0].level !== "P0" || !weeklySteps.some((step) => step.level === "P2")) {
  fail("SA steps are not ordered P0 through P2");
}
if (finalJudgments(weeklyJson.decisions).length < 1) fail("weekly judgments missing");

function assertPageChrome(name, text) {
  if (!text) return;
  assertNoToc(name, text);
  if (!text.includes('class="brf-properties"') || !text.includes('class="brf-callout"')) {
    fail(`${name} is missing Properties or Callout`);
  }
  if (!text.includes('id="page-top"')) fail(`${name} is missing #page-top`);
  const tops = text.match(/class="back-to-top"/g) || [];
  if (tops.length !== 1) fail(`${name} back-to-top count ${tops.length}`);
  if (!text.includes(">Top</button>")) fail(`${name} floating label is not Top`);
  if (!text.includes('aria-label="Back to top"') || !text.includes('title="Back to top"')) {
    fail(`${name} Top accessible name must be Back to top`);
  }
  if (text.includes("回顶") || text.includes("回到顶部") || text.includes(">TOP</button>")) {
    fail(`${name} Top label drifted`);
  }
  const bars = [...text.matchAll(/<div class="page-tabs[\s\S]*?<\/div>/g)].map((match) => match[0]);
  if (bars.length < 2) fail(`${name} is missing the bottom segmented control`);
  if (tabLabels(bars[0]).map(tabName).join("|") !== tabLabels(bars[1]).map(tabName).join("|")) {
    fail(`${name} top and bottom tabs differ`);
  }
  const tdCount = (text.match(/<td\b/g) || []).length;
  const labelCount = (text.match(/data-label="/g) || []).length;
  if (tdCount !== labelCount) fail(`${name} data-label count ${labelCount} != td count ${tdCount}`);
}

if (html.daily) {
  assertPageChrome("daily", html.daily);
  assertOrder("daily", html.daily, [
    'class="page-head"',
    'id="metrics"',
    'id="conclusion"',
    "Today ·",
    'id="page-top"',
    "News",
    'id="panel-news"',
    'id="hot"',
    ">Hot this wave<",
    'class="detail-cards"',
    'id="panel-papers"',
    'id="panel-github"',
  ]);
  const shown = propertyPairs(html.daily);
  if (shown.labels.join("|") !== dailyProps.map((row) => row.label).join("|")) {
    fail(`daily properties ${shown.labels.join("|")}`);
  }
  dailyProps.forEach((row, index) => {
    if (String(shown.values[index]) !== String(row.value)) {
      fail(`daily property ${row.label} is "${shown.values[index]}"`);
    }
  });
  if (!html.daily.includes('data-tone="warning"') || !html.daily.includes('class="brf-callout-lead">Today ·')) {
    fail("daily mainline is not a Today summary callout");
  }
  if (html.daily.includes("<h2>Today</h2>")) fail("daily mainline still has a standalone Today heading");
  if (!/\.seg button\s*\{[^}]*gap:\s*6px/.test(cssSource)) fail("tab buttons are missing a 6px label/count gap");
  const dailyHotIndexes = [...html.daily.matchAll(/<span class="hot-index">([^<]*)<\/span>/g)].map((match) => match[1].trim());
  if (!dailyHotIndexes.length || dailyHotIndexes.some((value) => !/^\d{2}$/.test(value))) {
    fail(`daily Hot this wave indexes are not zero-padded: ${dailyHotIndexes.slice(0, 8).join(",")}`);
  }
  if (html.daily.includes('class="hot-index">n-')) fail("daily Hot this wave still prints a machine id");
  const latestDaily = JSON.parse(read("content/daily/2026-12-24.json"));
  const latestHtml = read("_site/daily/2026-12-24/index.html");
  const risingInsight = boardInsight(latestDaily.github.rising, latestDaily.github.meta, "rising");
  const latestRising = sliceBetween(latestHtml, 'id="gh-rising"', 'id="gh-newcomers"');
  const latestRisingCallout = calloutBodies(latestRising)[0] || "";
  if (/\btrue\b/.test(risingInsight) || /\bfalse\b/.test(risingInsight) || / true/.test(latestRisingCallout)) {
    fail(`daily GitHub callout still interpolates a boolean break: ${risingInsight}`);
  }
  if (!risingInsight.includes("Breakout") || !latestRisingCallout.includes("Breakout")) {
    fail("daily GitHub callout is missing the Breakout label");
  }
  if (/\btrue\b/.test(boardInsight(dailyJson.github.rising, dailyJson.github.meta, "rising"))) {
    fail("2026-11-05 GitHub callout interpolates a boolean break");
  }
  if (!cssSource.includes(".brf-properties-row:last-child:nth-child(odd)") || !cssSource.includes("grid-column: 1 / -1")) {
    fail("mobile metrics last odd row does not span the full grid");
  }
  const tabs = tabLabels(firstBlock(html.daily, 'class="page-tabs', "</div>")).map(tabName);
  if (tabs.join("|") !== "News|Politics & Finance|Papers|GitHub") fail(`S1 tabs ${tabs.join("|")}`);
  const bar = firstBlock(html.daily, 'class="page-tabs', "</div>");
  if (!/aria-controls="panel-news"[^>]*aria-selected="true"/.test(bar)) fail("S1 default tab is not 要闻");
  for (const id of ["tab-appendix", "tab-appendix-end", "panel-appendix"]) {
    if (html.daily.includes(`id="${id}"`)) fail(`S1 daily still renders #${id}`);
  }
  if (!html.daily.includes('id="tab-gh-summary"') || !html.daily.includes('id="gh-summary"')) {
    fail("S1 daily is missing the GitHub Summary sub-tab");
  }
  if (html.daily.includes("<h2>Day total</h2>")) fail("S5 day-total panel is still rendered");
  for (const id of ["panel-polfin", "panel-papers", "panel-github"]) {
    const open = openingTag(html.daily, id);
    if (!open.includes(" hidden")) fail(`S1 ${id} is not hidden`);
    if (!open.includes("inert")) fail(`S1 ${id} is not inert`);
  }
  if (openingTag(html.daily, "panel-news").includes(" hidden")) fail("S1 要闻 panel is hidden");
  if (!html.daily.includes("Morning") || !html.daily.includes("Afternoon")) fail("S2 wave tabs missing");
  const morning = openingTag(html.daily, "wave-morning");
  const afternoon = openingTag(html.daily, "wave-afternoon");
  if (!morning.includes(" hidden") || afternoon.includes(" hidden")) fail("2026-11-05 default wave is not 午间");
const bothWaves = JSON.parse(read("content/daily/2026-11-06.json"));
if (defaultWave(bothWaves) !== "afternoon") {
  fail("2026-11-06 has afternoon items, so defaultWave is afternoon");
}
if (html["daily-2026-11-06"]) {
  const afternoonTab = html["daily-2026-11-06"].match(/<button[^>]*aria-controls="wave-afternoon"[^>]*>/)?.[0] || "";
  const morningPanel = openingTag(html["daily-2026-11-06"], "wave-morning");
  if (!afternoonTab.includes('aria-selected="true"')) fail("2026-11-06 initial wave tab is not afternoon");
  if (!morningPanel.includes(" hidden")) fail("2026-11-06 morning panel is not hidden on first paint");
}
  const notes = dailyJson.news;
  const newsPanel = sliceBetween(html.daily, 'id="panel-news"', 'id="panel-polfin"');
  const cards = newsPanel.match(/<article class="detail-card"[\s\S]*?<\/article>/g) || [];
  if (cards.length !== notes.length) fail(`S2 card count ${cards.length} != ${notes.length}`);
  cards.forEach((card) => {
    const item = notes.find((entry) => card.includes(`id="note-${entry.id}"`));
    if (!item) {
      fail("S2 card is missing a news id");
      return;
    }
    if (card.includes(`#${item.id}`) && String(item.id).length > 4) fail(`S2 heading still prints machine id ${item.id}`);
    const titleSpan = card.match(/<span class="detail-title"[^>]*>([\s\S]*?)<\/span>/);
    const visibleTitle = titleSpan ? decodeEntities(titleSpan[1].replace(/<[^>]+>/g, "").trim()) : "";
    if (visibleTitle !== displayTitle(item)) fail(`S2 title for note-${item.id} is not the full display title`);
    if (/class="[^"]*\bcell-short\b/.test(card)) fail(`S2 note-${item.id} still clips the detail title`);
    if (!card.includes('class="inline-links"') && item.links && item.links.length) fail(`S2 note-${item.id} is missing inline links`);
    const labels = [...card.matchAll(/<dt>([^<]+)<\/dt>/g)].map((match) => decodeEntities(match[1]));
    const expected = ["Background", "Facts", "Why it matters", "Architecture impact", "Channel", "First seen", "Links"].filter((label) => {
      if (label === "Background") return item.background;
      if (label === "Facts") return item.facts;
      if (label === "Why it matters") return item.why;
      if (label === "Architecture impact") return item.arch_impact;
      if (label === "Channel") return item.channel;
      if (label === "First seen") return item.first_source_at;
      return item.links && item.links.length;
    });
    if (labels.join("|") !== expected.join("|")) fail(`C-D2 note-${item.id} fields ${labels.join("|")}`);
  });
  if (html.daily.includes('id="remainder"') || html.daily.includes(">Other points<")) fail("S2 daily still renders Other points");
  if (html.daily.includes('id="sources"')) fail("daily still renders a standalone Sources section");
  const hotHtml = sliceBetween(html.daily, 'id="hot"', 'class="detail-cards"');
  if (!hotHtml.includes("Hot this wave") || !hotHtml.includes("hot-jump")) fail("S2 hot list missing");
  const afternoonNews = dailyJson.news.filter((item) => /午|afternoon/i.test(item.wave || "") || !item.wave);
  afternoonNews.forEach((item) => {
    if (!hotHtml.includes(`href="#note-${item.id}"`) && html.daily.includes(`id="wave-afternoon"`)) {
      const afternoonHot = sliceBetween(html.daily, 'id="hot-afternoon"', 'id="panel-polfin"') || hotHtml;
      if (!afternoonHot.includes(`href="#note-${item.id}"`) && !hotHtml.includes(`href="#note-${item.id}"`)) {
        fail(`S2 hot list missing #note-${item.id}`);
      }
    }
  });
  const papers = sliceBetween(html.daily, 'id="panel-papers"', 'id="panel-github"');
  for (const header of ["Claim", "Why read", "Links"]) {
    if (!papers.includes(`>${header}<`)) fail(`S3 papers missing ${header}`);
  }
  if (papers.includes('id="papers-hot"') || papers.includes(">Read<") || papers.includes(">Other papers<")) {
    fail("S3 daily papers still render the hot list or Other papers");
  }
  const paperCards = papers.match(/<article class="paper-card"[\s\S]*?<\/article>/g) || [];
  if (paperCards.length !== dailyJson.papers.length) fail(`S3 paper card count ${paperCards.length}`);
  if (!papers.includes('class="brf-callout"') || !calloutLeads(papers).includes("Today")) {
    fail("S3 papers lead is not 今日看点");
  }
  assertLeadAbsent("S3 papers", papers, ["Window", "This week"]);
  for (const paper of dailyJson.papers) {
    if (!papers.includes(`href="${paper.url}"`)) fail(`S3 missing paper url ${paper.url}`);
    if (paper.dair_url && !papers.includes(`href="${paper.dair_url}"`)) fail("S3 missing dair url");
  }
  const rising = sliceBetween(html.daily, 'id="gh-rising"', 'id="gh-newcomers"');
  const newcomers = sliceBetween(html.daily, 'id="gh-newcomers"', 'id="gh-summary"');
  assertGithubRows("S4 rising", rising, dailyJson.github.rising, "gh-rising", true);
  assertGithubRows("S4 newcomers", newcomers, dailyJson.github.newcomers, "gh-newcomer", true);
  for (const [name, panel] of [["S4 rising", rising], ["S4 newcomers", newcomers]]) {
    if (!calloutLeads(panel).includes("Today")) fail(`${name} lead is not Today`);
    assertLeadAbsent(name, panel, ["Window", "This week"]);
  }
  if (rising.includes(">Other repositories<") || newcomers.includes(">Other repositories<")) fail("F2 daily still renders Other repositories");
  if (!/aria-controls="gh-rising"[^>]*aria-selected="true"/.test(html.daily)) fail("S4 Trending is not the default GitHub tab");
  if (!html.daily.includes("Trending") || !html.daily.includes("Newcomers") || !html.daily.includes('id="tab-gh-summary"')) {
    fail("S4 GitHub sub-tabs missing");
  }
  if (html.daily.includes('class="brf-callout-lead">Basis<')) {
    fail("S4 GitHub Basis callout is still rendered");
  }
  if (!html.daily.includes('class="brf-rows"') || !html.daily.includes('class="brf-status"')) {
    fail("daily is missing Rows or Status");
  }
  assertChrome("daily", html.daily);
}

if (html.weekly) {
  assertPageChrome("weekly", html.weekly);
  assertOrder("weekly", html.weekly, [
    'class="page-head"',
    'id="metrics"',
    'id="conclusion"',
    ">This week<",
    'id="page-top"',
    ">News<",
    'id="panel-news"',
    'id="weekly-news"',
    ">Sources<",
    'class="brf-link-cards"',
    'id="panel-papers"',
    'id="panel-github"',
    'id="panel-decisions"',
    'data-tone="danger"',
    'class="brf-steps"',
    ">Final judgment<",
  ]);
  const shown = propertyPairs(html.weekly);
  if (shown.labels.join("|") !== weeklyProps.map((row) => row.label).join("|")) {
    fail(`weekly properties ${shown.labels.join("|")}`);
  }
  weeklyProps.forEach((row, index) => {
    if (String(shown.values[index]) !== String(row.value)) {
      fail(`weekly property ${row.label} is "${shown.values[index]}"`);
    }
  });
  if (!shown.values.includes("Six columns · no TOC")) fail("C-W1 shell property missing");
  const tabs = tabLabels(firstBlock(html.weekly, 'class="page-tabs', "</div>"));
  if (tabs.join("|") !== "News|Politics & Finance|Concepts|Papers|GitHub|Financial Decisions") fail(`S6 tabs ${tabs.join("|")}`);
  if (tabs[tabs.length - 1] !== "Financial Decisions") fail("S6 Financial Decisions is not the last tab");
  const bar = firstBlock(html.weekly, 'class="page-tabs', "</div>");
  if (!/aria-controls="panel-news"[^>]*aria-selected="true"/.test(bar)) fail("S6 default tab is not 要闻");
  if (!/aria-controls="panel-decisions"[^>]*aria-selected="false"/.test(bar)) fail("S6 金融决策 is selected by default");
  const decisionsOpen = openingTag(html.weekly, "panel-decisions");
  if (!decisionsOpen.includes(" hidden") || !decisionsOpen.includes("inert")) fail("S6 金融决策 is in the default reading flow");
  if (openingTag(html.weekly, "panel-news").includes(" hidden")) fail("S6 要闻 panel is hidden");
  const newsPanel = sliceBetween(html.weekly, 'id="panel-news"', 'id="panel-papers"');
  if (newsPanel.includes('id="weekly-news-ai-products"') || newsPanel.includes('id="weekly-news-ai-security"') || newsPanel.includes('id="weekly-news-other-security"')) {
    fail("weekly news still uses domain tables as the main path");
  }
  if (!newsPanel.includes('class="hot hot-list"') || !newsPanel.includes('class="detail-card"') || !newsPanel.includes('id="note-')) {
    fail("W45 panel-news is missing the featured list or a detail card");
  }
  if (!newsPanel.includes('class="brf-link-cards"')) fail("S6 要闻 is missing LinkCards");
  for (const item of weeklyJson.news) {
    const count = newsPanel.split(item.why).length - 1;
    if (item.why && count !== 1) fail(`S6 ${item.id} why appears ${count} times`);
  }
  const decisionHtml = html.weekly.match(/<article class="decision"[\s\S]*?<\/article>/g) || [];
  if (decisionHtml.length !== weeklyJson.decisions.length) fail(`C-W2 decision count ${decisionHtml.length}`);
  const decisionKeys = ["Facts", "Judgment", "Why it matters", "Architecture impact", "Control domains"];
  decisionHtml.forEach((card, index) => {
    const labels = [...card.matchAll(/<dt>([^<]+)<\/dt>/g)].map((match) => match[1]);
    if (labels.join("|") !== decisionKeys.join("|")) fail(`C-W2 decision ${index + 1} keys ${labels.join("|")}`);
    if (card.includes("Cost tradeoff")) fail(`C-W2 decision ${index + 1} still shows an empty Cost tradeoff`);
    if (!card.includes(`id="decision-${index + 1}"`)) fail(`C-W2 missing decision-${index + 1}`);
  });
  const finance = sliceBetween(html.weekly, 'id="panel-decisions"', 'class="page-tabs page-tabs-bottom');
  if (!finance.includes('data-tone="danger"')) fail("S6 finance callout is not danger");
  if (!finance.includes('class="brf-steps"')) fail("S6 steps missing");
  const stepItems = finance.match(/<li class="brf-step">[\s\S]*?<\/li>/g) || [];
  if (stepItems.length !== weeklySteps.length) fail(`S6 step count ${stepItems.length}`);
  if (!stepItems.some((step) => step.includes("P0 ·")) || !stepItems.some((step) => step.includes("P2 ·"))) {
    fail("S6 steps do not span P0–P2");
  }
  for (const line of finalJudgments(weeklyJson.decisions)) {
    if (!finance.includes(line)) fail("S6 最终判断 dropped a judgment line");
  }
  const weeklyRising = sliceBetween(html.weekly, 'id="gh-rising"', 'id="gh-newcomers"');
  const weeklyNew = sliceBetween(html.weekly, 'id="gh-newcomers"', 'id="panel-decisions"');
  if (weeklyJson.github.rising.length) {
    assertGithubRows("S6 rising", weeklyRising, weeklyJson.github.rising.slice(0, 5), "gh-rising");
  }
  if (weeklyJson.github.newcomers.length) {
    assertGithubRows("S6 newcomers", weeklyNew, weeklyJson.github.newcomers.slice(0, 5), "gh-newcomer");
  }
  if (!newsPanel.includes(">Background<") || !newsPanel.includes(">Facts<")) {
    fail("W45 news detail cards are missing Background or Facts");
  }
  const risingCards = weeklyRising.match(/<article class="gh-detail"[\s\S]*?<\/article>/g) || [];
  weeklyJson.github.rising.slice(0, 5).forEach((item, index) => {
    const card = risingCards[index] || "";
    const valueOf = (label) => {
      const at = card.indexOf(`<dt>${label}</dt>`);
      if (at < 0) return "";
      const dd = card.slice(at).match(/<dd[^>]*>([\s\S]*?)<\/dd>/);
      return dd ? dd[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "";
    };
    if (!valueOf("What") || valueOf("What") === "—") fail(`W45 rising ${item.repo} What is blank`);
    if (!valueOf("+N/window") || valueOf("+N/window") === "—") fail(`W45 rising ${item.repo} +N/window is blank`);
    if (item.why && (!valueOf("Why it rose") || valueOf("Why it rose") === "—")) {
      fail(`W45 rising ${item.repo} Why it rose is blank`);
    }
  });
  if (!html.weekly.includes('class="brf-rows"') || !html.weekly.includes('class="brf-status"') || !html.weekly.includes('class="brf-steps"')) {
    fail("weekly is missing Rows, Status, or Steps");
  }
  const weeklyHead = sliceBetween(html.weekly, 'id="conclusion"', 'id="page-top"');
  if (!weeklyHead.includes(">This week<") || !weeklyHead.includes('class="brf-callout-lead">Summary<')) {
    fail("W45 page top This week or Summary lead changed");
  }
  const digestAt = newsPanel.indexOf('<p class="brf-callout-lead">This week</p>');
  const hotAt = newsPanel.indexOf('class="hot hot-list"');
  if (digestAt < 0 || hotAt < 0 || digestAt > hotAt) {
    fail("W45 panel-news 本周精选 callout is missing or not above the featured list");
  }
  const digestBody = calloutBodies(newsPanel)[0] || "";
  if (!digestBody.includes(weeklyJson.news_digest)) fail("W45 panel-news digest body drifted");
  if (!digestBody.includes("非整周合订") || !digestBody.includes("银行/BFSI")) {
    fail("W45 panel-news digest is missing key fragments");
  }
  const weeklyPapers = sliceBetween(html.weekly, 'id="panel-papers"', 'id="panel-github"');
  if (!calloutLeads(weeklyPapers).includes("This week")) fail("W45 papers lead is not This week");
  assertLeadAbsent("W45 papers", weeklyPapers, ["Window", "Today"]);
  for (const [name, panel] of [["W45 rising", weeklyRising], ["W45 newcomers", weeklyNew]]) {
    if (!calloutLeads(panel).includes("This week")) fail(`${name} lead is not This week`);
    assertLeadAbsent(name, panel, ["Window", "Today"]);
  }
  if (html.weekly.includes('id="gh-summary"') || html.weekly.includes('id="tab-gh-summary"') || html.weekly.includes(">Summary</button>")) {
    fail("W45 still renders GitHub Summary");
  }
  if (html.weekly.includes('class="brf-callout-lead">Basis<') || html.weekly.includes("Archive: missing") || html.weekly.includes("Missing sources:")) {
    fail("W45 still renders GitHub Summary copy");
  }
  if (!finance.includes('class="brf-callout-lead">Hard gate<')) fail("W45 finance lead is no longer Hard gate");
  assertChrome("weekly", html.weekly);
}

function assertChrome(name, text) {
  const headerEnd = text.indexOf("</header>");
  const header = headerEnd < 0 ? "" : text.slice(0, headerEnd);
  if (!header) fail(`${name} is missing the chrome header`);
  if (header.includes('class="nav"') || header.includes(">Daily<") || header.includes(">Weekly<")) {
    fail(`${name} chrome still has a Daily/Weekly nav`);
  }
  if (!header.includes('class="brand-lockup"') || !header.includes('class="seg theme-switch"')) {
    fail(`${name} chrome dropped the lockup or theme switch`);
  }
}


if (!cssSource.includes("scroll-margin-top: calc(var(--s-7) + var(--s-3))")) {
  fail("section targets are missing scroll-margin-top");
}
if (!cssSource.includes("content: attr(data-label)") || !cssSource.includes("@media (max-width: 640px)")) {
  fail("mobile tables are missing the card stack");
}
if (!cssSource.includes("overflow-x: clip")) fail("page is missing horizontal clip");
if (!/\.cell-short\s*\{[^}]*text-overflow:\s*ellipsis/.test(cssSource)) {
  fail("short columns are missing single-line ellipsis");
}
if (!/\.cell-link\s*\{[^}]*text-overflow:\s*ellipsis/.test(cssSource)) {
  fail("table links are missing single-line ellipsis");
}
if (!baseSource.includes('a[href^="#"]') || !baseSource.includes("revealTarget") || !baseSource.includes("selectTab")) {
  fail("smooth scroll does not intercept TOC and hot jumps");
}
if (!/if \(initial\) revealTarget\(initial\);/.test(baseSource)) {
  fail("an unknown hash must fall through to the default tab");
}
if (/hash-notice|redirect banner|tab was removed/i.test(baseSource)) {
  fail("hash fallback must not show a redirect banner");
}
if (!baseSource.includes("scrollIntoView") || !baseSource.includes('block: "start"')) {
  fail("smooth scroll is missing scrollIntoView block start");
}
if (!baseSource.includes("(prefers-reduced-motion: reduce)") || !baseSource.includes('"smooth"') || !baseSource.includes('"auto"')) {
  fail("reduced motion does not switch scroll behavior to auto");
}
if (!baseSource.includes("replaceState")) fail("in-page jumps do not call history.replaceState");
if (!baseSource.includes('button type="button" class="back-to-top"')) fail("BackToTop is not a public button");
if (!cssSource.includes("border-left: 2px solid var(--ink)")) fail("conclusion is missing the ink rule");
const globalHover = cssSource.match(/(?:^|[{}]|\n)\s*a:hover\s*\{[^}]*\}/);
if (!globalHover) fail("missing the global a:hover rule");
if (globalHover && /background/i.test(globalHover[0])) {
  fail("global a:hover still paints a background");
}
if (!/\.hit-row\s*\{[^}]*padding-inline:\s*var\(--inset-row\)/.test(cssSource)) {
  fail("hit-row is missing padding-inline --inset-row");
}
if (!/\.hit-row\s*\{[^}]*padding-block:\s*var\(--s-2\)/.test(cssSource)) {
  fail("hit-row is missing padding-block --s-2");
}
if (!/\.entry\s*\{[^}]*padding-inline:\s*var\(--inset-row\)/.test(cssSource)) {
  fail(".entry is missing padding-inline --inset-row");
}
if (!/\.hot-list a\s*\{[^}]*padding-inline:\s*var\(--inset-row\)/.test(cssSource)) {
  fail("hot rows are missing padding-inline --inset-row");
}
if (!cssSource.includes("--pad-x: var(--s-5)") || !cssSource.includes("--inset-row: var(--s-4)") || !cssSource.includes("--inset-card: var(--s-5)")) {
  fail("B1 desktop pad-x / inset tokens are missing");
}
if (!narrow.includes("--pad-x: var(--s-4)") || !narrow.includes("--inset-card: var(--s-4)")) {
  fail("B1/B3 narrow pad must be 16px");
}
if (cssSource.includes("--pad-x: var(--s-3)")) fail("pad-x must not fall to 12px");
if (!/\.detail-card,\s*\n\.gh-card,\s*\n\.paper-card\s*\{[^}]*padding:\s*var\(--inset-card\)/.test(cssSource)) {
  fail("B3 detail card is missing inset-card");
}
if (!/\.decision\s*\{[^}]*padding-inline:\s*var\(--inset-row\)/.test(cssSource)) {
  fail("B3 decision is missing horizontal inset");
}
if (!cssSource.includes("--t3-size: 15px") || !cssSource.includes("--t3-lh: 1.65") || !cssSource.includes("--t3-size: 16px")) {
  fail("B4 T3 ladder missing");
}
if (!cssSource.includes("--t1-size: 26px") || !cssSource.includes("--t1-size: 30px") || !cssSource.includes("--t1-weight: 650")) {
  fail("B4 T1 ladder missing");
}
if (!cssSource.includes("--t2-size: 20px") || !cssSource.includes("--t2-size: 22px") || !cssSource.includes("--t2-weight: 600")) {
  fail("B4 T2 ladder missing");
}
if (!cssSource.includes("--t4-size: 14px") || !cssSource.includes("--t5-size: 13px") || !cssSource.includes("--t5-weight: 560")) {
  fail("B4 T4/T5 ladder missing");
}
if (!cssSource.includes("--t6-size: 11px") || !cssSource.includes("--t6-weight: 500") || !cssSource.includes("--t6-lh: 1.35")) {
  fail("B4 T6 ladder missing");
}
if (!/\.decision > h3\s*\{[^}]*font-size:\s*var\(--t2-size\)/.test(cssSource)) {
  fail("B4 decision heading must stay above body size");
}
if (!/\.detail-card \.card-title[\s\S]*?font-weight:\s*600/.test(cssSource)) {
  fail("B4 card title must be weight 600");
}
for (const name of ["home", "daily", "weekly"]) {
  const text = html[name];
  if (!text) continue;
  if (!text.includes('class="brand-lockup"')) fail(`${name} is missing the Home lockup`);
  if (!text.includes('class="root-link" href="https://yurkingw.github.io/"')) {
    fail(`${name} Home does not point at the site root`);
  }
  if (!text.includes(">Home</a>")) fail(`${name} is missing the Home label`);
  if (!text.includes('class="brand" href="/briefings/"')) fail(`${name} Briefings mark is missing`);
}
if (!fs.existsSync(path.join(root, "_site/fonts/inter-latin-wght-normal.woff2"))) {
  fail("missing self-hosted Inter latin font");
}

const synthetic = syntheticTitleStats();
if (synthetic.cjkCount < 60 || synthetic.latinRun < 120 || !synthetic.hasPunctuation || synthetic.hasPlaceholder) {
  fail(`synthetic long title is incomplete: ${JSON.stringify(synthetic)}`);
}
if (displayTitle({ title: SYNTHETIC_LONG_TITLE }) !== SYNTHETIC_LONG_TITLE) {
  fail("displayTitle truncated the synthetic long title");
}
if (displayWave("晨间") !== "Morning" || displayWave("午间") !== "Afternoon" || displayWave("午间+晨报补栏") !== "Afternoon + Morning supplement") {
  fail("displayWave did not map the known UI wave labels");
}
if (displayWave("§11改帽检阅重出·晨午同页") !== "Revised Morning/Afternoon edition") {
  fail("displayWave did not map the revised Morning/Afternoon edition label");
}
if (displayWave("未知波次甲") !== "Recorded wave" || /[\u3400-\u9fff]/.test(displayWave("未知波次甲"))) {
  fail("an unknown CJK wave leaked into the display label");
}
function collectWaves(value, out = []) {
  if (Array.isArray(value)) {
    for (const item of value) collectWaves(item, out);
    return out;
  }
  if (value && typeof value === "object") {
    if (typeof value.wave === "string") out.push(value.wave);
    for (const inner of Object.values(value)) collectWaves(inner, out);
  }
  return out;
}
const storedWaves = [];
for (const file of walk(path.join(root, "content"))) {
  if (!file.endsWith(".json")) continue;
  collectWaves(JSON.parse(fs.readFileSync(file, "utf8")), storedWaves);
}
const unknownWaves = unmappedCjkWaves(storedWaves);
if (unknownWaves.length) fail(`unmapped CJK wave metadata: ${unknownWaves.join(" | ")}`);
for (const file of walk(path.join(root, "_site"))) {
  if (!file.endsWith(".html")) continue;
  const text = fs.readFileSync(file, "utf8");
  if (text.includes("${chinese}") || text.includes("${latin}") || text.includes(SYNTHETIC_LONG_TITLE)) {
    fail(`${path.relative(root, file)} contains a stress placeholder or the synthetic title`);
  }
}
function uiWaveSlots(pageHtml) {
  const slots = [];
  for (const match of pageHtml.matchAll(/<span class="entry-meta">([\s\S]*?)<\/span>/g)) slots.push(match[1]);
  for (const match of pageHtml.matchAll(/<p class="updated">([\s\S]*?)<\/p>/g)) slots.push(match[1]);
  for (const match of pageHtml.matchAll(/<td\b[^>]*data-label="Wave"[^>]*>([\s\S]*?)<\/td>/g)) slots.push(match[1]);
  for (const match of pageHtml.matchAll(/<dt>Updated<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/g)) slots.push(match[1]);
  return slots.map((slot) => slot.replace(/<[^>]+>/g, " "));
}
for (const [name, pageHtml] of Object.entries(html)) {
  if (!pageHtml) continue;
  for (const slot of uiWaveSlots(pageHtml)) {
    if (/[\u3400-\u9fff]/.test(slot)) fail(`${name} generated wave/meta still has Chinese: ${slot.trim()}`);
  }
}
try {
  const stressDir = path.join(root, ".cache", "stress-pages");
  const stress = renderStressPages(stressDir, root);
  for (const file of Object.values(stress.pages)) {
    const text = fs.readFileSync(file, "utf8");
    const visible = [...text.matchAll(/<span class="[^"]*\b(?:detail-title|brf-row-title)\b[^"]*"[^>]*>([\s\S]*?)<\/span>/g)].map((match) =>
      match[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"),
    );
    if (visible.length < 5) fail(`${file} did not render news, polfin, paper, and GitHub detail titles`);
    for (const title of visible) {
      const got = syntheticTitleStats(title);
      if (got.cjkCount < 60 || got.latinRun < 120 || got.hasPlaceholder) {
        fail(`${file} stress title was not expanded: ${JSON.stringify(got)}`);
      }
    }
  }
} catch (error) {
  fail(`stress template render failed: ${error.message}`);
}
for (const file of walk(path.join(root, "content"))) {
  if (fs.readFileSync(file, "utf8").includes(SYNTHETIC_LONG_TITLE.slice(0, 40))) {
    fail(`synthetic fixture leaked into ${path.relative(root, file)}`);
  }
}
if (!/\.detail-title\s*\{[^}]*white-space:\s*normal/.test(cssSource)) fail("detail titles are not allowed to wrap");
if (!/\.detail-title\s*\{[^}]*overflow-wrap:\s*anywhere/.test(cssSource)) fail("detail titles are missing overflow-wrap: anywhere");
if (/\.detail-title\s*\{[^}]*text-overflow:\s*ellipsis/.test(cssSource)) fail("detail titles still use ellipsis");
if (/\.detail-title\s*\{[^}]*line-clamp/.test(cssSource) || /-webkit-line-clamp/.test(cssSource)) {
  fail("a line clamp is still in site.css");
}

function assertFullTitles(name, pageHtml, briefing) {
  const pool = [...(briefing?.news || []), ...(briefing?.polfin || [])];
  const byId = new Map(pool.map((item) => [String(item.id), item]));
  const cards = pageHtml.match(/<article class="detail-card"[\s\S]*?<\/article>/g) || [];
  if (!cards.length) fail(`${name} has no detail cards`);
  for (const card of cards) {
    const id = (card.match(/id="note-([^"]+)"/) || [])[1];
    const item = byId.get(String(id));
    if (!item) {
      fail(`${name} detail ${id} has no source item`);
      continue;
    }
    const span = card.match(/<span class="detail-title"[^>]*>([\s\S]*?)<\/span>/);
    const visible = span ? decodeEntities(span[1].replace(/\s+/g, " ").trim()) : "";
    const expected = displayTitle(item).replace(/\s+/g, " ").trim();
    const source = String(item.title || "").replace(/\s+/g, " ").trim();
    if (visible !== expected) fail(`${name} ${id} visible title differs from displayTitle`);
    if (source !== expected && !/^#\s*\d+\s*[·•]/.test(source)) {
      fail(`${name} ${id} displayTitle dropped characters from a title with no baked prefix`);
    }
    if (/class="[^"]*\bcell-short\b/.test(card)) fail(`${name} ${id} detail card still uses cell-short`);
    const heading = (card.match(/<h3[^>]*>/) || [""])[0];
    if (/\stitle=/.test(heading)) fail(`${name} ${id} detail heading uses a title tooltip`);
  }
}

function assertEnglishChrome(name, pageHtml) {
  const cjk = /[\u3400-\u9fff]/;
  const bits = [
    ...[...pageHtml.matchAll(/<button\b[^>]*>([^<]*)<\/button>/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/<th\b[^>]*>([^<]*)<\/th>/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/<dt>([^<]*)<\/dt>/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/<h1\b[^>]*>([^<]*)<\/h1>/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/<h2\b[^>]*>([^<]*)<\/h2>/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/<p class="empty">([^<]*)<\/p>/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/<p class="brf-callout-lead">([^<]*)<\/p>/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/\b(?:aria-label|data-label)="([^"]*)"/g)].map((match) => decodeEntities(match[1].trim())),
    ...[...pageHtml.matchAll(/<button\b[^>]*\btitle="([^"]*)"/g)].map((match) => decodeEntities(match[1].trim())),
  ];
  for (const bit of bits) {
    if (bit && cjk.test(bit)) fail(`${name} UI chrome still has Chinese: ${bit}`);
  }
  const tops = pageHtml.match(/<button type="button" class="back-to-top"[^>]*>[\s\S]*?<\/button>/g) || [];
  if (tops.length !== 1) fail(`${name} Top count ${tops.length}`);
  if (!/>Top<\/button>/.test(tops[0] || "")) fail(`${name} visible Top label drifted`);
}

if (html.daily) assertFullTitles("daily", html.daily, dailyJson);
if (html["daily-2026-11-06"]) {
  assertFullTitles("2026-11-06", html["daily-2026-11-06"], JSON.parse(read("content/daily/2026-11-06.json")));
}
if (html.weekly) assertFullTitles("weekly", html.weekly, weeklyJson);
const latestDailyPath = "_site/daily/2026-11-09/index.html";
const latestDailyHtml = fs.existsSync(path.join(root, latestDailyPath)) ? read(latestDailyPath) : "";
if (latestDailyHtml) {
  assertFullTitles("2026-11-09", latestDailyHtml, JSON.parse(read("content/daily/2026-11-09.json")));
  assertEnglishChrome("2026-11-09", latestDailyHtml);
  assertNoToc("2026-11-09", latestDailyHtml);
  for (const slot of uiWaveSlots(latestDailyHtml)) {
    if (/[\u3400-\u9fff]/.test(slot)) fail(`2026-11-09 generated wave/meta still has Chinese: ${slot.trim()}`);
  }
}
for (const [name, pageHtml] of Object.entries(html)) {
  if (pageHtml) assertEnglishChrome(name, pageHtml);
}
if (!indexSource.includes(">Show more<")) fail("archive control must say Show more");
if (!read("src/js/fold.js").includes("Show more (")) fail("archive control must include the remaining count");

const titleAudit = auditDetailTitles(root);
if (titleAudit.failures.length) {
  fail(`EN-R2 detail-title audit failed (${titleAudit.failures.length}): ${titleAudit.failures.slice(0, 8).map((entry) => `${entry.route} ${entry.variant} ${entry.itemId}: ${entry.note}`).join(" | ")}`);
}
if (!titleAudit.counts["无样本"]) fail("EN-R2 audit did not record an empty panel as 无样本");
if (!titleAudit.counts["N/A"]) fail("EN-R2 audit did not record a table-only variant as N/A");

function assertNoEmptyDetailRows(name, pageHtml) {
  const articles = pageHtml.match(/<article class="(?:gh-detail|paper-card|detail-card)"[\s\S]*?<\/article>/g) || [];
  for (const article of articles) {
    const rows = article.match(/<div class="brf-properties-row">[\s\S]*?<\/div>/g) || [];
    for (const row of rows) {
      const dd = row.match(/<dd\b[^>]*>([\s\S]*?)<\/dd>/);
      const text = dd ? dd[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "";
      if (!text || text === "—") {
        const dt = (row.match(/<dt>([^<]*)<\/dt>/) || [])[1] || "?";
        fail(`${name} detail row ${dt} is empty`);
      }
    }
  }
}
for (const file of walk(path.join(root, "_site"))) {
  if (!file.endsWith(".html")) continue;
  assertNoEmptyDetailRows(path.relative(root, file), fs.readFileSync(file, "utf8"));
}
const wsmCard = (read("_site/daily/2026-12-03/index.html").match(/<article class="gh-detail" id="gh-newcomer-1"[\s\S]*?<\/article>/) || [])[0] || "";
if (!wsmCard.includes("735") || !wsmCard.includes(">Metrics<")) fail("WSM detail dropped Stars 735");
if (!wsmCard.includes(">Links<") || !wsmCard.includes("https://github.com/mxhm11cr/WSM")) fail("WSM detail dropped its link");
if (wsmCard.includes(">+N/window<") || wsmCard.includes(">Launched<")) fail("WSM detail still shows an empty window or launch row");
const focusCard = (read("_site/weekly/2026-W48/index.html").match(/<article class="gh-detail" id="gh-newcomer-2"[\s\S]*?<\/article>/) || [])[0] || "";
if (!focusCard.includes(">Launched<") || !focusCard.includes(">11-27<")) fail("focus-clock detail dropped Launched 11-27");
if (!focusCard.includes(">Stars<") || !focusCard.includes(">373<")) fail("focus-clock detail dropped Stars 373");
if (focusCard.includes(">+N/window<")) fail("focus-clock detail still shows an empty +N/window row");

function assertRetiredSurfaces(name, text) {
  if (!text.includes('id="panel-news"')) return;
  const weeklyPage = text.includes('id="panel-decisions"');
  for (const id of ["tab-appendix", "tab-appendix-end", "panel-appendix"]) {
    if (text.includes(`id="${id}"`)) fail(`${name} still renders #${id}`);
  }
  if (weeklyPage) {
    for (const id of ["tab-gh-summary", "gh-summary"]) {
      if (text.includes(`id="${id}"`)) fail(`${name} still renders #${id}`);
    }
  }
  if (text.includes(">Appendix<")) fail(`${name} still shows an Appendix tab`);
  if (weeklyPage && text.includes('id="tab-gh-summary"')) fail(`${name} still shows a Summary tab`);
  if (weeklyPage && text.includes('class="gh-summary-list"')) fail(`${name} still shows the GitHub summary list`);
  if (text.includes('class="brf-callout-lead">Basis<')) fail(`${name} still shows the GitHub Basis callout`);
  if (text.includes("<h2>Day total</h2>")) fail(`${name} still shows the day-total panel`);
  if (weeklyPage && (text.includes("Archive: missing") || text.includes("Missing sources:"))) {
    fail(`${name} still renders GitHub Summary copy`);
  }
  const bars = [...text.matchAll(/<div class="page-tabs[\s\S]*?<\/div>/g)].map((match) => match[0]);
  if (bars.length) {
    const tabs = tabLabels(bars[0]);
    const expected = weeklyPage
      ? "News|Politics & Finance|Concepts|Papers|GitHub|Financial Decisions"
      : "News|Politics & Finance|Papers|GitHub";
    if (tabs.map(tabName).join("|") !== expected) fail(`${name} tabs ${tabs.join("|")}`);
    const conceptIds = ["tab-concepts", "tab-concepts-end", "panel-concepts"];
    if (weeklyPage) {
      for (const id of conceptIds) {
        if (!text.includes(`id="${id}"`)) fail(`${name} missing #${id}`);
      }
      if (text.includes(">Hot Words<") || text.includes(">Hot words<")) fail(`${name} labels Concepts as Hot Words`);
    } else if (text.includes('id="panel-news"')) {
      for (const id of conceptIds) {
        if (text.includes(`id="${id}"`)) fail(`${name} renders #${id}`);
      }
    }
    if (!/aria-controls="panel-news"[^>]*aria-selected="true"/.test(bars[0])) {
      fail(`${name} default tab is not News`);
    }
  }
  if (text.includes('id="tab-gh-rising"')) {
    const githubPanel = sliceBetween(
      text,
      'id="panel-github"',
      text.includes('id="panel-decisions"') ? 'id="panel-decisions"' : 'class="page-tabs page-tabs-bottom',
    );
    const githubBar = firstBlock(githubPanel, 'class="sub-tabs', "</div>");
    const githubTabs = tabLabels(githubBar);
    const expectedGithub = text.includes('id="panel-decisions"') ? "Trending|Newcomers" : "Trending|Newcomers|Summary";
    if (githubTabs.map(tabName).join("|") !== expectedGithub) fail(`${name} GitHub sub-tabs ${githubTabs.join("|")}`);
    if (!/aria-controls="gh-rising"[^>]*aria-selected="true"/.test(githubBar)) {
      fail(`${name} GitHub default is not Trending`);
    }
  }
  if (!text.includes('id="panel-decisions"')) return;
  const cards = text.match(/<article class="decision"[\s\S]*?<\/article>/g) || [];
  const keys = ["Facts", "Judgment", "Why it matters", "Architecture impact", "Control domains"];
  cards.forEach((card, index) => {
    const labels = [...card.matchAll(/<dt>([^<]+)<\/dt>/g)].map((match) => decodeEntities(match[1]));
    if (labels.join("|") !== keys.join("|")) fail(`${name} decision ${index + 1} keys ${labels.join("|")}`);
    if (labels.includes("Cost tradeoff")) fail(`${name} decision ${index + 1} still shows an empty Cost tradeoff`);
  });
}
for (const file of walk(path.join(root, "_site"))) {
  if (!file.endsWith(".html")) continue;
  assertRetiredSurfaces(path.relative(root, file), fs.readFileSync(file, "utf8"));
}

function metricsLineText(pageHtml) {
  return decodeEntities((pageHtml.match(/<p class="metrics-line">([^<]*)<\/p>/) || [])[1] || "");
}

function assertConceptWeeks() {
  const w48 = read("_site/weekly/2026-W48/index.html");
  const w49 = read("_site/weekly/2026-W49/index.html");
  const w49json = JSON.parse(read("content/weekly/2026-W49.json") || "{}");
  if (w49json.updated_at !== "2026-12-07T07:30:00+08:00") fail("W49 updated_at drifted");
  if (!Array.isArray(w49json.hotwords) || w49json.hotwords.length !== 4) fail("W49 hotwords length drifted");
  if (w49json.metrics?.hotwords !== 4) fail("W49 metrics.hotwords drifted");
  if (!w49json.news?.some((item) => item.id === "n-20261206-01")) fail("W49 news is missing n-20261206-01");
  if (!w48 || !w49) return;

  const w48panel = sliceBetween(w48, 'id="panel-concepts"', 'id="panel-papers"');
  if (!w48panel.includes("No qualifying concept terms this week.")) fail("W48 concepts empty state missing");
  if (w48panel.includes('class="concept"')) fail("W48 concepts panel is padded with a term");
  if (w48panel.includes("<h2") || w48panel.includes('class="brf-callout"')) fail("W48 concepts panel has a heading or callout");
  if (!/Concepts<\/dt>\s*<dd[^>]*>0<\/dd>/.test(w48)) fail("W48 Concepts count is not 0");
  const w48line = metricsLineText(w48);
  if (!w48line.includes("Concepts 0") || w48line.indexOf("Concepts 0") < w48line.indexOf("Politics & Finance")) {
    fail(`W48 metrics line: ${w48line}`);
  }

  const w49panel = sliceBetween(w49, 'id="panel-concepts"', 'id="panel-papers"');
  const cards = w49panel.match(/<article class="concept"[\s\S]*?<\/article>/g) || [];
  if (cards.length !== 4) fail(`W49 concept count ${cards.length}`);
  const fields = ["Meaning", "Origin", "Represents", "Why now", "Links"];
  w49json.hotwords.forEach((item, index) => {
    const card = cards[index] || "";
    const title = decodeEntities((card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1] || "").replace(/\s+/g, " ").trim();
    if (title !== item.term) fail(`W49 concept ${index + 1} title is ${title}`);
    const rowLabels = [...card.matchAll(/<dt>([^<]+)<\/dt>/g)].map((match) => decodeEntities(match[1]));
    if (rowLabels.join("|") !== fields.join("|")) fail(`W49 concept ${index + 1} fields ${rowLabels.join("|")}`);
    const whyRow = card.slice(card.indexOf(">Why now<"));
    const whyValue = (whyRow.match(/<dd[^>]*>([\s\S]*?)<\/dd>/) || [])[1] || "";
    if (/<span\b/.test(whyValue)) fail(`W49 concept ${index + 1} chips Why now`);
    if (!decodeEntities(whyValue).includes(String(item.why_hot).slice(0, 24))) {
      fail(`W49 concept ${index + 1} dropped why_hot`);
    }
  });
  if (w49panel.includes(">Why it matters<") || w49panel.includes(">Aliases<") || w49panel.includes(">Evidence<")) {
    fail("W49 concepts rendered a hidden or renamed field");
  }
  if (w49panel.includes("hotwords_meta") || w49panel.includes("现在收获、稍后解密") || w49panel.includes("49845") || w49panel.includes("login-walled")) {
    fail("W49 concepts rendered aliases, evidence, or hotwords_meta");
  }
  const conceptAnchors = [...w49panel.matchAll(/<a\b[^>]*>([^<]*)<\/a>/g)].map((match) => decodeEntities(match[1].trim()));
  const fullLinkLabels = [
    "NIST 12-03 声明",
    "OpenAI×Anthropic 联合声明",
    "PANews 转述 CIRG",
    "Cloudflare 中文博客",
    "NIST FIPS 203",
  ];
  const clippedLinkLabels = [
    "NIST 12-03 声",
    "OpenAI×Anthr",
    "PANews 转述 CI",
    "Cloudflare 中",
    "NIST FIPS 20",
  ];
  for (const label of fullLinkLabels) {
    if (!conceptAnchors.includes(label)) fail(`W49 concepts link is missing the full label: ${label}`);
  }
  for (const label of clippedLinkLabels) {
    if (conceptAnchors.includes(label)) fail(`W49 concepts link still uses the 12-character fragment: ${label}`);
  }
  const clippedCell = linkViews([{ label: "OpenAI×Anthropic 联合声明", url: "https://openai.com/index/joint-statement-recent-advances-cryptography/" }]);
  if (clippedCell[0]?.label !== "OpenAI×Anthr" || [...clippedCell[0].label].length !== 12) {
    fail(`cellLinks clip is no longer 12 characters: ${clippedCell[0]?.label}`);
  }
  const openList = linkViews([{ label: "OpenAI×Anthropic 联合声明", url: "https://openai.com/index/joint-statement-recent-advances-cryptography/" }], false);
  if (openList[0]?.label !== "OpenAI×Anthropic 联合声明") {
    fail(`property link list still clips: ${openList[0]?.label}`);
  }
  const macros = read("src/_includes/macros.njk");
  const linkListMacro = macros.slice(macros.indexOf("{% macro linkList"), macros.indexOf("{% endmacro %}", macros.indexOf("{% macro linkList")));
  const cellMacro = macros.slice(macros.indexOf("{% macro cellLinks"), macros.indexOf("{% endmacro %}", macros.indexOf("{% macro cellLinks")));
  if (!linkListMacro.includes("linkViews(false)")) fail("linkList does not request the full label");
  if (!cellMacro.includes("| linkViews %}") || cellMacro.includes("linkViews(false)")) {
    fail("cellLinks must keep the 12-character clip");
  }
  const w51 = read("_site/weekly/2026-W51/index.html");
  const w51json = JSON.parse(read("content/weekly/2026-W51.json") || "{}");
  const weeklyRest = sliceBetween(w51, 'id="weekly-news-rest"', 'id="sources"');
  const cellTexts = [...weeklyRest.matchAll(/<a class="cell-link"[^>]*>([^<]*)<\/a>/g)].map((match) => decodeEntities(match[1].trim()));
  const longRemainder = [];
  for (const item of w51json.news || []) {
    for (const link of item.links || []) {
      if (link && typeof link === "object" && [...String(link.label || "")].length > 12) longRemainder.push(link);
    }
  }
  const provedCellClip = longRemainder.some((link) => {
    const view = linkViews([link])[0];
    return view && [...view.label].length === 12 && cellTexts.includes(view.label) && !cellTexts.includes(String(link.label).trim());
  });
  if (!provedCellClip) fail("rendered cellLinks no longer clips a label at 12 characters");
  if (html["daily-2026-11-06"] && html["daily-2026-11-06"].includes('id="remainder"')) {
    fail("daily 2026-11-06 still renders the remainder table");
  }
  if (w49panel.includes("<h2") || w49panel.includes('class="brf-callout"') || w49panel.includes('class="hot-jump"') || w49panel.includes('class="detail-card"')) {
    fail("W49 concepts panel has a heading, callout, or news card");
  }
  if (!w49.includes('id="note-n-20261206-01"')) fail("W49 page dropped the Friday follow-up");
  if (!w49.includes("Six columns · no TOC")) fail("W49 shell is not Six columns · no TOC");
  if (w49.includes("Five columns · no TOC")) fail("W49 still says Five columns");
  const shown = propertyPairs(w49);
  const conceptAt = shown.labels.indexOf("Concepts");
  const financeAt = shown.labels.indexOf("Politics & Finance");
  const productsAt = shown.labels.indexOf("AI products & tech");
  if (conceptAt < 0 || financeAt < 0 || productsAt < 0 || !(financeAt < conceptAt && conceptAt < productsAt)) {
    fail(`W49 metrics order ${shown.labels.join("|")}`);
  }
  if (String(shown.values[conceptAt]) !== "4") fail(`W49 Concepts metric is ${shown.values[conceptAt]}`);
  const leadIds = weeklyNewsLead(w49json.news, 10).map((item) => item.id);
  if (leadIds.length !== 11 || !leadIds.includes("n-20261206-01") || !leadIds.includes("n-20261128-02")) {
    fail(`W49 featured news ${leadIds.join(",")}`);
  }
  for (const id of ["n-20261206-01", "n-20261128-02"]) {
    if (!w49.includes(`<article class="detail-card" id="note-${id}"`)) fail(`W49 ${id} is not a detail card`);
    if (w49.includes(`id="feature-${id}"`)) fail(`W49 ${id} was pushed into Other points`);
  }
  const securityAt = shown.labels.indexOf("AI security");
  const otherAt = shown.labels.indexOf("Other security");
  const weekAt = shown.labels.indexOf("This week");
  if (String(shown.values[productsAt]) !== "2" || String(shown.values[securityAt]) !== "8" || String(shown.values[otherAt]) !== "0") {
    fail(`W49 domain counts ${shown.values[productsAt]}/${shown.values[securityAt]}/${shown.values[otherAt]}`);
  }
  const domainSum = [productsAt, securityAt, otherAt].reduce((sum, index) => sum + Number(shown.values[index] || 0), 0);
  const featuredCount = Number(String(shown.values[weekAt] || "").replace(/\s*\(sample\)\s*$/i, ""));
  if (domainSum !== featuredCount) fail(`W49 domain counts ${domainSum} do not add up to This week ${shown.values[weekAt]}`);
  const w49line = metricsLineText(w49);
  if (!w49line.includes("Concepts 4") || w49line.indexOf("Concepts 4") < w49line.indexOf("Politics & Finance")) {
    fail(`W49 metrics line: ${w49line}`);
  }
}
assertConceptWeeks();

if (failures.length) {
  console.error(failures.map((item) => `- ${item}`).join("\n"));
  process.exit(1);
}

console.log("public check ok");
console.log(Object.values(pages).join("\n"));
