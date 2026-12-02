// 游客个人中心的数据模型与纯逻辑（页面脚本与单元测试共用）。
// 数据只保存在当前浏览器的 localStorage；不含账号、密码、订阅链接或令牌。

export const STORE_KEY = 'sr-user-v1';
export const STORE_VERSION = 1;
export const MAX_COMPARE = 5;
export const MIN_COMPARE = 2;
export const MAX_HISTORY = 100;
export const EXPIRING_DAYS = 14;

export const DEVICE_TYPES = ['iPhone', 'iPad', 'Mac', 'Windows', 'Android', '其他设备'] as const;
export const CLIENTS = ['Shadowrocket', 'Clash Verge Rev', 'Surge', 'Stash', 'Quantumult X', '其他客户端'] as const;
export const CYCLES = ['月付', '季付', '半年', '年付', '两年', '三年', '一次性'] as const;
export const THEMES = [
  { id: 'dark', label: '深色（默认）' },
  { id: 'oled', label: '纯黑（OLED 省电）' },
] as const;
export const PRICE_SORTS = [
  { id: 'order', label: '编辑展示顺序' },
  { id: 'monthly', label: '最低月付从低到高' },
  { id: 'yearly', label: '年付折月从低到高' },
] as const;

export interface Profile {
  nickname: string;
  avatar: number; // 0–5 预设配色
  device: string;
  client: string;
  priceSort: string;
  theme: string;
  historyEnabled: boolean;
  reduceMotion: boolean;
}
export interface SubRecord {
  id: string;
  brandId: string; // 站内品牌 id，或 'other'
  brandName: string;
  plan: string;
  price: number | null;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD；一次性流量包可留空
  cycle: string;
  quota: string;
  note: string;
  renew: boolean;
}
export interface HistoryItem { path: string; title: string; kind: string; at: string }
export interface WatchLog { at: string; dataDate: string | null; from: number | null; to: number | null }
export interface WatchItem {
  key: string; // brandId 或 brandId:planId
  brandId: string;
  planId: string | null;
  at: string;
  price: number | null; // 关注时/上一次记录的参考价
  dataDate: string | null; // 当时数据库的核对日期
  log: WatchLog[];
}
export interface DeviceItem { id: string; type: string; name: string; client: string; note: string }
export interface Progress { pct: number; done: boolean; at: string }
export interface UserData {
  v: number;
  profile: Profile;
  favorites: { id: string; at: string }[];
  compare: string[];
  coupons: { id: string; at: string }[];
  subs: SubRecord[];
  history: HistoryItem[];
  watch: WatchItem[];
  devices: DeviceItem[];
  bookmarks: { path: string; at: string }[];
  progress: Record<string, Progress>;
  notifRead: string[];
}

export const emptyData = (): UserData => ({
  v: STORE_VERSION,
  profile: { nickname: '', avatar: 0, device: '', client: '', priceSort: 'order', theme: 'dark', historyEnabled: true, reduceMotion: false },
  favorites: [],
  compare: [],
  coupons: [],
  subs: [],
  history: [],
  watch: [],
  devices: [],
  bookmarks: [],
  progress: {},
  notifRead: [],
});

/* ---------- 日期 ---------- */
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 到期日当天仍算有效：返回从 today 到 end 的整天数（当天为 0，过期为负数） */
export function daysLeft(end: string, today: string): number | null {
  if (!isDate(end) || !isDate(today)) return null;
  return Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
}

export type SubStatus = 'active' | 'expiring' | 'expired' | 'no-end';
export const SUB_STATUS_LABEL: Record<SubStatus, string> = { active: '使用期限内', expiring: '即将到期', expired: '已到期', 'no-end': '未填写到期日' };

export function subStatus(end: string, today: string): SubStatus {
  const d = daysLeft(end, today);
  if (d === null) return 'no-end';
  if (d < 0) return 'expired';
  if (d <= EXPIRING_DAYS) return 'expiring';
  return 'active';
}

/* ---------- 敏感信息拦截 ---------- */
const SECRET_RE = /https?:\/\/|(?:ss|ssr|vmess|vless|trojan|hysteria2?|tuic|wireguard|sub):\/\/|token\s*=|subscribe\?|password\s*[:=：]|密码\s*[:=：]/i;
/** 文本里是否像是包含订阅链接、节点链接、令牌或密码 */
export const looksSecret = (s: string) => SECRET_RE.test(s);

export interface SubInput { brandId: string; brandName: string; plan: string; price: string; start: string; end: string; cycle: string; quota: string; note: string; renew: boolean }

export function validateSub(i: SubInput): { ok: boolean; errors: string[]; value?: Omit<SubRecord, 'id'> } {
  const errors: string[] = [];
  const brandName = i.brandName.trim();
  const plan = i.plan.trim();
  if (!brandName) errors.push('请选择或填写机场品牌。');
  if (!plan) errors.push('请填写套餐名称。');
  let price: number | null = null;
  if (i.price.trim() !== '') {
    price = Number(i.price);
    if (!Number.isFinite(price) || price < 0) errors.push('套餐价格需为不小于 0 的数字，或留空。');
  }
  if (i.start && !isDate(i.start)) errors.push('购买日期格式不正确。');
  if (i.end && !isDate(i.end)) errors.push('到期日期格式不正确。');
  if (isDate(i.start) && isDate(i.end) && i.end < i.start) errors.push('到期日期不能早于购买日期。');
  if ([brandName, plan, i.quota, i.note].some(looksSecret)) errors.push('内容里疑似包含订阅链接、节点链接、令牌或密码。请不要在这里保存这类信息。');
  if (i.note.length > 300) errors.push('备注请控制在 300 字以内。');
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors, value: { brandId: i.brandId || 'other', brandName, plan, price, start: i.start, end: i.end, cycle: i.cycle, quota: i.quota.trim(), note: i.note.trim(), renew: i.renew } };
}

/* ---------- 列表操作 ---------- */
export function toggleById<T extends { id: string; at: string }>(list: T[], id: string, at: string): { list: { id: string; at: string }[]; on: boolean } {
  if (list.some((x) => x.id === id)) return { list: list.filter((x) => x.id !== id), on: false };
  return { list: [{ id, at }, ...list], on: true };
}

export function toggleCompare(list: string[], id: string): { list: string[]; on: boolean; full: boolean } {
  if (list.includes(id)) return { list: list.filter((x) => x !== id), on: false, full: false };
  if (list.length >= MAX_COMPARE) return { list, on: false, full: true };
  return { list: [...list, id], on: true, full: false };
}

export function pushHistory(list: HistoryItem[], item: HistoryItem): HistoryItem[] {
  return [item, ...list.filter((h) => h.path !== item.path)].slice(0, MAX_HISTORY);
}

/** 价格关注：把数据库当前参考价与上一次记录比较；只有价格确实不同才追加一条变化记录 */
export function refreshWatch(w: WatchItem, current: number | null, dataDate: string | null, at: string): { item: WatchItem; changed: boolean } {
  if (current === w.price) return { item: w, changed: false };
  return { item: { ...w, price: current, dataDate, log: [...w.log, { at, dataDate, from: w.price, to: current }] }, changed: true };
}

/* ---------- 导入校验 ---------- */
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const safePath = (v: unknown) => (typeof v === 'string' && /^\/[a-z0-9\-/]*$/.test(v) ? v : '');
const safeId = (v: unknown) => (typeof v === 'string' && /^[a-z0-9:-]{1,40}$/i.test(v) ? v : '');

/** 把任意 JSON 规整为合法的 UserData；结构不符时返回错误。未知字段丢弃，疑似敏感的文本清空。 */
export function sanitizeImport(raw: unknown): { ok: true; data: UserData; dropped: number } | { ok: false; error: string } {
  const r = obj(raw);
  if (r.v !== STORE_VERSION) return { ok: false, error: '文件不是本站导出的个人数据，或版本不受支持。' };
  const base = emptyData();
  let dropped = 0;
  const clean = (v: unknown, max = 200) => {
    const s = str(v, max);
    if (s && looksSecret(s)) { dropped++; return ''; }
    return s;
  };
  const p = obj(r.profile);
  const data: UserData = {
    v: STORE_VERSION,
    profile: {
      nickname: clean(p.nickname, 20),
      avatar: typeof p.avatar === 'number' && p.avatar >= 0 && p.avatar <= 5 ? Math.floor(p.avatar) : 0,
      device: clean(p.device, 20),
      client: clean(p.client, 30),
      priceSort: PRICE_SORTS.some((x) => x.id === p.priceSort) ? (p.priceSort as string) : base.profile.priceSort,
      theme: THEMES.some((x) => x.id === p.theme) ? (p.theme as string) : 'dark',
      historyEnabled: p.historyEnabled !== false,
      reduceMotion: p.reduceMotion === true,
    },
    favorites: arr(r.favorites).map(obj).map((x) => ({ id: safeId(x.id), at: str(x.at, 30) })).filter((x) => x.id),
    compare: arr(r.compare).map(safeId).filter(Boolean).slice(0, MAX_COMPARE),
    coupons: arr(r.coupons).map(obj).map((x) => ({ id: safeId(x.id), at: str(x.at, 30) })).filter((x) => x.id),
    subs: arr(r.subs).map(obj).map((x) => ({
      id: safeId(x.id) || `s${Math.random().toString(36).slice(2, 10)}`,
      brandId: safeId(x.brandId) || 'other',
      brandName: clean(x.brandName, 40),
      plan: clean(x.plan, 60),
      price: num(x.price),
      start: isDate(x.start) ? x.start : '',
      end: isDate(x.end) ? x.end : '',
      cycle: clean(x.cycle, 10),
      quota: clean(x.quota, 40),
      note: clean(x.note, 300),
      renew: x.renew === true,
    })).filter((x) => x.brandName && x.plan),
    history: arr(r.history).map(obj).map((x) => ({ path: safePath(x.path), title: clean(x.title, 80), kind: str(x.kind, 20), at: str(x.at, 30) })).filter((x) => x.path).slice(0, MAX_HISTORY),
    watch: arr(r.watch).map(obj).map((x) => ({
      key: safeId(x.key),
      brandId: safeId(x.brandId),
      planId: safeId(x.planId) || null,
      at: str(x.at, 30),
      price: num(x.price),
      dataDate: isDate(x.dataDate) ? x.dataDate : null,
      log: arr(x.log).map(obj).map((l) => ({ at: str(l.at, 30), dataDate: isDate(l.dataDate) ? l.dataDate : null, from: num(l.from), to: num(l.to) })).slice(-50),
    })).filter((x) => x.key && x.brandId),
    devices: arr(r.devices).map(obj).map((x) => ({ id: safeId(x.id) || `d${Math.random().toString(36).slice(2, 10)}`, type: clean(x.type, 20), name: clean(x.name, 40), client: clean(x.client, 30), note: clean(x.note, 200) })).filter((x) => x.type),
    bookmarks: arr(r.bookmarks).map(obj).map((x) => ({ path: safePath(x.path), at: str(x.at, 30) })).filter((x) => x.path),
    progress: Object.fromEntries(
      Object.entries(obj(r.progress))
        .filter(([k]) => safePath(k))
        .map(([k, v]) => { const o = obj(v); return [k, { pct: Math.max(0, Math.min(100, Number(o.pct) || 0)), done: o.done === true, at: str(o.at, 30) }]; }),
    ),
    notifRead: arr(r.notifRead).map((x) => str(x, 60)).filter(Boolean).slice(-300),
  };
  return { ok: true, data, dropped };
}

export interface Counts { favorites: number; subs: number; watch: number; history: number; bookmarks: number; coupons: number; compare: number; devices: number }
export const countsOf = (d: UserData): Counts => ({
  favorites: d.favorites.length, subs: d.subs.length, watch: d.watch.length, history: d.history.length,
  bookmarks: d.bookmarks.length, coupons: d.coupons.length, compare: d.compare.length, devices: d.devices.length,
});
