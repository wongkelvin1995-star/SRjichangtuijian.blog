// 个人中心各页面的渲染与交互。数据：localStorage（个人数据）+ /user/data.json（站内只读资料）。
import { load, update, save, clearAll, nowIso, persistent } from './user-store';
import { copyText } from './site';
import {
  MAX_COMPARE, MIN_COMPARE, SUB_STATUS_LABEL, countsOf, daysLeft, subStatus, todayStr, validateSub, looksSecret,
  refreshWatch, sanitizeImport, toggleCompare, type UserData, type SubRecord, type WatchItem,
} from '../lib/user';

interface PlanInfo { id: string; name: string; quota: string; prices: Record<string, number | null>; compat: string }
interface BrandInfo {
  id: string; name: string; order: number; positioning: string | null; checkedAt: string | null;
  minMonthly: { plan: string; price: number; quotaText: string } | null;
  minYearly: { plan: string; total: number; perMonth: number; quotaText: string } | null;
  coupon: { code: string; rate: number | null; status: string; note: string };
  plans: PlanInfo[]; lines: string | null; regionsText: string | null; regions: string[]; protocol: string | null;
  clients: string | null; compat: string[]; compatNote: string; evidence: string[]; promo: string | null;
}
interface ArticleInfo { path: string; title: string; summary: string; section: string; sectionLabel: string; updated: string }
interface EventInfo { id: string; date: string; type: string; title: string; body: string; href: string }
interface SiteData { source: string; brands: BrandInfo[]; articles: ArticleInfo[]; events: EventInfo[] }
interface Cfg { view: string; deviceTypes: string[]; clients: string[]; cycles: string[]; themes: { id: string; label: string }[]; priceSorts: { id: string; label: string }[]; sections: { id: string; label: string; path: string }[] }

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | number | null | undefined> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k === 'text') e.textContent = String(v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, String(v));
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}
const money = (n: number | null | undefined) => (n == null ? '—' : '¥' + (Number.isInteger(n) ? n : n.toFixed(2)));
const fmtDate = (iso: string) => (iso ? iso.slice(0, 10) : '—');
const fmtTime = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '—' : `${todayStr(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const uid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const PERIOD_LABEL: Record<string, string> = { monthly: '月付', quarterly: '季付', halfYear: '半年', yearly: '年付', twoYear: '两年', threeYear: '三年', oneTime: '一次性' };

const cfgEl = document.querySelector('[data-user-cfg]');
const root = document.querySelector<HTMLElement>('[data-user-view]');

if (cfgEl && root) {
  const cfg = JSON.parse(cfgEl.textContent!) as Cfg;
  let site: SiteData | null = null;
  const brand = (id: string) => site?.brands.find((b) => b.id === id);
  const article = (p: string) => site?.articles.find((a) => a.path === p);

  /* ---------- 通用小部件 ---------- */
  const empty = (text: string, link?: { href: string; label: string }) => h('p', { class: 'empty' }, text, link ? ' ' : null, link ? h('a', { href: link.href, text: link.label }) : null);
  const btn = (label: string, onClick: () => void, cls = 'btn') => { const b = h('button', { type: 'button', class: cls, text: label }); b.addEventListener('click', onClick); return b; };
  /** 两步确认按钮：第一次点击变为“再点一次确认”，4 秒后复原 */
  const confirmBtn = (label: string, onConfirm: () => void, cls = 'btn danger') => {
    const b = h('button', { type: 'button', class: cls, text: label });
    let armed = 0;
    b.addEventListener('click', () => {
      if (armed) { window.clearTimeout(armed); armed = 0; onConfirm(); return; }
      b.textContent = '再点一次确认';
      armed = window.setTimeout(() => { armed = 0; b.textContent = label; }, 4000);
    });
    return b;
  };
  const field = (label: string, control: HTMLElement, help?: string) => {
    const id = control.id || `f-${Math.random().toString(36).slice(2, 8)}`;
    control.id = id;
    return h('div', { class: 'field' }, h('label', { for: id, text: label }), control, help ? h('span', { class: 'help', text: help }) : null);
  };
  const select = (name: string, options: [string, string][], value = '') => {
    const s = h('select', { name });
    for (const [v, t] of options) { const o = h('option', { value: v, text: t }); if (v === value) o.selected = true; s.append(o); }
    return s;
  };
  const input = (name: string, type = 'text', value = '', extra: Record<string, string> = {}) => h('input', { name, type, value, autocomplete: 'off', ...extra });
  const say = (el: HTMLElement, text: string, bad = false) => { el.textContent = text; el.className = bad ? 'form-msg bad' : 'form-msg'; };
  const avatarEl = (d: UserData, size = 64) => {
    const ch = (d.profile.nickname.trim()[0] ?? '游').toUpperCase();
    return h('span', { class: `avatar a${d.profile.avatar}`, style: `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px`, 'aria-hidden': 'true', text: ch });
  };
  const table = (head: string[], rows: (Child | Child[])[][], caption?: string) => {
    const t = h('table');
    if (caption) t.append(h('caption', { text: caption }));
    t.append(h('thead', {}, h('tr', {}, ...head.map((x) => h('th', { scope: 'col', text: x })))));
    const tb = h('tbody');
    for (const r of rows) tb.append(h('tr', {}, ...r.map((c, i) => { const cell = h(i === 0 ? 'th' : 'td', i === 0 ? { scope: 'row' } : {}); for (const k of Array.isArray(c) ? c : [c]) if (k) cell.append(k); return cell; })));
    t.append(tb);
    return h('div', { class: 'table-wrap' }, t);
  };
  const actBtn = (act: string, id: string, name: string, label: string) => h('button', { type: 'button', class: 'btn user-btn', 'data-user-act': act, 'data-id': id, 'data-name': name, 'aria-pressed': 'false' }, h('span', { 'data-label': true, text: label }));

  /* ---------- 通知计算（工作台与通知页共用） ---------- */
  interface Notice { id: string; date: string; type: string; title: string; body: string; href: string }
  const notices = (d: UserData): Notice[] => {
    const today = todayStr();
    const list: Notice[] = [];
    for (const s of d.subs) {
      const st = subStatus(s.end, today);
      const left = daysLeft(s.end, today);
      if (st === 'expiring') list.push({ id: `sub-${s.id}-${s.end}-soon`, date: today, type: '到期提醒', title: `${s.brandName}“${s.plan}”还有 ${left} 天到期`, body: `到期日 ${s.end}。${s.renew ? '你标记了计划续费。' : '你没有标记续费。'}这条提醒是打开页面时按你填写的日期计算的。`, href: '/user/subscriptions/' });
      if (st === 'expired') list.push({ id: `sub-${s.id}-${s.end}-over`, date: s.end, type: '到期提醒', title: `${s.brandName}“${s.plan}”已到期`, body: `按你填写的到期日 ${s.end} 计算，已过期 ${Math.abs(left ?? 0)} 天。`, href: '/user/subscriptions/' });
    }
    for (const w of d.watch) {
      const b = brand(w.brandId);
      for (const l of w.log) {
        const up = (l.to ?? 0) > (l.from ?? 0);
        list.push({ id: `watch-${w.key}-${l.at}`, date: l.at.slice(0, 10), type: '价格变化', title: `${b?.name ?? w.brandId} 参考价${l.from == null || l.to == null ? '记录变化' : up ? '上涨' : '下降'}`, body: `数据库参考价由 ${money(l.from)} 变为 ${money(l.to)}（资料核对日期 ${l.dataDate ?? '未注明'}）。`, href: '/user/price-watch/' });
      }
    }
    for (const e of site?.events ?? []) list.push({ ...e });
    return list.sort((a, b) => b.date.localeCompare(a.date));
  };

  /* ---------- 价格关注：与数据库当前参考价比较 ---------- */
  const watchCurrent = (w: WatchItem): { price: number | null; label: string; period: string } => {
    const b = brand(w.brandId);
    if (!b) return { price: null, label: w.brandId, period: '' };
    if (w.planId) {
      const p = b.plans.find((x) => x.id === w.planId);
      if (!p) return { price: null, label: `${b.name} · 套餐已不在数据库中`, period: '' };
      const key = ['yearly', 'monthly', 'oneTime', 'quarterly', 'halfYear', 'twoYear', 'threeYear'].find((k) => p.prices[k] != null);
      return { price: key ? p.prices[key] : null, label: `${b.name} · ${p.name}（${p.quota}）`, period: key ? PERIOD_LABEL[key] : '' };
    }
    return { price: b.minYearly?.total ?? b.minMonthly?.price ?? null, label: `${b.name} · 最低记录${b.minYearly ? '年付' : '月付'}`, period: b.minYearly ? '年付' : '月付' };
  };
  const syncWatch = () => {
    if (!site) return;
    const d = load();
    let changed = false;
    const next = d.watch.map((w) => {
      const b = brand(w.brandId);
      const r = refreshWatch(w, watchCurrent(w).price, b?.checkedAt ?? null, nowIso());
      if (r.changed) changed = true;
      return r.item;
    });
    if (changed) update((x) => { x.watch = next; });
  };

  /* ---------- 视图 ---------- */
  const views: Record<string, (el: HTMLElement) => void> = {
    home(el) {
      const d = load();
      const c = countsOf(d);
      const name = d.profile.nickname.trim() || '游客';
      const hr = new Date().getHours();
      const greet = hr < 6 ? '夜深了' : hr < 12 ? '早上好' : hr < 18 ? '下午好' : '晚上好';
      el.append(
        h('div', { class: 'card user-hero' },
          avatarEl(d, 72),
          h('div', {},
            h('p', { class: 'user-name', text: name }),
            h('p', { class: 'muted', text: `${greet}，${name}。当前模式：游客模式（数据保存在本浏览器）` }),
            h('p', { class: 'small' }, h('a', { href: '/user/settings/', text: d.profile.nickname ? '修改昵称与头像' : '设置昵称与头像' })),
          ),
        ),
      );
      const stat = (n: number, label: string, href: string) => h('a', { class: 'card stat', href }, h('strong', { text: String(n) }), h('span', { text: label }));
      el.append(h('div', { class: 'stat-grid' },
        stat(c.favorites, '收藏机场', '/user/favorites/'), stat(c.subs, '已保存套餐', '/user/subscriptions/'), stat(c.watch, '已关注价格', '/user/price-watch/'),
        stat(c.history, '浏览历史', '/user/history/'), stat(c.bookmarks, '已保存教程', '/user/bookmarks/'),
      ));
      const today = todayStr();
      const due = d.subs.filter((s) => ['expiring', 'expired'].includes(subStatus(s.end, today)));
      const box = (title: string, href: string, body: Child) => h('div', { class: 'card' }, h('h2', { text: title }), body, h('p', { class: 'small', style: 'margin-top:10px' }, h('a', { href, text: '查看全部 →' })));
      const listOf = (items: Child[]) => h('ul', { class: 'plain-list' }, ...items);
      el.append(h('div', { class: 'user-cols' },
        box('套餐到期', '/user/subscriptions/', due.length
          ? listOf(due.map((s) => h('li', {}, `${s.brandName} · ${s.plan}：`, h('span', { class: 'badge', 'data-sub': subStatus(s.end, today), text: SUB_STATUS_LABEL[subStatus(s.end, today)] }), ` ${s.end}`)))
          : h('p', { class: 'muted', text: d.subs.length ? '没有即将到期或已到期的套餐记录。' : '还没有套餐记录。' })),
        box('最近浏览', '/user/history/', d.history.length
          ? listOf(d.history.slice(0, 4).map((x) => h('li', {}, h('a', { href: x.path, text: x.title }), h('span', { class: 'muted small', text: ` · ${fmtDate(x.at)}` }))))
          : h('p', { class: 'muted', text: '浏览品牌档案或教程后会显示在这里。' })),
        box('最新通知', '/user/notifications/', listOf(notices(d).slice(0, 4).map((n) => h('li', {}, h('span', { class: 'tag', text: n.type }), h('a', { href: n.href, text: n.title }))))),
      ));
      el.append(h('div', { class: 'card' }, h('h2', { text: '从这里开始' }), h('ul', { class: 'link-list' },
        h('li', {}, h('a', { href: '/brands/' }, '浏览 20 家品牌档案', h('span', { text: '在卡片上点“收藏”或“加入对比”' }))),
        h('li', {}, h('a', { href: '/coupons/' }, '查看优惠码', h('span', { text: '点收藏图标保存到个人中心' }))),
        h('li', {}, h('a', { href: '/guide/' }, '教程路线', h('span', { text: '收藏教程并保存阅读进度' }))),
      )));
    },

    favorites(el) {
      const d0 = load();
      const state = { q: '', sort: d0.profile.priceSort, region: '' };
      const q = input('q', 'search', '', { placeholder: '搜索已收藏的机场' });
      const sort = select('sort', cfg.priceSorts.map((s) => [s.id, s.label] as [string, string]), state.sort);
      const regions = [...new Set((site?.brands ?? []).flatMap((b) => b.regions))];
      const region = select('region', [['', '全部地区'], ...regions.map((r) => [r, r] as [string, string])]);
      el.append(h('div', { class: 'card tool' }, h('div', { class: 'form-grid' }, field('搜索', q), field('排序', sort), field('节点地区（资料口径）', region, '地区来自品牌资料的历史或宣传覆盖，不是实时在线清单。'))));
      const out = h('div', { class: 'user-list' });
      el.append(out);
      const list = () => {
        out.textContent = '';
        const d = load();
        let items = d.favorites.map((f) => brand(f.id)).filter((b): b is BrandInfo => Boolean(b));
        if (!d.favorites.length) { out.append(empty('还没有收藏任何机场。', { href: '/brands/', label: '去品牌档案看看' })); return; }
        const kw = state.q.trim().toLowerCase();
        if (kw) items = items.filter((b) => (b.name + (b.positioning ?? '') + b.id).toLowerCase().includes(kw));
        if (state.region) items = items.filter((b) => b.regions.includes(state.region));
        if (state.sort === 'monthly') items.sort((a, b) => (a.minMonthly?.price ?? 1e9) - (b.minMonthly?.price ?? 1e9));
        else if (state.sort === 'yearly') items.sort((a, b) => (a.minYearly?.perMonth ?? 1e9) - (b.minYearly?.perMonth ?? 1e9));
        else items.sort((a, b) => a.order - b.order);
        out.append(h('p', { class: 'muted small', text: `共收藏 ${d.favorites.length} 家，当前显示 ${items.length} 家。` }));
        if (!items.length) { out.append(empty('没有符合搜索或筛选条件的收藏。')); return; }
        for (const b of items) {
          const msg = h('span', { class: 'copy-msg', 'data-copy-msg': true, role: 'status' });
          out.append(h('article', { class: 'card user-card' },
            h('h2', {}, h('a', { href: `/brands/${b.id}/`, text: b.name })),
            h('p', { class: 'muted small', text: b.positioning ?? '' }),
            h('dl', { class: 'kv' },
              h('dt', { text: '最低记录月付' }), h('dd', { text: b.minMonthly ? `${money(b.minMonthly.price)}/月（${b.minMonthly.plan}，${b.minMonthly.quotaText}）` : '档案未列' }),
              h('dt', { text: '最低记录年付' }), h('dd', { text: b.minYearly ? `${money(b.minYearly.total)}/年，折合 ${money(b.minYearly.perMonth)}/月` : '档案未列' }),
              h('dt', { text: '节点地区' }), h('dd', { text: b.regions.length ? b.regions.join('、') : '资料未列' }),
              h('dt', { text: '小火箭兼容' }), h('dd', { text: b.compat.join('、') }),
              h('dt', { text: '资料核对' }), h('dd', { text: b.checkedAt ?? '未注明' }),
            ),
            h('div', { class: 'coupon' }, h('span', { class: 'muted small', text: '优惠码' }), h('code', { text: b.coupon.code }), h('button', { type: 'button', class: 'btn copy-btn', 'data-copy': b.coupon.code, text: '复制' }), msg),
            h('div', { class: 'btn-row' }, h('a', { class: 'btn', href: `/brands/${b.id}/`, text: '查看档案' }), actBtn('cmp', b.id, b.name, '加入对比'), actBtn('fav', b.id, b.name, '已收藏')),
          ));
        }
        document.dispatchEvent(new CustomEvent('sr-user-repaint'));
      };
      q.addEventListener('input', () => { state.q = q.value; list(); });
      sort.addEventListener('change', () => { state.sort = sort.value; list(); });
      region.addEventListener('change', () => { state.region = region.value; list(); });
      rerender = list;
      list();
    },

    subscriptions(el) {
      let editing: string | null = null;
      const brandSel = select('brandId', [['', '请选择'], ...(site?.brands ?? []).map((b) => [b.id, b.name] as [string, string]), ['other', '其他（手动填写）']]);
      const otherName = input('brandName', 'text', '', { maxlength: '40', placeholder: '品牌名称' });
      const plan = input('plan', 'text', '', { maxlength: '60', list: 'sub-plans' });
      const dl = h('datalist', { id: 'sub-plans' });
      const price = input('price', 'text', '', { inputmode: 'decimal' });
      const start = input('start', 'date');
      const end = input('end', 'date');
      const cycle = select('cycle', cfg.cycles.map((c) => [c, c] as [string, string]));
      const quota = input('quota', 'text', '', { maxlength: '40', placeholder: '例如 150GB/月' });
      const note = h('textarea', { name: 'note', rows: '2', maxlength: '300' });
      const renew = h('input', { type: 'checkbox', name: 'renew' });
      const msg = h('p', { class: 'form-msg', role: 'alert' });
      const submit = h('button', { type: 'submit', class: 'btn primary', text: '保存记录' });
      const cancel = btn('取消编辑', () => reset(), 'btn ghost');
      cancel.hidden = true;
      const otherWrap = field('品牌名称', otherName);
      otherWrap.hidden = true;
      const form = h('form', { class: 'card tool', novalidate: true },
        h('h2', { text: '添加套餐记录' }),
        h('p', { class: 'notice warn', text: '请只记录套餐名称、价格和日期。不要填写机场账号、密码、订阅链接或访问令牌——表单会拒绝保存这类内容。' }),
        h('div', { class: 'form-grid' }, field('机场品牌', brandSel), otherWrap, field('套餐名称', plan), dl, field('套餐价格（元）', price, '你实际支付的金额，可留空。'), field('购买周期', cycle),
          field('购买日期', start), field('到期日期', end, '一次性流量包可留空。'), field('每月流量', quota)),
        field('个人备注', note, '最多 300 字。'),
        h('label', { class: 'check' }, renew, ' 计划续费'),
        h('div', { class: 'btn-row' }, submit, cancel), msg,
      );
      const out = h('div', { class: 'user-list' });
      el.append(form, out);
      const fillPlans = () => {
        dl.textContent = '';
        const b = brand(brandSel.value);
        otherWrap.hidden = brandSel.value !== 'other';
        for (const p of b?.plans ?? []) dl.append(h('option', { value: p.name }));
      };
      brandSel.addEventListener('change', fillPlans);
      plan.addEventListener('change', () => {
        const p = brand(brandSel.value)?.plans.find((x) => x.name === plan.value.trim());
        if (p && !quota.value) quota.value = p.quota;
      });
      const reset = () => { form.reset(); editing = null; submit.textContent = '保存记录'; cancel.hidden = true; fillPlans(); say(msg, ''); };
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const b = brand(brandSel.value);
        const r = validateSub({ brandId: brandSel.value, brandName: b ? b.name : otherName.value, plan: plan.value, price: price.value, start: start.value, end: end.value, cycle: cycle.value, quota: quota.value, note: note.value, renew: renew.checked });
        if (!r.ok || !r.value) { say(msg, r.errors.join(' '), true); return; }
        const value = r.value;
        const wasEdit = editing;
        update((d) => {
          if (editing) d.subs = d.subs.map((s) => (s.id === editing ? { ...value, id: s.id } : s));
          else d.subs = [{ ...value, id: uid('s') }, ...d.subs];
        });
        reset();
        say(msg, wasEdit ? '已更新记录。' : '已保存记录。');
      });
      const edit = (s: SubRecord) => {
        editing = s.id;
        brandSel.value = brand(s.brandId) ? s.brandId : 'other';
        fillPlans();
        otherName.value = brand(s.brandId) ? '' : s.brandName;
        plan.value = s.plan; price.value = s.price == null ? '' : String(s.price); start.value = s.start; end.value = s.end; cycle.value = s.cycle; quota.value = s.quota; note.value = s.note; renew.checked = s.renew;
        submit.textContent = '保存修改'; cancel.hidden = false; say(msg, `正在编辑：${s.brandName} · ${s.plan}`);
        form.scrollIntoView({ block: 'start' });
        plan.focus();
      };
      const list = () => {
        out.textContent = '';
        const d = load();
        const today = todayStr();
        out.append(h('h2', { text: `已记录的套餐（${d.subs.length}）` }));
        if (!d.subs.length) { out.append(empty('还没有套餐记录。用上面的表单添加第一条。')); return; }
        const order = { expired: 0, expiring: 1, active: 2, 'no-end': 3 };
        const subs = [...d.subs].sort((a, b) => order[subStatus(a.end, today)] - order[subStatus(b.end, today)] || a.end.localeCompare(b.end));
        for (const s of subs) {
          const st = subStatus(s.end, today);
          const left = daysLeft(s.end, today);
          const leftText = left == null ? '未填写到期日，无法计算' : left < 0 ? `已过期 ${-left} 天` : left === 0 ? '今天到期' : `剩余 ${left} 天`;
          out.append(h('article', { class: 'card user-card' },
            h('h3', {}, brand(s.brandId) ? h('a', { href: `/brands/${s.brandId}/`, text: s.brandName }) : s.brandName, ` · ${s.plan} `, h('span', { class: 'badge', 'data-sub': st, text: SUB_STATUS_LABEL[st] })),
            h('dl', { class: 'kv' },
              h('dt', { text: '剩余有效期' }), h('dd', { text: leftText }),
              h('dt', { text: '购买 / 到期' }), h('dd', { text: `${s.start || '未填写'} / ${s.end || '未填写'}` }),
              h('dt', { text: '价格 / 周期' }), h('dd', { text: `${s.price == null ? '未填写' : money(s.price)} / ${s.cycle}` }),
              h('dt', { text: '每月流量' }), h('dd', { text: s.quota || '未填写' }),
              h('dt', { text: '计划续费' }), h('dd', { text: s.renew ? '是' : '否' }),
              s.note ? h('dt', { text: '备注' }) : null, s.note ? h('dd', { text: s.note }) : null,
            ),
            h('div', { class: 'btn-row' }, btn('编辑', () => edit(s)), confirmBtn('删除', () => update((x) => { x.subs = x.subs.filter((y) => y.id !== s.id); }))),
          ));
        }
        out.append(h('p', { class: 'small muted', text: `状态按你填写的到期日与今天（${today}）计算：到期前 14 天内显示“即将到期”。本站不提供机场订阅服务，也无法核实这些记录。` }));
      };
      rerender = list;
      fillPlans();
      list();
    },

    compare(el) {
      const pick = h('div', { class: 'card tool' });
      const out = h('div', { class: 'user-list' });
      el.append(pick, out);
      const draw = () => {
        const d = load();
        pick.textContent = '';
        pick.append(h('h2', { text: `选择机场（${d.compare.length}/${MAX_COMPARE}）` }), h('p', { class: 'muted small', text: `至少选择 ${MIN_COMPARE} 家、最多 ${MAX_COMPARE} 家。也可以在品牌卡片上点“加入对比”。` }));
        const grid = h('div', { class: 'check-grid' });
        const warn = h('p', { class: 'form-msg bad', role: 'alert' });
        for (const b of site?.brands ?? []) {
          const cb = h('input', { type: 'checkbox', value: b.id });
          cb.checked = d.compare.includes(b.id);
          cb.addEventListener('change', () => {
            const r = toggleCompare(load().compare, b.id);
            if (r.full) { cb.checked = false; say(warn, `最多对比 ${MAX_COMPARE} 家，请先取消一家。`, true); return; }
            update((x) => { x.compare = r.list; });
          });
          grid.append(h('label', { class: 'check' }, cb, ` ${b.name}`));
        }
        pick.append(grid, warn, h('div', { class: 'btn-row' }, d.compare.length ? confirmBtn('清空对比列表', () => update((x) => { x.compare = []; }), 'btn ghost') : null));
        out.textContent = '';
        const sel = d.compare.map(brand).filter((b): b is BrandInfo => Boolean(b));
        if (sel.length < MIN_COMPARE) { out.append(empty(`已选 ${sel.length} 家，再选 ${MIN_COMPARE - sel.length} 家即可开始对比。`)); return; }
        const row = (label: string, f: (b: BrandInfo) => string) => [label, ...sel.map(f)];
        const quotaRange = (b: BrandInfo) => { const m = b.plans.filter((p) => /\/月/.test(p.quota)).map((p) => p.quota); return m.length ? `${m.length} 个周期档：${m[0]} 至 ${m[m.length - 1]}` : '档案未列周期流量'; };
        out.append(table(['对比项', ...sel.map((b) => b.name)], [
          row('最低月付价格', (b) => (b.minMonthly ? `${money(b.minMonthly.price)}（${b.minMonthly.plan}）` : '档案未列')),
          row('最低年付价格', (b) => (b.minYearly ? `${money(b.minYearly.total)}（${b.minYearly.plan}）` : '档案未列')),
          row('年付折算月价', (b) => (b.minYearly ? money(b.minYearly.perMonth) : '—')),
          row('套餐流量', quotaRange),
          row('线路类型', (b) => b.lines ?? '资料未列'),
          row('节点覆盖', (b) => b.regionsText ?? '资料未列'),
          row('Shadowrocket 兼容性', (b) => `${b.compat.join('、')}。${b.compatNote}`),
          row('客户端支持', (b) => b.clients ?? '资料未列'),
          row('优惠码', (b) => `${b.coupon.code}（${b.coupon.status === 'user-confirmed-80' ? '8 折，已核验' : '折扣未确认'}）`),
          row('历史测试记录', (b) => (b.evidence.length ? b.evidence.join(' ／ ') : '资料未列第三方记录')),
          row('资料核对日期', (b) => b.checkedAt ?? '未注明'),
        ], '价格为未折扣的公开档案历史标价；线路、节点与测试记录为品牌说明或第三方历史记录，非本站实测。'));
        out.append(h('p', { class: 'small muted', text: `资料来源：${site?.source ?? ''}。兼容性没有任何一项属于“已实测”或“官方明确支持”。` }),
          h('div', { class: 'btn-row' }, ...sel.map((b) => h('a', { class: 'btn', href: `/brands/${b.id}/`, text: `${b.name}档案` })), h('a', { class: 'btn ghost', href: '/compare/', text: '按套餐对比 →' })));
      };
      rerender = draw;
      draw();
    },

    history(el) {
      const out = h('div', { class: 'user-list' });
      el.append(out);
      const list = () => {
        out.textContent = '';
        const d = load();
        if (!d.profile.historyEnabled) out.append(h('p', { class: 'notice warn' }, '浏览记录已关闭，新的访问不会被记录。', h('a', { href: '/user/settings/', text: '去设置开启' })));
        if (!d.history.length) { out.append(empty('还没有浏览记录。打开任意品牌档案或教程后会出现在这里。', { href: '/guide/', label: '去看教程' })); return; }
        out.append(h('div', { class: 'btn-row', style: 'margin-bottom:14px' }, h('span', { class: 'muted', text: `最近浏览 ${d.history.length} 条（最多保留 100 条）` }), confirmBtn('清空全部历史', () => update((x) => { x.history = []; }))));
        out.append(table(['页面', '类型', '浏览时间', '操作'], d.history.map((x) => [
          h('a', { href: x.path, text: x.title }), x.kind, fmtTime(x.at),
          [h('a', { class: 'btn', href: x.path, text: '继续阅读' }), ' ', btn('删除', () => update((y) => { y.history = y.history.filter((z) => z.path !== x.path); }), 'btn ghost')],
        ])));
      };
      rerender = list;
      list();
    },

    coupons(el) {
      const out = h('div', { class: 'user-list' });
      el.append(out);
      const list = () => {
        out.textContent = '';
        const d = load();
        const items = d.coupons.map((c) => brand(c.id)).filter((b): b is BrandInfo => Boolean(b));
        if (!items.length) { out.append(empty('还没有收藏优惠码。', { href: '/coupons/', label: '去优惠码页面' })); return; }
        out.append(h('p', { class: 'muted small', text: `已收藏 ${items.length} 个优惠码。` }));
        const grid = h('div', { class: 'user-grid' });
        for (const b of items) {
          grid.append(h('article', { class: 'card user-card' },
            h('h2', { text: b.name }),
            h('div', { class: 'coupon' }, h('code', { text: b.coupon.code }), h('button', { type: 'button', class: 'btn copy-btn', 'data-copy': b.coupon.code, 'aria-label': `复制${b.name}优惠码`, text: '复制' }), h('span', { class: 'copy-msg', 'data-copy-msg': true, role: 'status' })),
            h('dl', { class: 'kv' },
              h('dt', { text: '折扣比例' }), h('dd', { text: b.coupon.rate ? `${b.coupon.rate * 10} 折（站长已核验可用，2026-12-02）` : '未确认（公开参考新人 9 折，未验券）' }),
              h('dt', { text: '适用条件' }), h('dd', { text: b.coupon.note || '以结算页为准' }),
              h('dt', { text: '资料更新' }), h('dd', { text: b.checkedAt ?? '未注明' }),
            ),
            h('div', { class: 'btn-row' }, h('a', { class: 'btn', href: `/brands/${b.id}/`, text: '品牌详情' }), actBtn('coupon', b.id, b.name, '已收藏优惠码')),
          ));
        }
        out.append(grid, h('p', { class: 'small muted', text: '本站没有优惠码的有效期信息，也不保证当前可用；能否用于某一档套餐以结算页为准。' }));
        document.dispatchEvent(new CustomEvent('sr-user-repaint'));
      };
      rerender = list;
      list();
    },

    'price-watch'(el) {
      syncWatch();
      const brandSel = select('b', (site?.brands ?? []).map((b) => [b.id, b.name] as [string, string]));
      const planSel = select('p', []);
      const msg = h('p', { class: 'form-msg', role: 'status' });
      const fill = () => { planSel.textContent = ''; planSel.append(h('option', { value: '', text: '整个品牌（最低记录价）' })); for (const p of brand(brandSel.value)?.plans ?? []) planSel.append(h('option', { value: p.id, text: `${p.name}（${p.quota}）` })); };
      brandSel.addEventListener('change', fill);
      fill();
      const add = btn('添加关注', () => {
        const b = brand(brandSel.value);
        if (!b) return;
        const key = planSel.value ? `${b.id}:${planSel.value}` : b.id;
        if (load().watch.some((w) => w.key === key)) { say(msg, '已经关注过这一项。', true); return; }
        const item: WatchItem = { key, brandId: b.id, planId: planSel.value || null, at: nowIso(), price: null, dataDate: b.checkedAt, log: [] };
        item.price = watchCurrent(item).price;
        update((d) => { d.watch = [item, ...d.watch]; });
        say(msg, '已添加关注。');
      }, 'btn primary');
      el.append(h('div', { class: 'card tool' }, h('h2', { text: '添加关注' }), h('div', { class: 'form-grid' }, field('机场', brandSel), field('套餐', planSel)), h('div', { class: 'btn-row' }, add), msg));
      const out = h('div', { class: 'user-list' });
      el.append(out);
      const list = () => {
        out.textContent = '';
        const d = load();
        if (!d.watch.length) { out.append(empty('还没有关注任何价格。可以在上面添加，或在品牌档案页点“关注价格”。')); return; }
        for (const w of d.watch) {
          const b = brand(w.brandId);
          const cur = watchCurrent(w);
          const last = w.log[w.log.length - 1];
          const card = h('article', { class: 'card user-card' },
            h('h2', {}, b ? h('a', { href: `/brands/${b.id}/`, text: cur.label }) : cur.label),
            h('dl', { class: 'kv' },
              h('dt', { text: '当前数据库参考价' }), h('dd', { text: cur.price == null ? '数据库未列' : `${money(cur.price)}（${cur.period}）` }),
              h('dt', { text: '最低年付价格' }), h('dd', { text: b?.minYearly ? `${money(b.minYearly.total)}（${b.minYearly.plan}）` : '档案未列' }),
              h('dt', { text: '年付折月价格' }), h('dd', { text: b?.minYearly ? money(b.minYearly.perMonth) : '—' }),
              h('dt', { text: '上一次记录价格' }), h('dd', { text: last ? `${money(last.from)}（变化记录于 ${fmtDate(last.at)}）` : '尚无更早的记录' }),
              h('dt', { text: '资料核对日期' }), h('dd', { text: b?.checkedAt ?? '未注明' }),
              h('dt', { text: '关注于' }), h('dd', { text: fmtDate(w.at) }),
            ),
          );
          if (w.log.length) {
            card.append(h('h3', { text: '涨价 / 降价记录' }), table(['记录时间', '资料核对日期', '变化', '方向'], w.log.map((l) => [fmtTime(l.at), l.dataDate ?? '未注明', `${money(l.from)} → ${money(l.to)}`, l.from == null || l.to == null ? '记录变化' : l.to > l.from ? '▲ 涨价' : '▼ 降价'])));
            const pts = [w.log[0].from, ...w.log.map((l) => l.to)].filter((x): x is number => x != null);
            const dates = new Set(w.log.map((l) => l.dataDate));
            if (pts.length >= 2 && dates.size >= 1) {
              const max = Math.max(...pts), min = Math.min(...pts), span = max - min || 1;
              const xy = pts.map((p, i) => `${(i / (pts.length - 1)) * 280 + 10},${70 - ((p - min) / span) * 60}`).join(' ');
              const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
              svg.setAttribute('viewBox', '0 0 300 80'); svg.setAttribute('class', 'trend'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `参考价变化：${pts.map((p) => money(p)).join(' → ')}`);
              const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
              pl.setAttribute('points', xy); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', 'currentColor'); pl.setAttribute('stroke-width', '2');
              svg.append(pl);
              card.append(svg, h('p', { class: 'small muted', text: `趋势图由上表的 ${pts.length} 个真实记录点连接而成。` }));
            }
          } else card.append(h('p', { class: 'small muted', text: '自关注以来数据库中的参考价没有变化，因此没有历史价格变化，也不显示趋势图。' }));
          card.append(h('div', { class: 'btn-row' }, b ? h('a', { class: 'btn', href: `/brands/${b.id}/`, text: '查看档案' }) : null, confirmBtn('取消关注', () => update((x) => { x.watch = x.watch.filter((y) => y.key !== w.key); }), 'btn ghost')));
          out.append(card);
        }
        out.append(h('p', { class: 'small muted', text: '参考价是公开档案的历史标价，不是实时在售价格。本站不会在你离开后监控价格，比较只在打开本页时进行。' }));
      };
      rerender = list;
      list();
    },

    devices(el) {
      const type = select('type', cfg.deviceTypes.map((t) => [t, t] as [string, string]));
      const client = select('client', cfg.clients.map((t) => [t, t] as [string, string]));
      const name = input('name', 'text', '', { maxlength: '40', placeholder: '例如 我的 iPhone' });
      const note = input('note', 'text', '', { maxlength: '200' });
      const msg = h('p', { class: 'form-msg', role: 'alert' });
      const form = h('form', { class: 'card tool', novalidate: true }, h('h2', { text: '添加设备' }),
        h('div', { class: 'form-grid' }, field('设备类别', type), field('常用客户端', client), field('设备名称（自定）', name), field('备注', note)),
        h('div', { class: 'btn-row' }, h('button', { type: 'submit', class: 'btn primary', text: '添加' })), msg);
      const out = h('div', { class: 'user-list' });
      el.append(form, out);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (looksSecret(name.value) || looksSecret(note.value)) { say(msg, '内容里疑似包含链接、令牌或密码，请不要在这里保存这类信息。', true); return; }
        update((d) => { d.devices = [...d.devices, { id: uid('d'), type: type.value, name: name.value.trim() || type.value, client: client.value, note: note.value.trim() }]; });
        name.value = ''; note.value = ''; say(msg, '已添加。');
      });
      const DEVICE_LINKS: Record<string, [string, string][]> = {
        iPhone: [['/devices/iphone/', 'iPhone 使用要点'], ['/download/', '正版下载']],
        iPad: [['/devices/ipad/', 'iPad 使用要点'], ['/download/', '正版下载']],
        Mac: [['/devices/mac/', 'Mac 兼容情况'], ['/download/', '正版下载']],
      };
      const tips = (t: string, c: string): { text: string; links: [string, string][] } => {
        const apple = t in DEVICE_LINKS;
        if (c === 'Shadowrocket') {
          if (!apple) return { text: `Shadowrocket 只在 App Store 发布，没有官方的 ${t === '其他设备' ? '非苹果平台' : t} 版本。这台设备需要使用其他客户端。`, links: [['/compare/clients/', '客户端对比'], ['/devices/', '苹果设备中心']] };
          return { text: '在这台设备上使用 Shadowrocket 的相关资料：', links: [...DEVICE_LINKS[t], ['/guide/start/', '新手使用指南'], ['/compatibility/', '订阅兼容性矩阵']] };
        }
        return { text: `本站的兼容性矩阵只针对 Shadowrocket，不覆盖 ${c}。可以参考客户端对比与订阅格式说明。`, links: [['/compare/clients/', '客户端对比'], ['/subscriptions/format/', '订阅链接与格式'], ...(apple ? DEVICE_LINKS[t].slice(0, 1) : [])] };
      };
      const list = () => {
        out.textContent = '';
        const d = load();
        out.append(h('h2', { text: `我的设备（${d.devices.length}）` }));
        if (!d.devices.length) { out.append(empty('还没有添加设备。')); return; }
        for (const x of d.devices) {
          const t = tips(x.type, x.client);
          out.append(h('article', { class: 'card user-card' },
            h('h3', { text: `${x.name} · ${x.type}` }),
            h('p', { class: 'muted small', text: `常用客户端：${x.client}${x.note ? ` · 备注：${x.note}` : ''}` }),
            h('p', { text: t.text }),
            h('ul', { class: 'link-list' }, ...t.links.map(([href, label]) => h('li', {}, h('a', { href, text: label })))),
            h('div', { class: 'btn-row' }, confirmBtn('移除', () => update((y) => { y.devices = y.devices.filter((z) => z.id !== x.id); }), 'btn ghost')),
          ));
        }
      };
      rerender = list;
      list();
    },

    bookmarks(el) {
      const out = h('div', { class: 'user-list' });
      el.append(out);
      const resume = (path: string) => { try { sessionStorage.setItem('sr-resume', path); } catch { /* 忽略 */ } location.href = path; };
      const row = (a: ArticleInfo, d: UserData, marked: boolean) => {
        const p = d.progress[a.path];
        const pct = p?.done ? 100 : p?.pct ?? 0;
        return h('article', { class: 'card user-card' },
          h('h3', {}, h('a', { href: a.path, text: a.title }), ' ', h('span', { class: 'tag', text: a.sectionLabel }), p?.done ? h('span', { class: 'badge', 'data-sub': 'active', text: '已读完' }) : null),
          h('p', { class: 'muted small', text: a.summary }),
          h('div', { class: 'meter', role: 'img', 'aria-label': `阅读进度 ${pct}%` }, h('span', { style: `width:${pct}%` })),
          h('p', { class: 'small muted', text: p ? `阅读进度 ${pct}% · 上次阅读 ${fmtDate(p.at)}` : '尚未开始阅读' }),
          h('div', { class: 'btn-row' },
            btn(pct > 0 && pct < 100 ? '继续阅读' : '打开阅读', () => resume(a.path), 'btn primary'),
            btn(p?.done ? '取消已读完' : '标记已读完', () => update((x) => { const c = x.progress[a.path]; x.progress[a.path] = { pct: c?.done ? c.pct : 100, done: !c?.done, at: nowIso() }; })),
            marked ? confirmBtn('取消收藏', () => update((x) => { x.bookmarks = x.bookmarks.filter((b) => b.path !== a.path); }), 'btn ghost') : btn('收藏', () => update((x) => { x.bookmarks = [{ path: a.path, at: nowIso() }, ...x.bookmarks]; }), 'btn ghost'),
          ),
        );
      };
      const ROUTES: [string, string, string[]][] = [
        ['新手学习路线', '按顺序读完这几篇，就能完成第一次连接。', ['/guide/what-is-shadowrocket/', '/download/', '/guide/install/', '/subscriptions/', '/guide/start/']],
        ['Shadowrocket 使用教程', '导入、更新、选节点、规则与 DNS。', ['/guide/import/', '/guide/update-subscription/', '/guide/select-node/', '/guide/rules/', '/guide/dns/', '/protocols/']],
        ['苹果设备使用教程', '按设备阅读。', ['/devices/ios/', '/devices/iphone/', '/devices/ipad/', '/devices/mac/']],
        ['常见问题及故障排查', '遇到问题时按现象查找。', ['/help/connect/', '/help/timeout/', '/help/subscription/', '/help/speed/', '/help/quota/', '/help/dns/']],
      ];
      const list = () => {
        out.textContent = '';
        const d = load();
        const marked = d.bookmarks.map((b) => article(b.path)).filter((a): a is ArticleInfo => Boolean(a));
        out.append(h('h2', { text: `收藏的教程（${marked.length}）` }));
        if (!marked.length) out.append(empty('还没有收藏教程。打开任意教程，点标题下方的“收藏教程”。', { href: '/guide/', label: '去教程路线' }));
        for (const a of marked) out.append(row(a, d, true));
        const read = Object.keys(d.progress).filter((p) => !d.bookmarks.some((b) => b.path === p)).map(article).filter((a): a is ArticleInfo => Boolean(a));
        if (read.length) { out.append(h('h2', { text: `阅读历史（${read.length}）` }), h('p', { class: 'muted small', text: '有阅读进度但未收藏的文章。' })); for (const a of read) out.append(row(a, d, false)); }
        out.append(h('h2', { text: '学习路线' }));
        for (const [title, desc, paths] of ROUTES) {
          const items = paths.map(article).filter((a): a is ArticleInfo => Boolean(a));
          const done = items.filter((a) => d.progress[a.path]?.done).length;
          out.append(h('div', { class: 'card user-card' }, h('h3', { text: `${title}（已完成 ${done}/${items.length}）` }), h('p', { class: 'muted small', text: desc }),
            h('ol', { class: 'plain-list' }, ...items.map((a) => h('li', {}, h('span', { 'aria-hidden': 'true', text: d.progress[a.path]?.done ? '✓ ' : '○ ' }), h('a', { href: a.path, text: a.title }), h('span', { class: 'sr-only', text: d.progress[a.path]?.done ? '（已读完）' : '（未读完）' }))))));
        }
      };
      rerender = list;
      list();
    },

    notifications(el) {
      syncWatch();
      const out = h('div', { class: 'user-list' });
      el.append(out);
      const list = () => {
        out.textContent = '';
        const d = load();
        const all = notices(d);
        const unread = all.filter((n) => !d.notifRead.includes(n.id));
        out.append(h('div', { class: 'btn-row', style: 'margin-bottom:14px' }, h('span', { class: 'muted', text: `共 ${all.length} 条，未读 ${unread.length} 条` }),
          unread.length ? btn('全部标为已读', () => update((x) => { x.notifRead = [...new Set([...x.notifRead, ...all.map((n) => n.id)])].slice(-300); })) : null));
        for (const n of all) {
          const isRead = d.notifRead.includes(n.id);
          out.append(h('article', { class: `card user-card notice-item${isRead ? ' read' : ''}` },
            h('p', { class: 'small muted' }, h('span', { class: 'tag', text: n.type }), n.date, isRead ? ' · 已读' : ' · 未读'),
            h('h3', {}, h('a', { href: n.href, text: n.title })),
            h('p', { text: n.body }),
            isRead ? null : h('div', { class: 'btn-row' }, btn('标为已读', () => update((x) => { x.notifRead = [...x.notifRead, n.id].slice(-300); }), 'btn ghost')),
          ));
        }
      };
      rerender = list;
      list();
    },

    settings(el) {
      const d = load();
      const nickname = input('nickname', 'text', d.profile.nickname, { maxlength: '20', placeholder: '游客' });
      const device = select('device', [['', '未设置'], ...cfg.deviceTypes.map((t) => [t, t] as [string, string])], d.profile.device);
      const client = select('client', [['', '未设置'], ...cfg.clients.map((t) => [t, t] as [string, string])], d.profile.client);
      const sort = select('priceSort', cfg.priceSorts.map((s) => [s.id, s.label] as [string, string]), d.profile.priceSort);
      const theme = select('theme', cfg.themes.map((s) => [s.id, s.label] as [string, string]), d.profile.theme);
      const hist = h('input', { type: 'checkbox' }); hist.checked = d.profile.historyEnabled;
      const motion = h('input', { type: 'checkbox' }); motion.checked = d.profile.reduceMotion;
      const msg = h('p', { class: 'form-msg', role: 'status' });
      let avatar = d.profile.avatar;
      const avatars = h('div', { class: 'avatar-pick', role: 'radiogroup', 'aria-label': '默认头像配色' });
      const drawAvatars = () => {
        avatars.textContent = '';
        for (let i = 0; i < 6; i++) {
          const b = h('button', { type: 'button', class: `avatar a${i}`, role: 'radio', 'aria-checked': String(i === avatar), 'aria-label': `头像配色 ${i + 1}`, text: (nickname.value.trim()[0] ?? '游').toUpperCase() });
          b.addEventListener('click', () => { avatar = i; drawAvatars(); });
          avatars.append(b);
        }
      };
      nickname.addEventListener('input', drawAvatars);
      drawAvatars();
      const form = h('form', { class: 'card tool', novalidate: true }, h('h2', { text: '个人资料与偏好' }),
        h('div', { class: 'form-grid' }, field('昵称', nickname, '最多 20 字，只显示在你自己的浏览器里。'), field('常用设备', device), field('常用客户端', client), field('默认价格排序', sort, '用于“我的收藏”的默认排序。'), field('网站主题', theme)),
        h('div', { class: 'field' }, h('span', { class: 'label', text: '默认头像' }), avatars),
        h('fieldset', {}, h('legend', { text: '隐私设置' }), h('label', { class: 'check' }, hist, ' 记录我在本站的浏览历史（仅保存在本浏览器）'), h('label', { class: 'check' }, motion, ' 减少页面动画')),
        h('div', { class: 'btn-row' }, h('button', { type: 'submit', class: 'btn primary', text: '保存设置' })), msg);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (looksSecret(nickname.value)) { say(msg, '昵称里不能包含链接或密码类内容。', true); return; }
        const ok = save({ ...load(), profile: { nickname: nickname.value.trim().slice(0, 20), avatar, device: device.value, client: client.value, priceSort: sort.value, theme: theme.value, historyEnabled: hist.checked, reduceMotion: motion.checked } });
        say(msg, ok ? '设置已保存。' : '当前浏览器无法写入本地存储，设置只在本次访问内有效。', !ok);
      });

      const dataMsg = h('p', { class: 'form-msg', role: 'status' });
      const file = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'import-file' });
      const exportJson = () => JSON.stringify(load(), null, 2);
      file.addEventListener('change', async () => {
        const f = file.files?.[0];
        if (!f) return;
        try {
          if (f.size > 2_000_000) throw new Error('文件过大');
          const r = sanitizeImport(JSON.parse(await f.text()));
          if (!r.ok) { say(dataMsg, r.error, true); return; }
          save(r.data);
          say(dataMsg, `导入成功，已替换当前数据。${r.dropped ? `有 ${r.dropped} 处疑似链接或密码的文本被清空。` : ''}页面即将刷新。`);
          window.setTimeout(() => location.reload(), 1200);
        } catch {
          say(dataMsg, '无法读取该文件：不是有效的 JSON，或不是本站导出的个人数据。', true);
        } finally { file.value = ''; }
      });
      const c = countsOf(d);
      const data = h('div', { class: 'card tool' }, h('h2', { text: '个人数据管理' }),
        h('p', { class: 'muted', text: `当前浏览器中保存了：收藏 ${c.favorites}、套餐记录 ${c.subs}、价格关注 ${c.watch}、浏览记录 ${c.history}、教程收藏 ${c.bookmarks}、优惠码 ${c.coupons}、设备 ${c.devices}。` }),
        h('div', { class: 'btn-row' },
          btn('导出为 JSON 文件', () => {
            const a = h('a', { href: URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' })), download: `sr-user-data-${todayStr()}.json` });
            document.body.append(a); a.click(); a.remove();
            window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            say(dataMsg, '已生成导出文件。请妥善保管，它包含你的套餐记录与备注。');
          }),
          btn('复制 JSON 到剪贴板', async () => say(dataMsg, (await copyText(exportJson())) ? '已复制到剪贴板。' : '复制失败，请改用“导出为 JSON 文件”。')),
          h('label', { class: 'btn', for: 'import-file', text: '从 JSON 文件导入' }), file,
          confirmBtn('清空全部个人数据', () => { clearAll(); say(dataMsg, '已清空。页面即将刷新。'); window.setTimeout(() => location.reload(), 900); }),
        ), dataMsg,
        h('p', { class: 'small muted', text: '导入会替换当前浏览器中的全部个人数据。导出文件是普通文本，不加密；本站不会接收或保存它。' }));
      el.append(form, data);
      rerender = null;
    },

    support() { /* 静态内容已在页面中 */ },
  };

  let rerender: (() => void) | null = null;
  const mount = () => {
    root.querySelector('[data-user-loading]')?.remove();
    load();
    const warn = document.querySelector<HTMLElement>('[data-user-nostore]');
    if (warn) warn.hidden = persistent;
    (views[cfg.view] ?? views.support)(root);
  };
  document.addEventListener('sr-user-change', () => {
    if (cfg.view === 'home') { root.textContent = ''; views.home(root); } else rerender?.();
  });

  fetch('/user/data.json')
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then((j: SiteData) => { site = j; mount(); })
    .catch(() => {
      root.textContent = '';
      root.append(h('p', { class: 'notice warn', text: '站内资料加载失败，请检查网络后刷新页面。你保存在浏览器里的数据没有受影响。' }));
    });
}
