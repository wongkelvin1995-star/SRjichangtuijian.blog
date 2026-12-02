# Shadowrocket 机场推荐（srjichangtuijian.blog）

独立第三方的小火箭选购与苹果设备知识站。Astro 7 + TypeScript，纯静态输出。

## 常用命令

| 命令 | 作用 |
|---|---|
| `npm ci` | 按锁文件安装依赖（Node ≥ 22.23.4） |
| `npm run dev` | 本地开发 |
| `npm run data` | 由 `source/*.md` 重新生成 `src/data/brands.json` |
| `npm run validate` | 校验数据、关键词映射与文章路由 |
| `npm run typecheck` | `astro check` |
| `npm run lint` | ESLint |
| `npm test` | Vitest 单元测试 |
| `npm run build` | 先生成并校验数据，再构建到 `dist/` |
| `npm run preview` | 预览生产构建 |
| `node scripts/crawl-check.mjs <地址>` | 对预览或线上做 HTTP 抓取验收 |
| `node scripts/content-audit.mjs` | 正文内容关卡审计 |
| `node scripts/gen-seo-map.mjs` | 重新生成 `docs/seo-map.md` |

## 目录

```
source/                 私有源资料（不发布）
scripts/                数据解析、校验、抓取验收、内容审计
src/data/               brands.json（生成）、compat.ts、keywords.ts、appstore.ts、diagnostics.ts
src/lib/                数据加载与校验、工具纯函数、页面登记表
src/content/articles/   35 篇正文（Markdown）
src/components/         布局组件、品牌卡、套餐表、数据组件、对比工具
src/pages/              首页、品牌、矩阵、工具、栏目、政策、sitemap、搜索索引
tests/                  单元测试
docs/                   执行指令、写作规范、SEO 映射、证据台账、验收报告
```

## 日常维护

- **更新品牌资料**：替换 `source/` 下的合并 MD → `npm run build`。链接、优惠码、顺序有变化时同步更新 `tests/site.test.ts` 中的期望值。
- **升级兼容性状态**：改 `src/data/compat.ts`，并在 `docs/evidence.md` 记录证据。
- **新增文章**：按 `docs/content-guidelines.md` 在 `src/content/articles/` 新建文件；拓展路由须先在 `src/data/keywords.ts` 把 `stage` 改为 `launch`。
- **启用联系邮箱**：`src/lib/site.ts` 的 `contactEmail`。

部署、Bing 提交与回滚见 `docs/release-report.md`。未经站长授权不要部署、push 或提交搜索引擎。
