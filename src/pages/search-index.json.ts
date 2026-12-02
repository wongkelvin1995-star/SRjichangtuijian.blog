// 构建时生成全站搜索索引（正文 + 品牌资料）。
import type { APIRoute } from 'astro';
import { getArticles, staticPages, brandPages, articleToPage } from '../lib/pages';
import { brands } from '../lib/brands';
import { SECTION_LABEL } from '../lib/site';
import type { SearchDoc } from '../lib/tools';

const stripMd = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`|_~-]{1,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const GET: APIRoute = async () => {
  const docs: SearchDoc[] = [];
  for (const p of staticPages.filter((x) => x.indexable)) {
    docs.push({ url: p.path, title: p.title.split('｜')[0], description: p.description, section: SECTION_LABEL[p.section]?.label ?? '本站', body: p.description });
  }
  for (const e of await getArticles()) {
    const p = articleToPage(e);
    docs.push({ url: p.path, title: e.data.h1, description: p.description, section: SECTION_LABEL[p.section]?.label ?? '文章', body: stripMd(e.body ?? '') });
  }
  for (const b of brands) {
    const p = brandPages.find((x) => x.path === `/brands/${b.id}/`)!;
    const body = [
      b.displayName, b.english, b.alias, b.positioning, `优惠码 ${b.coupon.code}`,
      b.plans.map((pl) => `${pl.name} ${pl.quotaText}`).join(' '),
      b.network.map((n) => `${n.label} ${n.text}`).join(' '),
      b.clientNote,
    ].filter(Boolean).join(' ').replace(/https?:\/\/\S+/g, '');
    docs.push({ url: p.path, title: `${b.displayName}机场档案`, description: p.description, section: '品牌档案', body });
  }
  return new Response(JSON.stringify(docs), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
