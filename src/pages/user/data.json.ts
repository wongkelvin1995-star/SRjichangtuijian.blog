// 个人中心用的只读资料索引：全部来自现有品牌数据与文章，不另建价格数据。
import type { APIRoute } from 'astro';
import { brands, compatForPlan, headlineStatuses, isPromoActive, STATUS_META } from '../../lib/brands';
import { compatRules, COMPAT_SOURCE } from '../../data/compat';
import { getArticles, articleToPage } from '../../lib/pages';
import { siteEvents } from '../../data/site-events';
import { SECTION_LABEL } from '../../lib/site';

const REGIONS: [string, RegExp][] = [
  ['香港', /香港|港/], ['台湾', /台湾|台/], ['日本', /日本|日/], ['新加坡', /新加坡|新/], ['美国', /美国|美/], ['韩国', /韩/],
  ['马来西亚', /马来西亚|马/], ['英国', /英/], ['德国', /德/], ['法国', /法/], ['土耳其', /土耳其/], ['泰国', /泰/],
];

export const GET: APIRoute = async () => {
  const b = brands.map((x) => {
    const net = (label: string) => x.network.find((n) => n.label === label)?.text ?? null;
    const regionText = (net('地区') ?? net('节点') ?? '').replace(/（[^）]*）/g, '');
    return {
      id: x.id,
      name: x.displayName,
      order: x.order,
      positioning: x.positioning,
      checkedAt: x.checkedAt,
      minMonthly: x.minMonthly,
      minYearly: x.minYearly,
      coupon: { code: x.coupon.code, rate: x.coupon.discountRate, status: x.coupon.status, note: x.coupon.note.replace(/^[^；。]*[；。]\s*/, '').replace(/[；;]?\s*以下(为未折扣标价|标价未叠加优惠)。?/, '。').replace(/。。/g, '。') },
      plans: x.plans.map((p) => ({ id: p.id, name: p.name, quota: p.quotaText, prices: p.prices, compat: STATUS_META[compatForPlan(x, p).status].label })),
      lines: net('线路'),
      regionsText: net('地区') ?? net('节点'),
      regions: REGIONS.filter(([, re]) => re.test(regionText)).map(([n]) => n),
      protocol: net('协议'),
      clients: x.clientNote,
      compat: headlineStatuses(x).map((s) => STATUS_META[s].label),
      compatNote: compatRules[x.id].headlineNote ?? compatRules[x.id].restrictions,
      evidence: x.evidence.filter((e) => e.kind === 'third-party').map((e) => e.text.replace(/\s*来源：https?:\/\/\S+/g, '').replace(/https?:\/\/\S+/g, '').trim()),
      promo: isPromoActive(x) ? x.promoUrl : null,
    };
  });
  const articles = (await getArticles()).map((e) => {
    const p = articleToPage(e);
    return { path: p.path, title: e.data.h1, summary: p.summary, section: p.section, sectionLabel: SECTION_LABEL[p.section]?.label ?? '文章', updated: p.updated };
  });
  return new Response(JSON.stringify({ source: COMPAT_SOURCE, brands: b, articles, events: siteEvents }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
