// 选购匹配助手：严格过滤，只把「确认兼容」的套餐放进匹配结果，其余按证据状态单列。
import type { CompatStatus } from '../data/compat';

export interface MatchRow {
  planId: string;
  brandId: string;
  brandName: string;
  planName: string;
  quotaText: string;
  quotaGB: number | null;
  quotaType: 'monthly' | 'total' | null;
  period: string; // PeriodKey
  periodLabel: string;
  months: number | null;
  price: number;
  status: CompatStatus;
  confirmed: boolean;
}

export interface MatchInput {
  /** 月均预算上限（元）；一次性流量包按总价上限比较。null = 不限 */
  budget: number | null;
  /** 周期键或 'any' */
  period: string;
  /** 最低流量（GB）；周期包比较月额度，一次性包比较总量。null = 不限 */
  minQuotaGB: number | null;
  /** 是否必须确认兼容 Shadowrocket */
  requireConfirmed: boolean;
}

export interface MatchOutput {
  confirmed: MatchRow[];
  unconfirmed: MatchRow[];
  message: string;
}

export const effectiveMonthly = (r: MatchRow) => (r.months ? Math.round((r.price / r.months) * 100) / 100 : null);

export function matchPlans(rows: MatchRow[], input: MatchInput): MatchOutput {
  const fit = rows.filter((r) => {
    if (input.period !== 'any' && r.period !== input.period) return false;
    if (input.minQuotaGB != null) {
      if (r.quotaGB == null) return false; // 流量未知不能当作满足
      if (r.quotaGB < input.minQuotaGB) return false;
    }
    if (input.budget != null) {
      const m = effectiveMonthly(r);
      const cmp = m ?? r.price; // 一次性包按总价
      if (cmp > input.budget) return false;
    }
    return true;
  });
  const sortKey = (r: MatchRow) => effectiveMonthly(r) ?? r.price;
  const confirmed = fit.filter((r) => r.confirmed).sort((a, b) => sortKey(a) - sortKey(b));
  const unconfirmed = fit.filter((r) => !r.confirmed).sort((a, b) => sortKey(a) - sortKey(b));

  let message: string;
  if (!fit.length) {
    message = '没有套餐同时满足这些预算、周期与流量条件。可以放宽其中一项再试。';
  } else if (!confirmed.length) {
    message = input.requireConfirmed
      ? `没有匹配结果：符合预算与流量条件的 ${unconfirmed.length} 个套餐里，没有任何一个取得「已实测」或「官方明确支持」的 Shadowrocket 兼容证据。下方单独列出这些未确认的套餐，仅供你向客服核实时参考，不构成推荐。`
      : `符合预算与流量条件的套餐有 ${unconfirmed.length} 个，但都没有确认兼容 Shadowrocket 的证据，下方按证据状态单独列出。`;
  } else {
    message = `找到 ${confirmed.length} 个确认兼容的套餐${unconfirmed.length ? `，另有 ${unconfirmed.length} 个条件相符但未确认兼容` : ''}。`;
  }
  return { confirmed, unconfirmed: input.requireConfirmed && confirmed.length ? [] : unconfirmed, message };
}
