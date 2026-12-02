// 构建前校验：生成数据与源 MD 一致、关键词映射无重复、文章路由与映射吻合。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseSource, SOURCE_FILE } from './parse-brands.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };

const hasSource = existsSync(SOURCE_FILE);
const md = hasSource ? readFileSync(SOURCE_FILE, 'utf8') : null;
const saved = JSON.parse(readFileSync(join(root, 'src/data/brands.json'), 'utf8')).brands;

if (md) check(JSON.stringify(parseSource(md)) === JSON.stringify(saved), 'brands.json 与源 MD 的解析结果不一致，请运行 npm run data');
else console.log('未找到 source/ 源资料：跳过与源 MD 的一致性比对，只校验已提交的数据。');
check(saved.length === 20, `品牌数量应为 20，实际 ${saved.length}`);
check(new Set(saved.map((b) => b.id)).size === 20, '品牌 ID 不唯一');
saved.forEach((b, i) => {
  check(b.order === i + 1, `${b.id} 顺序应为 ${i + 1}`);
  if (md) check(md.includes(b.promoUrl), `${b.id} 推广链接未在源 MD 中逐字出现`);
  if (md) check(md.includes('`' + b.coupon.code + '`'), `${b.id} 优惠码未在源 MD 中出现`);
  for (const p of b.plans) {
    for (const [k, v] of Object.entries(p.prices)) check(v === null || (typeof v === 'number' && v > 0), `${p.id} ${k} 价格非法（不得为 0 或负数）`);
  }
  if (b.minYearly) check(Math.abs(b.minYearly.perMonth - Math.round((b.minYearly.total / 12) * 100) / 100) < 1e-9, `${b.id} 年付折月计算错误`);
});
check(saved.filter((b) => b.coupon.discountRate === 0.8).length === 19, '应有 19 个用户确认 8 折的优惠码');
check(saved.find((b) => b.id === 'stardream')?.coupon.discountRate === null, '星岛梦折扣应为未确认');

// 关键词映射（从 TS 源文件提取，避免引入 TS 运行时）
const kwSrc = readFileSync(join(root, 'src/data/keywords.ts'), 'utf8');
const routes = [...kwSrc.matchAll(/\{ url: '([^']+)'.*?stage: '(launch|later)'.*?keywords: \[([^\]]*)\] \}/g)].map((m) => ({
  url: m[1],
  stage: m[2],
  keywords: [...m[3].matchAll(/'([^']+)'/g)].map((x) => x[1]),
}));
const allKw = routes.flatMap((r) => r.keywords);
check(routes.length === 46, `关键词路由应为 46 个，实际 ${routes.length}`);
check(allKw.length === 200, `关键词应为 200 个，实际 ${allKw.length}`);
check(new Set(allKw).size === allKw.length, '关键词存在重复主归属');
check(new Set(routes.map((r) => r.url)).size === routes.length, '关键词路由 URL 重复');

// 首发路由必须有对应文章（首页除外）；文章不得占用拓展路由
const articleRoutes = readdirSync(join(root, 'src/content/articles'))
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const m = readFileSync(join(root, 'src/content/articles', f), 'utf8').match(/^route:\s*(\S+)/m);
    const expected = f.replace(/\.md$/, '').replace(/--/g, '/');
    check(m && m[1] === expected, `${f} 的 route 与文件名不一致`);
    return m ? `/${m[1]}/` : null;
  });
for (const r of routes) {
  if (r.url === '/') continue;
  if (r.stage === 'launch') check(articleRoutes.includes(r.url), `首发路由缺少文章：${r.url}`);
  else check(!articleRoutes.includes(r.url), `拓展路由不应已发布：${r.url}`);
}

if (errors.length) {
  console.error('数据校验失败：\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`数据校验通过：20 个品牌、${saved.reduce((n, b) => n + b.plans.length, 0)} 个套餐、46 个路由、200 个关键词、${articleRoutes.length} 篇文章。`);
