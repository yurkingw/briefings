import { HtmlBasePlugin } from "@11ty/eleventy";
import { excerpt } from "./lib/excerpt.js";
import {
  boardInsight,
  detailCards,
  displayTitle,
  finalJudgments,
  financeLead,
  githubMetrics,
  githubMetaLine,
  githubSummary,
  hasField,
  defaultWave,
  dailyGithubMetrics,
  dailyGithubSummary,
  dailyHotFromItems,
  dailyOwnerTags,
  dailyPaperFields,
  dailySummaryLead,
  dailyWaveCards,
  displayWave,
  githubTabCount,
  hasWaveSplit,
  hotFromItems,
  ghSeenValue,
  ghWindowValue,
  itemKicker,
  linkLabel,
  linkViews,
  newsGroups,
  paperFields,
  paperLinkList,
  takeFeatured,
  takeRest,
  weeklyNewsLead,
  weeklyNewsRest,
  ownerFace,
  ownerType,
  pagePropertyRows,
  papersWindow,
  propertyText,
  conceptTerms,
  rankLabel,
  remainderNews,
  saSteps,
  textList,
  selectHot,
  statusItems,
  statusParts,
  summaryView,
  tocGroups,
  waveItems,
  withNotes,
} from "./lib/pages-parity.js";
import { absoluteUrl, site } from "./lib/site.js";
import { metricsLine, textLang } from "./lib/ui-labels.js";
import { newsTopicCounts } from "./lib/threat-intel.js";

const METRIC_LABELS = {
  news: "News",
  finsec: "Finsec",
  papers: "Papers",
  gh_rising: "GitHub rising",
  gh_newcomers: "GitHub newcomers",
  home_related: "Home-related",
  news_featured: "Featured news",
  papers_featured: "Featured papers",
  gh_featured: "Featured GitHub",
  decisions: "Decisions",
};

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPassthroughCopy({
    "src/css": "css",
    "src/js": "js",
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2": "fonts/inter-latin-wght-normal.woff2",
    "node_modules/@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2": "fonts/inter-latin-ext-wght-normal.woff2",
    "node_modules/@fontsource-variable/cormorant-garamond/files": "fonts/cormorant-garamond",
    "node_modules/@fontsource-variable/plus-jakarta-sans/files": "fonts/plus-jakarta-sans",
    "node_modules/@fontsource-variable/noto-sans-sc/files": "fonts/noto-sans-sc",
  });
  eleventyConfig.addFilter("excerpt", (value, max = 150) => excerpt(value, max));
  eleventyConfig.addFilter("metricsLine", metricsLine);
  eleventyConfig.addFilter("absoluteUrl", (url) => absoluteUrl(url));
  eleventyConfig.addFilter("yesNo", (value) => (value ? "Yes" : "No"));
  eleventyConfig.addFilter("metricLabel", (key) => METRIC_LABELS[key] || key);
  eleventyConfig.addFilter("withNotes", (items) => withNotes(items));
  eleventyConfig.addFilter("tocGroups", (items, kind) => tocGroups(items, kind));
  eleventyConfig.addFilter("hotThisWave", (briefing) => selectHot(briefing));
  eleventyConfig.addFilter("detailCards", (items) => detailCards(items));
  eleventyConfig.addFilter("displayTitle", (item) => displayTitle(item));
  eleventyConfig.addFilter("remainderNews", (items) => remainderNews(items));
  eleventyConfig.addFilter("hotFromItems", (items) => hotFromItems(items));
  eleventyConfig.addFilter("waveItems", (items, bucket) => waveItems(items, bucket));
  eleventyConfig.addFilter("hasWaveSplit", (briefing) => hasWaveSplit(briefing));
  eleventyConfig.addFilter("defaultWave", (briefing) => defaultWave(briefing));
  eleventyConfig.addFilter("dailyWaveCards", (items) => dailyWaveCards(items));
  eleventyConfig.addFilter("dailyHotFromItems", (items) => dailyHotFromItems(items));
  eleventyConfig.addFilter("dailySummaryLead", (briefing) => dailySummaryLead(briefing));
  eleventyConfig.addFilter("dailyPaperFields", (paper) => dailyPaperFields(paper));
  eleventyConfig.addFilter("dailyGithubSummary", (github) => dailyGithubSummary(github));
  eleventyConfig.addFilter("dailyGithubMetrics", (item, kind) => dailyGithubMetrics(item, kind));
  eleventyConfig.addFilter("dailyOwnerTags", (item) => dailyOwnerTags(item));
  eleventyConfig.addFilter("githubTabCount", (github) => githubTabCount(github));
  eleventyConfig.addFilter("statusItems", (briefing) => statusItems(briefing));
  eleventyConfig.addFilter("hasField", (rows, key) => hasField(rows, key));
  eleventyConfig.addFilter("ownerType", (value) => ownerType(value));
  eleventyConfig.addFilter("linkLabel", (value) => linkLabel(value));
  eleventyConfig.addFilter("linkViews", (links, clip = true) => linkViews(links, clip));
  eleventyConfig.addFilter("itemKicker", (item) => itemKicker(item));
  eleventyConfig.addFilter("paperFields", (paper) => paperFields(paper));
  eleventyConfig.addFilter("paperLinkList", (paper) => paperLinkList(paper));
  eleventyConfig.addFilter("takeFeatured", (items, cap) => takeFeatured(items, cap));
  eleventyConfig.addFilter("takeRest", (items, cap) => takeRest(items, cap));
  eleventyConfig.addFilter("weeklyNewsLead", (items, cap) => weeklyNewsLead(items, cap));
  eleventyConfig.addFilter("weeklyNewsRest", (items, cap) => weeklyNewsRest(items, cap));
  eleventyConfig.addFilter("ghWindowValue", (item, kind) => ghWindowValue(item, kind));
  eleventyConfig.addFilter("ghSeenValue", (item) => ghSeenValue(item));
  eleventyConfig.addFilter("githubSummary", (meta) => githubSummary(meta));
  eleventyConfig.addFilter("pagePropertyRows", (briefing) => pagePropertyRows(briefing));
  eleventyConfig.addFilter("propertyText", (value) => propertyText(value));
  eleventyConfig.addFilter("conceptTerms", (briefing) => conceptTerms(briefing));
  eleventyConfig.addFilter("newsGroups", (items) => newsGroups(items));
  eleventyConfig.addFilter("newsTopicCounts", (items) => newsTopicCounts(items));
  eleventyConfig.addFilter("papersWindow", (briefing) => papersWindow(briefing));
  eleventyConfig.addFilter("boardInsight", (rows, meta, kind) => boardInsight(rows, meta, kind));
  eleventyConfig.addFilter("summaryView", (meta) => summaryView(meta));
  eleventyConfig.addFilter("saSteps", (decisions) => saSteps(decisions));
  eleventyConfig.addFilter("textList", (value) => textList(value));
  eleventyConfig.addFilter("finalJudgments", (decisions) => finalJudgments(decisions));
  eleventyConfig.addFilter("financeLead", (briefing) => financeLead(briefing));
  eleventyConfig.addFilter("rankLabel", (rank) => rankLabel(rank));
  eleventyConfig.addFilter("githubMetaLine", (item, kind) => githubMetaLine(item, kind));
  eleventyConfig.addFilter("statusParts", (item) => statusParts(item));
  eleventyConfig.addFilter("githubMetrics", (item, kind) => githubMetrics(item, kind));
  eleventyConfig.addFilter("ownerFace", (value) => ownerFace(value));
  eleventyConfig.addFilter("textLang", (value) => textLang(value));
  eleventyConfig.addFilter("displayWave", (value) => displayWave(value));

  return {
    pathPrefix: site.pathPrefix,
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
  };
}
