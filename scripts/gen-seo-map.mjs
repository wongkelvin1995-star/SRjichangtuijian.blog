// 由 src/data/keywords.ts 与文章 frontmatter 生成 docs/seo-map.md（关键词映射 + 内容清单）。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const kwSrc = readFileSync(join(root, 'src/data/keywords.ts'), 'utf8');
const routes = [...kwSrc.matchAll(/\{ url: '([^']+)', topic: '([^']+)', stage: '(launch|later)'(?:, hostedBy: '([^']+)')?, keywords: \[([^\]]*)\] \}/g)].map((m) => ({
  url: m[1], topic: m[2], stage: m[3], hostedBy: m[4], keywords: [...m[5].matchAll(/'([^']+)'/g)].map((x) => x[1]),
}));
const dir = join(root, 'src/content/articles');
const arts = new Map(readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
  const raw = readFileSync(join(dir, f), 'utf8');
  const g = (k) => (raw.match(new RegExp(`^${k}:\\s*(.+)$`, 'm')) || [])[1]?.trim();
  return ['/' + g('route') + '/', { file: f, title: g('title'), h1: g('h1'), han: (raw.match(/[一-鿿]/g) || []).length }];
}));
const total = routes.reduce((n, r) => n + r.keywords.length, 0);
const launch = routes.filter((r) => r.stage === 'launch');
const later = routes.filter((r) => r.stage === 'later');

let md = `# SEO 关键词映射与内容清单\n\n> 本文件由 \`node scripts/gen-seo-map.mjs\` 生成，数据源为 \`src/data/keywords.ts\` 与文章 frontmatter，请勿手改。\n\n`;
md += `- 原始关键词：${total} 个，每词唯一主归属；主要 URL：${routes.length} 组（首发 ${launch.length}、拓展 ${later.length}）。\n`;
md += `- 关键词不在页面中以清单或编号形式展示，不使用 meta keywords；仅在正文与标题中自然出现。\n`;
md += `- 本站未掌握真实 Bing 搜索量，优先级依据搜索意图；上线后用 Bing Webmaster Tools 的搜索表现数据修订。\n\n`;
md += `## 已发布（首发）\n\n| URL | 页面 title | 源文件 | 汉字数 | 承接关键词 |\n|---|---|---|---:|---|\n`;
for (const r of launch) {
  const a = arts.get(r.url);
  md += `| \`${r.url}\` | ${r.url === '/' ? '小火箭机场推荐｜Shadowrocket 订阅、节点与套餐指南' : a?.title ?? '（缺）'} | ${r.url === '/' ? 'src/pages/index.astro' : a?.file ?? '—'} | ${a?.han ?? '—'} | ${r.keywords.join('；')} |\n`;
}
md += `\n## 暂未发布（证据充分后拓展）\n\n这些 URL 当前不生成页面（访问返回 404，不在 sitemap 中），其意图由“承接页”中的一节自然回答。取得证据后再建独立页，并把承接页中的段落改为摘要 + 链接。\n\n| 计划 URL | 主题 | 当前承接页 | 关键词 | 发布所需证据 |\n|---|---|---|---|---|\n`;
const need = {
  '/research/2026/': '当年的实测或带日期的官方资料',
  '/buy/trial/': '各品牌试用/退款规则的官方页面或客服书面答复',
  '/research/reputation/': '可追溯来源与日期的用户反馈样本',
  '/scenes/ai/': '授权账户下的实际访问记录与平台地区政策出处',
  '/scenes/video/': '授权账户下的实际访问记录与平台地区政策出处',
  '/scenes/gaming/': '自有延迟/丢包测试记录',
  '/scenes/work/': '工作场景的实际使用记录',
  '/scenes/study/': '学生套餐的官方资格说明',
  '/nodes/regions/': '各地区节点的自有测试数据',
  '/help/service-risk/': '有来源、日期、核查状态的事件记录',
};
for (const r of later) md += `| \`${r.url}\` | ${r.topic} | \`${r.hostedBy}\` | ${r.keywords.join('；')} | ${need[r.url] ?? '—'} |\n`;
md += `\n## 非关键词承接页面\n\n| URL | 用途 | 索引 |\n|---|---|---|\n| \`/brands/\`、\`/brands/<id>/\`（20 个） | 品牌档案 | index |\n| \`/compatibility/\` | 订阅兼容性矩阵 | index |\n| \`/tools/\`、\`/tools/match/\`、\`/tools/price/\`、\`/tools/traffic/\`、\`/tools/diagnostics/\` | 工具 | index |\n| \`/guide/\`、\`/help/\`、\`/research/\`、\`/devices/\` | 栏目页 | index |\n| \`/about/\`、\`/privacy/\` | 政策页 | index |\n| \`/contact/\` | 联系与纠错 | noindex（联系邮箱未确认前） |\n| \`/search/\` | 站内搜索 | noindex |\n| \`/404/\` | 错误页 | noindex |\n`;
writeFileSync(join(root, 'docs/seo-map.md'), md, 'utf8');
console.log(`已生成 docs/seo-map.md：${routes.length} 组、${total} 词`);
