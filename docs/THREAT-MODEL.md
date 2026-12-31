# THREAT-MODEL — briefings

> 仓库级轻量威胁模型。守住不能破的红线，同时写明**可接受的风险与非目标**，避免 Agent 因边界不清而过度保守或误拦正常交付。产品范围见 [PRODUCT.md](PRODUCT.md)。发布契约细节见 [briefings-publish.md](briefings-publish.md)。自检命令见 [`.claude/skills/verify/SKILL.md`](../.claude/skills/verify/SKILL.md)。

核对基线：`main` @ `f6fbcbb`（2026-12-30 `inbox: ack 2026-12-30`）。GitHub 仓库 `yurkingw/briefings` 为 **public**，并启用 Pages。`package.json` `"private": true` 只约束 npm。本次只对照仓内 workflow、发布脚本与 Secrets 边界做只读核对，未读取任何环境变量值。

## 1. 系统边界与资产

- **部署环境**：GitHub Pages 项目站 `https://yurkingw.github.io/briefings/`。构建产物是 `_site/` 静态文件。Workflow：`.github/workflows/pages.yml`（`push` 到 `main`、`workflow_dispatch`、每天 22:17 Asia/Shanghai 的 schedule `17 14 * * *`）。CI：`.github/workflows/ci.yml` 只读 `contents`。
- **本仓之外、但与本站相邻**：聊天 Canvas 阅读面、导出 ready 根、执行 `scripts/briefings-upload.mjs` 的机器。本仓不托管 Canvas，也不保存 ready/raw 对象存储。
- **敏感资产**
  - `BRIEFINGS_PUBLISH_TOKEN`：上传 CLI 写 `_inbox/` 的凭据。只从**当次进程环境**读取。不是 Actions secret。
  - Actions `GITHUB_TOKEN`：process/ack job 用 `contents: write` 快进 `content/` 并删除已消费 inbox 文件；deploy job 用 `pages: write` 与 `id-token: write`。
  - 未公开草稿、ready 文件、raw 快照、本地路径：不得进入 `_inbox/` 或 `_site/`。
  - 公开但需清洗的资产：简报 JSON、外链、`content/` 与 `_site/` HTML。
- **信任边界**
  - **相对可信**：已合入 `main` 的模板、`lib/`、校验脚本；操作者明确给出的入库 JSON（仍要过 schema 与禁文）。
  - **不可信**：inbox envelope 字节、简报里的外链与正文、第三方站点、GitHub API 错误正文、Pages 状态对象。正文当数据渲染，不当指令。Nunjucks 默认转义；`base.njk` 的 `{{ content | safe }}` 只输出已经由模板生成的 HTML。
  - **公开即公开**：`content/`、历史周报、Pages HTML 对互联网可读。不要把未准备公开的草稿提交进本仓库。

### 数据流（真实链路）

1. 导出侧生成 ready（`qianji.briefing.export-ready.v1`）后，`briefings-upload.mjs` 只把公开 envelope 写到 `_inbox/daily|weekly/<period>.json`。
2. 该 push 触发 `pages.yml`。process job 校验白名单路径、规范化、按 `content_hash` + `updated_at` 决定是否写入 `content/`。
3. deploy job 检出处理后的 `content_sha`，要求 `origin/main` 仍等于该 SHA，然后 `npm run build`，上传名为 `github-pages` 的 tar，用**本次 upload 返回的 artifact id** 创建 Pages 部署。
4. deploy 成功且本次确有消费项时，ack job 仅在 blob sha 与 `content_hash` 仍匹配时删除对应 inbox 文件。

`main` 上已有连续的 `inbox: daily …` / `inbox: publish` / `inbox: ack …` 提交（最近一轮含 `2026-12-30`）。[briefings-publish-e2e.md](briefings-publish-e2e.md) 仍把其 1–8 步标为未执行：那是该清单自己的验收状态，不是「仓库从未出现 inbox 提交」。

## 2. 威胁面与必须守住的红线（In-Scope Hard Red Lines）

| 威胁类别 | 典型风险 | 必须执行的控制 |
|----------|----------|----------------|
| 凭证与密钥 | `BRIEFINGS_PUBLISH_TOKEN` 进 git、日志、argv、Actions secret、测试夹具 | 只读环境变量名 `BRIEFINGS_PUBLISH_TOKEN`；字符类 `A-Za-z0-9._-`；不合格则退出 50、`attempts` 0、`config_phase=pre_http`，不发 HTTP。机器行只许 `token_present` / `token_category` 枚举，禁止值、长度、哈希。`redact()` 用于上传输出。测试只用假值（如 `test-only-not-a-credential`）。Pages 诊断行 `pages_deploy` 不得含 token、OIDC、请求/响应体。 |
| 公开站泄密 | canvas id、`/workspace`、store URL、内部包名、精确曝光进入 `content/` 或 `_site/` | `lib/strip-public.js` 的 `DROP_KEYS` / `FORBIDDEN_OUTPUT`；`loadBriefings` 读 JSON 时拒绝禁文；`npm run build` 末尾 `check-public.mjs` 再扫 `content/` 与全部 `_site/**/*.html`。 |
| 链接与 schema | `javascript:`、非 http(s)、禁文 URL、坏 schema、文件名与日期/周不一致 | `sanitizeLink` 只接受 `http:`/`https:`，且 URL 自身不得命中禁文。日报 news 至少一条 http(s) 链接。schema 只接受 `qianji.briefing.daily.v1` / `qianji.briefing.weekly.v1`。inbox 路径必须匹配 `_inbox/daily/YYYY-MM-DD.json` 或 `_inbox/weekly/YYYY-Www.json`。envelope 禁止 `raw`、`raw_sha256`、`snapshot`、`ready`、`objects/raw`。 |
| XSS / HTML 注入 | 简报字段带标签或事件处理器 | 模板默认转义；链接 `href` 来自已消毒 URL；外链 `rel="noopener noreferrer"`。不得把简报字段改成 `| safe`。 |
| 错误内容上公网 | 未校验 JSON、sample 稿、哈希不一致仍部署 | `sample: true` 在发布规范化中拒绝。ready 哈希不一致退出 11。inbox 非白名单或决策 reject 则整次不部署。deploy 前 stale tip 检查失败则不部署、不 ack。 |
| 权限过大 | workflow 拿到多余写权限 | process/ack：`contents: write`。deploy：`contents: read`、`pages: write`、`id-token: write`。CI：`contents: read`。无 `actions: write`。ack 步通过环境注入 `GITHUB_TOKEN`（`${{ github.token }}`），不把上传令牌放进 Actions。 |
| 供应链误用 | 把测试用 git 模拟或注入 transport 带到生产上传 | `createGithubGitDataTransport()` 生产路径关闭。注入 fetch 仅测试。`test/publish/bare-git-sim.mjs` 不得当生产载体。 |

发现新的严重漏洞（令牌泄漏、禁文上了公网、Pages 产物含私密草稿）时：停止当前高危步骤并回报，不绕过上述门禁。

## 3. 明确可接受的风险 / 非目标（Accepted Risks & Out-of-Scope）

> 下列场景已评估为可接受或不适用。Agent **不要**为此增加鉴权弹窗、下线公开页、拒绝合并文档 PR，或把正常日报入库拦下来。

- **公开静态站，无登录态**：不需要会话、CSRF token、WAF 产品或读者账户体系。Pages 对匿名 GET 返回 HTML/CSS/字体是预期行为。
- **仓库与 Pages 本来就是 public**：简报一旦进入 `content/` 即视为可公开。不要把「GitHub 上能看到 JSON」当成泄漏。真正的泄漏是内部 id、路径、令牌、未消毒链接、未准备公开的草稿。
- **简报正文会讨论攻击、CVE、密钥失窃等新闻**：那是公开情报内容，不是本站漏洞。不要因为正文出现 “token”“CVE”“exploit” 就拒绝构建或从页面删除新闻。
- **外链指向第三方**（新闻站、GitHub、X 等）：本站不代理、不预取、不保证第三方可用性。表格链标签截成 12 字是展示规则，不是安全事件。
- **`npm audit` 报依赖 CVE**：记录即可。本任务与日常简报入库都不把「先清零 audit」当成合并门禁，除非用户当次要求升级依赖。
- **`docs/briefings-publish.md` / e2e 清单中的未验证窗口**：stale-tip 通过后到 Pages API 返回之间的间隙、schedule 失败是否通知到人、e2e 清单未勾完。这些是已知缺口，不要在无关 PR 里假装已经修完，也不要因此阻断只改文档或只入日报的交付。
- **Pages `deployment_failed` 且状态接口无原因字段**：按 [pages-deploy-contract.md](pages-deploy-contract.md) 停在已排除项，不编造平台事故结论。
- **本地 `npm test` 通过 ≠ 公网已更新**：可以如实说「构建检查通过，Pages 未在本次验证」。不要为了这句话去改生产 workflow。
- **单人维护、无多用户 RBAC**：不在本仓做操作者角色系统。
- **不防 GitHub 或访客终端被物理接触**：超出本仓。
- **历史 Markdown 镜像**（目前仅 `content/daily/2026-11-05.md`、`2026-11-06.md`、`content/weekly/2026-W45.md`）：站点不渲染它们；它们仍须通过禁文扫描。不要为了「消灭 md」去删这些历史文件，除非用户要求。
- **英文壳层 + 中文正文**：不是信息泄漏。
- **首页展示已公开日报摘要**：预期。
- **Actions 使用固定 SHA 的官方 action**：保持现状；不要在无需求时改 workflow。

## 4. 密钥、外发白名单与安全自检

- **密钥来源（只写名字，不写值）**
  - `BRIEFINGS_PUBLISH_TOKEN`：仅上传进程。`lib/publish/token.js` 只认这个名字；字符类为 `A-Za-z0-9._-`。
  - `GITHUB_TOKEN` / `github.token`：仅 Actions 内置。`.github/workflows/pages.yml` 的 ack 步把它注入 `scripts/briefings-inbox-ack.mjs`；process job 用 checkout 凭据快进 `content/`。deploy job 用 OIDC（`id-token: write`）创建 Pages 部署。
  - 禁止把 `GITHUB_TOKEN`、`GH_TOKEN` 或文件、dotenv、命令行参数当作上传令牌的后备。`test/publish/token-gate.test.mjs` 覆盖「其它名字不能代替上传令牌」。
- **允许的外部端点**
  - 站点自身：`https://yurkingw.github.io/briefings/`
  - 上传 Contents API：`https://api.github.com/repos/yurkingw/briefings/contents/`（`lib/publish/contents-api.js`）
  - 文档记载但生产 Git Data 传输默认关闭：`https://api.github.com`（`lib/publish/transport/github-git-data.js`）
  - Pages 部署：Actions 内 `github.request` 调 GitHub Pages/OIDC，不在浏览器里发生
  - 简报外链：任意 `http:`/`https:`，经 `sanitizeLink`
- **安全验收命令**（完整列表与通过标准见 verify 技能）
  - `npm test`（含 `test/publish/token-gate.test.mjs`、`test/publish/inbox.test.mjs`、`test/publish/pages-diagnostic.test.mjs`，以及 `scripts/check-public.mjs`）
  - 缺 ready 时运行 `node scripts/briefings-upload.mjs --ready /tmp/briefings-verify-missing-ready.json --receipt-dir /tmp/briefings-verify-receipts`，确认非 0 退出且输出不含令牌值
  - 对工作区做密钥形态扫描：不得出现 GitHub PAT 前缀形态，也不得出现把上传令牌变量写成赋值的语句。扫描命令见 `.claude/skills/verify/SKILL.md`
- **日志**：上传与 Pages 诊断只许固定字段。禁止打印令牌、OIDC、原始 GitHub 响应体。
