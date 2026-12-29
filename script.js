/* MAISON YOTEI — site script
   Content: content/site.json (texts in 4 languages + settings), content/residences.json.
   Motion: intro loader, falling snow, smooth scroll (Lenis), split-text and image reveals,
   parallax, pinned horizontal seasons, custom cursor, page wipe. All motion is off under
   prefers-reduced-motion. */
{
const LANGS = ['zh-Hans', 'zh-Hant', 'ja', 'en'];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const store = {
  get(k, s = localStorage) { try { return s.getItem(k); } catch (e) { return null; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); } catch (e) {} }
};
const ss = (() => { try { return sessionStorage; } catch (e) { return null; } })();

function detectLang(defaultLang) {
  const q = new URLSearchParams(location.search).get('lang');
  if (q && LANGS.includes(q)) return q;
  const saved = store.get('my-lang');
  if (saved && LANGS.includes(saved)) return saved;
  if (defaultLang && LANGS.includes(defaultLang)) return defaultLang;
  for (const l of (navigator.languages || [navigator.language || 'en']).map(x => x.toLowerCase())) {
    if (/^zh-(tw|hk|mo|hant)/.test(l)) return 'zh-Hant';
    if (l.startsWith('zh')) return 'zh-Hans';
    if (l.startsWith('ja')) return 'ja';
    if (l.startsWith('en')) return 'en';
  }
  return 'en';
}

const pick = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');

let SITE = null, RES = [], LANG = 'en', lenis = null, SIZES = {}, LEGAL = null;
const t = key => (SITE.i18n[LANG] && SITE.i18n[LANG][key]) ?? SITE.i18n.en[key] ?? '';
const rt = (r, key) => (r.i18n[LANG] && r.i18n[LANG][key]) ?? r.i18n.en[key];
const resUrl = id => `residence.html#${encodeURIComponent(id)}`;
const isHome = () => document.body.classList.contains('page-home');
const isLegal = () => document.body.classList.contains('page-legal');
/* every image is shown at its own proportions: the frame takes the photo's ratio, never the other way round */
function fitFrame(img) {
  const fig = img.closest('.media');
  const key = (img.getAttribute('src') || '').replace(/^\.\//, '');
  const sz = SIZES[key];
  if (fig && sz && !fig.hasAttribute('data-fixed')) fig.style.aspectRatio = `${sz[0]} / ${sz[1]}`;
}
const fitAll = root => (root || document).querySelectorAll('.media img').forEach(fitFrame);

/* ---------- inline SVG logos (take currentColor) ---------- */
async function inlineSvgs() {
  const cache = {};
  await Promise.all([...document.querySelectorAll('[data-svg]')].map(async n => {
    const url = n.getAttribute('data-svg');
    cache[url] = cache[url] || fetch(url).then(r => r.text()).catch(() => '');
    n.innerHTML = await cache[url];
  }));
}

/* ---------- split text into animated tokens ---------- */
/* Split a heading into animated pieces.
   CJK text is segmented into words (Intl.Segmenter) so a word such as 羊蹄山 or 四季 never breaks across lines;
   punctuation sticks to the word before it, and a one-character last word joins the word before it,
   so no line ends up holding a single character. */
const PUNCT_AFTER = /^[、。，．,.！？!?」』）)\]：:；;・ー〜…’”]+$/;
const PUNCT_BEFORE = /[「『（(\[‘“]$/;
function cjkWords(text) {
  let segs;
  try {
    const loc = LANG === 'ja' ? 'ja' : LANG === 'zh-Hant' ? 'zh-Hant' : 'zh-Hans';
    segs = [...new Intl.Segmenter(loc, { granularity: 'word' }).segment(text)].map(x => x.segment);
  } catch (e) { segs = [...text]; }
  const out = [];
  for (const seg of segs) {
    if (!seg) continue;
    if (/^\s+$/.test(seg)) { if (out.length && out[out.length - 1] !== ' ') out.push(' '); continue; }
    if (out.length && out[out.length - 1] !== ' ' && (PUNCT_AFTER.test(seg) || PUNCT_BEFORE.test(out[out.length - 1]))) out[out.length - 1] += seg;
    else out.push(seg);
  }
  while (out.length && out[out.length - 1] === ' ') out.pop();
  const bare = w => w.replace(/[、。，．,.！？!?」』）)\]：:；;・〜…’”「『（(\[‘“\s]/g, '');
  if (out.length > 1 && out[out.length - 2] !== ' ' && [...bare(out[out.length - 1])].length <= 1) out.splice(-2, 2, out[out.length - 2] + out[out.length - 1]);
  return out;
}
function splitText(el) {
  const text = el.textContent;
  const cjk = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/.test(text);
  let i = 0;
  if (cjk) {
    el.innerHTML = cjkWords(text).map(w => w === ' ' ? ' ' : `<span class="tk">${[...w].map(ch => `<span style="--i:${i++}">${esc(ch)}</span>`).join('')}</span>`).join('');
  } else {
    el.innerHTML = text.split(/(\s+)/).map(tok => /^\s+$/.test(tok) || !tok ? tok : `<span class="tk"><span style="--i:${i++}">${esc(tok)}</span></span>`).join('');
  }
  el.classList.remove('in');
  observe(el);
}

/* ---------- language ---------- */
function renderLangSwitch() {
  document.querySelectorAll('.lang').forEach(box => {
    box.innerHTML = LANGS.map(l => `<button type="button" data-lang="${l}" aria-pressed="${l === LANG}">${esc(SITE.i18n[l].lang_label)}</button>`).join('');
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  });
}
function setLang(l) {
  LANG = l;
  store.set('my-lang', l);
  try { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); history.replaceState(null, '', u); } } catch (e) {}
  applyTexts();
}
function applyTexts() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
    if (el.classList.contains('split')) splitText(el);
  });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  renderFooter();
  renderBooking();
  renderLangSwitch();
  if (isHome()) {
    document.title = t('meta_title');
    setMeta('description', t('meta_description'));
    renderSeasons();
    renderResidences();
    renderResidenceSelect();
    updateHeroCaption();
  } else if (document.body.classList.contains('page-access')) {
    document.title = `${t('acc_title')} | MAISON YOTEI`;
    document.querySelectorAll('[data-maps]').forEach(a => { a.href = SITE.settings.maps_url; });
  } else if (isLegal()) {
    renderLegal();
  } else {
    renderResidencePage();
  }
  fitAll();
  bindCursorTargets();
}
function setMeta(name, content) {
  let m = document.querySelector(`meta[name="${name}"]`);
  if (!m) { m = document.createElement('meta'); m.name = name; document.head.appendChild(m); }
  m.content = content;
}

/* ---------- hero: slides, caption, progress, snow ---------- */
let heroIndex = 0;
function renderHero() {
  const box = document.querySelector('[data-hero]');
  if (!box) return;
  const slides = SITE.settings.hero || [];
  box.innerHTML = slides.map((s, i) => `<div class="hero-slide${i === 0 ? ' is-on' : ''}" style="background-image:url('${esc(s.image)}')"></div>`).join('');
  const els = box.querySelectorAll('.hero-slide');
  const bar = document.querySelector('.hero-progress i');
  if (els.length < 2 || REDUCED) return;
  const DUR = 7000;
  const go = () => {
    els[heroIndex].classList.remove('is-on');
    heroIndex = (heroIndex + 1) % els.length;
    els[heroIndex].classList.add('is-on');
    updateHeroCaption();
    if (bar) { bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; void bar.offsetWidth; bar.style.transition = `transform ${DUR}ms linear`; bar.style.transform = 'scaleX(1)'; }
  };
  if (bar) { bar.style.transition = `transform ${DUR}ms linear`; requestAnimationFrame(() => { bar.style.transform = 'scaleX(1)'; }); }
  setInterval(go, DUR);
}
function updateHeroCaption() {
  const slides = SITE.settings.hero || [];
  const cap = document.querySelector('.hero-cap-text');
  const cnt = document.querySelector('.hero-count');
  if (!cap || !slides.length) return;
  cap.classList.remove('in'); void cap.offsetWidth;
  cap.textContent = t(slides[heroIndex].caption_key);
  cap.classList.add('in');
  if (cnt) cnt.textContent = `${pad(heroIndex + 1)} / ${pad(slides.length)}`;
}
function initSnow() {
  const c = document.querySelector('.snow');
  if (!c || REDUCED) return;
  const ctx = c.getContext('2d');
  let W, H, flakes = [], on = true, dpr = Math.min(devicePixelRatio || 1, 2);
  const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const n = Math.round(Math.min(90, W / 16));
  for (let i = 0; i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + 0.4, s: Math.random() * 0.5 + 0.25, d: Math.random() * Math.PI * 2, o: Math.random() * 0.5 + 0.25 });
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) requestAnimationFrame(draw); }).observe(c);
  function draw(ts) {
    if (!on) return;
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.s; f.x += Math.sin(ts / 2400 + f.d) * 0.25;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      ctx.globalAlpha = f.o; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

/* ---------- images from settings ---------- */
function fillImages() {
  document.querySelectorAll('[data-src-key]').forEach(img => {
    const src = pick(SITE.settings, img.dataset.srcKey);
    if (src) { img.decoding = 'async'; img.src = src; fitFrame(img); }
  });
}

/* ---------- seasons (pinned horizontal on desktop) ---------- */
function renderSeasons() {
  const track = document.querySelector('[data-seasons]');
  if (!track) return;
  track.innerHTML = (SITE.settings.seasons || []).map((s, i) => `
    <article class="season">
      <figure class="media"><img src="${esc(s.image)}" alt="${esc(t(s.key))}" decoding="async"></figure>
      <div class="season-meta"><i>${pad(i + 1)}</i><h3>${esc(t(s.key))}</h3><p>${esc(t(s.key + '_body'))}</p></div>
    </article>`).join('');
  track.querySelectorAll('.media').forEach(observe);
}
function initSeasonsPin() {
  const sec = document.querySelector('.seasons');
  if (!sec) return;
  const pin = sec.querySelector('.seasons-pin');
  const track = sec.querySelector('.seasons-track');
  const meter = sec.querySelector('.seasons-meter i');
  const head = sec.querySelector('.seasons-head');
  const desktop = () => innerWidth > 900 && !REDUCED;
  const layout = () => {
    if (!desktop()) { sec.style.height = ''; track.style.transform = ''; if (head) head.style.transform = ''; return; }
    const dist = Math.max(0, Math.ceil(track.offsetLeft + track.scrollWidth - innerWidth));
    sec.style.height = `${innerHeight + dist}px`;
    sec.dataset.dist = dist;
  };
  layout(); addEventListener('resize', layout); setTimeout(layout, 600); addEventListener('load', layout); document.fonts?.ready.then(layout);
  onScroll(() => {
    if (!desktop()) return;
    const r = sec.getBoundingClientRect();
    const dist = +sec.dataset.dist || 0;
    document.body.classList.toggle('in-seasons', r.top < innerHeight * .5 && r.bottom > innerHeight * .5);
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, dist)));
    track.style.transform = `translate3d(${-p * dist}px,0,0)`;
    if (head) head.style.transform = track.style.transform;
    if (meter) meter.style.transform = `scaleX(${p})`;
  });
}

/* ---------- residences ---------- */
const spec = r => `${r.area} m² · ${r.layout} · ${r.capacity} ${t('guests_unit')}`;
let STAGE_ID = '1a';
const planSrc = (r, tone) => `assets/plans/${r.plan}-${tone}.png`;
function renderResidences() {
  const grid = document.querySelector('[data-res-grid]');
  const stage = document.querySelector('[data-stage]');
  if (grid && stage) {
    grid.innerHTML = RES.map((r, i) => `
      <a class="rg-card" href="${resUrl(r.id)}" data-unit="${esc(r.id)}" data-cursor="discover" style="--d:${i}">
        <figure class="rg-img"><img src="${esc(r.stage || r.cover)}" alt="${esc(rt(r, 'name'))}" loading="lazy" decoding="async"></figure>
        <span class="rg-meta"><i>${r.floor}F · TYPE ${esc(r.type)}</i><b>${esc(rt(r, 'name'))}</b><span>${esc(spec(r))}</span></span>
      </a>`).join('');
    stage.innerHTML = `<div class="stage-imgs"><img alt=""><img alt=""></div><div class="stage-shade"></div><div class="stage-cap"></div>
      <aside class="stage-plan"><p class="sp-label"></p><img alt=""><p class="sp-note">${esc(t('plan_note'))}</p></aside>`;
    const imgs = stage.querySelectorAll('.stage-imgs img'); let front = 0;
    const show = (id, first) => {
      const r = RES.find(x => x.id === id) || RES[0];
      STAGE_ID = r.id;
      grid.querySelectorAll('.rg-card').forEach(c => c.classList.toggle('is-on', c.dataset.unit === r.id));
      const src = r.stage || r.cover;
      const next = first ? imgs[0] : imgs[1 - front];
      if (!first && imgs[front].getAttribute('src') === src) return;
      next.src = src;
      const swap = () => { imgs.forEach(i => i.classList.toggle('on', i === next)); front = [...imgs].indexOf(next); };
      next.complete ? swap() : next.addEventListener('load', swap, { once: true });
      stage.querySelector('.stage-cap').innerHTML = `
        <p class="eyebrow light">${r.floor}F · TYPE ${esc(r.type)}</p>
        <h3 class="stage-name">${esc(rt(r, 'name'))}</h3>
        <p class="stage-spec">${esc(spec(r))}</p>
        <p class="stage-sum">${esc(rt(r, 'summary'))}</p>
        <a class="link-arrow" href="${resUrl(r.id)}">${esc(t('discover'))}</a>`;
      const pl = stage.querySelector('.stage-plan');
      pl.querySelector('img').src = planSrc(r, 'light');
      pl.querySelector('.sp-label').textContent = `${t('plan_label')} · ${r.floor === 2 || r.floor === 3 ? '2F / 3F' : r.floor + 'F'}`;
    };
    grid.querySelectorAll('.rg-card').forEach(c => {
      c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(c.dataset.unit); });
      c.addEventListener('focus', () => show(c.dataset.unit));
    });
    show(STAGE_ID, true);
  }
  const tbl = document.querySelector('[data-res-table]');
  if (tbl) tbl.innerHTML = `<thead><tr><th>${esc(t('floor'))}</th><th>${esc(t('nav_residences'))}</th><th>${esc(t('capacity'))}</th><th>${esc(t('layout'))}</th><th>${esc(t('area'))}</th><th>${esc(t('yotei_view'))}</th></tr></thead><tbody>${
    RES.map(r => `<tr><td>${r.floor}F</td><td><a href="${resUrl(r.id)}">${esc(rt(r, 'name'))}</a></td><td>${esc(r.capacity)} ${esc(t('guests_unit'))}</td><td>${r.layout}</td><td>${r.area} m²</td><td>${esc(r.view || '—')}</td></tr>`).join('')}</tbody>`;
}

/* ---------- booking widget (bottom-right, every page) ---------- */
function renderBooking() {
  let box = document.querySelector('[data-booking]');
  if (!box) { box = document.createElement('div'); box.className = 'booking'; box.setAttribute('data-booking', ''); document.body.appendChild(box); }
  const open = box.classList.contains('is-open');
  const today = new Date().toISOString().slice(0, 10);
  box.innerHTML = `
    <button type="button" class="bk-toggle" aria-expanded="${open}"><span class="bk-dot"></span><span>${esc(t('bk_book'))}</span></button>
    <form class="bk-panel" novalidate>
      <div class="bk-head"><p>${esc(t('bk_title'))}</p><button type="button" class="bk-close" aria-label="${esc(t('close'))}">×</button></div>
      <div class="bk-row">
        <label><span>${esc(t('bk_checkin'))}</span><input type="date" name="arrival" min="${today}"></label>
        <label><span>${esc(t('bk_checkout'))}</span><input type="date" name="departure" min="${today}"></label>
      </div>
      <div class="bk-row">
        <label><span>${esc(t('bk_guests'))}</span><select name="guests">${Array.from({ length: 16 }, (_, i) => `<option${i === 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>
        <label><span>${esc(t('bk_residence'))}</span><select name="residence"><option value="">${esc(t('f_any'))}</option>${RES.map(r => `<option value="${esc(r.id)}">${esc(rt(r, 'name'))}</option>`).join('')}</select></label>
      </div>
      <button type="submit" class="bk-search">${esc(t('bk_search'))}</button>
      <p class="bk-soon" hidden>${esc(t('bk_soon'))}</p>
      <a class="bk-notify" href="${isHome() ? '' : 'index.html'}#enquire" hidden>${esc(t('bk_notify'))} →</a>
    </form>`;
  const form = box.querySelector('form');
  const setOpen = v => { box.classList.toggle('is-open', v); box.querySelector('.bk-toggle').setAttribute('aria-expanded', v); };
  box.querySelector('.bk-toggle').onclick = () => setOpen(!box.classList.contains('is-open'));
  box.querySelector('.bk-close').onclick = () => setOpen(false);
  const ci = form.arrival, co = form.departure;
  ci.addEventListener('change', () => { co.min = ci.value || today; if (co.value && co.value <= ci.value) co.value = ''; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    form.querySelector('.bk-soon').hidden = false;
    form.querySelector('.bk-notify').hidden = false;
    store.set('my-purpose', 'stay');
    store.set('my-stay', JSON.stringify({ arrival: ci.value, departure: co.value, guests: form.guests.value, residence: form.residence.value }));
  });
  form.querySelector('.bk-notify').addEventListener('click', () => {
    setOpen(false);
    const ef = document.querySelector('[data-enquire]');
    if (ef) prefillStay(ef);
  });
}
function prefillStay(ef) {
  let st = {}; try { st = JSON.parse(store.get('my-stay') || '{}'); } catch (e) {}
  const stay = ef.querySelector('input[name="purpose"][value="stay"]'); if (stay) { stay.checked = true; stay.dispatchEvent(new Event('change')); }
  if (st.arrival) ef.querySelector('#f-arrival').value = st.arrival;
  if (st.departure) ef.querySelector('#f-departure').value = st.departure;
  if (st.guests) ef.querySelector('#f-guests').value = st.guests;
  if (st.residence) ef.querySelector('#f-residence').value = st.residence;
}

function renderResidenceSelect() {
  const sel = document.querySelector('[data-res-select]');
  if (!sel) return;
  const current = sel.value || store.get('my-res') || '';
  sel.innerHTML = `<option value="">${esc(t('f_any'))}</option>` + RES.map(r => `<option value="${esc(r.id)}">${esc(rt(r, 'name'))} — ${r.area} m² · ${r.layout}</option>`).join('');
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
  const set = (k, v) => page.querySelectorAll(`[data-r="${k}"]`).forEach(el => { el.textContent = v; if (el.classList.contains('split')) splitText(el); });
  const heroSrc = r.hero || r.cover;
  page.querySelector('[data-r="cover"]').src = heroSrc;
  const hs = SIZES[heroSrc]; const rh = page.querySelector('.r-hero');
  if (rh) { const wide = hs && hs[0] / hs[1] >= 1.3; rh.style.aspectRatio = wide ? `${hs[0]} / ${hs[1]}` : ''; rh.classList.toggle('is-tall', !wide); if (hs) rh.style.setProperty('--r', hs[0] / hs[1]); }
  set('name', rt(r, 'name'));
  set('codes-line', `${r.floor}F · TYPE ${r.type} · ${r.layout}`);
  set('summary', rt(r, 'summary'));
  set('description', rt(r, 'description'));
  set('area', `${r.area} m²`);
  set('floor', `${r.floor}F`);
  set('layout', r.layout);
  set('capacity', `${r.capacity} ${t('guests_unit')}`);
  set('view', r.view || '—');
  const rp = page.querySelector('[data-r="plan"]'); if (rp) rp.src = `assets/plans/${r.plan}-dark.png`;
  set('plan-floor', r.floor === 2 || r.floor === 3 ? '2F / 3F' : `${r.floor}F`);
  set('type', r.type);
  page.querySelector('[data-r="features"]').innerHTML = rt(r, 'features').map(f => `<li>${esc(f)}</li>`).join('');
  const g = page.querySelector('[data-r="gallery"]');
  const gImgs = r.images.slice(0, 6);
  g.innerHTML = gImgs.map((src, i) => `<button type="button" class="g-item media" data-fixed data-i="${i}" data-cursor="view"><img src="${esc(src)}" alt="${esc(rt(r, 'name'))} ${i + 1}" decoding="async"></button>`).join('');
  g.querySelectorAll('.g-item').forEach(b => { b.addEventListener('click', () => openLightbox(gImgs, +b.dataset.i)); observe(b); });
  page.querySelector('[data-r="enquire-link"]').setAttribute('href', 'index.html#enquire');
  store.set('my-res', r.id);
  page.querySelector('[data-purpose-set]')?.addEventListener('click', () => store.set('my-purpose', 'buy'));
  page.querySelector('[data-r="others"]').innerHTML = RES.filter(x => x.id !== r.id).map(x => `
    <a class="other" href="${resUrl(x.id)}" data-cursor="discover">
      <figure class="media" data-fixed><img src="${esc(x.stage || x.cover)}" alt="" decoding="async" loading="lazy"></figure>
      <span class="eyebrow">${x.floor}F · ${x.area} m² · ${x.layout}</span>
      <span class="other-name">${esc(rt(x, 'name'))}</span>
    </a>`).join('');
  page.querySelectorAll('.media, .reveal').forEach(observe);
}

/* ---------- footer (shared by every page) ---------- */
function renderFooter() {
  const f = document.querySelector('[data-footer]');
  if (!f) return;
  const home = isHome() ? '' : 'index.html';
  const explore = [['location', 'nav_location'], ['architecture', 'nav_architecture'], ['residences', 'nav_residences'], ['hospitality', 'nav_hospitality'], ['sales', 'nav_sales'], ['seasons', 'nav_seasons']];
  const legal = [['property', 'property'], ['privacy', 'privacy'], ['terms', 'terms'], ['cookies', 'cookies'], ['company', 'company']];
  const st = SITE.settings;
  f.innerHTML = `
    <div class="footer-contact">
      <p class="eyebrow light">${esc(t('contact_title'))}</p>
      <a class="fc-mail" href="mailto:${esc(st.email)}">${esc(st.email)}</a>
      <p class="fc-addr">${esc(t('address'))}</p>
      <a class="link-arrow" href="${home}#enquire">${esc(t('nav_enquire'))}</a>
    </div>
    <div class="footer-top">
      <a class="footer-logo" href="${home || '#'}" aria-label="MAISON YOTEI">${document.querySelector('[data-lockup-cache]')?.innerHTML || ''}</a>
      <p class="footer-tag">${esc(t('hero_tagline'))}</p>
    </div>
    <div class="footer-cols">
      <nav aria-label="${esc(t('footer_explore'))}"><h4>${esc(t('footer_explore'))}</h4>
        ${explore.map(([id, k]) => `<a href="${home}#${id}">${esc(t(k))}</a>`).join('')}<a href="access.html">${esc(t('nav_access'))}</a></nav>
      <div><h4>${esc(t('footer_info'))}</h4>
        <a href="${home}#enquire">${esc(t('nav_enquire'))}</a>
        <a href="mailto:${esc(st.email)}">${esc(st.email)}</a>
        <a href="${esc(st.operator_url)}" target="_blank" rel="noopener">${esc(t('partnership'))} ↗</a></div>
      <nav aria-label="${esc(t('footer_legal'))}"><h4>${esc(t('footer_legal'))}</h4>
        ${legal.map(([id, k]) => `<a href="legal.html#${id}">${esc(t(k))}</a>`).join('')}</nav>
      <div><h4>Language</h4><div class="lang footer-lang" role="group" aria-label="Language"></div></div>
    </div>
    <div class="footer-bottom">
      <p class="footer-note">${esc(t('address'))}<br>${esc(t('footer_note'))}</p>
      <p class="footer-copy">© ${new Date().getFullYear()} MAISON YOTEI · <a href="${esc(st.operator_url)}" target="_blank" rel="noopener">${esc(t('footer_operator'))}</a></p>
    </div>`;
}

/* ---------- legal page ---------- */
function renderLegal() {
  const box = document.querySelector('[data-legal]');
  if (!box || !LEGAL) return;
  const L = LEGAL.i18n[LANG] || LEGAL.i18n.en;
  document.title = `${L.title} | MAISON YOTEI`;
  box.querySelector('[data-legal-title]').textContent = L.title;
  box.querySelector('[data-legal-updated]').textContent = `${t('legal_updated')} ${LEGAL.updated}`;
  box.querySelector('[data-legal-toc]').innerHTML = L.sections.map((s, i) => `<a href="#${s.id}"><i>${pad(i + 1)}</i>${esc(s.title)}</a>`).join('');
  box.querySelector('[data-legal-body]').innerHTML = L.sections.map((s, i) => `
    <section class="legal-section" id="${s.id}">
      <p class="eyebrow">${pad(i + 1)}</p>
      <h2 class="title">${esc(s.title)}</h2>
      ${s.paras ? s.paras.map(p => `<p>${esc(p)}</p>`).join('') : ''}
      ${s.rows ? `<dl class="legal-rows">${s.rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${/@/.test(b) ? `<a href="mailto:${esc(b)}">${esc(b)}</a>` : esc(b)}</dd></div>`).join('')}</dl>` : ''}
    </section>`).join('');
}

/* ---------- lightbox ---------- */
let LB = { list: [], i: 0 };
function openLightbox(list, i) {
  const lb = document.querySelector('.lightbox'); if (!lb) return;
  LB = { list, i }; lb.hidden = false; document.body.classList.add('lb-open'); lenis?.stop(); showLb();
}
function showLb() {
  const lb = document.querySelector('.lightbox');
  lb.querySelector('img').src = LB.list[LB.i];
  lb.querySelector('.lb-count').textContent = `${pad(LB.i + 1)} / ${pad(LB.list.length)}`;
}
function closeLb() { const lb = document.querySelector('.lightbox'); lb.hidden = true; document.body.classList.remove('lb-open'); lenis?.start(); }
function initLightbox() {
  const lb = document.querySelector('.lightbox'); if (!lb) return;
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

/* ---------- scroll: Lenis + shared listeners ---------- */
const scrollFns = [];
const onScroll = fn => scrollFns.push(fn);
function initScroll() {
  // Native scrolling (no smooth-scroll library): lighter and steadier on every device.
  // Scroll work is batched into one animation frame.
  let queued = false;
  const flush = () => { queued = false; scrollFns.forEach(f => f()); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(flush); } }, { passive: true });
  addEventListener('resize', () => scrollFns.forEach(f => f()));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    closeMenu();
    target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
  });
}

/* ---------- parallax ---------- */
function initParallax() {
  if (REDUCED) return;
  const items = [...document.querySelectorAll('[data-parallax]')];
  const run = () => {
    const vh = innerHeight;
    for (const el of items) {
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -100 || box.top > vh + 100) continue;
      const f = parseFloat(el.dataset.parallax) || 0.1;
      const off = (box.top + box.height / 2 - vh / 2) * f;
      el.style.transform = `translate3d(0,${(-off).toFixed(1)}px,0) scale(${1 + f * 1.4})`;
    }
  };
  onScroll(run); run();
}

/* ---------- header: solid after hero, hides on scroll down ---------- */
function initHeader() {
  const header = document.querySelector('.site-header');
  let last = 0, heroH = 0;
  const measure = () => { heroH = (document.querySelector('.hero, .r-hero, .acc-hero')?.offsetHeight || 0) - 80; };
  measure(); addEventListener('resize', measure);
  const run = () => {
    const y = scrollY;
    header.classList.toggle('is-solid', y > Math.max(40, heroH * 0.6));
    const down = y > last;
    if (Math.abs(y - last) > 0.5) header.classList.toggle('is-hidden', y > 400 && down && !document.body.classList.contains('menu-open'));
    last = y;
  };
  onScroll(run); run();
  const btn = document.querySelector('.menu-btn');
  btn.addEventListener('click', () => (btn.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu()));
}
function openMenu() {
  const btn = document.querySelector('.menu-btn'), panel = document.querySelector('.nav-panel');
  btn.setAttribute('aria-expanded', 'true'); panel.setAttribute('aria-hidden', 'false');
  document.body.classList.add('menu-open'); btn.querySelector('.menu-text').textContent = t('close'); lenis?.stop();
}
function closeMenu() {
  const btn = document.querySelector('.menu-btn'), panel = document.querySelector('.nav-panel');
  if (!btn || btn.getAttribute('aria-expanded') !== 'true') return;
  btn.setAttribute('aria-expanded', 'false'); panel.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('menu-open'); btn.querySelector('.menu-text').textContent = t('menu'); lenis?.start();
}

/* ---------- reveal observer ---------- */
let io = null;
function observe(el) {
  if (REDUCED || !('IntersectionObserver' in window)) { el.classList.add('in'); return; }
  io = io || new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); countUp(en.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  io.observe(el);
}
function countUp(el) {
  el.querySelectorAll?.('[data-count]').forEach(n => {
    const to = +n.dataset.count; let s = null;
    const step = ts => { s = s || ts; const p = Math.min(1, (ts - s) / 1200); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    n.textContent = 0; requestAnimationFrame(step);
  });
}

/* ---------- custom cursor ---------- */
function initCursor() {
  const c = document.querySelector('.cursor');
  if (!c || !FINE || REDUCED) { c?.remove(); return; }
  document.body.classList.add('has-cursor');
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, running = false;
  const loop = () => {
    cx += (x - cx) * 0.22; cy += (y - cy) * 0.22;
    c.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    if (Math.abs(x - cx) + Math.abs(y - cy) > 0.3) requestAnimationFrame(loop); else running = false;
  };
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; c.classList.add('on'); if (!running) { running = true; requestAnimationFrame(loop); } }, { passive: true });
  document.addEventListener('pointerleave', () => c.classList.remove('on'));
  document.addEventListener('pointerover', e => {
    const tgt = e.target.closest('[data-cursor], a, button, input, select, textarea');
    c.classList.toggle('is-link', !!tgt && !tgt.dataset?.cursor);
    c.classList.toggle('is-label', !!tgt?.dataset?.cursor);
    c.querySelector('.cursor-label').textContent = tgt?.dataset?.cursor === 'discover' ? t('discover') : tgt?.dataset?.cursor === 'view' ? t('view') : '';
  });
}
function bindCursorTargets() { /* labels are read on hover; nothing to bind */ }

/* ---------- page wipe between pages ---------- */
function initWipe() {
  const w = document.querySelector('.wipe');
  if (!w) return;
  requestAnimationFrame(() => setTimeout(() => w.classList.remove('is-on'), 60));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target || e.metaKey || e.ctrlKey || REDUCED) return;
    const href = a.getAttribute('href');
    if (!/^(index|residence)\.html/.test(href)) return;
    const here = location.pathname.split('/').pop() || 'index.html';
    if (href.split('#')[0] === here && href.includes('#')) return; // same page anchor
    e.preventDefault();
    w.classList.add('is-on');
    setTimeout(() => { location.href = href; }, 650);
  });
  addEventListener('pageshow', e => { if (e.persisted) w.classList.remove('is-on'); });
}

/* ---------- loader ---------- */
function runLoader() {
  const body = document.body;
  if (!body.classList.contains('is-loading')) return Promise.resolve();
  const seen = ss && store.get('my-intro', ss);
  if (REDUCED || seen) { body.classList.remove('is-loading'); body.classList.add('is-ready'); return Promise.resolve(); }
  store.set('my-intro', '1', ss);
  return new Promise(res => {
    requestAnimationFrame(() => body.classList.add('loader-play'));
    setTimeout(() => { body.classList.add('loader-out'); }, 2300);
    setTimeout(() => { body.classList.remove('is-loading', 'loader-play'); body.classList.add('is-ready'); res(); }, 3300);
  });
}

/* ---------- enquiry form ---------- */
function initForm() {
  const form = document.querySelector('[data-enquire]');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const stayBox = form.querySelector('.stay-only');
  const syncPurpose = () => { const v = form.querySelector('input[name="purpose"]:checked')?.value; if (stayBox) stayBox.hidden = v !== 'stay'; };
  form.querySelectorAll('input[name="purpose"]').forEach(i => i.addEventListener('change', syncPurpose));
  const pre = store.get('my-purpose');
  if (pre) { const i = form.querySelector(`input[name="purpose"][value="${pre}"]`); if (i) i.checked = true; }
  syncPurpose();
  if (pre === 'stay') prefillStay(form);
  document.querySelectorAll('[data-purpose]').forEach(a => a.addEventListener('click', () => {
    const i = form.querySelector(`input[name="purpose"][value="${a.dataset.purpose}"]`); if (i) { i.checked = true; syncPurpose(); }
  }));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const id = SITE.settings.formspree_id;
    const data = new FormData(form);
    if (!id) {
      const body = [...data.entries()].map(([k, v]) => `${k}: ${v}`).join('\n');
      status.textContent = SITE.settings.email;
      const subj = { buy: 'Private sales', stay: 'Stay', other: 'Enquiry' }[data.get('purpose')] || 'Enquiry';
      location.href = `mailto:${SITE.settings.email}?subject=${encodeURIComponent('MAISON YOTEI — ' + subj)}&body=${encodeURIComponent(body)}`;
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = t('f_sending');
    try {
      const res = await fetch(`https://formspree.io/f/${id}`, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error();
      form.reset(); status.textContent = t('f_success');
    } catch (err) { status.textContent = t('f_error'); }
    finally { btn.disabled = false; btn.textContent = t('f_submit'); }
  });
}

/* ---------- boot ---------- */
(async function boot() {
  const [site, res] = await Promise.all([
    fetch('content/site.json', { cache: 'no-cache' }).then(r => r.json()),
    fetch('content/residences.json', { cache: 'no-cache' }).then(r => r.json())
  ]);
  SITE = site; RES = res;
  SIZES = await fetch('assets/img/sizes.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => ({}));
  if (document.body.classList.contains('page-legal')) LEGAL = await fetch('content/legal.json', { cache: 'no-cache' }).then(r => r.json());
  const lc = document.createElement('div'); lc.hidden = true; lc.setAttribute('data-lockup-cache', ''); lc.setAttribute('data-svg', 'assets/brand/lockup.svg'); document.body.appendChild(lc);
  LANG = detectLang(SITE.settings.default_lang);
  await inlineSvgs();
  document.querySelectorAll('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });
  document.querySelectorAll('[data-email]').forEach(a => { a.textContent = SITE.settings.email; a.href = `mailto:${SITE.settings.email}`; });
  document.querySelectorAll('[data-operator]').forEach(a => { a.href = SITE.settings.operator_url; });
  fillImages();
  applyTexts();
  document.querySelectorAll('.reveal, .media').forEach(observe);
  initScroll();
  initHeader();
  initParallax();
  initSeasonsPin();
  initLightbox();
  initForm();
  initCursor();
  initWipe();
  await runLoader();
  renderHero();
  initSnow();
  updateHeroCaption();
  if ((isHome() || isLegal()) && location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) setTimeout(() => (lenis ? lenis.scrollTo(target, { immediate: true }) : target.scrollIntoView()), 80);
  }
  addEventListener('hashchange', () => { if (!isHome() && !isLegal()) { renderResidencePage(); scrollTo(0, 0); lenis?.scrollTo(0, { immediate: true }); } });
})();
}
