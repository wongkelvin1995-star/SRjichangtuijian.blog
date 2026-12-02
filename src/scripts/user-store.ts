// localStorage 读写封装。读失败或被禁用时退回内存数据，并标记 persistent=false。
import { STORE_KEY, emptyData, sanitizeImport, type UserData } from '../lib/user';

let cache: UserData | null = null;
export let persistent = true;

export function load(): UserData {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const r = sanitizeImport(JSON.parse(raw));
      cache = r.ok ? r.data : emptyData();
    } else cache = emptyData();
  } catch {
    persistent = false;
    cache = emptyData();
  }
  return cache;
}

export function save(d: UserData): boolean {
  cache = d;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(d));
    persistent = true;
  } catch {
    persistent = false;
  }
  document.dispatchEvent(new CustomEvent('sr-user-change'));
  return persistent;
}

export function update(fn: (d: UserData) => UserData | void): UserData {
  const cur = load();
  const next = fn(cur) ?? cur;
  save(next);
  return next;
}

export function clearAll(): void {
  cache = emptyData();
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    persistent = false;
  }
  document.dispatchEvent(new CustomEvent('sr-user-change'));
}

// 其他标签页修改后同步
window.addEventListener('storage', (e) => {
  if (e.key === STORE_KEY) {
    cache = null;
    document.dispatchEvent(new CustomEvent('sr-user-change'));
  }
});

export const nowIso = () => new Date().toISOString();
