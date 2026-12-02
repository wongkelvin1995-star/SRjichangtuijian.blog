// Shadowrocket 订阅兼容性证据（品牌级规则 + 套餐级覆盖）。
// 依据：用户合并 MD 中「客户端与订阅」线索。本站未做任何授权实测，因此没有「已实测」条目；
// 也没有取得带套餐说明的官方书面证据，因此没有「官方明确支持」条目。
// 不存储订阅 URL、token、账号、密码、IP。
export type CompatStatus = 'tested' | 'official' | 'public-mention' | 'conditional' | 'contact' | 'limited' | 'unknown';

export const STATUS_META: Record<CompatStatus, { label: string; short: string; symbol: string; confirmed: boolean; desc: string }> = {
  tested: { label: '已实测', short: '已实测', symbol: '●', confirmed: true, desc: '本站在获得授权的账户上实际导入并连接成功，附日期与环境。' },
  official: { label: '官方明确支持', short: '官方支持', symbol: '◆', confirmed: true, desc: '有品牌官方书面说明，并注明适用套餐。' },
  'public-mention': { label: '公开资料提及（未验证）', short: '资料提及', symbol: '◇', confirmed: false, desc: '第三方公开教程或档案提到 Shadowrocket，本站未验证当前是否开放。' },
  conditional: { label: '条件申请', short: '条件申请', symbol: '△', confirmed: false, desc: '仅特定套餐可向客服申请第三方订阅，有申请资格不等于导入成功。' },
  contact: { label: '需联系客服', short: '需联系客服', symbol: '◎', confirmed: false, desc: '站长提供的信息：订阅方式需直接联系品牌客服确认，本站未核实结果。' },
  limited: { label: '历史限制 / 资料冲突', short: '限制/冲突', symbol: '▽', confirmed: false, desc: '公开资料出现过暂停第三方订阅、仅官方客户端或相互矛盾的说法。' },
  unknown: { label: '未确认', short: '未确认', symbol: '○', confirmed: false, desc: '公开资料没有可用线索，需向品牌客服确认。' },
};

/** 全站统一的状态展示顺序 */
export const STATUS_ORDER: CompatStatus[] = ['tested', 'official', 'public-mention', 'conditional', 'contact', 'limited', 'unknown'];

export interface CompatRule {
  /** 品牌卡等品牌级位置展示的概览状态；缺省时汇总各套餐状态 */
  headline?: CompatStatus;
  /** 与 headline 配套的品牌级说明 */
  headlineNote?: string;
  status: CompatStatus;
  evidenceType: 'own-test' | 'official-doc' | 'third-party-public' | 'user-provided-brand-note' | 'none';
  /** 资料中出现过的协议线索（不是当前订阅保证） */
  protocol: string | null;
  /** 订阅格式线索；未知为 null */
  format: string | null;
  restrictions: string;
  notes: string;
  /** 套餐级覆盖：按套餐名称匹配 */
  planOverrides?: Record<string, Partial<Omit<CompatRule, 'planOverrides'>>>;
}

export const COMPAT_CHECKED_AT = '2026-12-01';
export const COMPAT_SOURCE = '用户提供的 20 家机场合并资料（公开资料检索，非本站实测）';

export const compatRules: Record<string, CompatRule> = {
  lingdong: {
    headline: 'conditional',
    headlineNote: '第三方订阅仅破晓、凌霄两档可联系客服申请，其余档位按官方客户端使用；是否批准与 Shadowrocket 导入结果均未核实。',
    status: 'limited',
    evidenceType: 'user-provided-brand-note',
    protocol: 'SS 套餐说明；后台 VLESS 样本',
    format: null,
    restrictions: '资料口径为使用官方客户端；iOS 端 Nextin 以客服指引为准。',
    notes: '该档未列入可申请第三方订阅的范围，不能假设可导入 Shadowrocket。',
    planOverrides: {
      破晓: { status: 'conditional', restrictions: '可联系客户服务申请第三方订阅；是否批准、订阅格式与 Shadowrocket 导入结果均未核实。', notes: '有申请资格不等于兼容，购买前先向客服确认格式。' },
      凌霄: { status: 'conditional', restrictions: '可联系客户服务申请第三方订阅；是否批准、订阅格式与 Shadowrocket 导入结果均未核实。', notes: '有申请资格不等于兼容，购买前先向客服确认格式。' },
    },
  },
  twilight: { status: 'conditional', evidenceType: 'user-provided-brand-note', protocol: '常规月档 SS', format: null, restrictions: '站长提供（2026-12-02）：第三方订阅需联系客服申请；是否批准、订阅格式与 Shadowrocket 导入结果均未核实。', notes: '公开资料未确认通用订阅规则；有申请途径不等于兼容，购买前先向客服确认适用套餐与格式。' },
  breezenet: { status: 'public-mention', evidenceType: 'third-party-public', protocol: 'VLESS 历史后台样本', format: null, restrictions: '实际订阅格式与开放状态须确认。', notes: '公开教程列出 Clash Verge Rev、v2rayN、Shadowrocket 等兼容客户端。' },
  flycat: { status: 'limited', evidenceType: 'third-party-public', protocol: 'VLESS 后台样本；宣传另列 SS/Trojan', format: null, restrictions: '公开公告曾暂停第三方订阅。', notes: '各平台按官方知识库安装；是否恢复第三方订阅未确认。' },
  dalaoyun: { status: 'public-mention', evidenceType: 'third-party-public', protocol: 'VLESS 后台样本', format: null, restrictions: '当前以客服为准。', notes: '公开报告曾支持第三方订阅；iOS 资料提到 Nextin（历史识别码 dly），这不等于支持 Shadowrocket。' },
  flyv: { status: 'public-mention', evidenceType: 'user-provided-brand-note', protocol: null, format: null, restrictions: '主推官方客户端；通用订阅是否开放、适用哪些套餐未验证。', notes: '站长提供（2026-12-02）：有公开资料提及可用于 Shadowrocket，本站未验证；品牌资料列有四平台教程。' },
  wavenet: { status: 'unknown', evidenceType: 'none', protocol: 'SS 宣传', format: null, restrictions: '通用订阅未确认。', notes: 'iOS 资料提到 Nextin、Android 提到 v2rayNG，均不能推导为支持 Shadowrocket。' },
  invisible: { status: 'contact', evidenceType: 'user-provided-brand-note', protocol: null, format: null, restrictions: '站长提供（2026-12-02）：订阅方式需联系客服；公开资料未确认 Clash/Shadowrocket 通用订阅。', notes: '历史后台提供四平台客户端；能否取得 Shadowrocket 可用的订阅以客服答复为准。' },
  tiziyun: { status: 'unknown', evidenceType: 'none', protocol: null, format: null, restrictions: '各平台安装及第三方订阅开放状态需向品牌客服核实。', notes: '指定入口的目的品牌仍待核验。' },
  worryfree: { status: 'conditional', evidenceType: 'user-provided-brand-note', protocol: 'VLESS 后台样本；其他协议仅宣传', format: null, restrictions: '站长提供（2026-12-02）：第三方订阅需联系客服申请；是否批准、订阅格式与 Shadowrocket 导入结果均未核实。', notes: '公开资料存在冲突：有教程列出 Shadowrocket，也有来源称未开放订阅；实际以账户与客服为准。' },
  firefly: { status: 'conditional', evidenceType: 'user-provided-brand-note', protocol: null, format: null, restrictions: '站长提供（2026-12-02）：第三方订阅需联系客服申请；是否批准、订阅格式与 Shadowrocket 导入结果均未核实。', notes: '公开资料对订阅开放的说法冲突，四平台专属下载未核实；以账户及客服为准。' },
  quanqiuyun: { status: 'limited', evidenceType: 'third-party-public', protocol: 'VLESS 后台样本；SS 宣传', format: null, restrictions: '有兼容 VLESS 客户端与专属客户端两种说法，按套餐确认订阅。', notes: '资料没有直接点名 Shadowrocket。' },
  v2yun: { status: 'unknown', evidenceType: 'third-party-public', protocol: 'VLESS/SS 资料有不同版本', format: null, restrictions: '实际订阅格式与当前政策以后台为准。', notes: '公开资料称提供兼容客户端，但没有点名 Shadowrocket，按未确认处理。' },
  u1s1: { status: 'public-mention', evidenceType: 'third-party-public', protocol: '后台 VLESS；套餐 SS 宣传', format: null, restrictions: '须取得兼容订阅。', notes: '公开教程列 Clash Verge Rev、v2rayN、Shadowrocket 等。' },
  sogo: { status: 'unknown', evidenceType: 'none', protocol: 'VLESS 宣传', format: null, restrictions: '平台客户端及通用订阅权限需向客服确认。', notes: '没有 Shadowrocket 相关线索。' },
  kuajie: { status: 'public-mention', evidenceType: 'third-party-public', protocol: 'VLESS 后台样本', format: null, restrictions: '依账户开放订阅。', notes: '公开教程列 Clash Verge Rev、v2rayN、Shadowrocket 等。' },
  flashleap: { status: 'limited', evidenceType: 'third-party-public', protocol: null, format: null, restrictions: 'Clash 有客服申请与仅官方客户端两种说法，以客服为准。', notes: '四平台官方客户端；资料没有直接点名 Shadowrocket。' },
  civet: { status: 'limited', evidenceType: 'third-party-public', protocol: 'VLESS 历史状态页样本', format: null, restrictions: '历史公告曾暂停通用订阅，需确认最新规则。', notes: '四平台统一客户端。' },
  lightspeed: { status: 'public-mention', evidenceType: 'third-party-public', protocol: '历史样本出现 VLESS、Shadowsocks、AnyTLS', format: null, restrictions: '具体系统、设备限制以客服/结算页面为准；当前订阅权限需确认。', notes: '公开记录自研客户端、Clash、Shadowrocket 订阅导入。' },
  stardream: { status: 'public-mention', evidenceType: 'third-party-public', protocol: '第三方客服记录 VLESS + AnyTLS，旧资料另列 Trojan/SS', format: null, restrictions: '复制入口可能需向客服获取；以实际订阅为准。', notes: '公开记录支持通用订阅、Clash/Shadowrocket 等。' },
};
