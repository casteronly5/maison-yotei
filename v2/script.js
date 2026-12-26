/* MAISON YOTEI — static site script
   Content lives in content/site.json (texts in 4 languages + settings)
   and content/residences.json (residence types). Edit via Pages CMS or by hand. */

const LANGS = ['zh-Hans', 'zh-Hant', 'ja', 'en'];
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

function detectLang(defaultLang) {
  const q = new URLSearchParams(location.search).get('lang');
  if (q && LANGS.includes(q)) return q;
  const saved = store.get('my-lang');
  if (saved && LANGS.includes(saved)) return saved;
  if (defaultLang && LANGS.includes(defaultLang)) return defaultLang;
  const nav = (navigator.languages || [navigator.language || 'en']).map(l => l.toLowerCase());
  for (const l of nav) {
    if (/^zh-(tw|hk|mo|hant)/.test(l)) return 'zh-Hant';
    if (l.startsWith('zh')) return 'zh-Hans';
    if (l.startsWith('ja')) return 'ja';
    if (l.startsWith('en')) return 'en';
  }
  return 'en';
}

const pick = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let SITE = null, RES = [], LANG = 'en';
const t = key => (SITE.i18n[LANG] && SITE.i18n[LANG][key]) ?? SITE.i18n.en[key] ?? '';
const rt = (r, key) => (r.i18n[LANG] && r.i18n[LANG][key]) ?? r.i18n.en[key];
const resUrl = id => `residence.html#${encodeURIComponent(id)}`;

/* ---------- inline SVG logos (so they take currentColor) ---------- */
async function inlineSvgs() {
  const nodes = document.querySelectorAll('[data-svg]');
  const cache = {};
  await Promise.all([...nodes].map(async n => {
    const url = n.getAttribute('data-svg');
    cache[url] = cache[url] || fetch(url).then(r => r.text()).catch(() => '');
    n.innerHTML = await cache[url];
  }));
}

/* ---------- language ---------- */
function renderLangSwitch() {
  document.querySelectorAll('.lang').forEach(box => {
    box.innerHTML = LANGS.map(l =>
      `<button type="button" data-lang="${l}" aria-pressed="${l === LANG}">${esc(SITE.i18n[l].lang_label)}</button>`
    ).join('');
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  });
}

function setLang(l) {
  LANG = l;
  store.set('my-lang', l);
  try {
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) { url.searchParams.set('lang', l); history.replaceState(null, '', url); }
  } catch (e) {}
  applyTexts();
}

function applyTexts() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  renderLangSwitch();
  if (document.body.classList.contains('page-home')) {
    document.title = t('meta_title');
    setMeta('description', t('meta_description'));
    renderResidences();
    renderResidenceSelect();
  } else {
    renderResidencePage();
  }
}

function setMeta(name, content) {
  let m = document.querySelector(`meta[name="${name}"]`);
  if (!m) { m = document.createElement('meta'); m.name = name; document.head.appendChild(m); }
  m.content = content;
}

/* ---------- home ---------- */
function renderHero() {
  const box = document.querySelector('[data-hero]');
  if (!box) return;
  const imgs = SITE.settings.hero_images || [];
  box.innerHTML = imgs.map((src, i) => `<div class="hero-slide${i === 0 ? ' is-on' : ''}" style="background-image:url('${esc(src)}')"></div>`).join('');
  const slides = box.querySelectorAll('.hero-slide');
  if (slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let i = 0;
  setInterval(() => { slides[i].classList.remove('is-on'); i = (i + 1) % slides.length; slides[i].classList.add('is-on'); }, 7000);
}

function fillImages() {
  document.querySelectorAll('[data-src-key]').forEach(img => {
    const src = pick(SITE.settings, img.dataset.srcKey);
    if (src) { img.src = src; img.loading = 'lazy'; img.decoding = 'async'; }
  });
}

function renderResidences() {
  const box = document.querySelector('[data-residences]');
  if (!box) return;
  box.innerHTML = RES.map((r, i) => `
    <article class="res reveal ${i % 2 ? 'res--flip' : ''}">
      <a class="res-image" href="${resUrl(r.id)}"><img src="${esc(r.cover)}" alt="${esc(rt(r, 'name'))}" loading="lazy" decoding="async"></a>
      <div class="res-text">
        <p class="eyebrow">${esc(rt(r, 'floor'))}</p>
        <h3 class="res-name">${esc(rt(r, 'name'))}</h3>
        <p class="body">${esc(rt(r, 'summary'))}</p>
        <ul class="res-facts">
          <li><span>${esc(t('bedrooms'))}</span>${r.bedrooms}</li>
          <li><span>${esc(t('guests'))}</span>${esc(t('up_to'))} ${r.guests}</li>
          <li><span>${esc(t('units'))}</span>${r.units}</li>
        </ul>
        <a class="link-arrow" href="${resUrl(r.id)}">${esc(t('discover'))}</a>
      </div>
    </article>`).join('');
  observeReveals(box);
}

function renderResidenceSelect() {
  const sel = document.querySelector('[data-res-select]');
  if (!sel) return;
  const current = sel.value || store.get('my-res') || '';
  sel.innerHTML = `<option value="">${esc(t('f_any'))}</option>` +
    RES.map(r => `<option value="${esc(r.id)}">${esc(rt(r, 'name'))}</option>`).join('');
  sel.value = current;
}

/* ---------- residence page ---------- */
function renderResidencePage() {
  const page = document.querySelector('[data-residence-page]');
  if (!page) return;
  const id = decodeURIComponent(location.hash.slice(1)) || new URLSearchParams(location.search).get('r') || RES[0].id;
  const r = RES.find(x => x.id === id) || RES[0];
  document.title = `${rt(r, 'name')} | MAISON YOTEI`;
  setMeta('description', rt(r, 'summary'));
  const set = (k, v) => page.querySelectorAll(`[data-r="${k}"]`).forEach(el => { el.textContent = v; });
  page.querySelector('[data-r="cover"]').src = r.cover;
  set('name', rt(r, 'name'));
  set('floor', rt(r, 'floor'));
  set('summary', rt(r, 'summary'));
  set('description', rt(r, 'description'));
  set('bedrooms', r.bedrooms);
  set('guests', `${t('up_to')} ${r.guests}`);
  set('units', r.units);
  page.querySelector('[data-r="features"]').innerHTML = rt(r, 'features').map(f => `<li>${esc(f)}</li>`).join('');
  const g = page.querySelector('[data-r="gallery"]');
  g.innerHTML = r.images.map((src, i) => `<button type="button" class="g-item reveal" data-i="${i}"><img src="${esc(src)}" alt="${esc(rt(r, 'name'))} ${i + 1}" loading="lazy" decoding="async"></button>`).join('');
  g.querySelectorAll('.g-item').forEach(b => b.addEventListener('click', () => openLightbox(r.images, +b.dataset.i)));
  page.querySelector('[data-r="enquire-link"]').setAttribute('href', 'index.html#enquire');
  store.set('my-res', r.id);
  page.querySelector('[data-r="others"]').innerHTML = RES.filter(x => x.id !== r.id).map(x => `
    <a class="other" href="${resUrl(x.id)}">
      <img src="${esc(x.cover)}" alt="" loading="lazy" decoding="async">
      <span class="eyebrow">${esc(rt(x, 'floor'))}</span>
      <span class="other-name">${esc(rt(x, 'name'))}</span>
    </a>`).join('');
  observeReveals(page);
}

/* ---------- lightbox ---------- */
let LB = { list: [], i: 0 };
function openLightbox(list, i) {
  const lb = document.querySelector('.lightbox');
  if (!lb) return;
  LB = { list, i };
  lb.hidden = false;
  document.body.style.overflow = 'hidden';
  showLb();
}
function showLb() { document.querySelector('.lightbox img').src = LB.list[LB.i]; }
function closeLb() { const lb = document.querySelector('.lightbox'); lb.hidden = true; document.body.style.overflow = ''; }
function initLightbox() {
  const lb = document.querySelector('.lightbox');
  if (!lb) return;
  lb.querySelector('.lb-close').onclick = closeLb;
  lb.querySelector('.lb-prev').onclick = () => { LB.i = (LB.i - 1 + LB.list.length) % LB.list.length; showLb(); };
  lb.querySelector('.lb-next').onclick = () => { LB.i = (LB.i + 1) % LB.list.length; showLb(); };
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') lb.querySelector('.lb-prev').click();
    if (e.key === 'ArrowRight') lb.querySelector('.lb-next').click();
  });
}

/* ---------- header, menu, reveal ---------- */
function initHeader() {
  const header = document.querySelector('.site-header');
  const solidAlways = !document.querySelector('.hero, .r-hero');
  const onScroll = () => header.classList.toggle('is-solid', solidAlways || window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const btn = document.querySelector('.menu-btn');
  const panel = document.querySelector('.nav-panel');
  const toggle = open => {
    btn.setAttribute('aria-expanded', open);
    panel.setAttribute('aria-hidden', !open);
    document.body.classList.toggle('menu-open', open);
    btn.querySelector('[data-i18n]').textContent = t(open ? 'close' : 'menu');
  };
  btn.addEventListener('click', () => toggle(btn.getAttribute('aria-expanded') !== 'true'));
  panel.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggle(false)));
}

let io = null;
function observeReveals(root = document) {
  if (!('IntersectionObserver' in window)) { root.querySelectorAll('.reveal').forEach(e => e.classList.add('in')); return; }
  io = io || new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  root.querySelectorAll('.reveal:not(.in)').forEach(e => io.observe(e));
}

/* ---------- enquiry form (Formspree, falls back to email) ---------- */
function initForm() {
  const form = document.querySelector('[data-enquire]');
  if (!form) return;
  const status = form.querySelector('.form-status');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const id = SITE.settings.formspree_id;
    const data = new FormData(form);
    if (!id) {
      const body = [...data.entries()].map(([k, v]) => `${k}: ${v}`).join('\n');
      location.href = `mailto:${SITE.settings.email}?subject=${encodeURIComponent('MAISON YOTEI enquiry')}&body=${encodeURIComponent(body)}`;
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = t('f_sending');
    try {
      const res = await fetch(`https://formspree.io/f/${id}`, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error();
      form.reset(); status.textContent = t('f_success');
    } catch (err) {
      status.textContent = t('f_error');
    } finally {
      btn.disabled = false; btn.textContent = t('f_submit');
    }
  });
}

/* ---------- boot ---------- */
(async function boot() {
  const [site, res] = await Promise.all([
    fetch('content/site.json', { cache: 'no-cache' }).then(r => r.json()),
    fetch('content/residences.json', { cache: 'no-cache' }).then(r => r.json())
  ]);
  SITE = site; RES = res;
  LANG = detectLang(SITE.settings.default_lang);
  await inlineSvgs();
  document.querySelectorAll('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });
  document.querySelectorAll('[data-email]').forEach(a => { a.textContent = SITE.settings.email; a.href = `mailto:${SITE.settings.email}`; });
  renderHero();
  fillImages();
  applyTexts();
  initHeader();
  initLightbox();
  initForm();
  observeReveals();
  document.body.classList.add('is-ready');
  if (document.body.classList.contains('page-home') && location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) setTimeout(() => target.scrollIntoView(), 50);
  }
  window.addEventListener('hashchange', () => { if (!document.body.classList.contains('page-home')) { renderResidencePage(); window.scrollTo(0, 0); } });
})();
