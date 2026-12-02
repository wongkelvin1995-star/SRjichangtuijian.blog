// 全站页面登记表：sitemap、搜索索引、相关阅读、栏目列表共用同一来源。
import { getCollection, type CollectionEntry } from 'astro:content';
import { brands } from './brands';
import { toPath, SITE } from './site';

export interface PageInfo {
  path: string; // '/guide/import/'
  title: string;
  description: string;
  summary: string;
  section: string;
  indexable: boolean;
  updated: string; // YYYY-MM-DD
  kind: 'home' | 'article' | 'brand' | 'tool' | 'hub' | 'policy' | 'utility';
}

const D = '2026-12-01';

export const staticPages: PageInfo[] = [
  { path: '/', title: '小火箭机场推荐｜Shadowrocket 订阅、节点与套餐指南', description: '面向 iPhone、iPad 等苹果设备用户的小火箭机场选购指南，整理20家机场套餐、优惠码、订阅兼容性、线路资料、正版下载及故障排查知识。', summary: '选购与兼容性总览。', section: 'home', indexable: true, updated: D, kind: 'home' },
  { path: '/brands/', title: '20 家机场品牌档案｜套餐、优惠码与小火箭兼容线索', description: '按编辑展示顺序整理 20 家机场的品牌档案：公开档案中的套餐标价、优惠码状态、线路说明与 Shadowrocket 订阅兼容线索，每条都标注证据状态与来源局限。', summary: '20 家机场的套餐、优惠码与兼容线索档案。', section: 'brands', indexable: true, updated: D, kind: 'hub' },
  { path: '/compatibility/', title: 'Shadowrocket 订阅兼容性矩阵｜按套餐标注证据状态', description: '按品牌与套餐逐条列出 Shadowrocket 订阅兼容性的证据状态：已实测、官方明确支持、公开资料提及、条件申请、历史限制或资料冲突、未确认，并附来源与限制说明。', summary: '按套餐查看小火箭订阅兼容证据，未知不当作支持。', section: 'subscriptions', indexable: true, updated: D, kind: 'tool' },
  { path: '/tools/', title: '小火箭选购与排障工具箱｜匹配、计算、估算、自查', description: '本站提供的本地小工具：选购匹配助手、价格计算器、流量估算器、故障自查助手，以及订阅兼容性矩阵与套餐对比。全部在浏览器本地运行，不收集订阅或账号信息。', summary: '匹配、价格、流量、自查四个本地工具。', section: 'tools', indexable: true, updated: D, kind: 'hub' },
  { path: '/tools/match/', title: '小火箭机场选购匹配助手｜按预算、流量与兼容性筛选', description: '输入月均预算、付费周期和所需流量，从 20 家机场的公开档案套餐中筛选；只有取得兼容证据的套餐才进入匹配结果，未确认的单独列出，没有匹配时如实提示。', summary: '按预算、周期、流量筛选，未确认兼容的单独列出。', section: 'tools', indexable: true, updated: D, kind: 'tool' },
  { path: '/tools/price/', title: '机场套餐价格计算器｜原价、折后价与折合月价', description: '输入套餐金额、月数和可适用的折扣，计算原价、折后价、折合每月价格与节省金额。结果只是算术换算，不代表结算页的实际价格或优惠码一定可用。', summary: '算原价、折后、折月与节省，不是结算承诺。', section: 'tools', indexable: true, updated: D, kind: 'tool' },
  { path: '/tools/traffic/', title: '流量估算器｜按速率与时长估算每月用量（GB 与 GiB）', description: '按平均速率、每天使用时长和天数估算流量消耗，同时给出十进制 GB 与二进制 GiB 两种结果，并附常见使用场景的换算示例，帮助判断该选多大的流量档位。', summary: '速率 × 时长换算流量，区分 GB 与 GiB。', section: 'tools', indexable: true, updated: D, kind: 'tool' },
  { path: '/tools/diagnostics/', title: '小火箭故障自查助手｜一步步定位连接与订阅问题', description: '通过几个本地问答，区分本地网络、套餐到期、订阅权限、订阅格式与 DNS 等原因，并给出对应的排查步骤。不联网检测、不需要填写订阅链接或账号。', summary: '本地问答决策树，定位网络、到期、权限、格式、DNS 问题。', section: 'tools', indexable: true, updated: D, kind: 'tool' },
  { path: '/guide/', title: 'Shadowrocket 教程路线｜从安装到规则与 DNS', description: '按使用顺序排列的小火箭教程：认识应用、安装、新手上手、导入与更新订阅、节点切换、代理模式与规则、DNS 设置，以及协议兼容知识。', summary: '按使用顺序排列的小火箭教程。', section: 'guide', indexable: true, updated: D, kind: 'hub' },
  { path: '/help/', title: '小火箭帮助中心｜连接失败、超时、订阅与 DNS 排查', description: '小火箭常见故障的分层排查：无法连接、节点超时、订阅导入或更新失败、速度慢与断开、流量耗尽与过期、DNS 错误，并提供本地故障自查助手。', summary: '常见故障的分层排查入口。', section: 'help', indexable: true, updated: D, kind: 'hub' },
  { path: '/research/', title: '小火箭线路研究｜稳定性、速度与专线资料解读', description: '解释如何看待机场的稳定性、速度、延迟与线路类型：指标含义、第三方测试记录的读法与局限，以及为什么本站不发布没有自有实测支撑的排名。', summary: '稳定性、速度、线路类型的方法与证据解读。', section: 'research', indexable: true, updated: D, kind: 'hub' },
  { path: '/devices/', title: '苹果设备中心｜iPhone、iPad、Mac 使用小火箭的要点', description: '按设备整理 Shadowrocket 的使用要点：iOS 选购总览、iPhone 的蜂窝与流量、iPad 的多设备与大屏、Mac 的兼容情况，以及商店页面记录的设备支持信息。', summary: 'iPhone、iPad、Mac 各自的使用要点。', section: 'devices', indexable: true, updated: D, kind: 'hub' },
  { path: '/about/', title: '编辑政策、资料来源与推广披露｜关于本站', description: '说明本站的独立第三方身份、编辑展示顺序的含义、资料来源与核实方式、兼容性证据标准、商业推广关系披露，以及纠错与更新原则。', summary: '编辑政策、来源与推广披露。', section: 'policy', indexable: true, updated: D, kind: 'policy' },
  { path: '/privacy/', title: '隐私说明｜本站不收集订阅、账号与测速数据', description: '本站是静态网站：站内工具全部在浏览器本地运行，不要求也不保存订阅链接、账号、密码或 IP；本页说明外部链接、服务器日志与本地存储的处理方式。', summary: '本站如何对待你的数据。', section: 'policy', indexable: true, updated: D, kind: 'policy' },
  { path: '/contact/', title: '联系与纠错｜提交资料更正与证据', description: '发现价格、套餐、优惠码或兼容性信息有误？本页说明提交纠错时需要提供的内容、本站的核实流程，以及哪些信息请不要发送给我们。', summary: '如何提交纠错与证据。', section: 'policy', indexable: SITE.contactEmail !== null, updated: D, kind: 'policy' },
  { path: '/search/', title: '站内搜索｜Shadowrocket 机场推荐', description: '搜索本站的教程、帮助、品牌档案与工具页面。搜索在浏览器本地完成，不会把你输入的内容发送到服务器。', summary: '站内搜索。', section: 'utility', indexable: false, updated: D, kind: 'utility' },
];

export const brandPages: PageInfo[] = brands.map((b) => ({
  path: `/brands/${b.id}/`,
  title: `${b.displayName}机场档案｜套餐价格、优惠码与小火箭订阅线索`,
  description: `${b.displayName}的公开档案整理：${b.plans.length} 个套餐的历史标价、优惠码 ${b.coupon.code} 的状态与限制、线路说明、第三方测试记录，以及按套餐标注的 Shadowrocket 订阅兼容证据。`,
  summary: b.positioning ?? '品牌档案',
  section: 'brands',
  indexable: true,
  updated: b.checkedAt ?? D,
  kind: 'brand',
}));

const iso = (d: Date) => d.toISOString().slice(0, 10);

export const articleToPage = (e: CollectionEntry<'articles'>): PageInfo => ({
  path: toPath(e.data.route),
  title: e.data.title,
  description: e.data.description,
  summary: e.data.summary,
  section: e.data.section,
  indexable: true,
  updated: iso(e.data.updated),
  kind: 'article',
});

export async function getArticles() {
  return getCollection('articles');
}

export async function getAllPages(): Promise<PageInfo[]> {
  const articles = (await getArticles()).map(articleToPage);
  return [...staticPages, ...articles, ...brandPages];
}

export async function pageMap(): Promise<Map<string, PageInfo>> {
  return new Map((await getAllPages()).map((p) => [p.path, p]));
}

/** 栏目内文章的固定阅读顺序 */
export const SECTION_ORDER: Record<string, string[]> = {
  guide: ['guide/what-is-shadowrocket', 'guide/install', 'guide/start', 'guide/import', 'guide/update-subscription', 'guide/select-node', 'guide/rules', 'guide/dns', 'protocols', 'compare/clients'],
  help: ['help/connect', 'help/timeout', 'help/subscription', 'help/speed', 'help/quota', 'help/dns', 'safety', 'safety/free'],
  research: ['research/stability', 'research/speed', 'research/lines', 'nodes'],
  devices: ['devices/ios', 'devices/iphone', 'devices/ipad', 'devices/mac', 'download'],
  prices: ['prices', 'prices/budget', 'prices/billing', 'coupons', 'buy', 'compare'],
  subscriptions: ['subscriptions', 'subscriptions/format', 'guide/import', 'guide/update-subscription', 'help/subscription'],
};

/** 文章左侧栏使用哪一组导航 */
export const SIDE_GROUP: Record<string, keyof typeof SECTION_ORDER> = {
  guide: 'guide', protocols: 'guide', help: 'help', safety: 'help', research: 'research', nodes: 'research',
  devices: 'devices', download: 'devices', prices: 'prices', buy: 'prices', compare: 'prices', subscriptions: 'subscriptions',
};
