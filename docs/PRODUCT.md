# PRODUCT — briefings

> 给人类与 Agent 共用的产品真源。只写决定取舍的事实。视觉见 [DESIGN.md](DESIGN.md)，安全边界见 [THREAT-MODEL.md](THREAT-MODEL.md)，仓内自检见 [`.claude/skills/verify/SKILL.md`](../.claude/skills/verify/SKILL.md)。既有发布与 Pages 契约仍以 [briefings-publish.md](briefings-publish.md)、[briefings-publish-e2e.md](briefings-publish-e2e.md)、[pages-deploy-contract.md](pages-deploy-contract.md) 为准；本文件不改那些契约。

核对基线：`main` @ `f6fbcbbd9f1b197104d8775a2742d5294271cbc9`（2026-12-30 `inbox: ack 2026-12-30`）。仓内最新日报为 `content/daily/2026-12-30.json`。本次文档升级未抓公网站点；公网 200 仍以 README 列出的三条路径为部署后抽检，不属于本仓 `npm test`。

## 1. 一句话定位

- **解决什么问题**：把已经定稿的千机阁情报简报，做成可公开访问、可归档、可按日回看的静态镜像。聊天里的 Canvas（「今日情报」/「本周情报」）仍是阅读权威；本站只渲染已经进入本仓库 `content/` 的 JSON。
- **目标用户**：公开访客；以及维护镜像、入库 JSON、跑 Pages 部署的单人/Agent 操作者。站点无登录、无多租户。
- **核心价值**：公开 URL 稳定（`/briefings/daily/YYYY-MM-DD/`、`/briefings/weekly/YYYY-Www/`），壳层英文、正文保持原文（通常 `zh-Hans`），构建期拦截内部字段与禁文，避免把 Canvas id、工作区路径、精确曝光等带上公网。

仓库：`yurkingw/briefings`（GitHub **public**）。`package.json` 的 `"private": true` 只表示 npm 包不发布，不表示 GitHub 仓库私有。

## 2. 核心主链路（Must-Have）

1. **日报入库 → 构建 → 公网页**
   - 输入：`content/daily/YYYY-MM-DD.json`，`schema` 必须是 `qianji.briefing.daily.v1`，文件名必须等于 `date`。
   - 处理：`lib/load-briefings.js` 校验并 `stripValue`；Eleventy 写入 `_site/`；`npm run build` 再跑 `scripts/check-public.mjs`。
   - 输出：`https://yurkingw.github.io/briefings/daily/YYYY-MM-DD/`。首页 Now 只展示 **Asia/Shanghai 当天** 的日报；缺当天稿时文案为 `No daily briefing for today yet.`。
2. **收件箱发布（已在 `main` 上连续发生）**
   - 公开 envelope（`qianji.briefing.inbox.v0`）只允许落在 `_inbox/daily/YYYY-MM-DD.json` 或 `_inbox/weekly/YYYY-Www.json`。
   - `.github/workflows/pages.yml` 在同一次 run 里处理队列、快进提交 `content/`、构建、部署，再按已消费哈希做 CAS ack。
   - `main` 上可见连续的 `inbox: daily …` → `inbox: publish` → `inbox: ack …` 提交，最近一轮含 `2026-12-30`。这证明 inbox 处理路径已经跑过；**不等于** [briefings-publish-e2e.md](briefings-publish-e2e.md) 的 1–8 步清单已经按该文件勾完。该清单仍写「未执行」，以该文件为准，不要把离线测试说成清单已完成。
3. **周报只读归档**
   - 现有文件：`content/weekly/2026-W45.json` … `2026-W51.json`（`schema`: `qianji.briefing.weekly.v1`）。
   - 首页 Weekly 区固定文案 `Archived · Ended at 2026-W51`。Now 阶段不再渲染当周周报。历史周报页仍可打开，例如 `/briefings/weekly/2026-W45/`。

本地手工入库仍可用：`node scripts/ingest-daily.mjs path/to/YYYY-MM-DD.json`（写 JSON + Markdown 镜像）。站点只渲染 JSON。Markdown 不得引入 JSON 没有的字段。

### 日报 schema（`qianji.briefing.daily.v1`）

`lib/load-briefings.js` 强制：

| 字段 | 约束 |
|---|---|
| `schema` | 固定 `qianji.briefing.daily.v1` |
| `date` | `YYYY-MM-DD`，与文件名一致 |
| `timezone` | 必填；现稿为 `Asia/Shanghai` |
| `updated_at` | 必填 |
| `wave` | 必填；展示层映射见 `displayWave` |
| `summary` | 必填 |
| `metrics` | 必填键：`news`、`finsec`、`papers`、`gh_rising`、`gh_newcomers`、`home_related`；`home_related` 必须是 `a/b`，不能是曝光次数 |
| `news[]` | 每条要有 `id`、`domain`、`title`；日报还要 `finsec`/`hard_gate` 为 boolean，以及 `background`、`facts`、`why`，且至少一条 `http(s)` 链接 |
| `papers[]` | 每条要有 `short`、`url` |
| `github` | `rising`、`newcomers`、`meta`；`meta.archive` 必填 |
| `sources` | 数组 |
| `polfin` | 可选；id 不得与 `news` 相撞。增量字段见 [briefings-export-polfin-delta-2026-11-06.md](briefings-export-polfin-delta-2026-11-06.md) |

当前 `main` 上日报文件 52 份，日期从 `2026-11-05` 到 `2026-12-30`（中间有缺日：无 `2026-11-07`、`2026-11-08`、`2026-11-27`、`2026-11-28`）。最新一份 `content/daily/2026-12-30.json` 的 metrics 含扩展计数（如 `news_morning`、`polfin_noon`、`hard_gate`），这些扩展键可以保留。`scripts/check-public.mjs` 仍把 `content/daily/2026-12-24.json` 与 `_site/daily/2026-12-24/index.html` 当作固定抽样，不随最新日期自动改写。

### 周报历史形态（`qianji.briefing.weekly.v1`，已停更）

`lib/load-briefings.js` 强制：`week` 为 `YYYY-Www` 且与文件名一致；`decisions` 为非空数组，每张卡要有 `title`、`happened`、`why`、`arch_impact`；`news`/`papers`/`github`/`sources` 同日报骨架。周报 news **不**要求日报那组 `background`/`facts`/`why`/http 链接。

`2026-W51.json` 实际还带有：`window`、`gaps`、`news_digest`、`hotwords`、`hotwords_meta`、`decisions_closing`、`polfin`。公开页 Concepts 栏读 `hotwords`，但不渲染 `aliases`、`evidence`、`hotwords_meta`（`scripts/check-public.mjs` 对 W49 有断言）。周报属性行顺序固定为：`Window | This week | Politics & Finance | Concepts | AI products & tech | AI security | Other security | Shell`，其中 Shell 值为 `Six columns · no TOC`。

发布侧 ready 旁车 schema 为 `qianji.briefing.export-ready.v1`；inbox envelope 为 `qianji.briefing.inbox.v0`；部署清单为 `qianji.briefing.deploy-manifest.v0`。细节见 [briefings-publish.md](briefings-publish.md)。

## 3. 项目与子系统可量化目标（/project-goals）

项目级可量化指标（仓内可重复测量；公网 200 与 Pages 部署本身不在此列）：

- `npm test` 退出码 0：先 `npm run test:publish`（`node --test test/publish/*.test.mjs`），再 `npm run build`（`eleventy && node scripts/check-public.mjs`）。通过时 `check-public.mjs` 打印 `public check ok`。
- GitHub Actions `CI`（`.github/workflows/ci.yml`）在 PR 与 `main` push 上执行 `npm ci` + `npm test`，Node 22。本地等价入口仍是 `npm test`。
- 构建后 `_site/index.html`、抽样日报/周报 HTML、`content/**/*.{json,md}` 不含 `lib/strip-public.js` 的禁文。
- 首页 Now 在有当天日报时给出该日整行链接；无当天日报时出现 `No daily briefing for today yet.`。Weekly 归档标题保持 `Archived · Ended at 2026-W51`。
- 上传 CLI 在 ready 文件不存在时非 0 退出，不把失败说成已上传。无可用 `BRIEFINGS_PUBLISH_TOKEN` 时退出 50、`attempts` 0、`config_phase=pre_http`，不发 HTTP。
- 工作区密钥形态扫描：不得出现 GitHub PAT 前缀形态，也不得出现把上传令牌变量写成赋值的语句。
- 完整命令与通过标准以 [`.claude/skills/verify/SKILL.md`](../.claude/skills/verify/SKILL.md) 为准。仓内没有单独的 `npm run verify` 脚本。

| 子系统 / 模块 | 可量化成功指标 | 自动验证 / Eval 入口 |
|---|---|---|
| 发布判定、CAS、规范化、ready | `node --test test/publish/*.test.mjs` 失败数为 0 | `npm run test:publish`（由 `npm test` 调用） |
| 上传令牌门 | 无令牌或字符类不合格时退出 50、不发 HTTP；机器行不含令牌值 | `test/publish/token-gate.test.mjs`（`npm test`）；缺 ready 时 `node scripts/briefings-upload.mjs --ready /tmp/briefings-verify-missing-ready.json --receipt-dir /tmp/briefings-verify-receipts` |
| inbox 路径与 envelope | 非白名单路径或非法 envelope 被拒绝 | `test/publish/inbox.test.mjs`（`npm test`） |
| Pages 诊断脱敏 | `pages_deploy` 行不含 token、OIDC、请求/响应体 | `test/publish/pages-diagnostic.test.mjs`（`npm test`） |
| 日报条目形状 | 日报 news 具备 background / facts / why 与 http(s) 链接 | `test/publish/daily-item-shape.test.mjs`（`npm test`） |
| 威胁情报分类与筛选计数 | 显式字段优先、非法 kind 不误标、主题计数可复现 | `test/publish/threat-intel.test.mjs`（`npm test`） |
| 静态构建与公开产物 | Eleventy 写出 `_site/`，末尾出现 `public check ok` | `npm run build`；单独复跑 `node scripts/check-public.mjs` |
| 禁文与 schema 装载 | 坏 schema、文件名与日期不一致、禁文、`home_related` 非 `a/b` 时构建失败 | `lib/load-briefings.js` + `lib/strip-public.js`，由 `npm run build` / `npm test` 触发 |
| Flint 壳层与英文 chrome | 冷石灰 token、退役色、960px 外壳、`brf-theme`、Now/归档文案被锁住 | `scripts/check-public.mjs`（`npm run build` 末尾） |
| CI 回归 | PR 与 `main` push 上 `npm ci` + `npm test` 通过 | `.github/workflows/ci.yml`；本地入口 `npm test` |
| 三件套与密钥卫生 | 三份文档存在且含 `/project-goals`、`/empirical-research`、`/design-principles`；引用的仓内路径存在；无 PAT 形态 | `.claude/skills/verify/SKILL.md` 中的只读 bash 块 |

公网抽检（部署后，非本仓 `npm test` 范围）：`https://yurkingw.github.io/briefings/`、`/daily/2026-11-05/`、`/weekly/2026-W45/` 返回 200。README 列出这三条。不要把本地 `public check ok` 说成公网已更新。

## 4. 明确不做（Non-Goals / Anti-Goals）

超出下列边界须先问人。

- 不做：把本站做成阅读权威，或在页面上改写/翻译简报正文。壳层英文，正文保持原文。
- 不做：恢复每周新周报。W51 之后首页 Weekly 只归档；Now 只服务日报。
- 不做：登录、评论、多租户、付费墙、分析 SDK、站内搜索。
- 不做：在公开 HTML 或 `content/` 中保留 canvas id、`/workspace` 路径、store URL、routine folder id、Home 页数、精确曝光、内部包名。
- 不做：把 `BRIEFINGS_PUBLISH_TOKEN` 写入仓库、日志、机器行、命令行参数或 Actions secret。上传脚本只读该环境变量。
- 不做：`workflow_dispatch` 去拉私有归档。该触发器只重建所选分支上已有内容。
- 不做：为「更安全」给公开静态站加鉴权网关，或把已公开的历史简报从 Pages 上撤下（除非用户当次明确要求）。
- 不做：把 `docs/briefings-publish.md` 里仍标「未验证」的窗口（部署前 stale-tip 与 Pages API 返回之间的间隙、失败告警是否盖住 Pages）自行改写成已证明。

## 5. 关键产品取舍记录

| 日期 | 决策 | 放弃的方案 | 原因 |
|------|------|------------|------|
| 2026-11-05 | 公开静态镜像；Canvas 仍是阅读权威 | 把 Pages 当主阅读面 | README 与每页 mirror 句：`Public mirror. The briefing in chat (Canvas) remains authoritative.` |
| 2026-11-06 | 可选 `polfin` 块，schema 仍为 daily/weekly v1 | 另开 schema 版本 | [briefings-export-polfin-delta-2026-11-06.md](briefings-export-polfin-delta-2026-11-06.md) |
| 2026-11 起 | 壳层英文，正文不译 | 整站中文 UI 或机翻正文 | `lib/ui-labels.js`；`check-public.mjs` 断言按钮/表头/空态无汉字 |
| 2026-12 前后 | 日报 news 必须有 background、facts、why 与至少一条 http(s) 链接（#38） | 允许无来源的日报条目上公网 | `lib/load-briefings.js` `assertNews(..., { daily: true })` |
| 2026-12-07 前后 | 周报增加 Concepts 栏（#37）；W48 允许 0 条空态 | 用占位词填满 Concepts | `check-public.mjs` `assertConceptWeeks` |
| 停更周报后 | 首页 Now 只保留当日日报；Weekly 标 `Ended at 2026-W51`（#39） | Now 同时展示当周周报 | `src/index.njk`、`lib/stage.js` `selectStage` 不再返回 weekly |
| 2026-12-24 | 日报详卡对齐千机阁卡片：序号 kicker、完整标题换行、行内链接（#40） | 详卡继续用 `#id · domain · title` 与表格链 | `src/_includes/macros.njk` `dailyDetailCard`；`src/css/site.css` `.is-daily` |
| 2026-12-25 | 日报 News 增加主题筛选与威胁情报徽章（#42） | 把威胁情报只写在正文、不进筛选行 | `src/_includes/macros.njk` `topicFilters` / `tiBadge`；`lib/threat-intel.js`；`test/publish/threat-intel.test.mjs` |
| 持续 | Pages 用 Actions 部署 `_site`，`pathPrefix` 为 `/briefings/`，产物不再套一层 `briefings/` | 从分支根目录部署 | README「GitHub Pages」；`eleventy.config.js`；`lib/site.js` |
| 持续 | 上传令牌只存在于执行上传的进程环境 | 写入仓库或 Actions secret | `lib/publish/token.js`；`pages.yml` 注释写明 upload PAT 不是 Actions secret |

既有文档若与本表冲突：页面与加载器以代码为准；发布/部署未验证项以 `docs/briefings-publish.md`、`docs/briefings-publish-e2e.md`、`docs/pages-deploy-contract.md` 的「未验证 / 未证」段落为准。

## 6. 新需求实证调研门禁（/empirical-research）

新需求、范围扩张或「感觉应该改」的提案，在改产品取舍或开实现 PR 之前按下列三步走。文档 PR 若只对齐已有代码事实，仍须先做第 1 步对照边界。

1. **对照边界**：先核对 [DESIGN.md](DESIGN.md) 第 5 节长期设计原则，以及本文档第 3 节子系统目标与第 4 节「明确不做」。与 Flint 冷石灰、Canvas 权威、Now 只服务当日日报、禁文不上公网、令牌不进仓库等边界冲突时，停下请人拍板，不自行扩 scope。
2. **实证检验**：用真实日志、现网或仓内数据、最小基准或一次性原型验证假设，不凭空猜测。仓内可复现入口优先用 `npm test`、`node scripts/check-public.mjs`、`content/` 现稿与 `git log` 上的 inbox 提交。公网 200、Pages 部署、e2e 清单 1–8 步须单独实测，不得用本地 `public check ok` 代替。
3. **沉淀结论**：结论改变产品取舍时补录第 5 节。发现可复现缺陷模式时下沉为测试、lint 或 `scripts/check-public.mjs` 断言，不堆新散文。未验证窗口继续标「未验证」，不改写成已证明。
