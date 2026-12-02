// 只收录 canonical、可索引的 URL；lastmod 取各页的实质更新日期。
import type { APIRoute } from 'astro';
import { getAllPages } from '../lib/pages';
import { abs } from '../lib/site';

export const GET: APIRoute = async () => {
  const pages = (await getAllPages()).filter((p) => p.indexable);
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    pages.map((p) => `  <url><loc>${abs(p.path)}</loc><lastmod>${p.updated}</lastmod></url>`).join('\n') +
    `\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
