import { z } from 'zod';
import raw from '../data/brands.json';
import { compatRules, COMPAT_CHECKED_AT, COMPAT_SOURCE, STATUS_META, STATUS_ORDER, type CompatStatus } from '../data/compat';

const price = z.number().nonnegative().nullable();

export const planSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+-p\d{2}$/),
  name: z.string().min(1),
  quotaText: z.string().min(1),
  quotaGB: z.number().positive().nullable(),
  quotaType: z.enum(['monthly', 'total']).nullable(),
  quotaNote: z.string().nullable(),
  prices: z.object({ monthly: price, quarterly: price, halfYear: price, yearly: price, twoYear: price, threeYear: price, oneTime: price }),
  startingFrom: z.array(z.string()),
});

export const brandSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+$/),
  name: z.string().min(1),
  displayName: z.string().min(1),
  english: z.string().nullable(),
  alias: z.string().nullable(),
  order: z.number().int().min(1).max(20),
  orderFixed: z.boolean(),
  positioning: z.string().nullable(),
  promoUrl: z.string().url(),
  officialNote: z.string().nullable(),
  checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  coupon: z.object({
    code: z.string().min(1),
    discountRate: z.number().gt(0).lt(1).nullable(),
    status: z.enum(['user-confirmed-80', 'unconfirmed']),
    note: z.string(),
  }),
  index: z.object({ minMonthlyText: z.string(), minYearlyText: z.string(), yearlyPerMonthText: z.string() }),
  minMonthly: z.object({ planId: z.string(), plan: z.string(), price: z.number(), quotaText: z.string() }).nullable(),
  minYearly: z.object({ planId: z.string(), plan: z.string(), total: z.number(), perMonth: z.number(), quotaText: z.string() }).nullable(),
  referenceLines: z.array(z.string()),
  plans: z.array(planSchema).min(1),
  planNotes: z.array(z.string()),
  network: z.array(z.object({ label: z.string(), text: z.string() })),
  clientNote: z.string().nullable(),
  evidence: z.array(z.object({ text: z.string(), date: z.string().nullable(), urls: z.array(z.string()), kind: z.enum(['own-missing', 'third-party']) })),
  scenarios: z.array(z.string()),
  sources: z.array(z.object({ text: z.string(), urls: z.array(z.string()) })),
});

export type Brand = z.infer<typeof brandSchema>;
export type Plan = z.infer<typeof planSchema>;
export type PeriodKey = keyof Plan['prices'];

/**
 * 站长在源 MD 之后确认的优惠码信息。源 MD 与 brands.json 不改写，这里在加载时覆盖并注明日期。
 * 星岛梦：2026-12-02 站长确认 nmw888 已核验可用、折扣为 8 折（源 MD 口径为折扣未确认）。
 */
export const COUPON_VERIFIED_AT = '2026-12-02';
const COUPON_OVERRIDES: Record<string, { discountRate: number; note: string }> = {
  stardream: { discountRate: 0.8, note: 'nmw888；此前公开资料多标注新人 9 折，站长于 2026-12-02 确认为 8 折。适用档位、能否与周期优惠叠加以结算为准。' },
};

export const brands: Brand[] = z
  .array(brandSchema)
  .length(20)
  .parse(raw.brands)
  .map((b) => {
    const o = COUPON_OVERRIDES[b.id];
    return o ? { ...b, coupon: { ...b.coupon, discountRate: o.discountRate, status: 'user-confirmed-80' as const, note: o.note } } : b;
  });

export const PERIODS: { key: PeriodKey; label: string; months: number | null }[] = [
  { key: 'monthly', label: '月付', months: 1 },
  { key: 'quarterly', label: '季付', months: 3 },
  { key: 'halfYear', label: '半年', months: 6 },
  { key: 'yearly', label: '年付', months: 12 },
  { key: 'twoYear', label: '两年', months: 24 },
  { key: 'threeYear', label: '三年', months: 36 },
  { key: 'oneTime', label: '一次性', months: null },
];

/**
 * 指定推广链接的目的品牌是否已核验。未核验的品牌保留链接数据，但页面不激活购买按钮。
 * 梯子云：指定入口公开抓取标题为「灵动云线路检测」，目的品牌未确认（见源 MD）。
 * 用户核验后把对应 id 从此列表移除即可启用按钮。
 */
export const PROMO_UNVERIFIED: Record<string, string> = {
  tiziyun: '指定入口的公开抓取标题为「灵动云线路检测」，目的品牌尚未确认，核验前本站不激活前往按钮。',
};

export const isPromoActive = (b: Brand) => !(b.id in PROMO_UNVERIFIED);

export const getBrand = (id: string) => brands.find((b) => b.id === id);

export const fmt = (n: number | null | undefined) => (n == null ? '—' : `¥${Number.isInteger(n) ? n : n.toFixed(2).replace(/0$/, '')}`);
export const fmt2 = (n: number | null | undefined) => (n == null ? '—' : `¥${n.toFixed(2)}`);

export interface CompatEntry {
  planId: string;
  brandId: string;
  brandName: string;
  planName: string;
  quotaText: string;
  status: CompatStatus;
  statusLabel: string;
  confirmed: boolean;
  source: string;
  evidenceType: string;
  checkedAt: string;
  restrictions: string;
  protocol: string | null;
  format: string | null;
  notes: string;
}

export function compatForPlan(b: Brand, p: Plan): CompatEntry {
  const rule = compatRules[b.id];
  if (!rule) throw new Error(`缺少兼容性规则：${b.id}`);
  const o = rule.planOverrides?.[p.name] ?? {};
  const status = o.status ?? rule.status;
  return {
    planId: p.id,
    brandId: b.id,
    brandName: b.displayName,
    planName: p.name,
    quotaText: p.quotaText,
    status,
    statusLabel: STATUS_META[status].label,
    confirmed: STATUS_META[status].confirmed,
    source: COMPAT_SOURCE,
    evidenceType: o.evidenceType ?? rule.evidenceType,
    checkedAt: COMPAT_CHECKED_AT,
    restrictions: o.restrictions ?? rule.restrictions,
    protocol: o.protocol ?? rule.protocol,
    format: o.format ?? rule.format,
    notes: o.notes ?? rule.notes,
  };
}

export const compatEntries: CompatEntry[] = brands.flatMap((b) => b.plans.map((p) => compatForPlan(b, p)));

/** 品牌级概览状态：取该品牌各套餐中出现的全部状态（去重，保持枚举顺序） */
export function brandStatuses(b: Brand): CompatStatus[] {
  const set = new Set(b.plans.map((p) => compatForPlan(b, p).status));
  return STATUS_ORDER.filter((s) => set.has(s));
}

/** 品牌卡等概览位置展示的状态：有指定的品牌级概览时用它，否则汇总各套餐状态 */
export function headlineStatuses(b: Brand): CompatStatus[] {
  const h = compatRules[b.id]?.headline;
  return h ? [h] : brandStatuses(b);
}

export { STATUS_META, STATUS_ORDER };
export type { CompatStatus };
