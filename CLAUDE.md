# SRjichangtuijian.blog 项目规则

- 本站为独立 Shadowrocket 机场推荐、苹果设备与订阅兼容性知识站。不是官方站。
- 执行前完整阅读 `docs/srjichangtuijian.blog_ClaudeCode全站开发与BingSEO执行指令.md` 及 `source/20家机场核心资料_推广链接完整版.md`。保留用户现有代码、指定推广链接和前12编辑排序。
- 实现真实页面、静态可抓取正文、独立搜索意图及工具。200关键词采用映射，不做重复页。无证据不发布空壳、不虚构测试、价格、优惠、兼容性或版本。
- 兼容性按套餐和证据标注；官方 iOS 客户端不等于 Shadowrocket；灵动云第三方订阅仅破晓/凌霄可向客服申请，具体兼容性待核实；星岛梦折扣在源 MD 中未确认，2026-12-02 站长确认 nmw888 已核验可用、为 8 折（见 `src/lib/brands.ts` 的 `COUPON_OVERRIDES`）。
- 执行实际 build、typecheck、lint、单元测试、生产预览和可用浏览器检查，记录真实结果。无权限不擅自部署、push、修改 DNS、提交 Bing。
- 已有 CLAUDE.md 时合并必要规则，保留项目原规范，不覆盖用户文件。

## 工程约定（实现后补充）

- 技术栈：Astro 7 + TypeScript，纯静态输出（`dist/`），无服务端。Node ≥ 22.23.4。
- 唯一数据源：`source/*.md` →（`npm run data`）→ `src/data/brands.json`。不要手改 JSON，也不要改写源 MD；`npm run build` 会先重新生成并校验。
- 兼容性证据在 `src/data/compat.ts`；只有 `tested` / `official` 计入“确认兼容”，升级状态必须有对应证据并更新 `docs/evidence.md`。
- 关键词映射在 `src/data/keywords.ts`（200 词 / 46 URL）；`stage: 'later'` 的路由不得建页，除非取得证据。改动后运行 `node scripts/gen-seo-map.mjs`。
- 文章在 `src/content/articles/`（文件名 = 路由把 `/` 换成 `--`），写作规范见 `docs/content-guidelines.md`。
- 推广链接只由模板从数据层渲染（`rel="sponsored nofollow noopener"`、新窗口）；正文 Markdown 不写推广链接。目的品牌未核验的品牌列在 `src/lib/brands.ts` 的 `PROMO_UNVERIFIED`。
- 引用来源站点只显示域名文字，不加超链接；不添加其他博客站群互链。
- 提交前依次运行：`npm run typecheck`、`npm run lint`、`npm test`、`npm run build`、`node scripts/content-audit.mjs`，预览后 `node scripts/crawl-check.mjs <预览地址>`。
- `source/` 与 `docs/` 不在 `public/` 下，不会被发布。
- 在 Windows PowerShell 5.1 中，中文弯引号 “ ” 会被当作字符串定界符；改含弯引号的文本请用编辑工具而不是 shell 替换。
- 个人中心（`/user/*`，12 页）是游客模式：数据只在浏览器 localStorage（键 `sr-user-v1`），无账号系统；页面一律 noindex、不进 sitemap。纯逻辑在 `src/lib/user.ts`，全站联动在 `src/scripts/user-global.ts`，页面渲染在 `src/scripts/user-app.ts`，站内资料来自构建生成的 `/user/data.json`。不得加入假登录、假注册、随机价格曲线或虚构通知；站内通知只登记在 `src/data/site-events.ts` 的真实事件。
- 兼容性状态现为七种（新增“需联系客服”），顺序以 `src/data/compat.ts` 的 `STATUS_ORDER` 为准。
