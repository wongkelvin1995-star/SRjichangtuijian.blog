// App Store 美区 Shadowrocket 商店页面的核对记录。
// 只记录 2026-12-01 抓取页面时逐字可见的字段；其他地区、之后的版本与价格以商店页面当前显示为准。
export const APPSTORE = {
  url: 'https://apps.apple.com/us/app/shadowrocket/id932747118',
  storefront: '美国区（US）',
  checkedAt: '2026-12-01',
  name: 'Shadowrocket',
  subtitle: 'Rule based proxy utility',
  seller: 'Shadow Launch Technology Limited',
  price: '$2.99',
  category: 'Utilities（工具）',
  devices: ['iPhone', 'iPad', 'Mac', 'Apple TV'],
  versionSeen: '2.2.93',
  size: '55.8 MB',
  ageRating: '4+',
  privacy: '商店隐私标签显示：开发者不从此 App 收集任何数据（Data Not Collected）',
  serverStatement:
    'Shadowrocket is a standalone networking utility and does not include any proxy services or server resources. Users are responsible for providing their own configurations.',
  serverStatementZh: '商店页面的版本说明写明：Shadowrocket 是独立的网络工具，不包含任何代理服务或服务器资源，配置由用户自行提供。',
  /** 未能从页面逐字确认的字段，不在站内当作事实展示 */
  unverified: ['各设备最低系统版本', '是否要求 Apple 芯片', '是否含 App 内购买', '其他地区商店的价格与上架状态'],
} as const;
