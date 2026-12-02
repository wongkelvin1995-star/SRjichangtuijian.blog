import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brands, compatEntries, compatForPlan, isPromoActive } from '../src/lib/brands';
import { keywordRoutes, allKeywords, launchRoutes, laterRoutes } from '../src/data/keywords';
import { calcPrice, estimateTraffic, searchDocs, yearlyPerMonth, type SearchDoc } from '../src/lib/tools';
import { matchPlans } from '../src/lib/match';
import { matchRows } from '../src/lib/match-rows';
import { diagNodes, diagMap, DIAG_START } from '../src/data/diagnostics';

// 公开仓库不含私有源资料；存在时才做逐字比对
const mdPath = join(process.cwd(), 'source', '20家机场核心资料_推广链接完整版.md');
const md = existsSync(mdPath) ? readFileSync(mdPath, 'utf8') : null;

const EXPECTED = [
  ['lingdong', 'https://varnexa.lingdongaff.com/#/?code=cRtb57aR', 'ld888'],
  ['twilight', 'https://varnexa.twilightaff.com/#/?code=luS59IhK', 'mm88'],
  ['breezenet', 'https://edp01.breezenetaff.com/#/?code=F0crqQRA', 'weifeng90'],
  ['flycat', 'https://flycat1.flycatvipaff.cc/#/?code=SK6P7LMM', 'flycat888'],
  ['dalaoyun', 'https://a01vipaff.dalaoyunaff.com/#/?code=RNCroNb4', 'dly88'],
  ['flyv', 'https://varnexa.flyvaff.com/#/?code=1SNK0si6', 'fly20'],
  ['wavenet', 'https://varnexa.wavenetaff.com/#/?code=83nv1H9D', 'lw888'],
  ['invisible', 'https://varnexa.invisibleaff.com/#/?code=sFTDwta2', 'yxr888'],
  ['tiziyun', 'https://tizi2.lingdongaff.com/#/?code=NSTRhs22', 'tzy888'],
  ['worryfree', 'https://wep01.worryfreeaff.com/#/?code=DZHPwBkv', 'woyou666'],
  ['firefly', 'https://vip02.fireflyaff.com/#/?code=qISCW40b', 'firefly'],
  ['quanqiuyun', 'https://n3oplhjnm.quanqiugttt1.club/#/?code=0S8ZW2TQ', 'qq88'],
  ['v2yun', 'https://fast.v2yunvipaff.com/#/?code=oRLBciX6', 'rabbit'],
  ['u1s1', 'https://pkdj7.vipaff.cc/#/?code=BTu09GMB', 'U1S1'],
  ['sogo', 'https://jbvfh.sogotztz2.sbs/#/?code=N5RI4FQU', 'SOGO10000'],
  ['kuajie', 'https://vip02.kuajieaff.com/#/?code=JwJ3erLP', 'kuajie'],
  ['flashleap', 'https://vip02.flashleapaff.com/#/?code=3davlewm', 'shanyue'],
  ['civet', 'https://vip02.civetaff.com/#/?code=hYsychWj', 'lingmao'],
  ['lightspeed', 'https://mdlky.gsyaff.com/#/?code=F7n0RNQb', 'AMM'],
  ['stardream', 'https://vip05.xdmaffvip.com/#/?code=8OfXD5OF', 'nmw888'],
] as const;

describe('品牌数据', () => {
  it('20 个 ID、顺序与指定推广链接逐字匹配', () => {
    expect(brands.map((b) => [b.id, b.promoUrl, b.coupon.code])).toEqual(EXPECTED.map((e) => [...e]));
    if (md) for (const b of brands) expect(md).toContain(b.promoUrl);
  });
  it('前 12 位为固定编辑顺序，灵动云第一', () => {
    expect(brands[0].id).toBe('lingdong');
    expect(brands.slice(0, 12).every((b, i) => b.order === i + 1 && b.orderFixed)).toBe(true);
    expect(brands.slice(12).every((b) => !b.orderFixed)).toBe(true);
  });
  it('20 个优惠码为 8 折；星岛梦为站长后续确认的覆盖值，原始数据保持未确认', () => {
    expect(brands.filter((b) => b.coupon.discountRate === 0.8)).toHaveLength(20);
    const sd = brands.find((b) => b.id === 'stardream')!;
    expect(sd.coupon).toMatchObject({ code: 'nmw888', discountRate: 0.8, status: 'user-confirmed-80' });
    const raw = JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'brands.json'), 'utf8')).brands.find((b: { id: string }) => b.id === 'stardream');
    expect(raw.coupon.discountRate).toBeNull();
  });
  it('套餐数值：缺失为 null 而非 0，年付折月 = 总价 / 12', () => {
    const ids = new Set<string>();
    for (const b of brands) {
      for (const p of b.plans) {
        expect(ids.has(p.id)).toBe(false);
        ids.add(p.id);
        for (const v of Object.values(p.prices)) expect(v === null || v > 0).toBe(true);
      }
      if (b.minYearly) expect(b.minYearly.perMonth).toBe(yearlyPerMonth(b.minYearly.total));
    }
    expect(ids.size).toBe(160);
    const ld = brands[0];
    expect(ld.minYearly).toMatchObject({ plan: '穿云', total: 99, perMonth: 8.25 });
    expect(ld.plans.find((p) => p.name === '凌霄')).toMatchObject({ quotaGB: 1500, quotaType: 'monthly' });
    expect(ld.plans.find((p) => p.name === '闲云')).toMatchObject({ quotaGB: 150, quotaType: 'total' });
    expect(ld.plans.find((p) => p.name === '穿云')!.prices.monthly).toBeNull();
    expect(brands.find((b) => b.id === 'v2yun')!.minYearly).toMatchObject({ total: 79.9, perMonth: 6.66 });
    expect(brands.find((b) => b.id === 'flycat')!.plans.find((p) => p.name === '定制套餐')!.startingFrom).toContain('monthly');
  });
  it('目的品牌未核验的推广链接不激活按钮，但链接数据保留', () => {
    const t = brands.find((b) => b.id === 'tiziyun')!;
    expect(isPromoActive(t)).toBe(false);
    expect(t.promoUrl).toBe('https://tizi2.lingdongaff.com/#/?code=NSTRhs22');
    expect(brands.filter(isPromoActive)).toHaveLength(19);
  });
});

describe('兼容性', () => {
  it('没有任何未经证据的“确认兼容”', () => {
    expect(compatEntries).toHaveLength(160);
    expect(compatEntries.filter((e) => e.confirmed)).toHaveLength(0);
    expect(compatEntries.some((e) => e.status === 'tested' || e.status === 'official')).toBe(false);
  });
  it('灵动云仅破晓、凌霄为条件申请', () => {
    const ld = brands[0];
    const cond = ld.plans.filter((p) => compatForPlan(ld, p).status === 'conditional').map((p) => p.name);
    expect(cond).toEqual(['破晓', '凌霄']);
    expect(ld.plans.filter((p) => compatForPlan(ld, p).status === 'limited')).toHaveLength(7);
  });
  it('记录不含订阅 token、账号等敏感字段', () => {
    const s = JSON.stringify(compatEntries);
    expect(s).not.toMatch(/token=|subscribe\?|password|passwd/i);
  });
});

describe('关键词映射', () => {
  it('200 个原词、46 个 URL，均无重复主归属', () => {
    expect(allKeywords).toHaveLength(200);
    expect(new Set(allKeywords).size).toBe(200);
    expect(keywordRoutes).toHaveLength(46);
    expect(new Set(keywordRoutes.map((r) => r.url)).size).toBe(46);
    expect(launchRoutes).toHaveLength(36);
    expect(laterRoutes).toHaveLength(10);
  });
  it('拓展路由都有已发布的承接页', () => {
    const launch = new Set(launchRoutes.map((r) => r.url));
    for (const r of laterRoutes) expect(launch.has(r.hostedBy!)).toBe(true);
  });
});

describe('价格计算器', () => {
  it('正常计算', () => {
    expect(calcPrice({ amount: 99, months: 12 })).toMatchObject({ ok: true, original: 99, perMonthOriginal: 8.25, discounted: null, saved: null });
    expect(calcPrice({ amount: '20', months: '1', discountRate: '0.8' })).toMatchObject({ ok: true, discounted: 16, saved: 4, perMonthDiscounted: 16 });
    expect(calcPrice({ amount: 79.9, months: 12 }).perMonthOriginal).toBe(6.66);
    expect(calcPrice({ amount: 0, months: 1 }).ok).toBe(true);
  });
  it('边界与非法输入', () => {
    expect(calcPrice({ amount: -1, months: 1 }).ok).toBe(false);
    expect(calcPrice({ amount: 'abc', months: 1 }).ok).toBe(false);
    expect(calcPrice({ amount: '', months: 1 }).ok).toBe(false);
    expect(calcPrice({ amount: 10, months: 0 }).ok).toBe(false);
    expect(calcPrice({ amount: 10, months: 1.5 }).ok).toBe(false);
    expect(calcPrice({ amount: 10, months: -3 }).ok).toBe(false);
    expect(calcPrice({ amount: 10, months: 1, discountRate: 0 }).ok).toBe(false);
    expect(calcPrice({ amount: 10, months: 1, discountRate: 1.2 }).ok).toBe(false);
    expect(calcPrice({ amount: 10, months: 1, discountRate: 'x' }).ok).toBe(false);
    expect(calcPrice({ amount: 10, months: 1, discountRate: 1 })).toMatchObject({ ok: true, discounted: 10, saved: 0 });
  });
});

describe('流量估算器', () => {
  it('区分 GB 与 GiB', () => {
    const r = estimateTraffic(8, 1, 1); // 8 Mbps × 3600 s = 3.6e9 字节
    expect(r).toMatchObject({ ok: true, bytes: 3.6e9, gb: 3.6, gib: 3.35 });
  });
  it('非法输入', () => {
    expect(estimateTraffic(0, 1, 1).ok).toBe(false);
    expect(estimateTraffic(5, 25, 1).ok).toBe(false);
    expect(estimateTraffic(5, 1, 0).ok).toBe(false);
    expect(estimateTraffic('a', 1, 1).ok).toBe(false);
  });
});

describe('选购匹配', () => {
  it('必须兼容时如实返回无匹配，未确认单列', () => {
    const r = matchPlans(matchRows, { budget: 30, period: 'any', minQuotaGB: 100, requireConfirmed: true });
    expect(r.confirmed).toHaveLength(0);
    expect(r.unconfirmed.length).toBeGreaterThan(0);
    expect(r.message).toContain('没有匹配结果');
    expect(r.unconfirmed.every((x) => !x.confirmed && (x.quotaGB ?? 0) >= 100)).toBe(true);
  });
  it('条件过严时提示无套餐', () => {
    const r = matchPlans(matchRows, { budget: 1, period: 'monthly', minQuotaGB: 5000, requireConfirmed: false });
    expect(r.confirmed).toHaveLength(0);
    expect(r.unconfirmed).toHaveLength(0);
    expect(r.message).toContain('没有套餐同时满足');
  });
  it('未知不会通过确认筛选；注入的已确认行才会进入匹配', () => {
    const fake = { ...matchRows[0], confirmed: true, status: 'tested' as const };
    const r = matchPlans([fake, ...matchRows.slice(1)], { budget: null, period: 'any', minQuotaGB: null, requireConfirmed: true });
    expect(r.confirmed).toEqual([fake]);
    expect(r.unconfirmed).toHaveLength(0);
  });
  it('预算按折合月价比较', () => {
    const r = matchPlans(matchRows, { budget: 9, period: 'yearly', minQuotaGB: null, requireConfirmed: false });
    expect(r.unconfirmed.every((x) => x.price / 12 <= 9)).toBe(true);
    expect(r.unconfirmed.some((x) => x.brandId === 'lingdong' && x.planName === '穿云')).toBe(true);
  });
});

describe('站内搜索', () => {
  const docs: SearchDoc[] = [
    { url: '/help/subscription/', title: '小火箭订阅导入和更新失败', description: '订阅无法导入的排查', section: '帮助', body: '订阅更新失败时先检查链接是否完整。' },
    { url: '/guide/dns/', title: 'Shadowrocket DNS 与网络设置', description: 'DNS 设置思路', section: '教程', body: '域名解析在代理中的作用。' },
    { url: '/brands/lingdong/', title: '灵动云机场档案', description: '灵动云套餐', section: '品牌', body: '拂风 驭浪 破晓 凌霄 IEPL' },
  ];
  it('中文子串与多词检索', () => {
    expect(searchDocs(docs, '订阅更新失败')[0].url).toBe('/help/subscription/');
    expect(searchDocs(docs, 'dns 设置')[0].url).toBe('/guide/dns/');
    expect(searchDocs(docs, '灵动云')[0].url).toBe('/brands/lingdong/');
    expect(searchDocs(docs, 'iepl')[0].url).toBe('/brands/lingdong/');
  });
  it('空查询与无结果', () => {
    expect(searchDocs(docs, '   ')).toEqual([]);
    expect(searchDocs(docs, '量子计算机')).toEqual([]);
  });
});

describe('故障自查决策树', () => {
  it('所有分支都指向存在的节点，且都能到达结论', () => {
    expect(diagMap.has(DIAG_START)).toBe(true);
    const reach = new Set<string>();
    const walk = (id: string, depth = 0) => {
      expect(depth).toBeLessThan(12);
      const n = diagMap.get(id);
      expect(n, id).toBeDefined();
      reach.add(id);
      if (n!.kind === 'q') n!.options.forEach((o) => walk(o.next, depth + 1));
    };
    walk(DIAG_START);
    expect(reach.size).toBe(diagNodes.length);
    const cats = new Set(diagNodes.filter((n) => n.kind === 'r').map((n) => (n.kind === 'r' ? n.category : '')));
    for (const c of ['本地网络', '到期与流量', '订阅权限', '订阅格式', 'DNS']) expect(cats.has(c as never)).toBe(true);
  });
});
