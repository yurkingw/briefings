# DESIGN — briefings

> 给人类与 Agent 共用的视觉、交互与信息架构约定。数值以 `src/css/site.css`、`src/css/fonts.css`、`src/_includes/*.njk` 为准。产品边界见 [PRODUCT.md](PRODUCT.md)。验收命令见 [`.claude/skills/verify/SKILL.md`](../.claude/skills/verify/SKILL.md)。公网壳层大改仍走既有 brief 与美学门禁；日常简报内容入库不默认做现网观感抽检。

核对基线：`main` @ `f6fbcbb`（2026-12-30 inbox ack；外观契约含 #40 日报详卡与 #42 威胁情报筛选/徽章）。`scripts/check-public.mjs` 把下列 token、字体、版心、禁色写成构建失败条件。

## 1. 外观与设计系统

- **主外观家族**：Flint **冷石灰**壳层。日间地色 `#E8E6E5`，卡片 `#F8F7F6`，墨色 `#242221`。这是当前代码与 `check-public.mjs` 锁定的一套。
- **已退役、禁止回流的暖陶土/旧色**（`check-public.mjs` 大小写不敏感扫描 `site.css`）：`#EFE6DA`、`#F8F4ED`、`#1A1613`、`#2f5f9e`、`#b54a4a`、`#82807E`、`#8C8A88`、`#B2B0AF`、`#6B6967`。不得把壳层改回暖陶土，也不得引入彩色 `--accent`、`backdrop-filter`、渐变、旧宽版心 `68rem`、蓝色链接 `#0b3d91`。
- **借用元素**：标题用 `"Cormorant Garamond"`；正文/UI 用 `"Plus Jakarta Sans", "Noto Sans SC", "PingFang SC"`。`site.css` 仍 `@import` `fonts.css`，并为拉丁 Inter 声明 `@font-face`；`check-public.mjs` 要求 `font-family: "Inter"` 出现在 CSS 中，且 `_site/fonts/inter-latin-wght-normal.woff2` 存在。正文 `body` 实际 `font-family: var(--font-sans)`。禁止 OpenAI Sans。
- **间距**：4/8 阶梯 token `--s-1: 4px` … `--s-8: 64px`。`margin`/`padding`/`gap` 只允许这些 px，外加现存的 `6px` 与 `2px`。间距声明里禁止 `rem`。CSS 中唯一允许的 `rem` 是 `--measure: 40rem`。
- **版心**：首页与简报页外壳 `--measure-index: 960px`。结论段 `.conclusion` 阅读宽度 `--measure: 40rem`。
- **圆角**：`--radius-sm: 10px`、`--radius-md: 16px`、`--radius-lg: 20px`、`--radius-pill: 999px`。`.sheet` 使用 `--radius-lg` 与 `--shadow-card`（禁止 `none`）。
- **主题**：`Auto` / `Day` / `Night`。存储键必须是 `brf-theme`，不得复用 `xgr-theme` 或 `ygh-theme`。控件是 `.seg.theme-switch`，可见文字即无障碍名，带 `aria-pressed`。主题按钮高度 `44px`。无 `data-theme` 时跟随 `prefers-color-scheme`。

### 色板（`src/css/site.css`）

| Token | Day | Night |
|---|---|---|
| `--ground` / `--bg` | `#E8E6E5` | `#1E1C1B` |
| `--card` / `--surface` / `--surface-raised` | `#F8F7F6` | `#2B2928` |
| `--card-hover` / `--surface-soft` | `#F1EFEE` | `#242221` |
| `--ink` | `#242221` | `#E8E6E5` |
| `--body` | `#4A4846` | `#B8B6B4` |
| `--meta` / `--muted` | `#5C5A58` | `#9C9A98` |
| `--line` / `--line-strong` | `#D3D1CF` | `rgba(232, 230, 229, 0.12)` |
| `--pill` | `#D3D1CF` | `#373533` |
| `--pill-hover` | `#C5C3C1` | `#444240` |
| `--cta` | `#242221` | `#E8E6E5` |
| `--cta-contrast` | `#F8F7F6` | `#1E1C1B` |
| `--ti-danger-bg` | `#F6E6E5` | `#3E2424` |
| `--ti-danger-border` | `#DFB7B5` | `rgba(244, 152, 148, 0.32)` |
| `--ti-danger-ink` | `#8C1D18` | `#F5B2AE` |
| `--ti-cti-bg` | `#E6EDF5` | `#223040` |
| `--ti-cti-border` | `#B8CBE0` | `rgba(146, 188, 232, 0.32)` |
| `--ti-cti-ink` | `#1F456E` | `#A8CCF0` |
| `--ti-warn-bg` | `#F5ECDC` | `#3B2E1E` |
| `--ti-warn-border` | `#DCC69F` | `rgba(235, 191, 114, 0.32)` |
| `--ti-warn-ink` | `#7A4B00` | `#EBC47A` |

日间阴影：`0 1px 2px rgba(36, 34, 33, 0.04), 0 10px 28px rgba(36, 34, 33, 0.06)`。夜间：`0 0 0 1px rgba(232, 230, 229, 0.10), 0 16px 40px rgba(0, 0, 0, 0.40)`。

### 字号阶梯

默认：T1 26/650、T2 20/600、T3 15/400 行高 1.65、T4 14、T5 13/560、T6 11/500。`min-width: 640px` 时 T1 30、T2 22、T3 16。首页/简报 `h1` 用衬线：窄屏 28px，首页 `min-width: 641px` 时 48px，简报页 40px。

### 断点与页边

| 条件 | 行为 |
|---|---|
| 默认 | `--pad-x: 24px`（`--s-5`），`--inset-row: 16px`，`--inset-card: 24px` |
| `max-width: 390px` | `--pad-x` 与 `--inset-card` 改为 16px；顶栏换行；`.seg` 独占一行；链接/按钮 `min-height: 44px`；禁止用 `overflow: hidden` 裁掉 Night |
| `max-width: 640px` | 表格改为卡片堆叠，`td::before { content: attr(data-label) }`；日报 metrics 两列 |
| `min-width: 641px` | 表头与紧凑列 `nowrap` |
| `prefers-reduced-motion: reduce` | `.sheet` 入场动画关闭；页内跳转 `scroll-behavior` 用 `auto` |

页面 `overflow-x: clip`。详卡标题 `.detail-title` 必须换行（`white-space: normal`、`overflow-wrap: anywhere`），禁止 ellipsis 与 line-clamp。

## 2. 信息架构与页面层级

- **站点地图**
  - `/briefings/` 首页：Now（仅当日日报）→ Daily 归档 → Weekly 归档。
  - `/briefings/daily/YYYY-MM-DD/`
  - `/briefings/weekly/YYYY-Www/`（历史）
- **Chrome**：`Home` 链到 `https://yurkingw.github.io/`，`Briefings` 链到 `/briefings/`。页眉**没有** Daily/Weekly 导航。Mirror 句固定为 `Public mirror. The briefing in chat (Canvas) remains authoritative.`
- **首页 Now**：有当天稿时整行可点，主按钮文案 `Today`，摘要截断 150 字。归档每页先露 7 条（`FOLD_STEP = 7`）；无 JS 时第 8 条起隐藏，并显示 `Enable JavaScript to load more.`；有 JS 时按钮为 `Show more` / `Show more (N)`。
- **日报页信息层级（#40 之后）**
  1. kicker：`Daily · YYYY-MM-DD · Asia/Shanghai`
  2. 标题 `Daily briefing · YYYY-MM-DD`
  3. `Updated` 时间与 Wave 展示名（`晨间`→`Morning`，`午间`→`Afternoon`）
  4. 属性网格 `#metrics`：`Date | Updated | News | Politics & Finance（若有 polfin）| Day total | finsec | Papers | Home-related | GitHub`。2026-11-05 无 `metrics.polfin`，故该日属性行是 8 项、不含 Politics & Finance。
  5. 结论 callout，lead 为 `Today · Summary` 或 `Today · Afternoon Summary`，tone `warning`
  6. 栏目 tab（上下各一组，标签必须一致）：`News | Politics & Finance | Papers | GitHub`。默认 News。日报**没有** Concepts、Financial Decisions、Appendix。
  7. News：若存在晨/午拆分，子 tab `Morning` / `Afternoon`；有午间条目时默认 Afternoon。其下独立描边筛选行 `.topic-filters`：`All N` / `AI & Tech N` / `Threat Intel N`（标签后空一格接纯数字，`tabular-nums`，不用括号）。再下是 `Hot this wave`（序号 `01` 起零填充）+ 详卡。筛选只出现在日报 News，不出现在首页、周报或其他栏目。
- **日报详卡**（`dailyDetailCard`）：kicker 为两位序号 + domain/angle；标题是完整 `displayTitle`，不印机器 id；`.brf-status-row` 从左到右固定为 `.ti-badge`（`Threat Intel · {threat_kind}`，`threat_kind` 用 `lang="zh-Hans"`）→ `finsec` → `Hard gate`。`Hot this wave` 命中威胁情报的条目在标题前放同款徽章。字段按有值才渲染：`Background`、`Facts`、`Why it matters`、`Architecture impact`、`Channel`、`First seen`、`Links`。链接用 `.inline-links` 全标签，不走表格 12 字截断。
- **威胁情报数据**：日报 `news[]` 可带可选 `threat_intel` / `threat_kind`（`在野漏洞` | `数据泄露` | `CTI 研报` | `AI 安全` | `安全事件`）。缺省时按 `lib/threat-intel.js` 回退分类：显式 `threat_intel` 优先；仅有合法 `threat_kind` 视为 true；`AI 产品与科技` 的安全工具发布（如 `gh secure`）不得误标；非法或缺失 kind 兜底 `安全事件`；推断优先级为 `在野漏洞` → `CTI 研报` → `AI 安全` → `数据泄露` → `安全事件`。语义色只用于 `.ti-badge`：`danger`（在野漏洞、数据泄露）、`cti`（CTI 研报）、`warn`（AI 安全、安全事件）。
- **GitHub（日报）**：子 tab `Trending | Newcomers | Summary`，默认 Trending。行标题是 repo 名，slogan 不粘进标题。详卡空字段整行省略。
- **周报页（归档）**：tab 为 `News | Politics & Finance | Concepts | Papers | GitHub | Financial Decisions`。News 主路径是精选详卡 + Other points 表，不是按领域拆表。GitHub 子 tab 只有 `Trending | Newcomers`。Concepts 展示 `Meaning` / `Origin` / `Represents` / `Why now` / `Links`。
- **移动端**：390 与 640 两档必须可扫读；表格靠 `data-label`；详卡标题完整可见。

页内**禁止**再引入 TOC（`On this page`、`.toc` 等）。未知 hash 回落到默认 tab，不弹重定向横幅。每页恰好一个 `Top` 按钮，可见字 `Top`，`aria-label`/`title` 为 `Back to top`。

## 3. 交互与状态约定

- **加载态**：静态 Eleventy 站点，无骨架屏。主题与 `html.js` 在首次绘制前写入，避免闪烁。
- **空态**
  - 首页无任何日报/周报：`No briefings published yet.`
  - 当天无日报：`No daily briefing for today yet.`
  - 栏目无条目：`No entries yet.`
  - 日报 News 当前波次在主题筛选下无匹配：`No matching news in this wave.`，同时隐藏空的 `Hot this wave` 列表。
  - 周报 Concepts 为零：`No qualifying concept terms this week.`
- **错误态**：构建/校验失败即停。`loadBriefings` 对坏 schema、禁文、缺链接抛错。公开页不展示内部异常栈。
- **主题**：Auto 清除 `data-theme`；Day/Night 写入 `documentElement`。
- **动效**：`.sheet` 入场 `translateY(6px)`，仅在 `prefers-reduced-motion: no-preference` 下启用。
- **破坏性操作**：本站无删除/提交控件。归档 `Show more` 只展开，不销毁内容。

Wave 展示：未知汉字 wave 不得漏进 UI chrome，映射为 `Recorded wave`。简报正文里的汉字保留，并加 `lang="zh-Hans"`。

## 4. 视觉与功能验收基线

- **端到端验证入口**：[`.claude/skills/verify/SKILL.md`](../.claude/skills/verify/SKILL.md)。仓内没有单独的 `npm run verify` 脚本；等价闭环是该技能列出的命令，核心是 `npm test`。
- **硬指标（由 `scripts/check-public.mjs` 在 `npm run build` 末尾执行）**
  - Flint 冷石灰 token、字体、960px 外壳、40rem 阅读宽、间距阶梯全部在位。
  - 退役暖陶土/旧灰与彩色 accent 不得出现。
  - 抽样页含 theme 控件、mirror 句、`.sheet`、英文 chrome。
  - 日报默认 tab 为 News；详卡完整标题；无 Appendix / 无 TOC。
  - 首页 Now / Daily / Weekly 结构与 `Archived · Ended at 2026-W51`。
  - 详卡无空属性行；移动表 `data-label` 数量等于 `td` 数量。
- **禁止项**
  - 不把详卡标题重新做成单行省略。
  - 不恢复彩色链接、厚 `#111` 顶栏、渐变、页内 TOC。
  - 不把 Now 改回「Latest」或重新插入当周周报行。
  - 不把 `Top` 改成 `TOP` 或中文「回顶」。
  - 不破坏既有 URL：`/briefings/`、`/briefings/daily/YYYY-MM-DD/`、`/briefings/weekly/YYYY-Www/`。
- **本仓 `npm test` 不覆盖**：真实浏览器里的 Day/Night 截图、公网 200、Pages 部署本身。那些属于部署后抽检，失败时不要用本地 `public check ok` 代替。

## 5. 长期设计原则（Durable Design Principles · /design-principles）

已能静态检查的约束左移进代码与脚本，不在本节用散文重复数值。无法静态判定的取舍留给 Agent 按表执行；与 [PRODUCT.md](PRODUCT.md) 第 4 节冲突时停下请人拍板。

### 可机械化约束（Mechanical Constraints / Shift Left）

下列约束已由仓库代码、测试或检查脚本执行。改外观或公开产物时先跑对应入口，不要另写一套口头标准。

| 约束 | 已左移到 |
|---|---|
| Flint 冷石灰 token、退役暖陶土/旧灰、禁止彩色 `--accent` / `backdrop-filter` / 渐变 / `68rem` / `#0b3d91` | `src/css/site.css`；`scripts/check-public.mjs`（`npm run build` 末尾） |
| 间距 4/8 阶梯、唯一允许的 `rem` 为 `--measure: 40rem`、外壳 `--measure-index: 960px` | `src/css/site.css`；`scripts/check-public.mjs` |
| 字体：`Cormorant Garamond`、`Plus Jakarta Sans`、CSS 中出现 `font-family: "Inter"`、产物含 `_site/fonts/inter-latin-wght-normal.woff2` | `src/css/fonts.css`、`src/css/site.css`；`scripts/check-public.mjs` |
| 主题键必须是 `brf-theme`，禁止 `xgr-theme` / `ygh-theme` | `src/_includes/base.njk`；`scripts/check-public.mjs` |
| 威胁情报语义色只用于 `.ti-badge` | `src/css/site.css`；`scripts/check-public.mjs` |
| 归档折叠步长 `FOLD_STEP = 7` | `src/js/fold.js`；`scripts/check-public.mjs` |
| 首页 Now 只选 Asia/Shanghai 当天日报；Weekly 文案 `Archived · Ended at 2026-W51` | `lib/stage.js` `selectStage`；`src/index.njk`；`scripts/check-public.mjs` |
| 壳层英文、正文保持原文；按钮/表头/空态无汉字 | `lib/ui-labels.js`；`scripts/check-public.mjs` |
| 日报详卡完整标题换行、无 Appendix、无页内 TOC | `src/_includes/macros.njk`；`src/css/site.css`；`scripts/check-public.mjs` |
| 公开 HTML 与 `content/` 禁文扫描 | `lib/strip-public.js`；`lib/load-briefings.js`；`scripts/check-public.mjs` |
| `pathPrefix` 为 `/briefings/`，产物写在 `_site/` 根 | `lib/site.js`；`eleventy.config.js` |
| 威胁情报分类与主题计数 | `lib/threat-intel.js`；`test/publish/threat-intel.test.mjs`（`npm test`） |
| 仓内回归闭环 | `npm test`；CI 见 `.github/workflows/ci.yml` |

`scripts/check-public.mjs` 目前锁住威胁情报色 token 与 `.ti-badge` 用途，但没有把 `.topic-filters` 的 `All N` / `AI & Tech N` / `Threat Intel N` 文案写成构建失败条件。筛选行是否出现、计数是否与当波新闻一致，以 `src/_includes/macros.njk`、`src/js/news-filter.js` 与 `test/publish/threat-intel.test.mjs` 为准。

### 判断原则（Tradeoff Rules）

| 原则 | 取舍方向（优先 X 而非 Y） | 适用边界 / 例外 |
|---|---|---|
| 阅读权威 | 优先保持 Canvas 为阅读权威、Pages 为公开镜像，而非把本站做成主阅读面或改写正文 | 用户当次明确要求改定位时先改 PRODUCT 第 5 节 |
| 壳层与正文 | 优先壳层英文、正文原文，而非整站中文化或机翻标题/摘要 | 简报字段里的汉字保留并加 `lang="zh-Hans"` |
| Now 范围 | 优先 Now 只服务 Asia/Shanghai 当日日报，而非把「最新一篇」或当周周报塞回 Now | 缺当天稿时用空态 `No daily briefing for today yet.`，不回填昨日 |
| 周报生命周期 | 优先把 W51 之后的周报当只读归档，而非恢复每周新周报或 Now 周报行 | 历史 URL `/briefings/weekly/YYYY-Www/` 保持可打开 |
| 公开失败关闭 | 优先让 schema、禁文、坏链接在构建期失败，而非带病上公网后再手工撤页 | 新闻正文讨论 CVE / token / exploit 不是构建失败理由 |
| 详卡可读 | 优先完整标题换行与行内全标签链接，而非单行省略或 12 字截断详卡链 | 周报 Other points 表仍可用既有截断规则 |
| 视觉家族 | 优先维持 Flint 冷石灰与现有字号/版心，而非引入新 accent、渐变、TOC 或第二套主题键 | 公网壳层大改仍走既有 brief 与美学门禁；日常入库不默认做现网截图 |
| 静态站能力 | 优先保持无登录静态镜像，而非为「完整产品」加搜索、评论、分析 SDK 或鉴权网关 | 用户当次明确要求且改 PRODUCT 非目标之后才可讨论 |
| 验证分层 | 优先用 `npm test` / `check-public.mjs` 锁仓内契约，而非把本地通过说成 Pages 已部署或 e2e 清单已执行 | 部署后抽检失败时修部署或内容，不删检查断言放行 |
| 文档与代码 | 优先以加载器、模板、检查脚本为外观与公开契约真源，而非让过期散文覆盖代码 | 发布/部署未验证窗口仍以 `docs/briefings-publish.md` 等契约文件为准 |
