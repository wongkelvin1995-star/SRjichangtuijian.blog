// 全站与个人中心联动：收藏 / 对比 / 价格关注 / 优惠码收藏 / 教程收藏与阅读进度 / 浏览记录 / 主题。
import { load, update, nowIso } from './user-store';
import { toggleById, toggleCompare, pushHistory, MAX_COMPARE, type UserData } from '../lib/user';

type Kind = 'fav' | 'cmp' | 'watch' | 'coupon' | 'bookmark';
const LABEL: Record<Kind, [string, string]> = {
  fav: ['收藏', '已收藏'],
  cmp: ['加入对比', '已在对比'],
  watch: ['关注价格', '已关注价格'],
  coupon: ['收藏优惠码', '已收藏优惠码'],
  bookmark: ['收藏教程', '已收藏教程'],
};

const isOn = (d: UserData, kind: Kind, id: string): boolean => {
  if (kind === 'fav') return d.favorites.some((x) => x.id === id);
  if (kind === 'cmp') return d.compare.includes(id);
  if (kind === 'watch') return d.watch.some((x) => x.key === id);
  if (kind === 'coupon') return d.coupons.some((x) => x.id === id);
  return d.bookmarks.some((x) => x.path === id);
};

function paint() {
  const d = load();
  document.querySelectorAll<HTMLButtonElement>('[data-user-act]').forEach((b) => {
    const kind = b.dataset.userAct as Kind;
    const on = isOn(d, kind, b.dataset.id ?? '');
    b.setAttribute('aria-pressed', String(on));
    const t = b.querySelector('[data-label]');
    if (t) t.textContent = LABEL[kind][on ? 1 : 0];
  });
  document.querySelectorAll<HTMLElement>('[data-user-count]').forEach((el) => {
    const n = d.favorites.length + d.subs.length + d.watch.length + d.bookmarks.length;
    el.hidden = n === 0;
    el.textContent = n > 99 ? '99+' : String(n);
  });
  applyPrefs(d);
}

export function applyPrefs(d: UserData) {
  const root = document.documentElement;
  if (d.profile.theme === 'oled') root.dataset.theme = 'oled'; else delete root.dataset.theme;
  root.classList.toggle('reduce-motion', d.profile.reduceMotion);
}

function toast(btn: HTMLElement, text: string) {
  let live = document.getElementById('sr-live');
  if (!live) {
    live = document.createElement('div');
    live.id = 'sr-live';
    live.className = 'toast';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);
  }
  live.textContent = text;
  live.classList.add('show');
  window.clearTimeout(Number(live.dataset.t));
  live.dataset.t = String(window.setTimeout(() => live!.classList.remove('show'), 2600));
  btn.blur();
}

document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-user-act]');
  if (!btn) return;
  const kind = btn.dataset.userAct as Kind;
  const id = btn.dataset.id ?? '';
  const name = btn.dataset.name ?? '';
  if (!id) return;
  let msg = '';
  update((d) => {
    const at = nowIso();
    if (kind === 'fav') {
      const r = toggleById(d.favorites, id, at);
      d.favorites = r.list;
      msg = r.on ? `已收藏${name}，可在个人中心查看` : `已取消收藏${name}`;
    } else if (kind === 'coupon') {
      const r = toggleById(d.coupons, id, at);
      d.coupons = r.list;
      msg = r.on ? `已收藏${name}的优惠码` : `已取消收藏${name}的优惠码`;
    } else if (kind === 'cmp') {
      const r = toggleCompare(d.compare, id);
      d.compare = r.list;
      msg = r.full ? `对比列表最多 ${MAX_COMPARE} 家，请先在个人中心移除一家` : r.on ? `已把${name}加入对比（${r.list.length}/${MAX_COMPARE}）` : `已把${name}移出对比`;
    } else if (kind === 'watch') {
      if (d.watch.some((w) => w.key === id)) {
        d.watch = d.watch.filter((w) => w.key !== id);
        msg = `已取消关注${name}的价格`;
      } else {
        const price = btn.dataset.price ? Number(btn.dataset.price) : null;
        d.watch = [{ key: id, brandId: id.split(':')[0], planId: id.includes(':') ? id.split(':')[1] : null, at, price: Number.isFinite(price as number) ? price : null, dataDate: btn.dataset.date || null, log: [] }, ...d.watch];
        msg = `已关注${name}的参考价格`;
      }
    } else {
      if (d.bookmarks.some((b) => b.path === id)) {
        d.bookmarks = d.bookmarks.filter((b) => b.path !== id);
        msg = '已取消收藏这篇教程';
      } else {
        d.bookmarks = [{ path: id, at }, ...d.bookmarks];
        msg = '已收藏这篇教程，可在个人中心继续阅读';
      }
    }
  });
  toast(btn, msg);
});

// 浏览记录：只记录本站的品牌档案、套餐与教程页面
const body = document.body;
const kind = body.dataset.trackKind;
if (kind && load().profile.historyEnabled) {
  update((d) => {
    d.history = pushHistory(d.history, { path: location.pathname, title: body.dataset.trackTitle ?? document.title, kind, at: nowIso() });
  });
}

// 阅读进度（仅文章页）
const prose = document.querySelector<HTMLElement>('[data-progress-root]');
if (prose) {
  const path = location.pathname;
  const bar = document.querySelector<HTMLElement>('[data-progress-bar]');
  const doneBtn = document.querySelector<HTMLButtonElement>('[data-mark-done]');
  const pctNow = () => {
    const r = prose.getBoundingClientRect();
    const total = r.height - window.innerHeight * 0.6;
    if (total <= 0) return 100;
    return Math.max(0, Math.min(100, Math.round(((-r.top + window.innerHeight * 0.2) / total) * 100)));
  };
  const paintDone = () => {
    const p = load().progress[path];
    if (doneBtn) {
      doneBtn.setAttribute('aria-pressed', String(Boolean(p?.done)));
      const t = doneBtn.querySelector('[data-label]');
      if (t) t.textContent = p?.done ? '已标记读完' : '标记已读完';
    }
  };
  let last = 0;
  const onScroll = () => {
    const pct = pctNow();
    if (bar) bar.style.width = pct + '%';
    const now = Date.now();
    if (now - last < 1500) return;
    last = now;
    const cur = load().progress[path];
    // 只在已有进度记录或已收藏时保存，避免为每一次路过的阅读都写入
    const tracked = cur || load().bookmarks.some((b) => b.path === path);
    if (tracked && pct > (cur?.pct ?? 0)) update((d) => { d.progress[path] = { pct, done: cur?.done ?? false, at: nowIso() }; });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  doneBtn?.addEventListener('click', () => {
    update((d) => {
      const cur = d.progress[path];
      d.progress[path] = { pct: cur?.done ? cur.pct : 100, done: !cur?.done, at: nowIso() };
    });
    paintDone();
  });
  // 从个人中心点“继续阅读”进入时，滚动到上次位置
  try {
    if (sessionStorage.getItem('sr-resume') === path) {
      sessionStorage.removeItem('sr-resume');
      const p = load().progress[path];
      if (p && p.pct > 3 && p.pct < 100) {
        const r = prose.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top + ((r.height - window.innerHeight * 0.6) * p.pct) / 100 - window.innerHeight * 0.2 });
      }
    }
  } catch { /* sessionStorage 不可用时忽略 */ }
  paintDone();
  onScroll();
}

document.addEventListener('sr-user-change', paint);
document.addEventListener('sr-user-repaint', paint);
paint();
