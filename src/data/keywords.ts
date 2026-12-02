// 200 个原始关键词 → 46 个主要承接 URL 的唯一映射（来自执行指令原表，保留原词、无编号）。
// stage: launch = 首发候选；later = 证据充分后拓展（当前不生成页面，由 hostedBy 页面自然承接）。
export type Stage = 'launch' | 'later';

export interface KeywordRoute {
  url: string;
  topic: string;
  stage: Stage;
  /** 拓展页未发布期间，自然回答这些意图的已发布页面 */
  hostedBy?: string;
  keywords: string[];
}

export const keywordRoutes: KeywordRoute[] = [
  { url: '/', topic: '小火箭机场推荐 · 选购与兼容性总览', stage: 'launch', keywords: ['小火箭机场推荐', 'Shadowrocket 机场推荐', '小火箭机场', 'Shadowrocket 机场', '小火箭梯子', '小火箭 VPN', 'SR 机场推荐'] },
  { url: '/nodes/', topic: '小火箭节点推荐与节点选择', stage: 'launch', keywords: ['小火箭节点', '小火箭节点推荐'] },
  { url: '/subscriptions/', topic: '小火箭订阅选购指南', stage: 'launch', keywords: ['小火箭订阅', '小火箭订阅推荐'] },
  { url: '/guide/what-is-shadowrocket/', topic: 'Shadowrocket 是什么', stage: 'launch', keywords: ['Shadowrocket', '小火箭', '小火箭是什么', 'Shadowrocket 是什么', 'SR 机场是什么意思', '小火箭和机场的区别', '小火箭和 VPN 的区别'] },
  { url: '/compare/', topic: '小火箭机场对比与编辑推荐', stage: 'launch', keywords: ['小火箭机场排行榜', '小火箭机场哪个好', '小火箭机场对比', '小火箭机场怎么选'] },
  { url: '/research/2026/', topic: '2026 小火箭机场资料与年度选购记录', stage: 'later', hostedBy: '/', keywords: ['小火箭机场推荐2026', 'Shadowrocket 机场推荐2026'] },
  { url: '/devices/ios/', topic: '苹果及 iOS 机场选购', stage: 'launch', keywords: ['苹果机场推荐', 'iOS 机场推荐', '小火箭科学上网', '苹果 VPN 推荐', 'iOS VPN 推荐', '苹果梯子推荐', 'iOS 梯子推荐', '苹果科学上网', 'iOS 科学上网', '苹果手机机场推荐', '苹果节点推荐', '苹果订阅机场', 'iOS 节点购买', '苹果稳定 VPN', '苹果高速 VPN', '苹果代理软件推荐', '苹果网络代理工具'] },
  { url: '/buy/', topic: '小火箭机场与订阅购买前检查', stage: 'launch', keywords: ['小火箭机场购买', '小火箭节点购买', '小火箭订阅购买', '小火箭付费机场', 'Shadowrocket 节点购买', 'Shadowrocket 订阅购买', '小火箭怎么购买节点'] },
  { url: '/prices/', topic: '小火箭机场套餐与价格研究', stage: 'launch', keywords: ['小火箭机场套餐', '小火箭机场价格', 'Shadowrocket 机场价格', 'Shadowrocket 机场套餐', '小火箭订阅多少钱'] },
  { url: '/coupons/', topic: '小火箭机场优惠码与限制', stage: 'launch', keywords: ['小火箭机场优惠码', 'Shadowrocket 机场优惠码'] },
  { url: '/prices/budget/', topic: '小火箭低预算与性价比选购', stage: 'launch', keywords: ['小火箭便宜机场', '小火箭高性价比机场'] },
  { url: '/prices/billing/', topic: '小火箭月付年付与按量套餐', stage: 'launch', keywords: ['小火箭机场年付', '小火箭机场月付', '小火箭机场不限时流量', '小火箭机场按量付费', '小火箭大流量机场'] },
  { url: '/buy/trial/', topic: '小火箭机场试用与退款检查', stage: 'later', hostedBy: '/buy/', keywords: ['小火箭机场试用'] },
  { url: '/research/stability/', topic: '小火箭稳定性与晚高峰研究', stage: 'launch', keywords: ['小火箭稳定机场推荐', '小火箭优质机场推荐', 'Shadowrocket 稳定机场', '小火箭长期稳定机场', '小火箭晚高峰稳定机场'] },
  { url: '/research/speed/', topic: '小火箭速度、延迟与测试解读', stage: 'launch', keywords: ['小火箭高速机场推荐', '小火箭低延迟机场', 'Shadowrocket 高速机场', 'Shadowrocket 低延迟节点', '小火箭机场测评', '小火箭节点测速'] },
  { url: '/research/lines/', topic: '小火箭专线与中转直连比较', stage: 'launch', keywords: ['小火箭高端机场推荐', '小火箭专线机场', '小火箭 IPLC 机场', '小火箭 IEPL 机场', '小火箭中转机场', '小火箭直连机场', 'Shadowrocket 专线机场'] },
  { url: '/research/reputation/', topic: '小火箭机场口碑与证据', stage: 'later', hostedBy: '/safety/', keywords: ['小火箭机场口碑'] },
  { url: '/download/', topic: 'Shadowrocket 正版下载与商店信息', stage: 'launch', keywords: ['小火箭下载', 'Shadowrocket 下载', '小火箭官网下载', 'Shadowrocket 官网', '小火箭官方正版下载', '小火箭 iOS 下载', '小火箭苹果手机下载', 'Shadowrocket iPhone 下载', 'Shadowrocket iPad 下载', '小火箭 App Store', '小火箭最新版', 'Shadowrocket 最新版本', '小火箭怎么下载', '小火箭怎么下载正版', '小火箭下载需要多少钱', '小火箭支持哪些设备'] },
  { url: '/guide/install/', topic: '小火箭安装指南', stage: 'launch', keywords: ['小火箭安装教程', 'Shadowrocket 安装教程'] },
  { url: '/devices/mac/', topic: 'Shadowrocket Mac 设备兼容指南', stage: 'launch', keywords: ['小火箭 Mac 版', 'Shadowrocket macOS'] },
  { url: '/subscriptions/format/', topic: '小火箭订阅链接与格式识别', stage: 'launch', keywords: ['小火箭订阅链接', 'Shadowrocket 订阅链接', '小火箭机场订阅链接', '小火箭节点订阅', '小火箭订阅地址', '小火箭订阅转换', '小火箭订阅格式'] },
  { url: '/guide/import/', topic: 'Shadowrocket 订阅添加与导入', stage: 'launch', keywords: ['小火箭添加订阅', '小火箭导入订阅', '小火箭订阅教程', 'Shadowrocket 订阅教程', 'Shadowrocket 添加节点', '小火箭节点配置', '小火箭一键导入', '小火箭机场怎么添加', '小火箭机场订阅怎么用'] },
  { url: '/guide/update-subscription/', topic: '小火箭订阅更新方法', stage: 'launch', keywords: ['小火箭怎么更新订阅'] },
  { url: '/safety/free/', topic: '免费小火箭节点与订阅风险', stage: 'launch', keywords: ['小火箭免费节点', '小火箭免费订阅', '小火箭免费机场安全吗'] },
  { url: '/guide/start/', topic: 'Shadowrocket 新手使用指南', stage: 'launch', keywords: ['小火箭使用教程', 'Shadowrocket 使用教程', '小火箭新手教程', '小火箭详细教程', '小火箭配置教程', 'Shadowrocket 配置教程', '小火箭怎么使用', '小火箭怎么连接', '小火箭怎么设置', '小火箭从入门到精通'] },
  { url: '/guide/rules/', topic: '小火箭代理模式与规则配置', stage: 'launch', keywords: ['小火箭全局代理', '小火箭规则配置', '小火箭分流规则', '小火箭规则推荐', '小火箭配置文件', 'Shadowrocket 规则配置'] },
  { url: '/guide/dns/', topic: 'Shadowrocket DNS 与网络设置', stage: 'launch', keywords: ['Shadowrocket DNS 设置', '小火箭网络设置'] },
  { url: '/guide/select-node/', topic: '小火箭节点选择与切换', stage: 'launch', keywords: ['小火箭自动选择节点', '小火箭节点切换'] },
  { url: '/devices/iphone/', topic: 'iPhone 小火箭机场订阅选择', stage: 'launch', keywords: ['iPhone VPN 推荐', 'iPhone 梯子推荐', 'iPhone 科学上网', 'iPhone 机场订阅'] },
  { url: '/devices/ipad/', topic: 'iPad 小火箭机场使用指南', stage: 'launch', keywords: ['iPad VPN 推荐', 'iPad 机场推荐'] },
  { url: '/scenes/ai/', topic: '小火箭 AI 服务网络条件研究', stage: 'later', hostedBy: '/nodes/', keywords: ['小火箭 ChatGPT 节点', '小火箭 AI 机场推荐', '小火箭 Claude 节点', '小火箭 Gemini 节点'] },
  { url: '/scenes/video/', topic: '小火箭视频与流媒体网络需求', stage: 'later', hostedBy: '/nodes/', keywords: ['小火箭 Netflix 节点', '小火箭 YouTube 节点', '小火箭 TikTok 节点', '小火箭流媒体机场'] },
  { url: '/scenes/gaming/', topic: '小火箭游戏网络延迟与限制', stage: 'later', hostedBy: '/research/speed/', keywords: ['小火箭游戏机场'] },
  { url: '/scenes/work/', topic: '小火箭办公及跨境业务网络需求', stage: 'later', hostedBy: '/research/stability/', keywords: ['小火箭跨境电商机场', '小火箭办公机场'] },
  { url: '/scenes/study/', topic: '小火箭学生与留学生选购', stage: 'later', hostedBy: '/prices/budget/', keywords: ['小火箭留学生机场', '小火箭学生机场推荐'] },
  { url: '/nodes/regions/', topic: '小火箭全球节点地区选择', stage: 'later', hostedBy: '/nodes/', keywords: ['小火箭香港节点', '小火箭日本节点', '小火箭美国节点', '小火箭新加坡节点', '小火箭台湾节点', '小火箭韩国节点', '小火箭全球节点推荐'] },
  { url: '/help/connect/', topic: '小火箭无法连接及连接失败', stage: 'launch', keywords: ['小火箭无法连接', '小火箭连接失败', '小火箭连接后无法上网', 'Shadowrocket 连接失败', 'Shadowrocket 无法使用', '小火箭网络故障排查'] },
  { url: '/help/timeout/', topic: '小火箭节点超时与失效', stage: 'launch', keywords: ['小火箭节点超时', '小火箭节点全部超时', '小火箭节点失效'] },
  { url: '/help/subscription/', topic: '小火箭订阅导入和更新失败', stage: 'launch', keywords: ['小火箭订阅更新失败', '小火箭订阅无法导入', 'Shadowrocket 订阅失败'] },
  { url: '/help/speed/', topic: '小火箭网速慢、延迟高与断开', stage: 'launch', keywords: ['小火箭速度慢', '小火箭延迟高', '小火箭经常断开'] },
  { url: '/help/service-risk/', topic: '小火箭机场停运风险与处理', stage: 'later', hostedBy: '/safety/', keywords: ['小火箭机场跑路'] },
  { url: '/help/quota/', topic: '小火箭流量耗尽与订阅过期', stage: 'launch', keywords: ['小火箭订阅过期', '小火箭流量用完怎么办'] },
  { url: '/help/dns/', topic: '小火箭 DNS 错误排查', stage: 'launch', keywords: ['小火箭 DNS 错误'] },
  { url: '/compare/clients/', topic: '小火箭与其他客户端对比', stage: 'launch', keywords: ['小火箭和 Clash 的区别', '小火箭和 Surge 对比', '小火箭和 Quantumult X 对比', '小火箭和 Stash 对比'] },
  { url: '/protocols/', topic: 'Shadowrocket 协议兼容知识', stage: 'launch', keywords: ['小火箭支持什么协议', '小火箭 Shadowsocks 节点', '小火箭 Trojan 节点', '小火箭 VLESS 节点', '小火箭 VMess 节点', '小火箭 Hysteria2 节点', '小火箭 WireGuard'] },
  { url: '/safety/', topic: '小火箭机场安全与避坑', stage: 'launch', keywords: ['小火箭机场安全吗', '小火箭机场避坑指南'] },
];

export const launchRoutes = keywordRoutes.filter((r) => r.stage === 'launch');
export const laterRoutes = keywordRoutes.filter((r) => r.stage === 'later');
export const allKeywords = keywordRoutes.flatMap((r) => r.keywords);
