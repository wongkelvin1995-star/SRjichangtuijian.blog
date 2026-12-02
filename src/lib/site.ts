export const SITE = {
  origin: 'https://srjichangtuijian.blog',
  name: 'Shadowrocket 机场推荐',
  shortName: 'SR 机场推荐',
  locale: 'zh-CN',
  editor: '本站编辑部',
  launched: '2026-12-01',
  /** 站长确认的纠错邮箱；未确认前为 null，联系页保持 noindex */
  contactEmail: null as string | null,
  appStoreUrl: 'https://apps.apple.com/us/app/shadowrocket/id932747118',
  home: {
    title: '小火箭机场推荐｜Shadowrocket 订阅、节点与套餐指南',
    h1: 'Shadowrocket 机场推荐 · 小火箭订阅与节点指南',
    description:
      '面向 iPhone、iPad 等苹果设备用户的小火箭机场选购指南，整理20家机场套餐、优惠码、订阅兼容性、线路资料、正版下载及故障排查知识。',
  },
} as const;

export const abs = (path: string) => SITE.origin + (path.startsWith('/') ? path : `/${path}`);

/** 'guide/import' | '/guide/import/' | '' → '/guide/import/' */
export const toPath = (route: string) => {
  const r = route.replace(/^\/+|\/+$/g, '');
  return r ? `/${r}/` : '/';
};

export const NAV = [
  { href: '/', label: '首页' },
  { href: '/compare/', label: '机场对比' },
  { href: '/subscriptions/', label: '订阅中心' },
  { href: '/prices/', label: '价格' },
  { href: '/download/', label: '正版下载' },
  { href: '/devices/', label: '苹果设备' },
  { href: '/guide/', label: '教程' },
  { href: '/help/', label: '帮助' },
  { href: '/user/', label: '个人中心' },
] as const;

export const SECTION_LABEL: Record<string, { label: string; href: string }> = {
  guide: { label: '教程', href: '/guide/' },
  help: { label: '帮助中心', href: '/help/' },
  research: { label: '线路研究', href: '/research/' },
  devices: { label: '苹果设备', href: '/devices/' },
  prices: { label: '价格', href: '/prices/' },
  subscriptions: { label: '订阅中心', href: '/subscriptions/' },
  compare: { label: '机场对比', href: '/compare/' },
  safety: { label: '安全与避坑', href: '/safety/' },
  download: { label: '正版下载', href: '/download/' },
  buy: { label: '购买前检查', href: '/buy/' },
  nodes: { label: '节点', href: '/nodes/' },
  protocols: { label: '协议', href: '/protocols/' },
  brands: { label: '品牌档案', href: '/brands/' },
  tools: { label: '工具', href: '/tools/' },
};
