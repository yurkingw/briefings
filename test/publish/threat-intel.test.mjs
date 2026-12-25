import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadBriefings } from "../../lib/load-briefings.js";
import { waveItems } from "../../lib/pages-parity.js";
import {
  classifyThreatIntel,
  filterNewsByTopic,
  newsTopicCounts,
  threatKindTone,
} from "../../lib/threat-intel.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function classify(item) {
  return classifyThreatIntel(item);
}

test("explicit threat_intel true wins and keeps a valid threat_kind", () => {
  assert.deepEqual(
    classify({
      threat_intel: true,
      threat_kind: "CTI 研报",
      domain: "AI 产品与科技",
      title: "Ordinary product launch",
    }),
    [true, "CTI 研报"],
  );
});

test("explicit threat_intel false wins even when the title looks like a CVE", () => {
  assert.deepEqual(
    classify({
      threat_intel: false,
      threat_kind: "在野漏洞",
      domain: "其他网络安全",
      title: "CVE-2026-126983 exploited in the wild",
    }),
    [false, null],
  );
});

test("missing threat_intel with a valid threat_kind counts as threat intel", () => {
  assert.deepEqual(
    classify({
      threat_kind: "数据泄露",
      domain: "AI 产品与科技",
      title: "Quarterly product notes",
    }),
    [true, "数据泄露"],
  );
});

test("invalid or missing threat_kind falls back to 安全事件 when the item is threat intel", () => {
  assert.deepEqual(
    classify({
      threat_intel: true,
      threat_kind: "not-a-kind",
      domain: "其他安全",
      title: "Generic advisory",
    }),
    [true, "安全事件"],
  );
  assert.deepEqual(
    classify({
      domain: "其他网络安全",
      title: "Vendor publishes a routine advisory",
    }),
    [true, "安全事件"],
  );
});

test("legacy JSON fallback tags security domains and hard titles", () => {
  assert.deepEqual(
    classify({
      domain: "AI 安全",
      title: "研究人员在 Hugging Face 发现 40+ 恶意仓库",
    }),
    [true, "AI 安全"],
  );
  assert.deepEqual(
    classify({
      domain: "AI 产品与科技",
      title: "【Tier 1 威胁情报 · HIBP 确认】账户数据泄露获人工验真收录",
    }),
    [true, "数据泄露"],
  );
});

test("AI 产品与科技 security tool releases like gh secure must not false-positive", () => {
  assert.deepEqual(
    classify({
      domain: "AI 产品与科技",
      title: "GitHub Security Lab 推出 `gh secure` CLI 扩展：一条命令两分钟启用五大仓库安全防线",
      summary: "GitHub CLI 扩展 gh secure 可启用分支保护、密钥扫描与 CodeQL。",
      tags: ["GitHub", "CLI"],
    }),
    [false, null],
  );
});

test("kind precedence is 在野漏洞 then CTI 研报 then AI 安全 then 数据泄露 then 安全事件", () => {
  assert.equal(
    classify({
      domain: "其他网络安全",
      title: "Unit 42 发布威胁报告并披露 CVE-2026-1 数据泄露",
    })[1],
    "在野漏洞",
  );
  assert.equal(
    classify({
      domain: "其他网络安全",
      title: "Mandiant CTI 研报同时提到提示注入与数据泄露",
    })[1],
    "CTI 研报",
  );
  assert.equal(
    classify({
      domain: "其他网络安全",
      title: "提示注入导致账户数据泄露",
    })[1],
    "AI 安全",
  );
  assert.equal(
    classify({
      domain: "其他网络安全",
      title: "客户资料数据泄露",
    })[1],
    "数据泄露",
  );
});

test("threat kind tones stay on the three semantic buckets", () => {
  assert.equal(threatKindTone("在野漏洞"), "danger");
  assert.equal(threatKindTone("数据泄露"), "danger");
  assert.equal(threatKindTone("CTI 研报"), "cti");
  assert.equal(threatKindTone("AI 安全"), "warn");
  assert.equal(threatKindTone("安全事件"), "warn");
});

test("wave and topic filters interact on classified daily news", () => {
  const items = [
    { id: "a", wave: "晨间", domain: "AI 产品与科技", title: "Model release notes" },
    { id: "b", wave: "晨间", domain: "其他网络安全", title: "CVE-2026-9 remote code execution" },
    { id: "c", wave: "午间", domain: "其他安全", title: "Bank pauses transfers after a data breach attempt" },
    { id: "d", wave: "午间", domain: "AI 产品与科技", title: "Editor ships a new theme" },
  ].map((item) => {
    const [flag, kind] = classifyThreatIntel(item);
    return { ...item, threat_intel: flag, threat_kind: kind };
  });

  const morning = waveItems(items, "morning");
  const afternoon = waveItems(items, "afternoon");
  assert.deepEqual(newsTopicCounts(morning), { all: 2, tech: 1, threat: 1 });
  assert.deepEqual(newsTopicCounts(afternoon), { all: 2, tech: 1, threat: 1 });
  assert.deepEqual(
    filterNewsByTopic(morning, "threat").map((item) => item.id),
    ["b"],
  );
  assert.deepEqual(
    filterNewsByTopic(afternoon, "tech").map((item) => item.id),
    ["d"],
  );
  assert.equal(filterNewsByTopic(afternoon, "threat").length, 1);
  assert.equal(filterNewsByTopic(waveItems(items, "afternoon"), "all").length, 2);
});

test("empty waves keep the filter mismatch message hidden", () => {
  const source = fs.readFileSync(path.join(root, "src/js/news-filter.js"), "utf8");
  assert.match(
    source,
    /setHidden\(\s*empty\s*,\s*cards\.length === 0 \|\| visibleCards !== 0\s*\)/,
  );

  function hideNewsFilterEmpty(cardsLength, visibleCards) {
    return cardsLength === 0 || visibleCards !== 0;
  }

  assert.equal(hideNewsFilterEmpty(0, 0), true);
  assert.equal(hideNewsFilterEmpty(2, 0), false);
  assert.equal(hideNewsFilterEmpty(2, 2), true);

  const { daily } = loadBriefings(path.join(root, "content"));
  const emptyAfternoon = daily.find((item) => item.date === "2026-12-04");
  assert.ok(emptyAfternoon);
  assert.equal(waveItems(emptyAfternoon.news, "afternoon").length, 0);
});

test("loaded 2026-12-25 news keeps gh secure untagged and classifies afternoon breaches", () => {
  const { daily } = loadBriefings(path.join(root, "content"));
  const day = daily.find((item) => item.date === "2026-12-25");
  assert.ok(day);
  const ghSecure = day.news.find((item) => item.id === "n-20261225-03");
  assert.equal(ghSecure.threat_intel, false);
  const afternoon = waveItems(day.news, "afternoon");
  assert.equal(newsTopicCounts(afternoon).threat, afternoon.length);
  assert.equal(filterNewsByTopic(afternoon, "tech").length, 0);
  const morning = waveItems(day.news, "morning");
  const tones = new Set(
    filterNewsByTopic(morning, "threat").map((item) => threatKindTone(item.threat_kind)),
  );
  assert.ok(tones.has("danger"));
  assert.ok(tones.has("warn"));
});
