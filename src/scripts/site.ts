// 全站最小交互：菜单抽屉、回顶部、复制优惠码（含失败回退）。
import './user-global';

const menuBtn = document.querySelector<HTMLButtonElement>('[data-menu]');
const nav = document.getElementById('site-nav');
if (menuBtn && nav) {
  const setOpen = (open: boolean) => {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  };
  menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setOpen(false);
      menuBtn.focus();
    }
  });
}

const top = document.querySelector<HTMLElement>('[data-top]');
if (top) {
  const onScroll = () => top.classList.toggle('show', window.scrollY > 600);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 继续走回退 */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

document.addEventListener('click', async (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]');
  if (!btn) return;
  const code = btn.dataset.copy ?? '';
  const msg = btn.parentElement?.querySelector<HTMLElement>('[data-copy-msg]');
  const ok = await copyText(code);
  if (msg) {
    msg.textContent = ok ? `已复制 ${code}` : `复制失败，请长按或手动选择上方的优惠码 ${code}`;
    msg.style.color = ok ? '' : 'var(--warn)';
    window.setTimeout(() => {
      if (msg.textContent?.startsWith('已复制')) msg.textContent = '';
    }, 4000);
  }
});

// 可横向滚动的表格容器可用键盘聚焦
document.querySelectorAll<HTMLElement>('.table-wrap').forEach((w) => {
  if (w.scrollWidth > w.clientWidth) {
    w.tabIndex = 0;
    w.setAttribute('role', 'region');
    if (!w.getAttribute('aria-label')) w.setAttribute('aria-label', '可横向滚动的表格');
  }
});
