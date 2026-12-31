---
name: verify
description: 在 yurkingw/briefings 仓库内执行只读端到端自检：安装依赖、发布/Pages 单测、Eleventy 构建、公开产物、三件套结构与密钥形态扫描。在声称构建通过、准备开 PR、或改了模板/样式/schema/发布脚本/三件套文档之后使用。
---

# verify — briefings 仓内自检

在仓库根目录执行。Node 需满足 `package.json` 的 `>=18`；CI 使用 Node 22。不要把本技能的通过说成「Pages 已部署」或「e2e 清单已执行」。

相关文档：[docs/PRODUCT.md](../../../docs/PRODUCT.md)、[docs/DESIGN.md](../../../docs/DESIGN.md)、[docs/THREAT-MODEL.md](../../../docs/THREAT-MODEL.md)。

## 只读与零副作用

本技能只做仓内只读校验：

- 不连外网发消息，不 `workflow_dispatch`，不调用 GitHub Pages 部署，不跑生产上传。
- 不改线上或运行中服务，不跑 `npm run serve`。
- 不设置、不导出、不读取、不打印 `BRIEFINGS_PUBLISH_TOKEN` 或其它密钥值。
- `npm ci` 只写入已被 `.gitignore` 忽略的 `node_modules/`；`npm test` / `npm run build` 只写入已被忽略的 `_site/`。跑完后用 `git status --short` 确认没有未跟踪脏文件。
- 缺 ready 的上传守门命令只指向 `/tmp` 下不存在的路径，不写仓库工作区。

## 何时跑

- 改了 `src/`、`lib/`、`scripts/`、`content/`、`eleventy.config.js`、workflow 或依赖之后
- 开 PR 之前
- 只改 `docs/` 或本技能时：跑完全部下列 bash 块，确认没有顺带改业务文件

## 命令与通过标准

按顺序执行。任一步失败即停，先修再重跑。记录每条命令、退出码、关键输出。每个 bash 块都以 `set -euo pipefail` 开头。

### 1. 依赖

```bash
set -euo pipefail
npm ci
```

- 通过：退出码 `0`，生成 `node_modules/`。
- `npm audit` 若报告漏洞：记下来，**不要**把 audit 清零当作本技能失败条件（见威胁模型「可接受的风险」）。
- `node_modules/` 已被 `.gitignore` 忽略，不应出现在 `git status --short`。

### 2. 全量测试 + 构建 + 公开检查

```bash
set -euo pipefail
npm test
```

这会依次执行：

1. `npm run test:publish` → `node --test test/publish/*.test.mjs`
2. `npm run build` → `eleventy && node scripts/check-public.mjs`

- 通过：退出码 `0`。
- `test:publish` 汇总须为失败数 `0`（`fail 0`）。
- 构建末尾必须出现 `public check ok`，并列出抽样页路径，至少包括：
  - `_site/index.html`
  - `_site/daily/2026-11-05/index.html`
  - `_site/daily/2026-11-06/index.html`
  - `_site/weekly/2026-W45/index.html`

`npm test` 已覆盖功能回归（发布判定、token 门、inbox、Pages 诊断脱敏、日报条目形状、威胁情报分类）以及 `check-public.mjs` 的视觉 token、英文壳层、详卡标题、首页 Now/归档、禁文扫描。不要在未跑 `npm test` 的情况下只跑 `eleventy` 就声称通过。`_site/` 已被 `.gitignore` 忽略。

### 3. 公开产物抽检（构建之后）

```bash
set -euo pipefail
latest_daily="$(basename "$(ls content/daily/*.json | sort | tail -n 1)" .json)"
test -f _site/index.html
test -f _site/css/site.css
test -f "_site/daily/${latest_daily}/index.html"
test -f _site/daily/2026-12-24/index.html
test -f _site/weekly/2026-W51/index.html
test -f _site/fonts/inter-latin-wght-normal.woff2
printf 'latest_daily=%s\n' "$latest_daily"
```

- 通过：退出码 `0`。
- `latest_daily` 取 `content/daily/` 下排序后最后一份 `YYYY-MM-DD`。`2026-12-24` 仍是 `scripts/check-public.mjs` 的固定抽样页，必须继续存在。周报检查现存的 `2026-W51`。

再确认首页关键句还在：

```bash
set -euo pipefail
grep -F "Public mirror. The briefing in chat (Canvas) remains authoritative." _site/index.html
grep -F "Archived · Ended at 2026-W51" _site/index.html
grep -F "Daily intelligence, mirrored for the public web." _site/index.html
```

- 通过：三条 `grep` 退出码都是 `0`。

### 4. 单独复跑公开检查

`npm test` 已包含本步。开 PR 前仍单独复跑一次，确认 `_site/` 仍满足公开契约：

```bash
set -euo pipefail
node scripts/check-public.mjs
```

- 通过：退出码 `0`，stdout 含 `public check ok`。
- 失败：退出码非 0，stderr 列出失败断言。按失败行修代码或内容，禁止删断言来放行。只改文档时若本步失败，先核对是否误改了业务文件。

### 5. 发布脚本无 ready 拒发守门

上传 CLI 在 ready 文件不存在时应失败关闭（不发 HTTP）。用一份**不存在的** ready 路径即可看到参数/ready 门，不要为了测试去读取或打印真实环境变量：

```bash
set -euo pipefail
set +e
upload_out="$(node scripts/briefings-upload.mjs --ready /tmp/briefings-verify-missing-ready.json --receipt-dir /tmp/briefings-verify-receipts 2>&1)"
upload_code=$?
set -e
printf '%s\n' "$upload_out"
printf 'exit:%s\n' "$upload_code"
test "$upload_code" -ne 0
printf '%s\n' "$upload_out" | grep -Eiq 'ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}' && exit 1
printf '%s\n' "$upload_out" | grep -E 'BRIEFINGS_PUBLISH_TOKEN[[:space:]]*=' && exit 1
exit 0
```

- 通过：进程非 0 退出（缺 ready 时为 ready/参数失败，而不是成功上传）。stdout/stderr 机器行不得包含令牌值或 PAT 形态。
- 不要在本技能里设置或导出真实 `BRIEFINGS_PUBLISH_TOKEN`。无令牌且 ready 合法时的退出 50 由 `test/publish/token-gate.test.mjs` 覆盖。

### 6. 三件套结构与引用路径一致性

只读核验三份产品文档与本技能存在，含 Poteto 方案 B 章节标记，且文档引用的仓内关键路径真实存在：

```bash
set -euo pipefail
test -f docs/PRODUCT.md
test -f docs/DESIGN.md
test -f docs/THREAT-MODEL.md
test -f .claude/skills/verify/SKILL.md
grep -F '/project-goals' docs/PRODUCT.md >/dev/null
grep -F '/empirical-research' docs/PRODUCT.md >/dev/null
grep -F '/design-principles' docs/DESIGN.md >/dev/null
grep -F '系统边界与资产' docs/THREAT-MODEL.md >/dev/null
grep -F '必须守住的红线' docs/THREAT-MODEL.md >/dev/null
grep -F '明确可接受的风险' docs/THREAT-MODEL.md >/dev/null
grep -F '密钥、外发白名单与安全自检' docs/THREAT-MODEL.md >/dev/null
required_paths='
package.json
scripts/check-public.mjs
scripts/briefings-upload.mjs
scripts/ingest-daily.mjs
lib/load-briefings.js
lib/strip-public.js
lib/stage.js
lib/site.js
lib/threat-intel.js
lib/publish/token.js
lib/ui-labels.js
src/css/site.css
src/index.njk
src/_includes/macros.njk
src/_includes/base.njk
src/js/fold.js
eleventy.config.js
.github/workflows/ci.yml
.github/workflows/pages.yml
test/publish/token-gate.test.mjs
test/publish/inbox.test.mjs
test/publish/pages-diagnostic.test.mjs
test/publish/daily-item-shape.test.mjs
test/publish/threat-intel.test.mjs
docs/briefings-publish.md
docs/briefings-publish-e2e.md
docs/pages-deploy-contract.md
'
while IFS= read -r rel; do
  [ -z "$rel" ] && continue
  test -e "$rel"
done <<< "$required_paths"
missing=0
while IFS= read -r rel; do
  [ -z "$rel" ] && continue
  case "$rel" in
    *YYYY*|*Www*|*'*'*|*'{'*|*'}'*) continue ;;
  esac
  if [ ! -e "$rel" ]; then
    printf 'missing cited path: %s\n' "$rel"
    missing=1
  fi
done < <(grep -ohE '(docs|scripts|lib|test|src|\.github|\.claude)/[A-Za-z0-9._/-]+\.[A-Za-z0-9]+' docs/PRODUCT.md docs/DESIGN.md docs/THREAT-MODEL.md | sort -u)
test "$missing" -eq 0
printf 'docs structure and cited paths ok\n'
```

- 通过：退出码 `0`，stdout 含 `docs structure and cited paths ok`。
- 失败：缺文件、缺章节标记，或文档引用了仓内不存在的路径。占位路径（含 `YYYY` / `Www`）不要求磁盘上存在对应文件。

### 7. 安全红线：令牌与密钥形态

在仓库根目录扫描**已跟踪或本次新增的文本**，确认没有把密钥写进树：

```bash
set -euo pipefail
set +e
pat_out="$(git grep --untracked -n -I -E 'ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}' -- ':!package-lock.json')"
pat_code=$?
set -e
if [ "$pat_code" -eq 0 ]; then
  printf '%s\n' "$pat_out"
  printf 'PAT-like形态命中，按泄漏处理，不要把值贴进日志\n' >&2
  exit 1
fi
test "$pat_code" -eq 1
printf 'pat scan clean\n'
```

再查上传令牌是否被写成赋值（变量名本身允许出现）：

```bash
set -euo pipefail
set +e
assign_out="$(git grep --untracked -n -I -E 'BRIEFINGS_PUBLISH_TOKEN[[:space:]]*=' -- ':!package-lock.json')"
assign_code=$?
set -e
if [ "$assign_code" -eq 0 ]; then
  printf '%s\n' "$assign_out"
  printf '发现上传令牌赋值形态，按泄漏处理，不要把值贴进日志\n' >&2
  exit 1
fi
test "$assign_code" -eq 1
printf 'token assignment scan clean\n'
```

- 通过：两条扫描都没有匹配行。`git grep` 无匹配时自身退出码为 `1`，上面的块把它转换成块退出码 `0`。
- 失败：出现 GitHub PAT 形态，或把上传令牌变量写成赋值。立刻从文件中去掉，并按泄漏处理，不要把值贴进 PR 或日志。

文档和代码里**可以**出现变量名 `BRIEFINGS_PUBLISH_TOKEN`。测试夹具里的假字符串（例如 `test-only-not-a-credential`）不是生产令牌。`--untracked` 用来扫到尚未 `git add` 的新文件。

### 8. 工作区范围（文档或功能 PR 都要看）

```bash
set -euo pipefail
git status --short
git diff --stat
git diff --stat HEAD
git diff --stat main
```

- 通过：变更文件与本次任务声明的范围一致。未跟踪的新文件不会出现在未暂存的 `git diff --stat` 里，必须同时看 `git status --short`。若已 `git add -N` 或暂存，再用 `git diff --stat HEAD`。
- `node_modules/` 与 `_site/` 已被忽略，不应出现在上述输出中。
- 若任务声明「只改文档与本技能」，则 `git diff --stat main` 只应包含 `docs/` 与 `.claude/skills/verify/` 下的文件，不应出现 `src/`、`lib/`、`scripts/`、`test/`、`content/`、`.github/`、`package.json` 的改动。

## 明确不在本技能内

- 不跑 `npm run serve`，不做浏览器截图。视觉 token 已由 `check-public.mjs` 锁住；现网观感另走部署后抽检。
- 不调用 GitHub Pages 部署，不 `workflow_dispatch`。
- 不执行 [docs/briefings-publish-e2e.md](../../../docs/briefings-publish-e2e.md) 的生产上传步骤。
- 不把 `npm audit` 当失败条件。

## 声称完成之前

- 第 2 步 `npm test` 退出码 0，且看到 `public check ok`
- 第 3 步产物存在，首页三句仍在
- 第 5 步缺 ready 时非 0 退出
- 第 6 步三件套标记与引用路径通过
- 第 7 步无密钥形态
- 第 8 步工作区范围符合任务声明，且无未跟踪脏文件
- 用中文回报：每条命令、退出码、关键输出（测试计数、`public check ok`、失败断言原文）
