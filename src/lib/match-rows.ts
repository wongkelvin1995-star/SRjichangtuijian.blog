import { brands, compatForPlan, PERIODS } from './brands';
import type { MatchRow } from './match';

/** 把全部套餐 × 有标价的周期展开为匹配行 */
export const matchRows: MatchRow[] = brands.flatMap((b) =>
  b.plans.flatMap((p) => {
    const c = compatForPlan(b, p);
    return PERIODS.filter((pd) => p.prices[pd.key] != null).map((pd) => ({
      planId: p.id,
      brandId: b.id,
      brandName: b.displayName,
      planName: p.name,
      quotaText: p.quotaText,
      quotaGB: p.quotaGB,
      quotaType: p.quotaType,
      period: pd.key,
      periodLabel: pd.label,
      months: pd.months,
      price: p.prices[pd.key] as number,
      status: c.status,
      confirmed: c.confirmed,
    }));
  }),
);
