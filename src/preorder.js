import { initNav, initSignup, initNavOverDark } from './nav.js';
initNav();
initSignup();
initNavOverDark();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const form = $('[data-cfg-form]');
const money = (n) => `$${n.toLocaleString('en-US')}`;
// estimate = unit + install + permit ($450) + backup gateway ($750)
const PRICE = { 10: { unit: 5800, install: 1900 }, 20: { unit: 10400, install: 2300 }, 30: { unit: 14900, install: 2800 } };
const total = (k) => PRICE[k].unit + PRICE[k].install + 450 + 750;
const TAG = {
  10: '760 × 760 × 165 mm · 96 kg',
  20: '760 × 1120 × 165 mm · 148 kg',
  30: 'Two slabs, 760 × 940 mm each · 222 kg',
};

// Only the state on screen has a src in the markup. The other five (data-lazy) are fetched on the first sign of
// intent, so they are ready before anyone can pick one and the first paint pays for a single image.
// Their URLs are built from the first image's src, which the build has already rewritten with the site's base path.
const imgBase = $('.rsv_img[src]').getAttribute('src').replace(/cfg-[^/]+$/, '');
const hydrate = (img) => {
  if (!img.hasAttribute('data-lazy')) return;
  const k = img.dataset.img;
  img.srcset = [500, 700, 900].map((w) => `${imgBase}cfg-${k}-${w}.webp ${w}w`).join(', ');
  img.src = `${imgBase}cfg-${k}-900.webp`;
  img.removeAttribute('data-lazy');
};
const INTENT = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'scroll'];
const warm = () => { $$('[data-img]').forEach(hydrate); INTENT.forEach((e) => removeEventListener(e, warm)); };
INTENT.forEach((e) => addEventListener(e, warm, { passive: true }));

function sync() {
  if (!form.kwh) return; // after reserving, the form holds the confirmation instead of the fields
  const kwh = Number(form.kwh.value);
  const finish = form.finish.value;
  const F = finish === 'frost' ? 'Frost' : 'Graphite';
  $('[data-sum-model]').textContent = `Strata One, ${kwh} kWh`;
  $('[data-sum-finish]').textContent = F;
  $('[data-sum-unit]').textContent = money(PRICE[kwh].unit);
  $('[data-sum-install]').textContent = money(PRICE[kwh].install);
  $('[data-sum-price]').textContent = money(total(kwh));
  $$('[data-img]').forEach((img) => { const on = img.dataset.img === `${finish}-${kwh}`; if (on) hydrate(img); img.classList.toggle('is-on', on); img.setAttribute('aria-hidden', String(!on)); });
  $('[data-stage-tag]').textContent = TAG[kwh];
  const sk = $('[data-spec-kwh]'), sg = $('[data-spec-kg]');
  if (sk) sk.textContent = kwh; if (sg) sg.textContent = { 10: 96, 20: 148, 30: 222 }[kwh];
  const bm = $('[data-bar-model]'), bp = $('[data-bar-price]');
  if (bm) bm.textContent = `${kwh} kWh · ${F}`;
  if (bp) bp.textContent = `${money(total(kwh))} est.`;
}
form.addEventListener('change', sync);
const preset = new URLSearchParams(location.search).get('kwh');
if (PRICE[preset]) form.kwh.value = preset;
sync();

// Step indicator in the nav follows the group in view.
const NAMES = ['Capacity', 'Finish', 'Installer', 'Your details', 'Next'];
const steps = $$('[data-steps] i');
const groups = $$('.grp[data-step]');
const seen = new Map();
const stepIO = new IntersectionObserver((es) => {
  es.forEach((e) => seen.set(e.target, e.isIntersecting));
  const cur = groups.filter((g) => seen.get(g)).map((g) => Number(g.dataset.step))[0];
  if (!cur) return;
  steps.forEach((s, i) => { s.classList.toggle('is-on', i < cur - 1); s.classList.toggle('is-cur', i === cur - 1); });
  $('[data-step-n]').textContent = String(cur).padStart(2, '0');
  $('[data-step-name]').textContent = NAMES[cur - 1];
}, { rootMargin: '-35% 0px -55% 0px' });
groups.forEach((g) => stepIO.observe(g));
const specs = $('#specs');
if (specs) new IntersectionObserver(([e]) => $('[data-steps]')?.classList.toggle('is-away', e.isIntersecting), { rootMargin: '0px 0px -60% 0px' }).observe(specs);

// Certified installers (sample data), keyed by the first 3 digits of the zip. Distances are from the zip's centre.
const INSTALLERS = [
  { p: ['940', '941', '943', '944', '945', '946', '947', '948', '949', '950', '951'], n: 'Baylight Electric', c: 'Oakland, CA', r: '4.9', d: 6, week: 'Week of 9 Aug 2027' },
  { p: ['940', '941', '945', '946', '947', '948', '949', '950', '951'], n: 'Ohm & Daughter', c: 'San Jose, CA', r: '4.8', d: 38, week: 'Week of 6 Sep 2027' },
  { p: ['943', '944', '945', '946', '947', '948', '949'], n: 'Marin Grid Works', c: 'San Rafael, CA', r: '4.7', d: 21, week: 'Week of 23 Aug 2027' },
  { p: ['956', '957', '958', '959', '952', '953', '954'], n: 'Two Rivers Wiring Co.', c: 'Sacramento, CA', r: '4.9', d: 4, week: 'Week of 12 Jul 2027' },
  { p: ['956', '957', '958', '959'], n: 'Tule Fog Electric', c: 'West Sacramento, CA', r: '4.8', d: 7, week: 'Week of 19 Jul 2027' },
  { p: ['956', '957', '958', '959', '952'], n: 'Oak Savanna Electric', c: 'Roseville, CA', r: '4.7', d: 19, week: 'Week of 2 Aug 2027' },
  { p: ['900', '901', '902', '903', '904', '905', '906', '907', '908', '910', '911', '912', '913', '914', '915', '916', '917', '918'], n: 'Sepulveda Solar & Storage', c: 'Los Angeles, CA', r: '4.7', d: 9, week: 'Week of 19 Jul 2027' },
  { p: ['900', '902', '903', '904', '905', '906', '907', '908', '910', '911', '912', '913', '914', '915', '916', '917', '918', '926', '927', '928'], n: 'Arroyo Seco Wiring', c: 'Pasadena, CA', r: '4.8', d: 15, week: 'Week of 2 Aug 2027' },
  { p: ['919', '920', '921'], n: 'Harbor Grid Electric', c: 'San Diego, CA', r: '4.8', d: 8, week: 'Week of 16 Aug 2027' },
  { p: ['919', '920', '921', '922'], n: 'Kelp Line Electric', c: 'Oceanside, CA', r: '4.6', d: 24, week: 'Week of 30 Aug 2027' },
  { p: ['850', '851', '852', '853', '855', '856', '857'], n: 'Saguaro Power Works', c: 'Phoenix, AZ', r: '4.8', d: 7, week: 'Week of 12 Jul 2027' },
  { p: ['850', '852', '853'], n: 'Ocotillo Electric', c: 'Scottsdale, AZ', r: '4.9', d: 12, week: 'Week of 26 Jul 2027' },
  { p: ['855', '856', '857'], n: 'Sonoran Storage Co.', c: 'Tucson, AZ', r: '4.7', d: 10, week: 'Week of 9 Aug 2027' },
  { p: ['889', '890', '891', '893', '894', '895', '897'], n: 'Basin & Range Electric', c: 'Reno & Las Vegas, NV', r: '4.9', d: 11, week: 'Week of 19 Jul 2027' },
  { p: ['889', '890', '891'], n: 'Lake Mead Wiring', c: 'Henderson, NV', r: '4.7', d: 16, week: 'Week of 2 Aug 2027' },
  { p: ['750', '751', '752', '753', '760', '761', '762'], n: 'Trinity Storage Partners', c: 'Dallas–Fort Worth, TX', r: '4.7', d: 13, week: 'Week of 16 Aug 2027' },
  { p: ['750', '751', '752', '760', '761'], n: 'Post Oak Wiring', c: 'Arlington, TX', r: '4.8', d: 18, week: 'Week of 30 Aug 2027' },
  { p: ['770', '771', '772', '773', '774', '775'], n: 'Magnolia Wiring Co.', c: 'Houston, TX', r: '4.8', d: 9, week: 'Week of 9 Aug 2027' },
  { p: ['770', '772', '773', '774'], n: 'Brazos Bend Electric', c: 'Pasadena, TX', r: '4.6', d: 17, week: 'Week of 23 Aug 2027' },
  { p: ['786', '787', '789'], n: 'Pecanwood Power Co.', c: 'Austin, TX', r: '4.9', d: 5, week: 'Week of 19 Jul 2027' },
  { p: ['786', '787'], n: 'Bluebonnet Wiring', c: 'Round Rock, TX', r: '4.7', d: 19, week: 'Week of 2 Aug 2027' },
  { p: ['800', '801', '802', '803', '804', '805', '806'], n: 'Columbine Power Co.', c: 'Denver, CO', r: '4.8', d: 8, week: 'Week of 6 Sep 2027' },
  { p: ['800', '802', '803', '804', '805'], n: 'Flatirons Wiring', c: 'Boulder, CO', r: '4.7', d: 22, week: 'Week of 13 Sep 2027' },
];

const out = $('[data-installers]');
const MSG = { zip: 'Enter a 5-digit US zip code.', name: 'Enter your full name.', email: 'Enter an email address like name@example.com.' };
const EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)*\.[a-z]{2,}$/i;
function setErr(f, msg) {
  const el = $(`[data-err-for="${f.id}"]`);
  if (el) el.textContent = msg;
  if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
}
['zip', 'name', 'email'].forEach((n) => form[n].addEventListener('input', () => form[n].getAttribute('aria-invalid') === 'true' && setErr(form[n], '')));
function findInstallers() {
  const zip = form.zip.value.trim();
  if (!/^\d{5}$/.test(zip)) { setErr(form.zip, MSG.zip); out.innerHTML = ''; return false; }
  setErr(form.zip, '');
  const list = INSTALLERS.filter((i) => i.p.includes(zip.slice(0, 3))).sort((a, b) => a.d - b.d).slice(0, 3);
  out.innerHTML = list.length
    ? `<p class="inst_count">${list.length} certified installer${list.length > 1 ? 's' : ''} near ${zip}. Pick one; you can change it later.</p>` + list.map((i, k) => `<label class="inst_row"><input type="radio" name="installer" value="${i.n}"${k === 0 ? ' checked' : ''}><span class="inst_name">${i.n}</span><span class="inst_meta">${i.c} · ${i.d} mi from you · Strata certified</span><span class="inst_slot">First site visits<b>${i.week}</b></span></label>`).join('')
    : `<p class="inst_empty">No certified installer covers ${zip} yet. You can still reserve: we&rsquo;ll match you with one before your delivery window, or refund you.</p>`;
  return true;
}
$('[data-zip-check]').addEventListener('click', findInstallers);
form.zip.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); findInstallers(); } });
form.zip.addEventListener('input', () => { form.zip.value = form.zip.value.replace(/\D/g, '').slice(0, 5); });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('[data-form-error]');
  const bad = [];
  for (const f of [form.zip, form.name, form.email]) {
    const ok = f === form.zip ? /^\d{5}$/.test(f.value) : f === form.email ? EMAIL.test(f.value.trim()) : f.checkValidity() && f.value.trim();
    setErr(f, ok ? '' : MSG[f.id]);
    if (!ok) bad.push(f);
  }
  if (bad.length) {
    err.textContent = `Please check: ${bad.map((f) => form.querySelector(`label[for="${f.id}"]`).firstChild.textContent.trim()).join(', ')}.`;
    bad[0].focus();
    return;
  }
  err.textContent = '';
  // the list is only built if the visitor never pressed "Find installers"; a pick they made is kept
  if (!form.querySelector('input[name="installer"]')) findInstallers();
  const kwh = Number(form.kwh.value);
  const F = form.finish.value === 'frost' ? 'Frost' : 'Graphite';
  const first = form.name.value.trim().split(' ')[0].replace(/[<>&"]/g, '');
  const place = 3215;
  const inst = form.querySelector('input[name="installer"]:checked')?.value || '';
  const done = document.createElement('div');
  done.className = 'done';
  done.setAttribute('tabindex', '-1');
  done.innerHTML = `<p class="label done_k"><span class="gauge"><i class="is-on"></i><i class="is-on"></i><i></i><i></i></span>Reservation SO-0${place}</p>
    <h2>Your place is held, ${first}.</h2>
    <p>Strata One, ${kwh} kWh in ${F}. We&rsquo;ve emailed a secure link to pay the $499 refundable deposit, which confirms your place. It&rsquo;s held for 7 days, and nothing has been charged here. Your delivery month follows 90 days ahead.</p>
    <dl class="done_meta"><div><dt>Place in line</dt><dd>${place.toLocaleString('en-US')}</dd></div><div><dt>Delivery window</dt><dd>Jul–Sep 2027</dd></div><div><dt>Installed, estimated</dt><dd>${money(total(kwh))}</dd></div><div><dt>Deposit, by secure link</dt><dd>$499</dd></div></dl>${inst ? `<p class="done_inst">Installer: <b>${inst}</b> will call to book the site visit.</p>` : ''}
    <ol class="tl"><li class="is-now"><span class="label">Today</span><b>Place held</b><span>Pay the deposit from the emailed link. It&rsquo;s refundable any time before your unit ships.</span></li><li><span class="label">By Apr 2027</span><b>Delivery month set</b><span>By email, 90 days ahead.</span></li><li><span class="label">From Jul 2027</span><b>Site visit</b><span>Your installer confirms the size and the price.</span></li><li><span class="label">About 2 weeks later</span><b>Install day</b><span>One day. The balance is due then.</span></li></ol>`;
  form.replaceChildren(done);
  $('[data-summary] .sum_btn')?.remove();
  // the phone bar's job is done: the place is held
  bar?.remove();
  const dk = $('[data-due-k]'); if (dk) dk.textContent = 'Deposit, by secure link';
  const fine = $('[data-summary] .sum_fine'); if (fine) fine.textContent = 'The deposit link is in your inbox. The balance is due only after your installer\u2019s site visit confirms the price.';
  // the step gauge in the nav: every segment lit
  stepIO.disconnect();
  steps.forEach((s) => { s.classList.add('is-on'); s.classList.remove('is-cur'); });
  $('[data-step-n]').textContent = '05';
  $('[data-step-name]').textContent = 'Reserved';
  done.focus();
  window.scrollTo({ top: done.getBoundingClientRect().top + scrollY - 100, behavior: 'smooth' });
});

// Mobile: a slim summary bar until the real summary is on screen.
const bar = $('[data-bar]');
if (bar && 'IntersectionObserver' in window) {
  let past = false, sumVisible = false;
  const s = () => bar.classList.toggle('is-on', past && !sumVisible);
  new IntersectionObserver(([e]) => { past = e.boundingClientRect.top < 0; s(); }).observe($('.rsv_lede'));
  new IntersectionObserver(([e]) => { sumVisible = e.isIntersecting || e.boundingClientRect.top < 0; s(); }).observe($('[data-summary]'));
}
