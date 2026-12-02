// 价格、流量、搜索等工具的纯函数（页面脚本与单元测试共用）。

/* ---------- 价格计算 ---------- */
export interface PriceInput {
  amount: unknown;
  months: unknown;
  /** 折扣率，如 0.8 表示 8 折；不适用或未知时传 null */
  discountRate?: unknown;
}
export interface PriceResult {
  ok: boolean;
  errors: string[];
  original: number | null;
  discounted: number | null;
  perMonthOriginal: number | null;
  perMonthDiscounted: number | null;
  saved: number | null;
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const toNum = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

export function calcPrice(input: PriceInput): PriceResult {
  const errors: string[] = [];
  const amount = toNum(input.amount);
  const months = toNum(input.months);
  const hasRate = input.discountRate !== undefined && input.discountRate !== null && input.discountRate !== '';
  const rate = hasRate ? toNum(input.discountRate) : null;

  if (!Number.isFinite(amount)) errors.push('请输入金额（数字）。');
  else if (amount < 0) errors.push('金额不能为负数。');
  if (!Number.isFinite(months)) errors.push('请输入月数（正整数）。');
  else if (!Number.isInteger(months) || months < 1) errors.push('月数必须是不小于 1 的整数。');
  else if (months > 120) errors.push('月数超过 120，请检查输入。');
  if (rate !== null && (!Number.isFinite(rate) || rate <= 0 || rate > 1)) errors.push('折扣需在 0 到 1 之间（例如 8 折填 0.8）。');

  if (errors.length) return { ok: false, errors, original: null, discounted: null, perMonthOriginal: null, perMonthDiscounted: null, saved: null };

  const original = round2(amount);
  const discounted = rate === null ? null : round2(amount * rate);
  return {
    ok: true,
    errors,
    original,
    discounted,
    perMonthOriginal: round2(amount / months),
    perMonthDiscounted: discounted === null ? null : round2((amount * (rate as number)) / months),
    saved: discounted === null ? null : round2(original - discounted),
  };
}

/** 年付折月 = 年付总价 / 12，保留两位小数 */
export const yearlyPerMonth = (total: number) => round2(total / 12);

/* ---------- 流量估算 ---------- */
export interface TrafficResult {
  ok: boolean;
  errors: string[];
  bytes: number | null;
  gb: number | null; // 十进制：1 GB = 10^9 字节
  gib: number | null; // 二进制：1 GiB = 2^30 字节
}

export function estimateTraffic(mbps: unknown, hoursPerDay: unknown, days: unknown): TrafficResult {
  const errors: string[] = [];
  const r = toNum(mbps);
  const h = toNum(hoursPerDay);
  const d = toNum(days);
  if (!Number.isFinite(r) || r <= 0) errors.push('速率需为大于 0 的数字（单位 Mbps）。');
  if (!Number.isFinite(h) || h <= 0 || h > 24) errors.push('每天时长需在 0 到 24 小时之间。');
  if (!Number.isFinite(d) || !Number.isInteger(d) || d < 1 || d > 366) errors.push('天数需为 1 到 366 的整数。');
  if (errors.length) return { ok: false, errors, bytes: null, gb: null, gib: null };
  const bytes = ((r * 1_000_000) / 8) * 3600 * h * d;
  return { ok: true, errors, bytes, gb: round2(bytes / 1e9), gib: round2(bytes / 2 ** 30) };
}

/* ---------- 全站搜索 ---------- */
export interface SearchDoc {
  url: string;
  title: string;
  description: string;
  section: string;
  body: string;
}
export interface SearchHit {
  url: string;
  title: string;
  section: string;
  snippet: string;
  score: number;
}

export const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');

const bigrams = (s: string) => {
  const out: string[] = [];
  for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
  return out;
};

function snippetOf(body: string, term: string): string {
  const flat = body.replace(/\s+/g, ' ');
  const i = flat.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return flat.slice(0, 90) + (flat.length > 90 ? '…' : '');
  const start = Math.max(0, i - 30);
  return (start > 0 ? '…' : '') + flat.slice(start, i + 70) + (i + 70 < flat.length ? '…' : '');
}

/** 中文子串检索：按空白拆词，全部命中才算匹配；无整词命中时退回二元组（bigram）重合度。 */
export function searchDocs(docs: SearchDoc[], query: string, limit = 30): SearchHit[] {
  const rawTerms = query.trim().split(/\s+/).filter(Boolean);
  const terms = rawTerms.map(normalize).filter(Boolean);
  if (!terms.length) return [];
  const hits: SearchHit[] = [];
  for (const d of docs) {
    const t = normalize(d.title);
    const desc = normalize(d.description);
    const b = normalize(d.body);
    let score = 0;
    let all = true;
    for (const term of terms) {
      const inT = t.includes(term);
      const inD = desc.includes(term);
      const inB = b.includes(term);
      if (!inT && !inD && !inB) {
        all = false;
        break;
      }
      score += (inT ? 10 : 0) + (inD ? 4 : 0) + (inB ? 1 + Math.min(5, b.split(term).length - 1) * 0.2 : 0);
    }
    if (!all) {
      const q = terms.join('');
      const grams = bigrams(q);
      if (grams.length < 2) continue;
      const hay = t + desc + b;
      const matched = grams.filter((g) => hay.includes(g)).length;
      const ratio = matched / grams.length;
      if (ratio < 0.6) continue;
      score = ratio * 2 + (grams.some((g) => t.includes(g)) ? 1 : 0);
    }
    hits.push({ url: d.url, title: d.title, section: d.section, snippet: snippetOf(d.body || d.description, rawTerms[0]), score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
