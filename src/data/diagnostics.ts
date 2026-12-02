// 故障自查助手的本地决策树。纯问答，不联网、不检测、不收集任何凭证。
export type DiagCategory = '本地网络' | '到期与流量' | '订阅权限' | '订阅格式' | 'DNS' | '节点与线路' | '应用设置';

export interface DiagQuestion {
  kind: 'q';
  id: string;
  text: string;
  hint?: string;
  options: { label: string; next: string }[];
}
export interface DiagResult {
  kind: 'r';
  id: string;
  category: DiagCategory;
  title: string;
  steps: string[];
  links: { href: string; label: string }[];
}
export type DiagNode = DiagQuestion | DiagResult;

export const DIAG_START = 'start';

export const diagNodes: DiagNode[] = [
  {
    kind: 'q', id: 'start', text: '你遇到的问题最接近哪一种？',
    options: [
      { label: '订阅导入不了，或更新订阅失败', next: 'sub-1' },
      { label: '节点列表有内容，但测试全部超时', next: 'to-1' },
      { label: '只有个别节点超时或连不上', next: 'r-node-single' },
      { label: '显示已连接，但网页打不开', next: 'conn-1' },
      { label: '能用，但很慢、延迟高或经常断开', next: 'slow-1' },
    ],
  },
  {
    kind: 'q', id: 'sub-1', text: '关闭小火箭后，用 Safari 能正常打开常用的国内网站吗？',
    hint: '先排除本地网络本身的问题。',
    options: [
      { label: '不能', next: 'r-local' },
      { label: '能', next: 'sub-2' },
    ],
  },
  {
    kind: 'q', id: 'sub-2', text: '登录服务商后台，套餐是否仍在有效期内、流量是否有剩余？',
    options: [
      { label: '已到期或流量为 0', next: 'r-expired' },
      { label: '有效且有剩余', next: 'sub-3' },
      { label: '后台也打不开 / 不确定', next: 'r-provider' },
    ],
  },
  {
    kind: 'q', id: 'sub-3', text: '你购买的这一档套餐，服务商是否明确提供了给第三方客户端使用的订阅链接？',
    hint: '有的服务商只提供自家客户端，或只对部分套餐开放第三方订阅。',
    options: [
      { label: '没有 / 只让用官方客户端', next: 'r-permission' },
      { label: '需要找客服申请，我还没申请', next: 'r-permission' },
      { label: '有，后台能复制订阅链接', next: 'sub-4' },
    ],
  },
  {
    kind: 'q', id: 'sub-4', text: '导入时的具体表现是？',
    options: [
      { label: '提示无法解析、格式错误，或导入后节点数为 0', next: 'r-format' },
      { label: '一直转圈或提示网络错误、超时', next: 'r-sub-network' },
      { label: '以前能更新，最近突然失败', next: 'r-sub-reset' },
    ],
  },
  {
    kind: 'q', id: 'to-1', text: '切换一次网络（Wi-Fi ↔ 蜂窝数据）后重新测试，结果有变化吗？',
    options: [
      { label: '换网络后部分节点恢复', next: 'r-local' },
      { label: '仍然全部超时', next: 'to-2' },
    ],
  },
  {
    kind: 'q', id: 'to-2', text: '服务商后台显示套餐有效、流量有剩余吗？',
    options: [
      { label: '已到期或流量用完', next: 'r-expired' },
      { label: '有效且有剩余', next: 'to-3' },
    ],
  },
  {
    kind: 'q', id: 'to-3', text: '手动更新一次订阅后，再测试是否恢复？',
    options: [
      { label: '恢复了', next: 'r-stale' },
      { label: '订阅更新失败', next: 'sub-3' },
      { label: '更新成功但仍全部超时', next: 'r-provider' },
    ],
  },
  {
    kind: 'q', id: 'conn-1', text: '把全局路由临时切到「代理」模式后，网页能打开吗？',
    hint: '用于区分规则问题与节点问题，测试后记得改回。',
    options: [
      { label: '能打开', next: 'r-rules' },
      { label: '仍然打不开', next: 'conn-2' },
    ],
  },
  {
    kind: 'q', id: 'conn-2', text: '直接访问 IP 地址或其他 App 正常，只有输入域名的网站打不开吗？',
    options: [
      { label: '是，像是域名解析的问题', next: 'r-dns' },
      { label: '不是，所有访问都失败', next: 'conn-3' },
    ],
  },
  {
    kind: 'q', id: 'conn-3', text: '换一个其他地区的节点后是否恢复？',
    options: [
      { label: '恢复了', next: 'r-node-single' },
      { label: '所有节点都不行', next: 'to-2' },
    ],
  },
  {
    kind: 'q', id: 'slow-1', text: '变慢主要发生在什么时候？',
    options: [
      { label: '晚上 8 点到 11 点左右', next: 'r-peak' },
      { label: '锁屏或切到后台一段时间后断开', next: 'r-background' },
      { label: '任何时间都慢', next: 'slow-2' },
    ],
  },
  {
    kind: 'q', id: 'slow-2', text: '关闭小火箭后，本地网络（例如国内视频）是否流畅？',
    options: [
      { label: '本地网络也慢', next: 'r-local' },
      { label: '本地正常，只有走代理时慢', next: 'r-node-slow' },
    ],
  },
  {
    kind: 'r', id: 'r-local', category: '本地网络', title: '先处理本地网络',
    steps: [
      '关闭小火箭的连接开关，确认 Wi-Fi 或蜂窝数据本身可以访问国内网站。',
      '在 Wi-Fi 与蜂窝数据之间切换，或重启路由器、开关一次飞行模式。',
      '公共网络、公司或校园网络可能限制部分端口，换一个网络对比。',
      '本地网络恢复后再打开小火箭测试。',
    ],
    links: [{ href: '/help/connect/', label: '无法连接的分层排查' }],
  },
  {
    kind: 'r', id: 'r-expired', category: '到期与流量', title: '套餐到期或流量耗尽',
    steps: [
      '在服务商后台核对到期日与剩余流量，区分「按月重置」与「一次性总量」两种计量。',
      '按月重置的套餐可等待重置日，或按后台提供的方式续费、加购。',
      '续费后在小火箭里手动更新一次订阅，再测试节点。',
      '用流量估算器评估当前档位是否与你的用量匹配。',
    ],
    links: [
      { href: '/help/quota/', label: '流量用完与订阅过期怎么办' },
      { href: '/tools/traffic/', label: '流量估算器' },
    ],
  },
  {
    kind: 'r', id: 'r-permission', category: '订阅权限', title: '该套餐可能没有开放第三方订阅',
    steps: [
      '向服务商客服确认：你购买的具体套餐是否提供可用于 Shadowrocket 的订阅链接。',
      '如果需要申请，说明你使用的客户端名称，并询问订阅格式与协议。',
      '如果服务商只支持自家客户端，那么在该套餐下无法通过小火箭使用，这不是应用故障。',
      '以后选购时，先看兼容性矩阵里该套餐的证据状态。',
    ],
    links: [
      { href: '/compatibility/', label: '订阅兼容性矩阵' },
      { href: '/buy/', label: '购买前检查清单' },
    ],
  },
  {
    kind: 'r', id: 'r-format', category: '订阅格式', title: '订阅格式不被识别',
    steps: [
      '回到服务商后台，确认复制的是给通用客户端或 Shadowrocket 使用的链接，而不是其他客户端专用入口。',
      '检查链接是否完整：复制时有没有被聊天软件截断，或多出空格、换行。',
      '如果后台提供多种格式，优先选择标注了 Shadowrocket 或通用（Base64）的那一种。',
      '不要把订阅链接粘贴到来历不明的在线转换网站，链接本身等同于账户凭证。',
    ],
    links: [
      { href: '/subscriptions/format/', label: '订阅链接与格式识别' },
      { href: '/help/subscription/', label: '订阅导入和更新失败' },
    ],
  },
  {
    kind: 'r', id: 'r-sub-network', category: '本地网络', title: '更新订阅时网络不可达',
    steps: [
      '订阅地址所在的域名可能在当前网络下无法直连，换一个网络（例如蜂窝数据）再试。',
      '如果已有可用节点，可保持连接后再更新订阅。',
      '查看服务商公告是否更换了订阅域名，如有则在后台重新复制链接。',
    ],
    links: [{ href: '/guide/update-subscription/', label: '订阅更新方法' }],
  },
  {
    kind: 'r', id: 'r-sub-reset', category: '订阅权限', title: '订阅链接可能已被重置或更换',
    steps: [
      '登录服务商后台重新复制订阅链接，与应用里保存的对比是否一致。',
      '修改过密码、重置过订阅或服务商更换域名后，旧链接会失效。',
      '确认套餐仍在有效期内；到期后多数服务商会返回空订阅。',
      '用新链接替换旧订阅，再手动更新。',
    ],
    links: [{ href: '/help/subscription/', label: '订阅导入和更新失败' }],
  },
  {
    kind: 'r', id: 'r-stale', category: '节点与线路', title: '本地节点信息过期',
    steps: [
      '服务商调整节点后，本地保存的旧信息会全部超时，更新订阅即可。',
      '建议在订阅设置里开启打开应用时自动更新。',
    ],
    links: [{ href: '/guide/update-subscription/', label: '订阅更新方法' }],
  },
  {
    kind: 'r', id: 'r-provider', category: '节点与线路', title: '可能是服务商侧的问题',
    steps: [
      '查看服务商的公告或通知渠道，确认是否正在维护或调整线路。',
      '带上现象（时间、网络类型、是否全部节点）联系客服，不要在公开场合发送订阅链接。',
      '短期内无法恢复时，按购买时的规则了解退款或补偿方式。',
    ],
    links: [
      { href: '/help/timeout/', label: '节点超时与失效' },
      { href: '/safety/', label: '机场安全与避坑' },
    ],
  },
  {
    kind: 'r', id: 'r-node-single', category: '节点与线路', title: '个别节点不可用',
    steps: [
      '换用同地区的其他节点；单个节点临时不可用很常见。',
      '更新一次订阅，确认该节点是否已被服务商替换。',
      '如果某个地区长期不可用，再向客服反馈。',
    ],
    links: [{ href: '/guide/select-node/', label: '节点选择与切换' }],
  },
  {
    kind: 'r', id: 'r-rules', category: '应用设置', title: '规则或路由模式的问题',
    steps: [
      '代理模式能打开而配置模式不能，说明当前规则把该网站判成了直连。',
      '检查正在使用的配置文件，必要时换回默认配置再试。',
      '只从可信来源导入配置，谨慎使用包含 HTTPS 解密的配置。',
    ],
    links: [{ href: '/guide/rules/', label: '代理模式与规则配置' }],
  },
  {
    kind: 'r', id: 'r-dns', category: 'DNS', title: '按 DNS 问题排查',
    steps: [
      '把配置里的 DNS 相关项恢复为默认值后重试。',
      '换一个节点测试，排除节点侧的解析问题。',
      '关闭系统层面可能冲突的其他网络工具或描述文件后再试。',
    ],
    links: [
      { href: '/help/dns/', label: 'DNS 错误排查' },
      { href: '/guide/dns/', label: 'DNS 与网络设置' },
    ],
  },
  {
    kind: 'r', id: 'r-peak', category: '节点与线路', title: '晚高峰拥堵',
    steps: [
      '晚间是普遍的使用高峰，线路拥堵时延迟和丢包都会上升。',
      '换用其他地区或其他线路类型的节点对比。',
      '连续记录几天同一时段的表现，再判断是否需要更换套餐或服务商。',
    ],
    links: [
      { href: '/research/stability/', label: '稳定性与晚高峰研究' },
      { href: '/help/speed/', label: '网速慢、延迟高与断开' },
    ],
  },
  {
    kind: 'r', id: 'r-background', category: '应用设置', title: '后台被系统挂起',
    steps: [
      '检查是否开启了低电量模式，系统会限制后台网络活动。',
      '在系统的 VPN 设置中查看该配置的按需连接等选项。',
      '网络切换（Wi-Fi 与蜂窝之间）时连接会短暂中断，属于正常现象。',
    ],
    links: [{ href: '/help/speed/', label: '网速慢、延迟高与断开' }],
  },
  {
    kind: 'r', id: 'r-node-slow', category: '节点与线路', title: '节点负载或线路质量',
    steps: [
      '换用不同地区的节点，比较实际下载或视频加载情况，而不只看延迟数字。',
      '确认当前套餐是否有限速或设备数限制。',
      '持续偏慢时记录时间与节点，向客服反馈。',
    ],
    links: [
      { href: '/research/speed/', label: '速度、延迟与测试解读' },
      { href: '/guide/select-node/', label: '节点选择与切换' },
    ],
  },
];

export const diagMap = new Map(diagNodes.map((n) => [n.id, n]));
