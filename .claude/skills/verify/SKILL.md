---
name: verify
description: 在 yurkingw/briefings 仓库内执行端到端自检：安装依赖、发布/Pages 单测、Eleventy 构建、公开产物与安全红线（check-public、禁文、令牌形态）。在声称构建通过、准备开 PR、或改了模板/样式/schema/发布脚本之后使用。
---

# verify — briefings 仓内自检

在仓库根目录执行。Node 需满足 `package.json` 的 `>=18`；CI 使用 Node 22。不要把本技能的通过说成「Pages 已部署」或「e2e 清单已执行」。

相关文档：[docs/PRODUCT.md](../../../docs/PRODUCT.md)、[docs/DESIGN.md](../../../docs/DESIGN.md)、[docs/THREAT-MODEL.md](../../../docs/THREAT-MODEL.md)。

## 何时跑

- 改了 `src/`、`lib/`、`scripts/`、`content/`、`eleventy.config.js`、workflow 或依赖之后
- 开 PR 之前
- 只新增文档时：至少跑第 1–3 步与第 5 步，确认没有顺带改业务文件

## 命令与通过标准

按顺序执行。任一步失败即停，先修再重跑。记录每条命令、退出码、关键输出。

### 1. 依赖

```bash
npm ci
```

- 通过：退出码 `0`，生成 `node_modules/`。
- `npm audit` 若报告漏洞：记下来，**不要**把 audit 清零当作本技能失败条件（见威胁模型「可接受的风险」）。

### 2. 全量测试 + 构建 + 公开检查

```bash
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

`npm test` 已覆盖功能回归（发布判定、token 门、inbox、Pages 诊断脱敏、日报条目形状）以及 `check-public.mjs` 的视觉 token、英文壳层、详卡标题、首页 Now/归档、禁文扫描。不要在未跑 `npm test` 的情况下只跑 `eleventy` 就声称通过。

### 3. 公开产物抽检（构建之后）

```bash
test -f _site/index.html && test -f _site/css/site.css && test -f _site/daily/2026-12-24/index.html && test -f _site/weekly/2026-W51/index.html && test -f _site/fonts/inter-latin-wght-normal.woff2
```

- 通过：退出码 `0`。
- 若 `content/daily/` 最新日期已不是 `2026-12-24`，把日报路径换成该目录下最新的 `YYYY-MM-DD`，周报仍检查现存的最后一周 `2026-W51`（或目录中实际最后一份 `YYYY-Www`）。

再确认首页关键句还在：

```bash
grep -F "Public mirror. The briefing in chat (Canvas) remains authoritative." _site/index.html
grep -F "Archived · Ended at 2026-W51" _site/index.html
grep -F "Daily intelligence, mirrored for the public web." _site/index.html
```

- 通过：三条 `grep` 退出码都是 `0`。

### 4. 单独复跑公开检查（可选，构建已包含）

若第 2 步已通过，不必重复。需要单独核对时：

```bash
node scripts/check-public.mjs
```

- 通过：退出码 `0`，stdout 含 `public check ok`。
- 失败：退出码非 0，stderr 列出失败断言。按失败行修代码或内容，禁止删断言来放行。

### 5. 安全红线：令牌与密钥形态

在仓库根目录扫描**已跟踪或本次新增的文本**，确认没有把密钥写进树：

```bash
git grep --untracked -n -I -E 'ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}' -- ':!package-lock.json'
```

再查上传令牌是否被写成赋值（变量名本身允许出现）：

```bash
git grep --untracked -n -I -E 'BRIEFINGS_PUBLISH_TOKEN[[:space:]]*=' -- ':!package-lock.json'
```

- 通过：两条 `git grep` 都没有匹配行（退出码 `1`，无输出）。
- 失败：出现 GitHub PAT 形态，或把 `BRIEFINGS_PUBLISH_TOKEN` 写成赋值。立刻从文件中去掉，并按泄漏处理，不要把值贴进 PR 或日志。

文档和代码里**可以**出现变量名 `BRIEFINGS_PUBLISH_TOKEN`。测试夹具里的假字符串（例如 `test-only-not-a-credential`）不是生产令牌。`--untracked` 用来扫到尚未 `git add` 的新文件。

上传 CLI 在无令牌时应失败关闭（不发 HTTP）。需要单独确认时，用一份**不存在的** ready 路径即可看到参数门，不要为了测试去读取或打印真实环境变量：

```bash
node scripts/briefings-upload.mjs --ready /tmp/briefings-verify-missing-ready.json --receipt-dir /tmp/briefings-verify-receipts; echo exit:$?
```

- 通过：进程非 0 退出（缺 ready 时为 ready/参数失败，而不是成功上传）。stdout/stderr 机器行不得包含令牌值。
- 不要在本技能里设置或导出真实 `BRIEFINGS_PUBLISH_TOKEN`。

### 6. 工作区范围（文档或功能 PR 都要看）

```bash
git status --short
git diff --stat
git diff --stat HEAD
```

- 通过：变更文件与本次任务声明的范围一致。
- 未跟踪的新文件不会出现在未暂存的 `git diff --stat` 里，必须同时看 `git status --short`。若已 `git add -N` 或暂存，再用 `git diff --stat HEAD`。
- 若任务声明「只新增文档」，则不应出现 `src/`、`lib/`、`scripts/`、`test/`、`content/`、`.github/`、`package.json` 的改动。

## 明确不在本技能内

- 不跑 `npm run serve`，不做浏览器截图。视觉 token 已由 `check-public.mjs` 锁住；现网观感另走部署后抽检。
- 不调用 GitHub Pages 部署，不 `workflow_dispatch`。
- 不执行 [docs/briefings-publish-e2e.md](../../../docs/briefings-publish-e2e.md) 的生产上传步骤。
- 不把 `npm audit` 当失败条件。

## 声称完成之前

- 第 2 步 `npm test` 退出码 0，且看到 `public check ok`
- 第 3 步产物存在，首页三句仍在
- 第 5 步无密钥形态
- 用中文回报：每条命令、退出码、关键输出（测试计数、`public check ok`、失败断言原文）
