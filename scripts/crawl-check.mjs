// 对生产预览做 HTTP 抓取验收：node scripts/crawl-check.mjs [baseUrl]
// 检查：状态码、title/H1 唯一、canonical、noindex、占位词、内部链接、sitemap 一致性、真实 404、推广链接 rel。
const base = (process.argv[2] || 'http://localhost:4321').replace(/\/$/, '');
const ORIGIN = 'https://srjichangtuijian.blog';
const problems = [];
const warn = [];
const bad = (m) => problems.push(m);

const get = async (path) => {
  const res = await fetch(base + path, { redirect: 'manual' });
  return { status: res.status, text: await res.text(), type: res.headers.get('content-type') || '' };
};
const attr = (tag, name) => (tag.match(new RegExp(`${name}="([^"]*)"`)) || [])[1];
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#38;/g, '&').replace(/&#x26;/g, '&');
const textOf = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const sm = await get('/sitemap.xml');
if (sm.status !== 200) bad(`sitemap.xml 状态 ${sm.status}`);
const sitemapPaths = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, ''));
if (new Set(sitemapPaths).size !== sitemapPaths.length) bad('sitemap 存在重复 URL');

const queue = ['/', '/search/', '/contact/', ...sitemapPaths];
const seen = new Map();
const titles = new Map();
const h1s = new Map();
const external = new Map();
let promoCount = 0;

while (queue.length) {
  const path = queue.shift();
  if (seen.has(path)) continue;
  const r = await get(path);
  seen.set(path, r.status);
  if (r.status !== 200) { bad(`${path} 状态 ${r.status}`); continue; }
  if (!r.type.includes('text/html')) continue;
  const html = r.text;
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const desc = attr((html.match(/<meta name="description"[^>]*>/) || [''])[0], 'content');
  const robots = attr((html.match(/<meta name="robots"[^>]*>/) || [''])[0], 'content') || '';
  const canonical = attr((html.match(/<link rel="canonical"[^>]*>/) || [''])[0], 'href');
  const noindex = robots.includes('noindex');
  if (!/<html lang="zh-CN"/.test(html)) bad(`${path} 缺少 lang=zh-CN`);
  if (!/name="viewport"/.test(html)) bad(`${path} 缺少 viewport`);
  if (!title) bad(`${path} 缺少 title`);
  if (h1.length !== 1) bad(`${path} H1 数量为 ${h1.length}`);
  if (!desc || desc.length < 30) bad(`${path} description 过短或缺失`);
  if (!noindex) {
    if (canonical !== ORIGIN + path) bad(`${path} canonical 不正确：${canonical}`);
    if (titles.has(title)) bad(`title 重复：${path} 与 ${titles.get(title)}`); else titles.set(title, path);
    if (h1[0] && h1s.has(h1[0])) bad(`H1 重复：${path} 与 ${h1s.get(h1[0])}`); else if (h1[0]) h1s.set(h1[0], path);
    if (!sitemapPaths.includes(path)) bad(`${path} 可索引但不在 sitemap`);
    const body = textOf((html.match(/<main[\s\S]*<\/main>/) || [''])[0]);
    if (body.length < 400) bad(`${path} 正文过短（${body.length} 字符）`);
  } else if (sitemapPaths.includes(path)) bad(`${path} 为 noindex 却在 sitemap 中`);
  if (/TODO|lorem ipsum|待补充|占位文本|undefined|\[object Object\]|NaN/i.test(textOf(html))) bad(`${path} 含占位或异常文本`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { bad(`${path} JSON-LD 无法解析`); }
  }
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>/g)) {
    const href = decode(m[1]);
    if (href.startsWith('/')) {
      const p = href.split('#')[0].split('?')[0];
      if (p && !seen.has(p) && !queue.includes(p)) queue.push(p);
      if (p && !p.endsWith('/') && !/\.(xml|json|svg|txt)$/.test(p)) bad(`${path} 内链缺少尾斜线：${href}`);
    } else if (/^https?:/.test(href)) {
      const rel = attr(m[0], 'rel') || '';
      const isStore = href.startsWith('https://apps.apple.com/');
      if (!isStore) {
        promoCount++;
        if (!(rel.includes('sponsored') && rel.includes('nofollow') && rel.includes('noopener'))) bad(`${path} 外链 rel 不完整：${href} [${rel}]`);
        if (attr(m[0], 'target') !== '_blank') bad(`${path} 推广链接未在新窗口打开：${href}`);
      } else if (attr(m[0], 'target') === '_blank' && !rel.includes('noopener')) bad(`${path} App Store 链接缺少 noopener`);
      external.set(href, (external.get(href) || 0) + 1);
    } else if (!href.startsWith('#') && !href.startsWith('mailto:')) warn.push(`${path} 非常规链接：${href}`);
  }
}

for (const p of sitemapPaths) if (seen.get(p) !== 200) bad(`sitemap 中的 ${p} 未返回 200`);
const nf = await get('/this-page-does-not-exist-xyz/');
if (nf.status !== 404) bad(`不存在的路径返回 ${nf.status} 而非 404`);
const rb = await get('/robots.txt');
if (rb.status !== 200 || !rb.text.includes('Sitemap: ' + ORIGIN + '/sitemap.xml')) bad('robots.txt 缺失或未声明 sitemap');
for (const later of ['/research/2026/', '/buy/trial/', '/scenes/ai/', '/nodes/regions/', '/help/service-risk/']) {
  const r = await get(later);
  if (r.status !== 404) bad(`未发布的拓展路由 ${later} 返回 ${r.status}`);
}

const html200 = [...seen].filter(([, s]) => s === 200).length;
console.log(`抓取页面/资源：${seen.size}（200：${html200}）；sitemap URL：${sitemapPaths.length}；唯一 title：${titles.size}；唯一 H1：${h1s.size}`);
console.log(`外部链接：${external.size} 个不同地址（推广链接出现 ${promoCount} 次）`);
for (const [u, n] of external) console.log(`  ${n}× ${u}`);
if (warn.length) console.log('提示：\n- ' + warn.join('\n- '));
if (problems.length) { console.error(`\n发现 ${problems.length} 个问题：\n- ` + problems.join('\n- ')); process.exit(1); }
console.log('\n抓取验收通过：未发现问题。');
