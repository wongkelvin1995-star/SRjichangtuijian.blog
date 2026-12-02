import { describe, expect, it } from 'vitest';
import {
  daysLeft, subStatus, validateSub, looksSecret, toggleById, toggleCompare, pushHistory, refreshWatch, sanitizeImport, emptyData, countsOf,
  MAX_COMPARE, MAX_HISTORY, type WatchItem,
} from '../src/lib/user';
import { userSections, userPath } from '../src/data/user-sections';
import { siteEvents } from '../src/data/site-events';
import { NAV } from '../src/lib/site';

describe('套餐到期计算', () => {
  it('剩余天数：当天为 0，过期为负', () => {
    expect(daysLeft('2026-12-31', '2026-12-02')).toBe(29);
    expect(daysLeft('2026-12-02', '2026-12-02')).toBe(0);
    expect(daysLeft('2026-11-30', '2026-12-02')).toBe(-2);
    expect(daysLeft('2027-03-01', '2027-02-28')).toBe(1);
    expect(daysLeft('', '2026-12-02')).toBeNull();
    expect(daysLeft('2026-13-40', '2026-12-02')).toBeNull();
  });
  it('三种状态与未填写', () => {
    expect(subStatus('2027-06-01', '2026-12-02')).toBe('active');
    expect(subStatus('2026-12-16', '2026-12-02')).toBe('expiring');
    expect(subStatus('2026-12-17', '2026-12-02')).toBe('active');
    expect(subStatus('2026-12-02', '2026-12-02')).toBe('expiring');
    expect(subStatus('2026-12-01', '2026-12-02')).toBe('expired');
    expect(subStatus('', '2026-12-02')).toBe('no-end');
  });
});

describe('套餐记录校验', () => {
  const base = { brandId: 'lingdong', brandName: '灵动云', plan: '拂风', price: '20', start: '2026-12-01', end: '2026-12-31', cycle: '月付', quota: '100GB/月', note: '', renew: true };
  it('合法记录', () => {
    const r = validateSub(base);
    expect(r.ok).toBe(true);
    expect(r.value).toMatchObject({ brandId: 'lingdong', price: 20, renew: true });
    expect(validateSub({ ...base, price: '', end: '' }).value).toMatchObject({ price: null, end: '' });
  });
  it('拒绝非法输入', () => {
    expect(validateSub({ ...base, brandName: ' ' }).ok).toBe(false);
    expect(validateSub({ ...base, plan: '' }).ok).toBe(false);
    expect(validateSub({ ...base, price: '-1' }).ok).toBe(false);
    expect(validateSub({ ...base, price: 'abc' }).ok).toBe(false);
    expect(validateSub({ ...base, end: '2026-11-01' }).ok).toBe(false);
  });
  it('拒绝订阅链接、令牌与密码', () => {
    expect(validateSub({ ...base, note: 'https://example.com/api/v1/client/subscribe?token=xxxxxxxx' }).ok).toBe(false);
    expect(validateSub({ ...base, note: 'vless://xxxx@example.com:443' }).ok).toBe(false);
    expect(validateSub({ ...base, note: '密码：abc123' }).ok).toBe(false);
    expect(looksSecret('token=abcdef')).toBe(true);
    expect(looksSecret('年付，记得 11 月续费')).toBe(false);
  });
});

describe('收藏、对比与浏览记录', () => {
  it('收藏与取消收藏', () => {
    const a = toggleById([], 'lingdong', 't1');
    expect(a).toMatchObject({ on: true, list: [{ id: 'lingdong', at: 't1' }] });
    expect(toggleById(a.list, 'lingdong', 't2')).toMatchObject({ on: false, list: [] });
  });
  it('对比列表最多 5 家', () => {
    let list: string[] = [];
    for (const id of ['a', 'b', 'c', 'd', 'e']) list = toggleCompare(list, id).list;
    expect(list).toHaveLength(MAX_COMPARE);
    expect(toggleCompare(list, 'f')).toMatchObject({ full: true, on: false, list });
    expect(toggleCompare(list, 'c').list).toEqual(['a', 'b', 'd', 'e']);
  });
  it('浏览记录去重、置顶并限制条数', () => {
    let h = pushHistory([], { path: '/a/', title: 'A', kind: '教程', at: '1' });
    h = pushHistory(h, { path: '/b/', title: 'B', kind: '教程', at: '2' });
    h = pushHistory(h, { path: '/a/', title: 'A', kind: '教程', at: '3' });
    expect(h.map((x) => x.path)).toEqual(['/a/', '/b/']);
    expect(h[0].at).toBe('3');
    for (let i = 0; i < 150; i++) h = pushHistory(h, { path: `/p${i}/`, title: 'x', kind: '教程', at: String(i) });
    expect(h).toHaveLength(MAX_HISTORY);
  });
});

describe('价格关注', () => {
  const w: WatchItem = { key: 'lingdong', brandId: 'lingdong', planId: null, at: 't0', price: 99, dataDate: '2026-12-01', log: [] };
  it('价格不变不产生记录', () => {
    const r = refreshWatch(w, 99, '2026-12-01', 't1');
    expect(r.changed).toBe(false);
    expect(r.item.log).toHaveLength(0);
  });
  it('价格确实变化才记录一条', () => {
    const r = refreshWatch(w, 89, '2027-01-05', 't1');
    expect(r.changed).toBe(true);
    expect(r.item).toMatchObject({ price: 89, dataDate: '2027-01-05', log: [{ from: 99, to: 89, dataDate: '2027-01-05' }] });
    expect(refreshWatch(r.item, 89, '2027-01-05', 't2').changed).toBe(false);
  });
});

describe('导入导出', () => {
  it('导出再导入保持一致', () => {
    const d = emptyData();
    d.profile.nickname = '小明';
    d.favorites = [{ id: 'lingdong', at: '2026-12-02T00:00:00.000Z' }];
    d.compare = ['lingdong', 'twilight'];
    d.subs = [{ id: 's1', brandId: 'lingdong', brandName: '灵动云', plan: '拂风', price: 20, start: '2026-12-01', end: '2026-12-31', cycle: '月付', quota: '100GB/月', note: '备用', renew: false }];
    d.bookmarks = [{ path: '/guide/import/', at: 'x' }];
    d.progress = { '/guide/import/': { pct: 40, done: false, at: 'x' } };
    const r = sanitizeImport(JSON.parse(JSON.stringify(d)));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data).toEqual(d);
      expect(r.dropped).toBe(0);
      expect(countsOf(r.data)).toMatchObject({ favorites: 1, subs: 1, bookmarks: 1, compare: 2 });
    }
  });
  it('拒绝非本站数据', () => {
    expect(sanitizeImport(null).ok).toBe(false);
    expect(sanitizeImport({ v: 2 }).ok).toBe(false);
    expect(sanitizeImport([1, 2]).ok).toBe(false);
  });
  it('丢弃未知字段、非法路径并清空敏感文本', () => {
    const r = sanitizeImport({
      v: 1, evil: '<script>', profile: { nickname: 'https://x.example/sub?token=1', theme: 'pink', avatar: 99 },
      compare: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], history: [{ path: 'https://other.example/', title: 't' }, { path: '/guide/dns/', title: 'DNS' }],
      subs: [{ brandName: '某机场', plan: '月付', note: 'vmess://abc', price: -5 }],
      bookmarks: [{ path: 'javascript:alert(1)' }], progress: { '/guide/dns/': { pct: 500, done: 1 } },
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.profile).toMatchObject({ nickname: '', theme: 'dark', avatar: 0 });
      expect(r.data.compare).toHaveLength(MAX_COMPARE);
      expect(r.data.history.map((h) => h.path)).toEqual(['/guide/dns/']);
      expect(r.data.subs[0]).toMatchObject({ note: '', price: null });
      expect(r.data.bookmarks).toHaveLength(0);
      expect(r.data.progress['/guide/dns/']).toMatchObject({ pct: 100, done: false });
      expect(r.dropped).toBe(2);
      expect('evil' in r.data).toBe(false);
    }
  });
});

describe('个人中心路由与通知', () => {
  it('12 个页面、URL 唯一', () => {
    const paths = userSections.map((s) => userPath(s.id));
    expect(paths).toEqual(['/user/', '/user/favorites/', '/user/subscriptions/', '/user/compare/', '/user/history/', '/user/coupons/', '/user/price-watch/', '/user/devices/', '/user/bookmarks/', '/user/notifications/', '/user/settings/', '/user/support/']);
    expect(new Set(paths).size).toBe(12);
  });
  it('导航顺序：帮助之后是个人中心', () => {
    expect(NAV.map((n) => n.label)).toEqual(['首页', '机场对比', '订阅中心', '价格', '正版下载', '苹果设备', '教程', '帮助', '个人中心']);
  });
  it('站点事件有日期、唯一 id 与站内链接', () => {
    expect(new Set(siteEvents.map((e) => e.id)).size).toBe(siteEvents.length);
    for (const e of siteEvents) {
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.href.startsWith('/') && e.href.endsWith('/')).toBe(true);
    }
  });
});
