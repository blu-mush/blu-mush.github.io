import { BAND, SOCIALS, RELEASES, LIVE, LYRICS_ONLY, EVERYWHERE, LYRICS_CREDIT, ABOUT, MEMBERS, NEXT_SHOW, PAST_SHOWS, ROLL, MERCH, FOG_WRITING, CHATTER } from './data.js';
import { LYRICS } from './lyrics.js';
import { ICONS } from './icons.js';
import { initFog } from './fog.js';

// ---------- 小工具 ----------
const el = (tag, attrs = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else n.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) n.append(c);
  return n;
};

const MAIL_PATH = 'M2 5.5A1.5 1.5 0 0 1 3.5 4h17A1.5 1.5 0 0 1 22 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5v-13Zm2 .9V18h16V6.4l-8 6.2-8-6.2ZM5.6 6l6.4 5 6.4-5H5.6Z';

function icon(name) {
  const path = name === 'mail' ? MAIL_PATH : ICONS[name];
  if (!path) return el('span', { class: 'dot', 'aria-hidden': 'true' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', path);
  svg.append(p);
  return svg;
}

const ext = (url) => (url.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' });

function lyricsBlock(key) {
  const stanzas = LYRICS[key];
  if (!stanzas) return null;
  return el('div', { class: 'lyrics' },
    stanzas.map((s) => el('p', {}, s.flatMap((line, i) => (i ? [el('br'), line] : [line])))));
}

// ---------- 區塊 ----------
function renderSocials() {
  return el('nav', { class: 'socials', 'aria-label': '社群' },
    SOCIALS.map((s) => el('a', { href: s.url, 'aria-label': s.label, title: s.label, ...ext(s.url) }, icon(s.icon))));
}

function platformButton(p) {
  return el('a', { class: 'platform', href: p.url, ...ext(p.url) }, icon(p.icon), el('span', {}, p.label));
}

function renderRelease(r) {
  const body = el('div', { class: 'release-body' },
    el('div', { class: 'platforms' }, r.platforms.map(platformButton)),
    r.more.length ? el('details', { class: 'more' },
      el('summary', {}, '更多平台'),
      el('div', { class: 'platforms small' }, r.more.map(platformButton))) : null,
    LYRICS[r.lyrics] ? el('details', { class: 'lyrics-toggle' },
      el('summary', {}, 'lyrics'),
      lyricsBlock(r.lyrics)) : null,
  );

  return el('details', { class: 'card release', id: r.id },
    el('summary', {},
      el('img', { class: 'cover', src: r.cover, alt: `${r.title} 封面`, width: 72, height: 72, loading: 'lazy' }),
      el('span', { class: 'meta' },
        el('span', { class: 'title' }, r.title),
        el('span', { class: 'sub' }, [r.kind, r.date].filter(Boolean).join(' · '))),
      el('span', { class: 'chev', 'aria-hidden': 'true' }, '+')),
    body);
}

function renderLive() {
  return el('section', { class: 'section', 'aria-labelledby': 'live-h' },
    el('h2', { id: 'live-h' }, 'live'),
    el('div', { class: 'live-grid' },
      LIVE.map((v) => el('a', { class: 'card live', href: v.url, ...ext(v.url) },
        el('img', { src: v.thumb, alt: '', loading: 'lazy', width: 480, height: 360 }),
        el('span', { class: 'title' }, v.title),
        el('span', { class: 'sub' }, v.where)))));
}

function renderLyricsOnly() {
  return el('section', { class: 'section', 'aria-labelledby': 'lyrics-h' },
    el('h2', { id: 'lyrics-h' }, 'lyrics'),
    LYRICS_ONLY.map((s) => el('details', { class: 'card lyric-card' },
      el('summary', {}, el('span', { class: 'title' }, s.title), el('span', { class: 'chev', 'aria-hidden': 'true' }, '+')),
      lyricsBlock(s.lyrics))),
    el('p', { class: 'credit' }, LYRICS_CREDIT));
}

function renderFooter() {
  const row = (title, items) => el('div', { class: 'foot-group' },
    el('h2', {}, title),
    el('div', { class: 'everywhere' }, items.map((p) => el('a', { href: p.url, ...ext(p.url) }, p.icon ? icon(p.icon) : null, el('span', {}, p.label)))));
  return el('footer', { class: 'footer' },
    row('listen', EVERYWHERE),
    el('p', { class: 'copy' }, `© ${new Date().getFullYear()} ${BAND.name}`));
}

// 左右可以滑的區塊：手機用手指滑，電腦加上左右箭頭（也可以按住拖曳）
function scroller(strip, label) {
  const go = (dir) => strip.scrollBy({ left: dir * strip.clientWidth * 0.7, behavior: 'smooth' });
  const prev = el('button', { type: 'button', class: 'nav prev', 'aria-label': `${label}：上一張` }, '←');
  const next = el('button', { type: 'button', class: 'nav next', 'aria-label': `${label}：下一張` }, '→');
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  const update = () => {
    prev.disabled = strip.scrollLeft < 4;
    next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
  };
  strip.addEventListener('scroll', update, { passive: true });
  requestAnimationFrame(update);
  // 滑鼠按住拖曳
  let down = null;
  strip.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') down = { x: e.clientX, left: strip.scrollLeft, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 4) { down.moved = true; strip.classList.add('dragging'); }
    strip.scrollLeft = down.left - dx;
  });
  addEventListener('pointerup', () => { setTimeout(() => strip.classList.remove('dragging'), 0); down = null; });
  strip.addEventListener('click', (e) => { if (strip.classList.contains('dragging')) e.preventDefault(); }, true);
  return el('div', { class: 'scroller' }, strip, el('div', { class: 'navs' }, prev, next));
}

// ---------- 新增區塊 ----------
function section(id, title, ...children) {
  return el('section', { class: `section section-${id}`, 'aria-labelledby': `${id}-h` },
    el('h2', { id: `${id}-h` }, title), ...children);
}

// 直接聽：最新單曲的 Spotify 播放器（捲到附近才載入，避免拖慢首頁）
function renderListen() {
  const holder = el('div', { class: 'card listen' },
    el('p', { class: 'listen-placeholder' }, 'light on — loading…'));
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    holder.replaceChildren(el('iframe', {
      title: 'light on — Spotify',
      src: 'https://open.spotify.com/embed/album/6SXvc4an32nH6Yitlo35Ii?utm_source=generator',
      width: '100%', height: 152, frameborder: 0, loading: 'lazy',
      allow: 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture',
    }));
  }, { rootMargin: '200px' });
  io.observe(holder);
  return section('listen', 'now playing', holder);
}

function renderShows() {
  const next = NEXT_SHOW
    ? el('div', { class: 'card next-show' },
        el('span', { class: 'sub' }, 'next'),
        el('span', { class: 'title' }, `${NEXT_SHOW.date}　${NEXT_SHOW.venue}`),
        NEXT_SHOW.with ? el('span', { class: 'sub' }, `w/ ${NEXT_SHOW.with}`) : null,
        NEXT_SHOW.url ? el('a', { class: 'platform', href: NEXT_SHOW.url, ...ext(NEXT_SHOW.url) }, el('span', {}, '購票 / 資訊')) : null)
    : el('a', { class: 'card next-show empty', href: SOCIALS[0].url, ...ext(SOCIALS[0].url) },
        el('span', { class: 'sub' }, 'next'),
        el('span', { class: 'title' }, '下一場還在霧裡'),
        el('span', { class: 'sub' }, '追蹤 IG 等消息 →'));

  const wall = el('div', { class: 'poster-wall', tabindex: 0, 'aria-label': '過去的演出海報，可左右滑動' },
    PAST_SHOWS.map((s) => el('a', { class: 'poster', href: s.poster, ...ext(s.poster) },
      el('img', { src: s.poster, alt: `${s.date} ${s.title || ''} @ ${s.venue} 海報`, loading: 'lazy' }),
      el('span', { class: 'poster-meta' },
        el('span', { class: 'date' }, s.date),
        el('span', {}, [s.title, `@ ${s.venue}`].filter(Boolean).join(' ')),
        el('span', { class: 'sub' }, `w/ ${s.with}`)))));
  return section('shows', 'shows', next, scroller(wall, '演出海報'));
}

// 毛片：一條底片，照片平常是糊的，滑到中間或摸到才對焦
function renderRoll() {
  const strip = el('div', { class: 'roll', tabindex: 0, 'aria-label': '照片底片，可左右滑動' },
    ROLL.map((src, i) => el('figure', { class: 'frame' },
      el('img', { src, alt: '', loading: 'lazy' }),
      el('figcaption', {}, String(i + 1).padStart(2, '0') + 'A'))));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('focus', e.isIntersecting);
  }, { root: strip, rootMargin: '0px -30% 0px -30%', threshold: 0.5 });
  requestAnimationFrame(() => strip.querySelectorAll('.frame').forEach((f) => io.observe(f)));
  return section('roll', 'film', scroller(strip, '底片'));
}

function renderAbout() {
  const langs = [['zh', '中'], ['en', 'EN'], ['ja', '日']];
  const body = el('div', { class: 'about-text' });
  const show = (lang) => {
    body.replaceChildren(...ABOUT[lang].map((t) => el('p', { lang: { zh: 'zh-Hant', en: 'en', ja: 'ja' }[lang] }, t)));
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  };
  const tabs = el('div', { class: 'lang-tabs', role: 'group', 'aria-label': '語言' },
    langs.map(([k, label]) => {
      const b = el('button', { type: 'button', 'data-lang': k }, label);
      b.addEventListener('click', () => show(k));
      return b;
    }));
  show('zh');
  const members = el('ul', { class: 'members' },
    MEMBERS.map((m) => el('li', {}, el('span', { class: 'title' }, m.name), el('span', { class: 'sub' }, m.role))));
  return section('about', 'about', el('div', { class: 'card about' }, tabs, body, members));
}

// 周邊：兩個可以點的按鈕（去背的實物），點了展開大圖
function renderMerch() {
  const dialog = el('dialog', { class: 'merch-dialog', 'aria-label': '周邊圖片' });
  const close = el('button', { type: 'button', class: 'dialog-close', 'aria-label': '關閉' }, '✕');
  const body = el('div', { class: 'dialog-body' });
  dialog.append(close, body);
  close.addEventListener('click', () => dialog.close());
  // 點圖片以外的地方也會關閉
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target === body) dialog.close(); });
  document.body.append(dialog);

  const open = (item) => {
    body.replaceChildren(
      el('div', { class: `dialog-images ${item.kind}` },
        item.images.map((src, i) => el('img', { src, alt: `${item.name}${item.images.length > 1 ? ` ${i + 1}` : ''}` }))),
      el('p', { class: 'dialog-caption' }, item.name, el('span', { class: 'sub' }, MERCH.note)));
    dialog.showModal();
  };

  const buttons = MERCH.items.map((item) => {
    const art = item.kind === 'stickers'
      // 貼紙：四張疊在一起，微微散開
      ? el('span', { class: 'merch-art stack' }, item.images.map((src) => el('img', { src, alt: '', loading: 'lazy' })))
      : el('span', { class: 'merch-art album' }, el('img', { src: item.images[0], alt: '', loading: 'lazy' }));
    const b = el('button', { type: 'button', class: `merch-item ${item.kind}`, 'aria-haspopup': 'dialog' },
      art,
      el('span', { class: 'merch-name' }, item.name),
      el('span', { class: 'merch-more', 'aria-hidden': 'true' }, '＋ 點開看'));
    b.addEventListener('click', () => open(item));
    return b;
  });

  return section('merch', 'merch',
    el('div', { class: 'merch-grid' }, buttons),
    el('p', { class: 'merch-note' }, MERCH.note));
}

// 毛毛蟲：往下捲，牠就往前爬
function initCaterpillar() {
  const bug = el('img', { class: 'caterpillar', src: 'assets/img/caterpillar.png', alt: '', 'aria-hidden': 'true' });
  document.body.append(bug);
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    bug.style.setProperty('--p', p.toFixed(4));
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

// 突然冒出來的話：群組裡常說的話、歌詞片段，隨機在畫面上冒出來又消失
function initChatter() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = el('div', { class: 'chatter', 'aria-hidden': 'true' });
  document.body.append(layer);
  let last = '';
  const pick = () => {
    let t;
    do { t = CHATTER[Math.floor(Math.random() * CHATTER.length)]; } while (t === last && CHATTER.length > 1);
    return (last = t);
  };
  const r = (a, b) => a + Math.random() * (b - a);

  // 把一句歌詞拆成一個一個字，每個字有自己的出現時間、一點點歪斜和高低差，像手寫
  function write(text) {
    const n = el('span', { class: 'say' });
    let t = 0;
    for (const word of text.split(' ')) {
      const w = el('span', { class: 'word' });   // 以「字詞」為單位換行，不會把單字拆開
      for (const ch of word) {
        const c = el('span', { class: 'ch' }, ch);
        c.style.animationDelay = `${t.toFixed(0)}ms`;
        c.style.setProperty('--dy', `${r(-1.6, 1.6).toFixed(1)}px`);
        c.style.setProperty('--rot', `${r(-4, 4).toFixed(1)}deg`);
        w.append(c);
        // 寫字的速度不固定：大部分 70～120 毫秒一個字，偶爾停頓一下
        t += r(70, 120) + (Math.random() < 0.06 ? r(150, 320) : 0);
      }
      n.append(w, ' ');
      t += r(60, 140);   // 字詞之間，筆抬起來的停頓
    }
    return { n, writeTime: t };
  }

  function pop(x, y) {
    const { n, writeTime } = write(pick());
    const vw = innerWidth, vh = innerHeight;
    if (x == null) {
      // 隨機位置：偏向左右兩側，少擋到中間的連結
      const side = Math.random() < 0.5;
      x = side ? vw * r(0.04, 0.3) : vw * r(0.45, 0.7);
      y = vh * r(0.12, 0.84);
    }
    n.style.setProperty('--tilt', `${r(-5, 5).toFixed(1)}deg`);
    n.style.setProperty('--size', `${Math.round(r(22, 34))}px`);
    n.style.visibility = 'hidden';
    layer.append(n);
    // 量好大小後，確保整句都在畫面內
    const box = n.getBoundingClientRect();
    n.style.left = `${Math.max(12, Math.min(x, vw - box.width - 12))}px`;
    n.style.top = `${Math.max(12, Math.min(y, vh - box.height - 12))}px`;
    n.style.visibility = '';
    // 寫完停一會兒，再像霧氣長回來一樣暈開消失
    const hold = 2600;
    n.style.setProperty('--fade-at', `${(writeTime + hold).toFixed(0)}ms`);
    setTimeout(() => n.remove(), writeTime + hold + 1800);
    while (layer.children.length > 4) layer.firstChild.remove();
  }
  // 自己冒出來：大約一分鐘一句（55～65 秒之間隨機）
  // 第一句在進站幾秒後出現，之後才是每分鐘一句
  function loop() {
    if (!document.hidden) pop();
    setTimeout(loop, r(55000, 65000));
  }
  setTimeout(loop, r(3000, 6000));
}

// ---------- 組裝 ----------
const app = document.getElementById('app');
app.append(
  el('header', { class: 'hero' },
    el('h1', {}, el('img', { class: 'logo', src: 'assets/img/logo.png', alt: BAND.name, width: 1200, height: 174 })),
    el('p', { class: 'tagline' }, BAND.tagline),
    renderSocials()),
  renderListen(),
  el('section', { class: 'section', 'aria-labelledby': 'music-h' },
    el('h2', { id: 'music-h' }, 'music'),
    RELEASES.map(renderRelease)),
  renderShows(),
  renderRoll(),
  renderLive(),
  renderAbout(),
  renderLyricsOnly(),
  renderMerch(),
  renderFooter(),
);
initCaterpillar();
initChatter();

// ---------- 霧 ----------
const hint = document.getElementById('hint');
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const portrait = window.matchMedia('(max-aspect-ratio: 1/1)').matches;
const photoSrc = portrait ? 'assets/img/bg-portrait.jpg' : 'assets/img/bg-landscape.jpg';
document.querySelector('.photo').style.backgroundImage = `url("${photoSrc}")`;

// 等手寫字型載入，霧上的字才寫得出來（載不到就用備用字型）
const fontReady = document.fonts ? document.fonts.load('40px "Reenie Beanie"').catch(() => {}) : Promise.resolve();
Promise.all([load(photoSrc), load('assets/img/frost.jpg'), fontReady]).then(([photo, frost]) => {
  initFog({
    canvas: document.getElementById('fog'),
    glow: document.getElementById('glow'),
    writing: FOG_WRITING,
    photo, frost,
    onFirstWipe: () => hint.classList.add('gone'),
  });
  document.body.classList.add('fog-ready');
}).catch(() => {
  // 圖片載入失敗也不影響連結：就留一片霧色背景
  document.body.classList.add('fog-failed');
});
