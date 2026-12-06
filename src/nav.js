// Shared by every page: the menu sheet (locks the page behind it), the scroll lock, and the footer sign-up.

let lockY = 0, locks = 0;
export function lockScroll(lenis) {
  if (locks++ > 0) return;
  lockY = scrollY;
  lenis?.stop();
  document.body.style.top = `-${lockY}px`;
  document.body.classList.add('is-locked'); // position: fixed keeps iOS from scrolling the page underneath
}
export function unlockScroll(lenis) {
  if (--locks > 0) return;
  locks = 0;
  document.body.classList.remove('is-locked');
  document.body.style.top = '';
  scrollTo(0, lockY);
  lenis?.start();
}

export function initNav({ lenis = null } = {}) {
  const btn = document.querySelector('[data-menu-toggle]');
  const menu = document.getElementById('nav-menu');
  const nav = document.querySelector('[data-nav]');
  if (!btn || !menu) return null;
  let open = false;
  const set = (v, { restore = true } = {}) => {
    if (v === open) return;
    open = v;
    btn.setAttribute('aria-expanded', String(v));
    btn.querySelector('.nav_toggle-label').textContent = v ? 'Close' : 'Menu';
    menu.classList.toggle('is-open', v);
    nav.classList.toggle('is-open', v);
    if (v) { lockScroll(lenis); menu.querySelector('a')?.focus({ preventScroll: true }); } else { unlockScroll(lenis); if (restore) btn.focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', () => set(!open));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false, { restore: false })));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) set(false); });
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => e.matches && set(false, { restore: false }));
  return { close: () => set(false) };
}

// Light pages (reserve, legal): the header turns graphite while it sits over the dark footer.
export function initNavOverDark() {
  const nav = document.querySelector('.nav.is-fixed-light');
  const foot = document.querySelector('.foot');
  if (!nav || !foot || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => nav.classList.toggle('is-over-dark', e.isIntersecting), { rootMargin: '0px 0px -94% 0px' }).observe(foot);
}

export function initSignup() {
  const form = document.querySelector('[data-signup]');
  if (!form) return;
  const msg = form.querySelector('[data-signup-msg]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.email;
    if (!input.value.trim() || !input.checkValidity()) {
      input.setAttribute('aria-invalid', 'true');
      msg.textContent = 'Enter an email address like name@example.com.';
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    msg.textContent = 'Thanks. Four emails a year: delivery months, installer news, and the UL report when it lands.';
    form.reset();
  });
}
