(function () {
  if (window.__STREMIO_OLED_APP__) return;
  window.__STREMIO_OLED_APP__ = true;

  const AVATAR_KEY = 'stremio_custom_avatar_data';
  const JOURNAL_KEY = 'stremio_personal_journal_v1';
  const PROFILE_KEY = 'stremio_story_profile_v1';
  const UI_ATTR = 'data-oled-ui';
  const GRID_ATTR = 'data-oled-pfp-grid';
  const PFP_ATTR = 'data-oled-pfp';
  const MAX_TILT = 14;
  const BORDER = 4;
  const DEFAULT_SPOT = '255, 255, 255';
  const STORY_W = 1080, STORY_H = 1920;

  const SKIP_PFP = '[class*="meta-item"],[class*="meta-row"],[class*="poster-container"],[class*="board-row"],[class*="search-bar"],[class*="streams-list"]';
  const NAV_MENU = '[class*="horizontal-nav-bar"],[class*="vertical-nav-bar"],[class*="user-menu"],[class*="menu-container"],[class*="popup"],[class*="dropdown"],[class*="nav-menu"],[class*="profile"]';
  const STATUS_LIST = [
    { id: 'watched', label: 'تمت المشاهدة' },
    { id: 'watching', label: 'أشاهده حالياً' },
    { id: 'rewatched', label: 'إعادة مشاهدة' },
    { id: 'watchlist', label: 'قائمة الانتظار' }
  ];
  const THEMES = [
    { id: 'oled', label: 'OLED Glow' },
    { id: 'backdrop', label: 'خلفية سينمائية' },
    { id: 'minimal', label: 'مينيمال' }
  ];
  const ACCENTS = [
    { id: 'auto', label: 'تلقائي', sw: 'conic-gradient(#ff5e62,#ffc371,#38ef7d,#7b5bf5,#ff5e62)' },
    { id: 'gold', label: 'ذهبي', sw: '#f5c518' },
    { id: 'white', label: 'أبيض', sw: '#f2f2f2' },
    { id: 'red', label: 'أحمر', sw: '#ff3b5c' }
  ];
  const CATS = [
    'https://v3-cinemeta.strem.io/catalog/movie/top.json',
    'https://v3-cinemeta.strem.io/catalog/movie/top/skip=100.json',
    'https://v3-cinemeta.strem.io/catalog/movie/top/skip=200.json',
    'https://v3-cinemeta.strem.io/catalog/movie/imdbRating.json',
    'https://v3-cinemeta.strem.io/catalog/movie/imdbRating/skip=100.json',
    'https://v3-cinemeta.strem.io/catalog/movie/imdbRating/skip=200.json'
  ];

  const onReady = (fn) => (document.head && document.body ? fn() : document.addEventListener('DOMContentLoaded', fn, { once: true }));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const escUrl = (u) => String(u || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hasAr = (s) => /[\u0600-\u06FF]/.test(s || '');
  const normTxt = (el) => (el.textContent || '').replace(/[\s\u00A0\u200B-\u200D\uFEFF]+/g, '');
  const readJson = (k, fb) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } };
  const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const fmtRate = (v) => { const n = Number(v); return isNaN(n) ? '0' : Number.isInteger(n) ? String(n) : n.toFixed(1); };
  const fmtDate = (ts) => { try { return new Date(ts || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); } catch { return ''; } };

  const DICE_SVG = (s = 20) => `<svg ${UI_ATTR}="1" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;display:block"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/></svg>`;
  const STAR_SVG = (s = 20) => `<svg ${UI_ATTR}="1" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;display:block"><polygon points="12 2.5 14.9 8.6 21.6 9.5 16.7 14.2 17.9 20.9 12 17.7 6.1 20.9 7.3 14.2 2.4 9.5 9.1 8.6 12 2.5"/></svg>`;
  const PLUS_SVG = (s) => `<svg ${UI_ATTR}="1" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" style="pointer-events:none;display:block;opacity:1!important"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
  const X_SVG = (s) => `<svg ${UI_ATTR}="1" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" style="pointer-events:none;display:block;opacity:1!important"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;

  function toast(msg) {
    let el = document.getElementById('oled-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'oled-toast';
      el.setAttribute(UI_ATTR, '1');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2500);
  }

  /* 1. Color engine & IPC image loader */
  const imgDataCache = new Map();
  const palCache = new Map();
  const palPending = new Map();
  let parseCtx = null;

  function parseColor(str) {
    if (!str || str === 'transparent' || str === 'none') return null;
    try {
      if (!parseCtx) {
        const c = document.createElement('canvas'); c.width = 1; c.height = 1;
        parseCtx = c.getContext('2d', { willReadFrequently: true });
      }
      parseCtx.clearRect(0, 0, 1, 1);
      parseCtx.fillStyle = 'rgba(0,0,0,0)';
      parseCtx.fillStyle = str;
      parseCtx.fillRect(0, 0, 1, 1);
      const d = parseCtx.getImageData(0, 0, 1, 1).data;
      return d[3] <= 12 ? null : { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    } catch { return null; }
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function isPurple(c) {
    if (!c) return false;
    const [h, s, l] = rgbToHsl(c.r, c.g, c.b);
    return h >= 225 && h <= 300 && s >= 0.25 && l >= 0.2 && l <= 0.85;
  }

  function textFor(r, g, b) {
    const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.34 ? '#0a0a0a' : '#ffffff';
  }

  const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  async function fetchImgSafe(url) {
    if (!url) return null;
    if (url.startsWith('data:') || url.startsWith('blob:')) return loadImg(url);
    if (imgDataCache.has(url)) {
      const c = imgDataCache.get(url);
      return c ? loadImg(c) : null;
    }
    try {
      if (window.StremioOLED && window.StremioOLED.fetchImageDataUrl) {
        const d = await window.StremioOLED.fetchImageDataUrl(url);
        if (d) {
          if (imgDataCache.size >= 80) imgDataCache.delete(imgDataCache.keys().next().value);
          imgDataCache.set(url, d);
          return loadImg(d);
        }
      }
    } catch {}
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (res.ok) {
        const obj = URL.createObjectURL(await res.blob());
        const im = await loadImg(obj);
        if (im) return im;
        URL.revokeObjectURL(obj);
      }
    } catch {}
    imgDataCache.set(url, null);
    return null;
  }

  function samplePalette(img) {
    if (!img || !img.naturalWidth) return null;
    const sz = 36, c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, sz, sz);
    const d = cx.getImageData(0, 0, sz, sz).data;
    const bkts = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let gr = 0, gg = 0, gb = 0, gc = 0;
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const i = (y * sz + x) * 4;
        if (d[i + 3] < 180) continue;
        const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        if (l < 0.12 || l > 0.92) continue;
        gr += d[i]; gg += d[i + 1]; gb += d[i + 2]; gc++;
        if (s < 0.16) continue;
        const bi = Math.floor(h / 15) % 24;
        let w = 0.25 + s * s * 3;
        if (x >= sz * 0.45 && y <= sz * 0.55) w *= 1.35;
        bkts[bi].w += w; bkts[bi].r += d[i] * w; bkts[bi].g += d[i + 1] * w; bkts[bi].b += d[i + 2] * w;
      }
    }
    let best = null;
    for (const b of bkts) if (b.w > 0 && (!best || b.w > best.w)) best = b;
    let r, g, b, start, end;
    if (best && best.w > 1) {
      const [h, s, l] = rgbToHsl(best.r / best.w, best.g / best.w, best.b / best.w);
      [r, g, b] = hslToRgb(h, clamp(Math.max(s, 0.58), 0.58, 0.92), clamp(l, 0.36, 0.56));
      start = hslToRgb(h, clamp(Math.max(s, 0.72), 0.72, 0.95), clamp(l + 0.05, 0.46, 0.58));
      end = hslToRgb((h + 14) % 360, clamp(Math.max(s, 0.8), 0.8, 1), clamp(l + 0.15, 0.56, 0.72));
    } else if (gc > 0) {
      const [h, s, l] = rgbToHsl(gr / gc, gg / gc, gb / gc);
      [r, g, b] = hslToRgb(h, Math.min(s, 0.2), clamp(l, 0.34, 0.6));
      start = [205, 205, 215]; end = [255, 255, 255];
    } else return null;
    return { r, g, b, start, end, text: textFor(r, g, b) };
  }

  async function getPalette(src, liveImg) {
    if (palCache.has(src)) return palCache.get(src);
    if (palPending.has(src)) return palPending.get(src);
    const job = (async () => {
      if (liveImg && liveImg.complete && liveImg.naturalWidth > 0) {
        try {
          const p = samplePalette(liveImg);
          if (p) { palCache.set(src, p); return p; }
        } catch {}
      }
      const im = await fetchImgSafe(src);
      const p = im ? samplePalette(im) : null;
      palCache.set(src, p);
      return p;
    })().finally(() => palPending.delete(src));
    palPending.set(src, job);
    return job;
  }

  /* 2. Master OLED Styles */
  function injectStyles() {
    if (document.getElementById('oled-master-css')) return;
    const st = document.createElement('style');
    st.id = 'oled-master-css';
    st.textContent = `
      :root{--primary-background-color:#000!important;--secondary-background-color:#0a0a0a!important}
      body,#app,[class*="main-nav-bars-container"],[class*="vertical-nav-bar"],[class*="board-container"],[class*="discover-container"],[class*="library-container"],[class*="calendar-container"],[class*="addons-container"],[class*="settings-container"],[class*="meta-details-container"]{background-color:#000!important;background-image:none!important}
      [class*="horizontal-nav-bar"]{background-color:transparent!important}
      *::-webkit-scrollbar{width:6px!important;height:6px!important}
      *::-webkit-scrollbar-track{background:transparent!important}
      *::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15)!important;border-radius:999px!important}
      *::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.35)!important}
      *::-webkit-scrollbar-corner,*::-webkit-scrollbar-button{display:none!important}
      [class*="meta-item-container"],[class*="poster-container"],[class*="poster-container"]:hover,[class*="meta-item-container"]:hover [class*="poster-container"],[class*="meta-item-container"]:focus [class*="poster-container"]{border:none!important;outline:none!important;box-shadow:none!important}
      [class*="meta-item-container"]{position:relative!important;overflow:visible!important}
      [class*="meta-item-container"]:hover{z-index:20!important}
      [class*="meta-item-container"] [class*="poster-container"]{position:relative!important;z-index:2!important;border-radius:12px!important;transition:transform .12s ease-out!important;will-change:transform}
      .dynamic-poster-border{position:absolute;z-index:1;border-radius:14px;background-size:cover;background-position:center;filter:blur(8px) saturate(2.4) brightness(1.2);opacity:0;pointer-events:none;transition:opacity .2s ease,transform .12s ease-out}
      .dyn-prog-img-bg{position:absolute!important;inset:-10px!important;background-size:260% 260%!important;background-position:center!important;filter:blur(8px) saturate(3) brightness(1.25)!important;pointer-events:none!important}
      .dyn-badge-before::before{background-image:none!important;background-color:var(--dyn-l1)!important}
      .dyn-badge-after::after{background-image:none!important;background-color:var(--dyn-l2)!important}
      .dyn-badge-blur-wrap{overflow:hidden!important;isolation:isolate!important}
      .dyn-badge-blur-bg{position:absolute!important;inset:-8px!important;z-index:-1!important;background-size:cover!important;background-position:right top!important;filter:blur(7px) saturate(2.4) brightness(.78)!important;pointer-events:none!important}
      [data-oled-spot="1"]{overflow:hidden!important;isolation:isolate!important;transition:transform .18s ease,background-color .2s ease!important}
      [data-oled-spot="1"]::before{content:""!important;position:absolute!important;inset:0!important;border-radius:inherit!important;background:radial-gradient(260px circle at var(--sx,-300px) var(--sy,-300px),rgba(var(--spot-rgb,255,255,255),.15),rgba(var(--spot-rgb,255,255,255),.04) 42%,transparent 70%)!important;opacity:0!important;pointer-events:none!important;transition:opacity .22s ease!important;z-index:2!important}
      [data-oled-spot="1"]::after{content:""!important;position:absolute!important;inset:0!important;border-radius:inherit!important;padding:1px!important;background:radial-gradient(190px circle at var(--sx,-300px) var(--sy,-300px),rgba(var(--spot-rgb,255,255,255),.62),rgba(var(--spot-rgb,255,255,255),.12) 45%,transparent 72%)!important;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)!important;-webkit-mask-composite:xor!important;mask-composite:exclude!important;opacity:0!important;pointer-events:none!important;transition:opacity .22s ease!important;z-index:3!important}
      [data-oled-spot="1"][data-spot-on="1"]::before,[data-oled-spot="1"][data-spot-on="1"]::after{opacity:1!important}
      .oled-pfp-plus{display:inline-flex!important;align-items:center!important;justify-content:center!important;background:rgba(255,255,255,.08)!important;border:2px dashed rgba(255,255,255,.45)!important;color:#fff!important;cursor:pointer!important;box-sizing:border-box!important;flex-shrink:0!important;padding:0!important}
      .oled-pfp-reset{display:inline-flex!important;align-items:center!important;justify-content:center!important;background:rgba(220,53,69,.24)!important;border:1px solid rgba(255,99,114,.55)!important;color:#ff8a95!important;cursor:pointer!important;box-sizing:border-box!important;flex-shrink:0!important;padding:0!important}
      #oled-pfp-badge{position:fixed;z-index:99999;width:20px;height:20px;border-radius:50%;background:rgba(20,20,20,.92);border:1.5px solid rgba(255,255,255,.85);color:#fff;display:none;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 2px 8px rgba(0,0,0,.7)}
      #oled-pfp-badge:hover{background:#7b5bf5;transform:scale(1.15)}
      .oled-pfp-menu{padding:10px 16px;cursor:pointer;color:#fff;font-size:14px;font-weight:500;display:flex;align-items:center;gap:8px;border-radius:8px;user-select:none}
      .oled-pfp-menu:hover{background:rgba(255,255,255,.12)}
      [${PFP_ATTR}="1"]{background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important}
      [${PFP_ATTR}="1"] svg:not([${UI_ATTR}]),[${PFP_ATTR}="1"] img:not([${UI_ATTR}]){opacity:0!important}
      .oled-act-btn{position:relative!important;width:44px!important;height:44px!important;min-width:44px!important;border-radius:50%!important;background:rgba(255,255,255,.09)!important;color:#fff!important;border:1px solid rgba(255,255,255,.16)!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;cursor:pointer!important;backdrop-filter:blur(8px);padding:0!important;flex-shrink:0!important;z-index:10!important;transition:transform .15s ease,background-color .2s ease}
      .oled-act-btn:hover{background:rgba(255,255,255,.22)!important;transform:scale(1.06)}
      .oled-act-btn.rated{border-color:rgba(245,197,24,.68)!important;color:#f5c518!important}
      .oled-rate-pill{position:absolute;bottom:-5px;right:-6px;min-width:20px;height:16px;padding:0 4px;border-radius:999px;background:#f5c518;color:#0a0a0a;font-size:9.5px;font-weight:800;line-height:16px;text-align:center;pointer-events:none;direction:ltr}
      .oled-home-btn{position:fixed!important;z-index:9999!important;width:38px!important;height:38px!important;border-radius:50%!important;background:rgba(255,255,255,.08)!important;color:#fff!important;border:1px solid rgba(255,255,255,.16)!important;display:none;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(8px);padding:0!important}
      .oled-home-btn:hover{background:rgba(255,255,255,.2)!important;transform:scale(1.06)}
      #sjs-fb-btn{position:fixed!important;bottom:24px!important;left:24px!important;z-index:9999!important;height:42px;padding:0 16px;border-radius:999px;background:rgba(16,16,20,.92);color:#fff;border:1px solid rgba(245,197,24,.45);display:none;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;font-family:"Segoe UI",Tahoma,sans-serif}
      #sjs-modal{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.84);backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl;font-family:"Segoe UI",Tahoma,sans-serif;box-sizing:border-box}
      .sjs-dlg{width:100%;max-width:940px;max-height:92vh;background:#0c0c0f;border:1px solid rgba(255,255,255,.14);border-radius:20px;box-shadow:0 28px 80px rgba(0,0,0,.9);display:flex;flex-direction:column;overflow:hidden;color:#f5f5f7}
      .sjs-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,.08);background:#08080a}
      .sjs-tabs{display:flex;gap:6px;background:rgba(255,255,255,.05);padding:4px;border-radius:11px}
      .sjs-tab{border:none;background:transparent;color:#aaa;padding:7px 14px;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;font-family:inherit}
      .sjs-tab.on{background:rgba(255,255,255,.15);color:#fff}
      .sjs-x{width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#fff;cursor:pointer;font-size:18px}
      .sjs-bd{display:flex;flex:1;min-height:0;overflow:hidden}
      .sjs-ctl{flex:1.15;padding:16px 18px;overflow-y:auto;display:flex;flex-direction:column;gap:12px}
      .sjs-prv{flex:.85;padding:16px;background:#050507;border-right:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-width:270px}
      .sjs-cw{height:min(64vh,510px);aspect-ratio:9/16;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:#000}
      #sjs-cv{width:100%;height:100%;display:block}
      .sjs-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
      .sjs-lbl{font-size:12.5px;font-weight:600;color:#ccc;display:flex;justify-content:space-between;align-items:center}
      .sjs-ratebox{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.04);padding:10px 14px;border-radius:11px;border:1px solid rgba(255,255,255,.08)}
      .sjs-chip{border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#ddd;padding:6px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:6px}
      .sjs-chip.on{background:#fff;color:#0a0a0a;border-color:transparent}
      .sjs-sw{width:11px;height:11px;border-radius:50%;display:inline-block;border:1px solid rgba(255,255,255,.35)}
      .sjs-in,.sjs-ta{width:100%;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:9px 12px;color:#fff;font-size:13.5px;font-family:inherit;outline:none;box-sizing:border-box}
      .sjs-ta{min-height:78px;resize:vertical}
      .sjs-btn{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;border-radius:10px;padding:9px 13px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}
      .sjs-btn-p{background:#fff;color:#0a0a0a;border-color:transparent;flex:1}
      .sjs-btn-g{background:#f5c518;color:#0a0a0a;border-color:transparent;flex:1}
      .sjs-btn-d{background:rgba(220,53,69,.2);color:#ff8a95;border-color:rgba(255,99,114,.35)}
      .sjs-jlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;overflow-y:auto}
      .sjs-jcard{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:12px;cursor:pointer;display:flex;flex-direction:column;gap:5px}
      .sjs-jcard:hover{background:rgba(255,255,255,.09)}
      #oled-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%);z-index:100001;background:rgba(22,22,26,.96);color:#fff;border:1px solid rgba(255,255,255,.2);padding:10px 18px;border-radius:999px;font-size:13px;font-weight:600;font-family:"Segoe UI",Tahoma,sans-serif;pointer-events:none;opacity:0;transition:opacity .2s}
      #oled-toast.show{opacity:1}
    `;
    document.head.appendChild(st);
  }

  /* 3. 3D Posters + Dynamic Progress Bar + Dynamic (+N) Badge */
  function getBorder(item, poster) {
    let b = item.querySelector('.dynamic-poster-border');
    if (!b) { b = document.createElement('div'); b.className = 'dynamic-poster-border'; b.setAttribute(UI_ATTR, '1'); item.insertBefore(b, poster); }
    const img = poster.querySelector('img');
    if (img && img.src) b.style.backgroundImage = `url("${escUrl(img.src)}")`;
    b.style.top = (poster.offsetTop - BORDER) + 'px';
    b.style.left = (poster.offsetLeft - BORDER) + 'px';
    b.style.width = (poster.offsetWidth + BORDER * 2) + 'px';
    b.style.height = (poster.offsetHeight + BORDER * 2) + 'px';
    return b;
  }

  document.addEventListener('mousemove', (e) => {
    try {
      const p = e.target && e.target.closest ? e.target.closest('[class*="poster-container"]') : null;
      if (!p || !p.parentElement) return;
      const r = p.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const rx = (0.5 - (e.clientY - r.top) / r.height) * MAX_TILT * 2;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * MAX_TILT * 2;
      const tf = `perspective(800px) translateY(-6px) scale(1.05) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      p.style.transform = tf;
      const b = getBorder(p.parentElement, p);
      b.style.opacity = '1'; b.style.transform = tf;
    } catch {}
  });

  document.addEventListener('mouseout', (e) => {
    try {
      const p = e.target && e.target.closest ? e.target.closest('[class*="poster-container"]') : null;
      if (!p || (e.relatedTarget && p.contains(e.relatedTarget))) return;
      p.style.transform = '';
      const b = p.parentElement && p.parentElement.querySelector('.dynamic-poster-border');
      if (b) { b.style.opacity = '0'; b.style.transform = ''; }
    } catch {}
  });

  const isThin = (el) => { if (!el) return false; const h = el.getBoundingClientRect().height; return h >= 2 && h <= 14; };

  function applyProg(track, fill, src, pal) {
    const old = fill.querySelector(':scope > .dyn-prog-img-bg');
    if (pal) {
      if (old) old.remove();
      const [s1, s2, s3] = pal.start, [e1, e2, e3] = pal.end;
      if (track && track !== fill && isThin(track)) {
        track.style.setProperty('background-color', `rgba(${Math.round(s1 * 0.28)},${Math.round(s2 * 0.28)},${Math.round(s3 * 0.28)},0.72)`, 'important');
        track.style.setProperty('box-shadow', `inset 0 0 0 1px rgba(${s1},${s2},${s3},0.28)`, 'important');
        track.style.setProperty('border-radius', '999px', 'important');
      }
      fill.style.setProperty('overflow', 'visible', 'important');
      fill.style.setProperty('background-color', `rgb(${e1},${e2},${e3})`, 'important');
      fill.style.setProperty('background-image', `linear-gradient(90deg,rgb(${s1},${s2},${s3}),rgb(${e1},${e2},${e3}))`, 'important');
      fill.style.setProperty('border-radius', '999px', 'important');
      fill.style.setProperty('box-shadow', `0 0 10px rgba(${e1},${e2},${e3},0.85)`, 'important');
    } else {
      if (track && track !== fill && isThin(track)) {
        track.style.setProperty('background-color', 'rgba(0,0,0,0.55)', 'important');
        track.style.setProperty('border-radius', '999px', 'important');
      }
      if (getComputedStyle(fill).position === 'static') fill.style.setProperty('position', 'relative', 'important');
      fill.style.setProperty('overflow', 'hidden', 'important');
      fill.style.setProperty('border-radius', '999px', 'important');
      fill.style.setProperty('background-color', 'transparent', 'important');
      let bg = old;
      if (!bg) { bg = document.createElement('span'); bg.className = 'dyn-prog-img-bg'; bg.setAttribute(UI_ATTR, '1'); fill.prepend(bg); }
      bg.style.backgroundImage = `url("${escUrl(src)}")`;
    }
  }

  function findProg(poster) {
    const pr = poster.getBoundingClientRect();
    if (!pr.width || !pr.height) return null;
    let track = null, fill = null;
    const nodes = Array.from(poster.querySelectorAll('[class*="progress" i]')).filter((el) => !el.hasAttribute(UI_ATTR));
    for (const el of nodes) {
      const cls = String(el.className || '');
      if (/background|track/i.test(cls)) track = el;
      else if (/progress-bar(?!-layer|-background|-container)|fill|value/i.test(cls)) fill = el;
    }
    if (!fill) {
      const layer = nodes.find((el) => /layer|container|wrapper/i.test(String(el.className || ''))) || nodes[0];
      if (layer) {
        const kids = Array.from(layer.children).filter((c) => !c.hasAttribute(UI_ATTR));
        if (kids.length === 1) { fill = kids[0]; track = track || (isThin(layer) ? layer : null); }
        else if (kids.length >= 2) {
          fill = kids.find((k) => k.style && (k.style.width || k.style.transform)) || kids[kids.length - 1];
          const other = kids.find((k) => k !== fill);
          track = track || (isThin(other) ? other : null);
        }
      }
    }
    if (!fill) {
      const w = Array.from(poster.querySelectorAll('div')).find((el) => {
        if (el.hasAttribute(UI_ATTR) || el.querySelector('img,svg') || normTxt(el) !== '') return false;
        const r = el.getBoundingClientRect();
        return r.height >= 2 && r.height <= 14 && r.top >= pr.bottom - pr.height * 0.25 && el.style && (el.style.width || '').includes('%');
      });
      if (w) { fill = w; track = isThin(w.parentElement) ? w.parentElement : null; }
    }
    return fill ? { track, fill } : null;
  }

  function topRightSmall(er, pr) {
    return er.width > 0 && er.height > 0 && er.width <= pr.width * 0.62 && er.height <= pr.height * 0.36 &&
      er.left >= pr.left + pr.width * 0.35 && er.top <= pr.top + pr.height * 0.45 && er.right <= pr.right + 28 && er.bottom >= pr.top - 24;
  }

  function findBadge(scope, img, pr) {
    const els = Array.from(scope.querySelectorAll('div,span,p,b,strong')).filter((e) => !e.hasAttribute(UI_ATTR));
    let hit = els.find((el) => /^\+\d{1,3}$/.test(normTxt(el)) && !Array.from(el.children).some((c) => /^\+\d{1,3}$/.test(normTxt(c))) && topRightSmall(el.getBoundingClientRect(), pr));
    if (!hit) {
      hit = els.find((el) => {
        if (!/^\d{1,3}$/.test(normTxt(el)) || !topRightSmall(el.getBoundingClientRect(), pr)) return false;
        const pBg = el.parentElement ? parseColor(getComputedStyle(el.parentElement).backgroundColor) : null;
        return isPurple(parseColor(getComputedStyle(el).backgroundColor)) || isPurple(pBg) || (getComputedStyle(el, '::before').content || '').includes('+');
      });
    }
    if (!hit) return null;
    const er = hit.getBoundingClientRect();
    let wrap = hit, p = hit.parentElement;
    for (let d = 0; d < 4 && p && p !== document.body; d++) {
      if (img && p.contains(img)) break;
      const r = p.getBoundingClientRect();
      if (r.width > pr.width * 0.68 || r.height > pr.height * 0.48) break;
      wrap = p; p = p.parentElement;
    }
    const set = new Set([wrap, ...wrap.querySelectorAll('div,span,p,b,strong')]);
    if (wrap.parentElement) {
      for (const sib of wrap.parentElement.children) {
        if (sib === wrap || sib.hasAttribute(UI_ATTR) || (img && (sib === img || sib.contains(img)))) continue;
        const sr = sib.getBoundingClientRect();
        if (sr.width > 8 && sr.height > 8 && sr.width <= pr.width * 0.65 && sr.height <= pr.height * 0.45 &&
            Math.abs(sr.left - er.left) <= 36 && Math.abs(sr.top - er.top) <= 36 && normTxt(sib) === '' &&
            !/play|progress|dismiss|title|caption|image/i.test(String(sib.className || ''))) {
          set.add(sib);
        }
      }
    }
    return { wrap, nodes: Array.from(set).filter((n) => !n.hasAttribute(UI_ATTR)) };
  }

  function applyBadge(badge, src, pal) {
    const main = [], layers = [], texts = [];
    for (const n of badge.nodes) {
      n.classList.remove('dyn-badge-before', 'dyn-badge-after', 'dyn-badge-blur-wrap');
      n.querySelectorAll(':scope > .dyn-badge-blur-bg').forEach((x) => x.remove());
      const t = normTxt(n), cs = getComputedStyle(n), bg = parseColor(cs.backgroundColor);
      if (!n.dataset.role) {
        if (t === '' && (bg || cs.backgroundImage !== 'none')) { n.dataset.role = 'l'; n.dataset.a = bg ? String(bg.a) : ''; n.dataset.op = cs.opacity || '1'; }
        else if (/^\+?\d{1,3}$/.test(t) && (bg || cs.backgroundImage !== 'none')) n.dataset.role = 'm';
        else if (t !== '' && !n.querySelector('div,span,p,b,strong')) n.dataset.role = 't';
      }
      if (n.dataset.role === 'm') main.push(n);
      else if (n.dataset.role === 'l') layers.push(n);
      else if (n.dataset.role === 't') texts.push(n);
    }
    if (!main.length) main.push(texts[0] || badge.wrap);

    if (pal) {
      const { r, g, b, text } = pal;
      const solid = `rgb(${r},${g},${b})`;
      main.forEach((m) => {
        m.style.setProperty('background-image', 'none', 'important');
        m.style.setProperty('background-color', solid, 'important');
        m.style.setProperty('color', text, 'important');
        m.style.setProperty('box-shadow', `0 4px 12px rgba(${r},${g},${b},0.55)`, 'important');
        m.querySelectorAll('span,div,p,b,strong').forEach((c) => { if (normTxt(c)) c.style.setProperty('color', text, 'important'); });
      });
      texts.forEach((t) => t.style.setProperty('color', text, 'important'));
      const alphas = [0.32, 0.58, 0.44];
      layers.forEach((l, i) => {
        const oa = parseFloat(l.dataset.a), oo = parseFloat(l.dataset.op);
        const col = !isNaN(oo) && oo < 0.95 ? solid : !isNaN(oa) && oa < 0.95 ? `rgba(${r},${g},${b},${oa})` : `rgba(${r},${g},${b},${alphas[i % 3]})`;
        l.style.setProperty('background-image', 'none', 'important');
        l.style.setProperty('background-color', col, 'important');
      });
      badge.nodes.forEach((n) => {
        const bf = getComputedStyle(n, '::before'), af = getComputedStyle(n, '::after');
        if (bf.content !== 'none' && parseColor(bf.backgroundColor)) { n.style.setProperty('--dyn-l1', `rgba(${r},${g},${b},0.56)`); n.classList.add('dyn-badge-before'); }
        if (af.content !== 'none' && parseColor(af.backgroundColor)) { n.style.setProperty('--dyn-l2', `rgba(${r},${g},${b},0.30)`); n.classList.add('dyn-badge-after'); }
      });
    } else {
      const cssUrl = `url("${escUrl(src)}")`;
      main.forEach((m) => {
        if (getComputedStyle(m).position === 'static') m.style.setProperty('position', 'relative', 'important');
        m.classList.add('dyn-badge-blur-wrap');
        m.style.setProperty('background-color', 'rgba(18,18,18,0.5)', 'important');
        m.style.setProperty('color', '#fff', 'important');
        const bg = document.createElement('span'); bg.className = 'dyn-badge-blur-bg'; bg.setAttribute(UI_ATTR, '1'); bg.style.backgroundImage = cssUrl; m.prepend(bg);
      });
    }
  }

  function scanPosters() {
    document.querySelectorAll('[class*="poster-container"]').forEach((poster) => {
      const img = poster.querySelector('img');
      if (!img || !img.src || img.src.startsWith('data:')) return;
      const src = img.src;
      const prog = findProg(poster);
      if (prog && prog.fill.dataset.dynSrc !== src) {
        prog.fill.dataset.dynSrc = src;
        applyProg(prog.track, prog.fill, src, null);
        getPalette(src, img).then((pal) => {
          if (pal && document.body.contains(prog.fill) && prog.fill.dataset.dynSrc === src) applyProg(prog.track, prog.fill, src, pal);
        });
      }
      const pr = img.getBoundingClientRect();
      if (pr.width >= 60 && pr.height >= 60) {
        const scope = poster.closest('[class*="meta-item-container"]') || poster;
        const badge = findBadge(scope, img, pr);
        if (badge && badge.wrap.dataset.dynSrc !== src) {
          badge.wrap.dataset.dynSrc = src;
          getPalette(src, img).then((pal) => {
            if (document.body.contains(badge.wrap) && badge.wrap.dataset.dynSrc === src) applyBadge(badge, src, pal);
          });
        }
      }
    });
  }

  /* 4. Custom Local Avatar Uploader */
  let pfpBgStyle, pfpInput, pfpBadge, activePfp = null;
  const skipPfpEl = (el) => !el || el.hasAttribute(UI_ATTR) || Boolean(el.closest(`[${UI_ATTR}]`)) || Boolean(el.closest('[class*="search-bar"]')) || (!el.closest(NAV_MENU) && Boolean(el.closest(SKIP_PFP)));
  const isSq = (el, lo = 18, hi = 180) => {
    const r = el.getBoundingClientRect();
    return r.width >= lo && r.height >= lo && r.width <= hi && r.height <= hi && Math.abs(r.width - r.height) <= Math.max(r.width, r.height) * 0.35;
  };
  const savePfp = (d) => { try { d ? localStorage.setItem(AVATAR_KEY, d) : localStorage.removeItem(AVATAR_KEY); refreshPfp(); } catch { toast('حجم الصورة كبير جداً'); } };

  function injectPfpGrids() {
    const saved = localStorage.getItem(AVATAR_KEY);
    const map = new Map();
    document.querySelectorAll('[class*="avatar" i],img[src*="avatar" i],img[alt*="avatar" i]').forEach((el) => {
      if (skipPfpEl(el) || !isSq(el, 28, 150)) return;
      let p = el.parentElement;
      if (!p) return;
      if (p.children.length === 1 && p.parentElement && p.parentElement.children.length >= 2) p = p.parentElement;
      if (skipPfpEl(p)) return;
      if (!map.has(p)) map.set(p, []);
      map.get(p).push(el);
    });
    map.forEach((items, box) => {
      const uniq = items.filter((a) => !items.some((b) => b !== a && b.contains(a)));
      if (uniq.length < 3) return;
      box.setAttribute(GRID_ATTR, '1');
      const r = uniq[0].getBoundingClientRect();
      const rad = getComputedStyle(uniq[0]).borderRadius || '50%';
      if (!box.querySelector('.oled-pfp-plus')) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'oled-pfp-plus'; b.setAttribute(UI_ATTR, '1');
        b.title = 'رفع صورة أفاتار من جهازك';
        b.innerHTML = PLUS_SVG(Math.max(18, Math.round(r.width * 0.48)));
        Object.assign(b.style, { width: `${Math.round(r.width)}px`, height: `${Math.round(r.height)}px`, borderRadius: rad });
        b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); pfpInput.click(); };
        box.appendChild(b);
      }
      const rst = box.querySelector('.oled-pfp-reset');
      if (saved && !rst) {
        const x = document.createElement('button');
        x.type = 'button'; x.className = 'oled-pfp-reset'; x.setAttribute(UI_ATTR, '1');
        x.title = 'إزالة الصورة المخصصة';
        x.innerHTML = X_SVG(Math.max(14, Math.round(r.width * 0.36)));
        Object.assign(x.style, { width: `${Math.round(r.width)}px`, height: `${Math.round(r.height)}px`, borderRadius: rad });
        x.onclick = (e) => { e.preventDefault(); e.stopPropagation(); savePfp(null); };
        box.appendChild(x);
      } else if (!saved && rst) rst.remove();
    });
  }

  function applyPfp() {
    const data = localStorage.getItem(AVATAR_KEY);
    pfpBgStyle.textContent = data ? `[${PFP_ATTR}="1"]{background-image:url("${data.replace(/"/g, '%22')}")!important}` : '';
    document.querySelectorAll(`[${PFP_ATTR}]`).forEach((el) => {
      if (!data || el.closest(`[${GRID_ATTR}]`) || skipPfpEl(el)) el.removeAttribute(PFP_ATTR);
    });
    if (!data) return;
    document.querySelectorAll('[class*="avatar" i]').forEach((el) => {
      if (skipPfpEl(el) || el.closest(`[${GRID_ATTR}]`) || el.closest('svg') || !isSq(el, 18, 180)) return;
      if (el.querySelectorAll('[class*="avatar" i]').length > 1) return;
      if (el.tagName === 'IMG' && el.parentElement && el.parentElement.closest('[class*="avatar" i]')) return;
      el.setAttribute(PFP_ATTR, '1');
    });
  }

  function injectPfpMenu() {
    if (document.getElementById('oled-pfp-menu-item')) return;
    const keys = ['log out', 'sign out', 'manage profile', 'edit profile', 'user panel', 'تسجيل الخروج'];
    const anchor = Array.from(document.querySelectorAll('a,button,[role="button"],li')).find((el) =>
      !el.hasAttribute(UI_ATTR) && !el.closest('[class*="vertical-nav-bar"]') && !el.closest('[class*="horizontal-nav-bar"]') &&
      el.children.length <= 3 && keys.includes((el.textContent || '').trim().toLowerCase())
    );
    if (!anchor || !anchor.parentElement) return;
    const item = document.createElement('div');
    item.id = 'oled-pfp-menu-item'; item.className = 'oled-pfp-menu'; item.setAttribute(UI_ATTR, '1');
    item.innerHTML = `${PLUS_SVG(16)} <span>رفع أفاتار مخصص</span>`;
    item.onclick = (e) => { e.preventDefault(); e.stopPropagation(); pfpInput.click(); };
    anchor.parentElement.insertBefore(item, anchor);
  }

  const refreshPfp = () => { injectPfpGrids(); applyPfp(); injectPfpMenu(); };

  /* 5. Stream Spotlight */
  let activeCard = null, spotKey = '';
  const spotCache = new Map();

  function findStreamCard(t) {
    if (!t || t.nodeType !== 1) return null;
    const ok = (el) => {
      if (/streams-list|streams-container|select-input|multiselect/i.test(String(el.className || ''))) return false;
      const r = el.getBoundingClientRect();
      return r.width >= 140 && r.width <= 760 && r.height >= 36 && r.height <= 280;
    };
    const d = t.closest('a[href*="#/player/"],[class*="stream-container"]:not([class*="streams-container"]):not([class*="streams-list"]),[class*="stream-item"]');
    if (d && ok(d)) return d;
    const list = t.closest('[class*="streams-list"],[class*="streams-container"]');
    if (!list) return null;
    for (let el = t; el && el !== list; el = el.parentElement) {
      if ((el.tagName === 'A' || el.tagName === 'BUTTON' || el.hasAttribute('tabindex')) && ok(el)) return el;
    }
    return null;
  }

  async function updateSpotColor() {
    const t = parseDetail();
    if (!t) { spotKey = ''; document.documentElement.style.setProperty('--spot-rgb', DEFAULT_SPOT); return; }
    if (t.id === spotKey) return;
    spotKey = t.id;
    if (spotCache.has(t.id)) { document.documentElement.style.setProperty('--spot-rgb', spotCache.get(t.id)); return; }
    document.documentElement.style.setProperty('--spot-rgb', DEFAULT_SPOT);
    if (!t.id.startsWith('tt')) return;
    const pal = await getPalette(`https://images.metahub.space/poster/small/${t.id}/img`, null);
    if (!pal) return;
    const rgb = `${Math.round(pal.start[0] * 0.65 + 90)}, ${Math.round(pal.start[1] * 0.65 + 90)}, ${Math.round(pal.start[2] * 0.65 + 90)}`;
    spotCache.set(t.id, rgb);
    if (spotKey === t.id) document.documentElement.style.setProperty('--spot-rgb', rgb);
  }

  /* 6. Random Movie Picker */
  const pool = [], seen = new Set();
  let loadingPool = false, catIdx = Math.floor(Math.random() * CATS.length);
  async function loadMovies() {
    if (loadingPool) return;
    loadingPool = true;
    try {
      const res = await fetch(CATS[catIdx++ % CATS.length]);
      const data = await res.json();
      (data.metas || []).forEach((m) => { if (m.id && m.id.startsWith('tt') && !pool.includes(m.id)) pool.push(m.id); });
    } catch {}
    loadingPool = false;
  }
  async function pickRandom() {
    if (!pool.length) await loadMovies();
    let left = pool.filter((id) => !seen.has(id));
    if (!left.length) { seen.clear(); left = [...pool]; }
    if (!left.length) return;
    const id = left[Math.floor(Math.random() * left.length)];
    seen.add(id);
    window.location.hash = `#/detail/movie/${id}`;
    if (left.length < 15) loadMovies();
  }

  /* 7. Personal Journal & 9:16 Story Renderer */
  const parseDetail = () => {
    const m = (window.location.hash || '').match(/#\/(?:detail|metadetails)\/([^/?#]+)\/([^/?#]+)/i);
    return m ? { type: decodeURIComponent(m[1]), id: decodeURIComponent(m[2]), key: `${decodeURIComponent(m[1])}:${decodeURIComponent(m[2])}` } : null;
  };

  function scrapeMeta(type, id) {
    let title = '';
    const logo = document.querySelector('[class*="meta-info"] img[alt],[class*="logo-container"] img[alt]');
    if (logo && logo.alt) title = logo.alt.trim();
    if (!title) { const h = document.querySelector('[class*="meta-info"] h1,[class*="meta-details"] h1'); if (h) title = (h.textContent || '').trim(); }
    const isImdb = id.startsWith('tt');
    return {
      id, type, title: title || id, year: '', runtime: '', genres: [],
      poster: isImdb ? `https://images.metahub.space/poster/medium/${id}/img` : '',
      background: isImdb ? `https://images.metahub.space/background/medium/${id}/img` : ''
    };
  }

  async function fetchMeta(type, id) {
    const fb = scrapeMeta(type, id);
    if (!id.startsWith('tt')) return fb;
    try {
      const r = await fetch(`https://v3-cinemeta.strem.io/meta/${encodeURIComponent(type)}/${encodeURIComponent(id)}.json`);
      const m = (await r.json()).meta;
      if (!m) return fb;
      return {
        id, type, title: m.name || fb.title, year: String(m.year || m.releaseInfo || '').trim(),
        runtime: m.runtime || '', genres: Array.isArray(m.genres) ? m.genres.slice(0, 3) : [],
        poster: m.poster || fb.poster, background: m.background || fb.background
      };
    } catch { return fb; }
  }

  function getStoryAvatar(prof) {
    if (prof.storyPic) return prof.storyPic;
    const saved = localStorage.getItem(AVATAR_KEY);
    if (saved) return saved;
    const el = document.querySelector('[class*="horizontal-nav-bar"] [class*="avatar" i]');
    const im = el && el.querySelector('img');
    return im && im.src && !im.src.startsWith('data:image/svg') ? im.src : '';
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawCover(ctx, img, x, y, w, h, r) {
    ctx.save();
    if (r > 0) { rr(ctx, x, y, w, h, r); ctx.clip(); }
    const ir = img.naturalWidth / img.naturalHeight, br = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ir > br) { sw = img.naturalHeight * br; sx = (img.naturalWidth - sw) / 2; }
    else { sh = img.naturalWidth / br; sy = (img.naturalHeight - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function wrapLines(ctx, txt, maxW, maxL) {
    const out = [];
    for (const p of String(txt || '').replace(/\r/g, '').split('\n')) {
      const ws = p.trim().split(/\s+/).filter(Boolean);
      if (!ws.length) continue;
      let cur = ws[0];
      for (let i = 1; i < ws.length; i++) {
        const t = cur + ' ' + ws[i];
        if (ctx.measureText(t).width <= maxW) cur = t;
        else { out.push(cur); cur = ws[i]; }
      }
      out.push(cur);
    }
    return out.slice(0, maxL);
  }

  function drawStars(ctx, cx, cy, rating, outerR, gap, color) {
    const total = 10 * outerR * 2 + 9 * gap;
    const starPath = (x) => {
      ctx.beginPath();
      for (let j = 0; j < 10; j++) {
        const a = -Math.PI / 2 + (j * Math.PI) / 5, rad = j % 2 === 0 ? outerR : outerR * 0.45;
        const px = x + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    for (let i = 0; i < 10; i++) {
      const x = cx - total / 2 + outerR + i * (outerR * 2 + gap);
      starPath(x); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      const f = clamp(rating - i, 0, 1);
      if (f > 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(x - outerR - 1, cy - outerR - 1, (outerR * 2 + 2) * f, outerR * 2 + 2); ctx.clip();
        starPath(x); ctx.fillStyle = color; ctx.fill(); ctx.restore();
      }
    }
  }

  async function renderStory(cv, st) {
    if (!cv || !st.meta) return;
    const ctx = cv.getContext('2d');
    const [pImg, bImg, uImg] = await Promise.all([
      fetchImgSafe(st.meta.poster),
      st.theme === 'backdrop' ? fetchImgSafe(st.meta.background || st.meta.poster) : Promise.resolve(null),
      fetchImgSafe(st.picUrl)
    ]);
    const autoPal = pImg ? samplePalette(pImg) : null;
    const [ar, ag, ab] = st.accent === 'gold' ? [245, 197, 24] : st.accent === 'white' ? [240, 240, 245] : st.accent === 'red' ? [255, 59, 92] : autoPal ? [autoPal.r, autoPal.g, autoPal.b] : [245, 197, 24];
    const ac = `rgb(${ar},${ag},${ab})`;

    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, STORY_W, STORY_H);
    if (st.theme === 'backdrop' && (bImg || pImg)) {
      ctx.save(); ctx.filter = 'blur(36px) brightness(.42) saturate(1.35)';
      drawCover(ctx, bImg || pImg, -80, -80, STORY_W + 160, STORY_H + 160, 0); ctx.restore();
      const g = ctx.createLinearGradient(0, 0, 0, STORY_H);
      g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.5, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,.95)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, STORY_W, STORY_H);
    } else if (st.theme === 'oled') {
      const gl = ctx.createRadialGradient(STORY_W / 2, 690, 40, STORY_W / 2, 690, 680);
      gl.addColorStop(0, `rgba(${ar},${ag},${ab},.34)`); gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, STORY_W, STORY_H);
    } else {
      ctx.save(); rr(ctx, 48, 72, STORY_W - 96, STORY_H - 144, 44);
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},.28)`; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    }

    const ps = 96, px = 96, py = 126, cy = py + ps / 2;
    ctx.save(); ctx.beginPath(); ctx.arc(px + ps / 2, cy, ps / 2 + 5, 0, Math.PI * 2); ctx.strokeStyle = ac; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(px + ps / 2, cy, ps / 2, 0, Math.PI * 2); ctx.clip();
    if (uImg) drawCover(ctx, uImg, px, py, ps, ps, 0);
    else { ctx.fillStyle = '#222'; ctx.fillRect(px, py, ps, ps); }
    ctx.restore();

    const sLbl = (STATUS_LIST.find((x) => x.id === st.status) || STATUS_LIST[0]).label;
    ctx.save(); ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 34px "Segoe UI",Tahoma,sans-serif';
    ctx.fillText((st.displayName || 'My Review').slice(0, 26), px + ps + 24, cy - 6);
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.font = '500 22px "Segoe UI",Tahoma,sans-serif';
    ctx.fillText(`${sLbl}  •  ${fmtDate(st.updatedAt)}`, px + ps + 24, cy + 28); ctx.restore();

    const note = st.showNote ? String(st.note || '').trim() : '';
    const pw = note ? 500 : 620, ph = note ? 740 : 920, pox = (STORY_W - pw) / 2, poy = note ? 268 : 282;
    ctx.save(); ctx.shadowColor = `rgba(${ar},${ag},${ab},.52)`; ctx.shadowBlur = 84; ctx.shadowOffsetY = 22;
    rr(ctx, pox, poy, pw, ph, 34); ctx.fillStyle = '#111'; ctx.fill(); ctx.restore();
    if (pImg) drawCover(ctx, pImg, pox, poy, pw, ph, 34);
    ctx.save(); rr(ctx, pox, poy, pw, ph, 34); ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();

    let y = poy + ph + (note ? 66 : 78);
    ctx.save(); ctx.direction = hasAr(st.meta.title) ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.font = '800 54px "Segoe UI",Tahoma,sans-serif';
    const tls = wrapLines(ctx, st.meta.title, STORY_W - 140, 2);
    tls.forEach((l, i) => ctx.fillText(l, STORY_W / 2, y + i * 64)); ctx.restore();
    y += (tls.length - 1) * 64 + 46;

    const info = [st.meta.year, (st.meta.genres || []).slice(0, 3).join(' · '), st.meta.runtime].filter(Boolean).join('  •  ');
    if (info) { ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '500 26px "Segoe UI",Tahoma,sans-serif'; ctx.fillText(info, STORY_W / 2, y); ctx.restore(); }

    y += note ? 108 : 132;
    ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = 'center';
    ctx.font = '800 94px "Segoe UI",Tahoma,sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(`${fmtRate(st.rating)} / 10`, STORY_W / 2, y); ctx.restore();
    y += 48;
    drawStars(ctx, STORY_W / 2, y, Number(st.rating) || 0, 20, 12, ac);

    if (note) {
      ctx.save(); ctx.font = '500 33px "Segoe UI",Tahoma,sans-serif';
      const nls = wrapLines(ctx, note, STORY_W - 280, 4);
      const bh = Math.max(110, 68 + nls.length * 48), by = y + 52;
      rr(ctx, 96, by, STORY_W - 192, bh, 28);
      ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.8; ctx.stroke();
      rr(ctx, STORY_W / 2 - 40, by - 2, 80, 5, 3); ctx.fillStyle = ac; ctx.fill();
      ctx.direction = hasAr(note) ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,.92)';
      const sy = by + bh / 2 - ((nls.length - 1) * 48) / 2;
      nls.forEach((l, i) => ctx.fillText(l, STORY_W / 2, sy + i * 48)); ctx.restore();
    }

    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.font = '700 20px "Segoe UI",Tahoma,sans-serif'; ctx.fillText('STREMIO OLED', STORY_W / 2, 1816); ctx.restore();
  }

  function closeModal() { const m = document.getElementById('sjs-modal'); if (m) m.remove(); }

  function openModal() {
    closeModal();
    const target = parseDetail();
    const journal = readJson(JOURNAL_KEY, {});
    const prof = readJson(PROFILE_KEY, { displayName: '', storyPic: '', theme: 'oled', accent: 'auto', showNote: true });
    const ex = target ? journal[target.key] : null;
    const st = {
      meta: target ? (ex || scrapeMeta(target.type, target.id)) : null,
      rating: ex ? Number(ex.rating) : 8,
      status: ex ? ex.status || 'watched' : 'watched',
      note: ex ? ex.note || '' : '',
      showNote: prof.showNote !== false,
      displayName: prof.displayName || '',
      theme: prof.theme || 'oled',
      accent: prof.accent || 'auto',
      picUrl: getStoryAvatar(prof),
      updatedAt: ex ? ex.updatedAt : Date.now(),
      q: '', sort: 'date'
    };

    const m = document.createElement('div');
    m.id = 'sjs-modal'; m.setAttribute(UI_ATTR, '1');
    m.innerHTML = `<div class="sjs-dlg">
      <div class="sjs-hd">
        <div class="sjs-tabs">
          ${target ? '<button class="sjs-tab on" data-t="ed">✍️ تقييم وستوري</button>' : ''}
          <button class="sjs-tab ${target ? '' : 'on'}" data-t="jr">📓 مفكرتي (${Object.keys(journal).length})</button>
        </div>
        <button class="sjs-x">×</button>
      </div>
      ${target ? `<div class="sjs-bd" data-v="ed">
        <div class="sjs-ctl">
          <strong id="sjs-mt" style="font-size:17px">${escHtml(st.meta.title)}</strong>
          <div class="sjs-lbl"><span>تقييمك من 10</span></div>
          <div class="sjs-ratebox"><input type="range" id="sjs-sl" min="0.5" max="10" step="0.5" value="${st.rating}" style="flex:1;accent-color:#f5c518;direction:ltr"><strong id="sjs-rv" style="color:#f5c518;font-size:18px;direction:ltr">${fmtRate(st.rating)} / 10</strong></div>
          <div class="sjs-row" id="sjs-st">${STATUS_LIST.map((x) => `<button class="sjs-chip ${st.status === x.id ? 'on' : ''}" data-s="${x.id}">${x.label}</button>`).join('')}</div>
          <div class="sjs-lbl"><span>ملاحظتك</span><label style="cursor:pointer;display:flex;gap:6px;align-items:center"><input type="checkbox" id="sjs-sn" ${st.showNote ? 'checked' : ''}>إظهار بالستوري</label></div>
          <textarea class="sjs-ta" id="sjs-nt" placeholder="اكتب رأيك هنا...">${escHtml(st.note)}</textarea>
          <div class="sjs-row"><input class="sjs-in" id="sjs-nm" placeholder="اسمك أو @username" value="${escHtml(st.displayName)}" style="flex:1"><button class="sjs-btn" id="sjs-pb">📷 صورة</button><input type="file" id="sjs-pf" accept="image/*" style="display:none"></div>
          <div class="sjs-row" id="sjs-th">${THEMES.map((x) => `<button class="sjs-chip ${st.theme === x.id ? 'on' : ''}" data-th="${x.id}">${x.label}</button>`).join('')}</div>
          <div class="sjs-row" id="sjs-ac">${ACCENTS.map((x) => `<button class="sjs-chip ${st.accent === x.id ? 'on' : ''}" data-ac="${x.id}"><span class="sjs-sw" style="background:${x.sw}"></span>${x.label}</button>`).join('')}</div>
          <div class="sjs-row"><button class="sjs-btn sjs-btn-g" id="sjs-sv">💾 حفظ في مفكرتي</button>${ex ? '<button class="sjs-btn sjs-btn-d" id="sjs-dl">حذف</button>' : ''}</div>
        </div>
        <div class="sjs-prv">
          <div class="sjs-cw"><canvas id="sjs-cv" width="${STORY_W}" height="${STORY_H}"></canvas></div>
          <div class="sjs-row" style="width:100%;max-width:300px"><button class="sjs-btn sjs-btn-p" id="sjs-cp">📋 نسخ</button><button class="sjs-btn" id="sjs-dn">⬇️ PNG</button></div>
        </div>
      </div>` : ''}
      <div data-v="jr" style="display:${target ? 'none' : 'flex'};flex:1;flex-direction:column;gap:12px;padding:16px 18px;overflow:hidden">
        <div class="sjs-row"><input class="sjs-in" id="sjs-q" placeholder="ابحث باسم العمل أو ملاحظاتك..." style="flex:1"><select class="sjs-in" id="sjs-so" style="width:auto"><option value="date">الأحدث</option><option value="rating">الأعلى تقييماً</option></select><button class="sjs-btn" id="sjs-ex">تصدير</button><button class="sjs-btn" id="sjs-im">استيراد</button><input type="file" id="sjs-imf" accept=".json" style="display:none"></div>
        <div class="sjs-jlist" id="sjs-jl"></div>
      </div>
    </div>`;
    document.body.appendChild(m);

    const drawList = () => {
      const box = m.querySelector('#sjs-jl');
      const items = Object.values(readJson(JOURNAL_KEY, {})).filter((e) => !st.q || `${e.title} ${e.note}`.toLowerCase().includes(st.q.toLowerCase()));
      items.sort((a, b) => st.sort === 'rating' ? (b.rating || 0) - (a.rating || 0) : (b.updatedAt || 0) - (a.updatedAt || 0));
      box.innerHTML = items.length ? items.map((e) => `<div class="sjs-jcard" data-h="#/detail/${escHtml(e.type)}/${escHtml(e.id)}"><div style="display:flex;justify-content:space-between;gap:8px"><b>${escHtml(e.title)}</b><span style="background:#f5c518;color:#000;border-radius:999px;padding:1px 8px;font-size:12px;font-weight:800;direction:ltr">${fmtRate(e.rating)}/10</span></div>${e.note ? `<div style="font-size:12px;color:#aaa">${escHtml(e.note)}</div>` : ''}<div style="font-size:11px;color:#666">${fmtDate(e.updatedAt)}</div></div>`).join('') : '<div style="color:#777;padding:16px">لا توجد تقييمات محفوظة بعد.</div>';
      box.querySelectorAll('.sjs-jcard').forEach((c) => c.onclick = () => { closeModal(); window.location.hash = c.dataset.h; });
    };

    m.querySelector('.sjs-x').onclick = closeModal;
    m.onclick = (e) => { if (e.target === m) closeModal(); };
    m.querySelectorAll('.sjs-tab').forEach((tb) => tb.onclick = () => {
      m.querySelectorAll('.sjs-tab').forEach((x) => x.classList.toggle('on', x === tb));
      const ed = m.querySelector('[data-v="ed"]');
      if (ed) ed.style.display = tb.dataset.t === 'ed' ? 'flex' : 'none';
      m.querySelector('[data-v="jr"]').style.display = tb.dataset.t === 'jr' ? 'flex' : 'none';
      if (tb.dataset.t === 'jr') drawList();
    });
    m.querySelector('#sjs-q').oninput = (e) => { st.q = e.target.value; drawList(); };
    m.querySelector('#sjs-so').onchange = (e) => { st.sort = e.target.value; drawList(); };
    m.querySelector('#sjs-ex').onclick = () => {
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(readJson(JOURNAL_KEY, {}), null, 2)], { type: 'application/json' }));
      a.download = 'stremio-journal.json'; a.href = u; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
    };
    const imf = m.querySelector('#sjs-imf');
    m.querySelector('#sjs-im').onclick = () => imf.click();
    imf.onchange = (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const imp = JSON.parse(r.result), cur = readJson(JOURNAL_KEY, {});
          Object.assign(cur, imp); writeJson(JOURNAL_KEY, cur); drawList(); updateButtons(); toast('تم الاستيراد');
        } catch { toast('ملف JSON غير صالح'); }
      };
      r.readAsText(f); imf.value = '';
    };

    if (!target) { drawList(); return; }
    const cv = m.querySelector('#sjs-cv');
    let dt = null;
    const redraw = () => { clearTimeout(dt); dt = setTimeout(() => renderStory(cv, st), 40); };
    const saveProf = () => writeJson(PROFILE_KEY, { ...readJson(PROFILE_KEY, {}), displayName: st.displayName, theme: st.theme, accent: st.accent, showNote: st.showNote });

    m.querySelector('#sjs-sl').oninput = (e) => { st.rating = Number(e.target.value); m.querySelector('#sjs-rv').textContent = `${fmtRate(st.rating)} / 10`; redraw(); };
    m.querySelector('#sjs-nt').oninput = (e) => { st.note = e.target.value; redraw(); };
    m.querySelector('#sjs-sn').onchange = (e) => { st.showNote = e.target.checked; saveProf(); redraw(); };
    m.querySelector('#sjs-nm').oninput = (e) => { st.displayName = e.target.value; saveProf(); redraw(); };
    m.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => { st.status = b.dataset.s; m.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === b)); redraw(); });
    m.querySelectorAll('[data-th]').forEach((b) => b.onclick = () => { st.theme = b.dataset.th; m.querySelectorAll('[data-th]').forEach((x) => x.classList.toggle('on', x === b)); saveProf(); redraw(); });
    m.querySelectorAll('[data-ac]').forEach((b) => b.onclick = () => { st.accent = b.dataset.ac; m.querySelectorAll('[data-ac]').forEach((x) => x.classList.toggle('on', x === b)); saveProf(); redraw(); });

    const pf = m.querySelector('#sjs-pf');
    m.querySelector('#sjs-pb').onclick = () => pf.click();
    pf.onchange = (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const c = document.createElement('canvas'); let w = im.width, h = im.height, mx = 320;
          if (w > h && w > mx) { h = Math.round(h * mx / w); w = mx; } else if (h > mx) { w = Math.round(w * mx / h); h = mx; }
          c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
          const d = c.toDataURL('image/webp', 0.9);
          writeJson(PROFILE_KEY, { ...readJson(PROFILE_KEY, {}), storyPic: d });
          st.picUrl = d; redraw(); toast('تم تحديث الصورة');
        };
        im.src = r.result;
      };
      r.readAsDataURL(f); pf.value = '';
    };

    m.querySelector('#sjs-sv').onclick = () => {
      const j = readJson(JOURNAL_KEY, {});
      st.updatedAt = Date.now();
      j[target.key] = { ...st.meta, rating: st.rating, status: st.status, note: st.note, updatedAt: st.updatedAt };
      if (writeJson(JOURNAL_KEY, j)) { saveProf(); updateButtons(); m.querySelector('[data-t="jr"]').textContent = `📓 مفكرتي (${Object.keys(j).length})`; toast('تم الحفظ ✅'); }
    };
    const dl = m.querySelector('#sjs-dl');
    if (dl) dl.onclick = () => { const j = readJson(JOURNAL_KEY, {}); delete j[target.key]; writeJson(JOURNAL_KEY, j); updateButtons(); closeModal(); toast('تم الحذف'); };

    m.querySelector('#sjs-cp').onclick = async () => {
      await renderStory(cv, st);
      cv.toBlob(async (blob) => {
        try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('تم نسخ الستوري (Ctrl+V)'); }
        catch { toast('استخدم زر PNG للتحميل'); }
      }, 'image/png');
    };
    m.querySelector('#sjs-dn').onclick = async () => {
      await renderStory(cv, st);
      cv.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement('a'), u = URL.createObjectURL(blob);
        a.download = `${String(st.meta.title || 'story').replace(/[^\w\u0600-\u06FF-]+/g, '-')}-story.png`;
        a.href = u; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
      }, 'image/png');
    };

    renderStory(cv, st);
    fetchMeta(target.type, target.id).then((fr) => {
      if (!document.body.contains(m)) return;
      st.meta = fr; const mt = m.querySelector('#sjs-mt'); if (mt) mt.textContent = fr.title;
      renderStory(cv, st);
    });
  }

  /* 8. Button Placement */
  function findActionBar() {
    const skip = (el) => !el || Boolean(el.closest('[class*="streams-list"],[class*="vertical-nav-bar"],[class*="horizontal-nav-bar"],[class*="search-bar"],[class*="settings-container"],#sjs-modal'));
    const good = (el) => {
      if (!el || skip(el) || el.tagName === 'BUTTON' || el.tagName === 'A') return false;
      const cs = getComputedStyle(el);
      if ((cs.display !== 'flex' && cs.display !== 'inline-flex') || (cs.flexDirection || '').startsWith('column')) return false;
      const r = el.getBoundingClientRect();
      return r.width >= 110 && r.height >= 24 && r.height <= 140 && Array.from(el.children).filter((c) => c.tagName !== 'svg' && c.getBoundingClientRect().width > 20).length >= 2;
    };
    for (const el of document.querySelectorAll('[class*="action-buttons" i]')) if (good(el)) return el;
    for (const el of document.querySelectorAll('a,button,div,span')) {
      if (skip(el) || el.children.length > 3 || (el.textContent || '').trim().toLowerCase() !== 'trailer') continue;
      for (let p = el.parentElement, d = 0; d < 5 && p && p !== document.body; d++, p = p.parentElement) if (good(p)) return p;
    }
    const rx = /(share|add to library|mark as watched|trailer|like)/i;
    for (const el of document.querySelectorAll('[title],[aria-label]')) {
      if (skip(el) || !rx.test(`${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`)) continue;
      for (let p = el.parentElement, d = 0; d < 5 && p && p !== document.body; d++, p = p.parentElement) if (good(p)) return p;
    }
    return null;
  }

  let diceHome, starHome, fbBtn;
  function updateButtons() {
    if (!diceHome || !starHome || !fbBtn) return;
    const hash = window.location.hash || '';
    if (hash.includes('#/player')) { diceHome.style.display = 'none'; starHome.style.display = 'none'; fbBtn.style.display = 'none'; return; }
    const target = parseDetail();
    const entry = target ? readJson(JOURNAL_KEY, {})[target.key] : null;
    const rate = entry && entry.rating ? fmtRate(entry.rating) : '';

    if (!target) {
      fbBtn.style.display = 'none';
      const sb = document.querySelector('[class*="search-bar"]');
      const r = sb ? sb.getBoundingClientRect() : null;
      const top = r && r.width > 0 ? Math.round(r.top + (r.height - 38) / 2) : 50;
      const left = r && r.width > 0 ? Math.round(r.right + 12) : null;
      diceHome.style.display = 'inline-flex'; starHome.style.display = 'inline-flex';
      diceHome.style.top = `${top}px`; starHome.style.top = `${top}px`;
      if (left !== null) {
        diceHome.style.left = `${left}px`; diceHome.style.right = 'auto';
        starHome.style.left = `${left + 46}px`; starHome.style.right = 'auto';
      } else {
        diceHome.style.left = 'auto'; diceHome.style.right = '186px';
        starHome.style.left = 'auto'; starHome.style.right = '140px';
      }
      return;
    }

    diceHome.style.display = 'none'; starHome.style.display = 'none';
    const bar = findActionBar();
    if (bar) {
      fbBtn.style.display = 'none';
      bar.style.setProperty('overflow', 'visible', 'important');
      if (!document.getElementById('oled-dice-act')) {
        const b = document.createElement('button');
        b.id = 'oled-dice-act'; b.className = 'oled-act-btn'; b.setAttribute(UI_ATTR, '1'); b.title = 'فلم عشوائي'; b.innerHTML = DICE_SVG(20);
        b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); pickRandom(); };
        bar.appendChild(b);
      }
      if (!document.getElementById('oled-star-act')) {
        const b = document.createElement('button');
        b.id = 'oled-star-act'; b.className = 'oled-act-btn'; b.setAttribute(UI_ATTR, '1'); b.title = 'تقييم وستوري'; b.innerHTML = STAR_SVG(20);
        b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openModal(); };
        bar.appendChild(b);
      }
      const sb = document.getElementById('oled-star-act');
      if (sb) {
        const old = sb.querySelector('.oled-rate-pill'); if (old) old.remove();
        sb.classList.toggle('rated', Boolean(rate));
        if (rate) { const sp = document.createElement('span'); sp.className = 'oled-rate-pill'; sp.textContent = rate; sb.appendChild(sp); }
      }
    } else {
      fbBtn.style.display = 'inline-flex';
      fbBtn.innerHTML = `${STAR_SVG(18)}<span>${rate ? `${rate}/10 • ستوري` : 'تقييم وستوري'}</span>`;
    }
  }

  onReady(() => {
    injectStyles();
    pfpBgStyle = document.createElement('style'); document.head.appendChild(pfpBgStyle);
    pfpInput = document.createElement('input'); pfpInput.type = 'file'; pfpInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
    pfpInput.style.display = 'none'; pfpInput.setAttribute(UI_ATTR, '1'); document.body.appendChild(pfpInput);
    pfpInput.onchange = (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const res = r.result;
        if (f.type !== 'image/gif' && res.length > 450000) {
          const im = new Image();
          im.onload = () => {
            const c = document.createElement('canvas'); let w = im.width, h = im.height, mx = 512;
            if (w > h && w > mx) { h = Math.round(h * mx / w); w = mx; } else if (h > mx) { w = Math.round(w * mx / h); h = mx; }
            c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
            savePfp(c.toDataURL('image/webp', 0.9));
          };
          im.src = res;
        } else savePfp(res);
      };
      r.readAsDataURL(f); pfpInput.value = '';
    };

    pfpBadge = document.createElement('button'); pfpBadge.id = 'oled-pfp-badge'; pfpBadge.setAttribute(UI_ATTR, '1');
    pfpBadge.innerHTML = PLUS_SVG(12); pfpBadge.title = 'تغيير صورة الأفاتار';
    pfpBadge.onclick = (e) => { e.preventDefault(); e.stopPropagation(); pfpInput.click(); };
    document.body.appendChild(pfpBadge);

    document.addEventListener('mouseover', (e) => {
      if (e.target === pfpBadge || pfpBadge.contains(e.target)) return;
      const el = e.target.closest('[class*="avatar" i]');
      if (el && !skipPfpEl(el) && !el.closest(`[${GRID_ATTR}]`) && isSq(el, 22, 180)) {
        activePfp = el; const r = el.getBoundingClientRect();
        pfpBadge.style.left = `${Math.round(r.right - 14)}px`; pfpBadge.style.top = `${Math.round(r.bottom - 14)}px`; pfpBadge.style.display = 'inline-flex';
      }
    });
    document.addEventListener('mousemove', (e) => {
      if (!activePfp) return;
      const r = activePfp.getBoundingClientRect();
      if (!document.body.contains(activePfp) || e.clientX < r.left - 16 || e.clientX > r.right + 16 || e.clientY < r.top - 16 || e.clientY > r.bottom + 16) {
        activePfp = null; pfpBadge.style.display = 'none';
      }
    });
    document.addEventListener('contextmenu', (e) => {
      const el = e.target.closest('[class*="avatar" i]');
      if (el && !skipPfpEl(el) && !el.closest(`[${GRID_ATTR}]`)) { e.preventDefault(); pfpInput.click(); }
    }, true);

    document.addEventListener('pointermove', (e) => {
      const card = findStreamCard(e.target);
      if (!card) { if (activeCard) { activeCard.removeAttribute('data-spot-on'); activeCard = null; } return; }
      if (activeCard && activeCard !== card) activeCard.removeAttribute('data-spot-on');
      activeCard = card;
      if (card.getAttribute('data-oled-spot') !== '1') {
        card.setAttribute('data-oled-spot', '1');
        if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
      }
      const r = card.getBoundingClientRect();
      card.style.setProperty('--sx', `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty('--sy', `${(e.clientY - r.top).toFixed(1)}px`);
      card.setAttribute('data-spot-on', '1');
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (activeCard) { activeCard.removeAttribute('data-spot-on'); activeCard = null; } });

    diceHome = document.createElement('button'); diceHome.className = 'oled-home-btn'; diceHome.setAttribute(UI_ATTR, '1');
    diceHome.title = 'فلم عشوائي'; diceHome.innerHTML = DICE_SVG(18); diceHome.onclick = pickRandom;
    starHome = document.createElement('button'); starHome.className = 'oled-home-btn'; starHome.setAttribute(UI_ATTR, '1');
    starHome.title = 'مفكرتي'; starHome.innerHTML = STAR_SVG(18); starHome.onclick = openModal;
    fbBtn = document.createElement('button'); fbBtn.id = 'sjs-fb-btn'; fbBtn.setAttribute(UI_ATTR, '1'); fbBtn.onclick = openModal;
    document.body.append(diceHome, starHome, fbBtn);

    let timer = null;
    const run = () => { refreshPfp(); scanPosters(); updateButtons(); updateSpotColor(); };
    const sched = () => { clearTimeout(timer); timer = setTimeout(run, 160); };
    new MutationObserver((muts) => {
      const ext = muts.some((m) => m.target && m.target.nodeType === 1 && !m.target.closest(`[${UI_ATTR}],#sjs-modal,#oled-toast`));
      if (ext) sched();
    }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', () => { setTimeout(run, 180); setTimeout(run, 700); });
    window.addEventListener('resize', sched);
    loadMovies(); run(); setTimeout(run, 900);
  });
})();
