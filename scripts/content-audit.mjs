// 内容关卡审计：字数、外链、红线词、关键词自然覆盖、近重复度。node scripts/content-audit.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src/content/articles');
const kwSrc = readFileSync(join(root, 'src/data/keywords.ts'), 'utf8');
const routes = [...kwSrc.matchAll(/\{ url: '([^']+)'.*?stage: '(launch|later)'(?:, hostedBy: '([^']+)')?.*?keywords: \[([^\]]*)\] \}/g)].map((m) => ({
  url: m[1], stage: m[2], hostedBy: m[3], keywords: [...m[4].matchAll(/'([^']+)'/g)].map((x) => x[1]),
}));
const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const RED = [/(?<![不非无]|不是|没有|都不是|一条是|写成|存在“)本站实测/, /(?<!不给出“这家|没有|未|不能说|不)确认支持(小火箭|shadowrocket)/i, /永久稳定|秒开|最强|神器|100%|百分之百/, /免费节点分享|共享账号[:：]/];

const arts = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
  const raw = readFileSync(join(dir, f), 'utf8');
  const [, fm, body] = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const route = '/' + fm.match(/^route:\s*(\S+)/m)[1] + '/';
  const han = (body.match(/[一-鿿]/g) || []).length;
  const ext = [...body.matchAll(/https?:\/\/[^\s)）`]+/g)].map((m) => m[0]).filter((u) => !/example\.(com|org|net)/.test(u));
  const badExt = ext.filter((u) => !u.startsWith('https://apps.apple.com/'));
  const internal = [...body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1]);
  const red = RED.filter((r) => r.test(body)).map(String);
  const text = norm(body.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[#>*`|_-]/g, ''));
  const grams = new Set();
  for (let i = 0; i < text.length - 7; i += 2) grams.add(text.slice(i, i + 8));
  return { f, route, han, badExt, internal, red, text: norm(fm + body), grams };
});

let fail = 0;
console.log('路由 | 汉字数 | 内链 | 关键词覆盖');
for (const a of arts.sort((x, y) => x.route.localeCompare(y.route))) {
  const r = routes.find((x) => x.url === a.route);
  const own = r ? r.keywords : [];
  const hit = own.filter((k) => a.text.includes(norm(k)));
  const miss = own.filter((k) => !a.text.includes(norm(k)));
  console.log(`${a.route} | ${a.han} | ${a.internal.length} | ${hit.length}/${own.length}${miss.length ? ' 缺：' + miss.join('、') : ''}`);
  if (a.badExt.length) { fail++; console.log(`  ✗ 非 App Store 外链：${a.badExt.join(' ')}`); }
  if (a.red.length) { fail++; console.log(`  ✗ 红线词：${a.red.join(' ')}`); }
  if (a.han < 550) { fail++; console.log('  ✗ 正文过短'); }
}
const later = routes.filter((r) => r.stage === 'later' && r.hostedBy !== '/');
console.log('\n拓展意图在承接页中的自然覆盖：');
for (const r of later) {
  const host = arts.find((a) => a.route === r.hostedBy);
  const hit = r.keywords.filter((k) => host && (host.text.includes(norm(k)) || norm(k).replace('小火箭', '').split(/(?=机场|节点)/).every((t) => host.text.includes(t))));
  console.log(`${r.url} → ${r.hostedBy}：${hit.length}/${r.keywords.length}`);
}
let maxSim = { v: 0 };
for (let i = 0; i < arts.length; i++) for (let j = i + 1; j < arts.length; j++) {
  const A = arts[i].grams, B = arts[j].grams;
  let inter = 0;
  for (const g of A) if (B.has(g)) inter++;
  const v = inter / Math.min(A.size, B.size);
  if (v > maxSim.v) maxSim = { v, a: arts[i].route, b: arts[j].route };
  if (v > 0.25) { fail++; console.log(`  ✗ 近重复 ${(v * 100).toFixed(1)}%：${arts[i].route} ↔ ${arts[j].route}`); }
}
console.log(`\n文章 ${arts.length} 篇；最高两两重合度 ${(maxSim.v * 100).toFixed(1)}%（${maxSim.a} ↔ ${maxSim.b}，阈值 25%）`);
console.log(fail ? `发现 ${fail} 个问题` : '内容审计通过');
process.exit(fail ? 1 : 0);
