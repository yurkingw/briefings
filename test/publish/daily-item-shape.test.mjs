import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeBriefing } from "../../lib/publish/normalize.js";
import { loadBriefings } from "../../lib/load-briefings.js";
import { dailyObject, dailyRaw } from "./fixtures.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const contentDir = path.join(root, "content");

function rejectDaily(mutate) {
  const parsed = dailyObject();
  mutate(parsed);
  assert.throws(
    () => normalizeBriefing(Buffer.from(JSON.stringify(parsed))),
    (error) => error.exit === 10 && error.result === "invalid",
  );
}

test("daily news requires background, facts, why, and an http(s) link", () => {
  const ok = normalizeBriefing(dailyRaw());
  assert.equal(ok.object.news[0].background, "背景");
  assert.equal(ok.object.news[0].links[0].url, "https://example.com/news");

  rejectDaily((d) => {
    delete d.news[0].background;
  });
  rejectDaily((d) => {
    d.news[0].facts = "";
  });
  rejectDaily((d) => {
    d.news[0].why = null;
  });
  rejectDaily((d) => {
    d.news[0].links = [];
  });
  rejectDaily((d) => {
    d.news[0].links = [{ label: "无地址" }];
  });
  rejectDaily((d) => {
    d.news[0].links = ["ftp://example.com/x"];
  });
});

test("content/daily news items already satisfy the item-shape gate", () => {
  const { daily } = loadBriefings(contentDir);
  assert.ok(daily.length > 0);
  for (const briefing of daily) {
    for (const item of briefing.news) {
      assert.equal(typeof item.background, "string");
      assert.ok(item.background.trim());
      assert.equal(typeof item.facts, "string");
      assert.ok(item.facts.trim());
      assert.equal(typeof item.why, "string");
      assert.ok(item.why.trim());
      assert.ok(Array.isArray(item.links) && item.links.length > 0);
    }
  }
});
