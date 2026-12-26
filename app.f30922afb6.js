(() => {
'use strict';
const modules = {};
modules["content/config.js"] = (() => {
// Site-wide settings: name, links and the home-page logo.
const site = {
  name: 'ian macwan',
  user: 'ian@garden', // shown in every shell prompt

  email: 'ian.macwan@torontomu.ca',
  github: 'https://github.com/IanMacwan',
  linkedin: 'https://www.linkedin.com/in/ian-macwan11/',
  resume: '', // after adding the file, set to 'assets/resume.pdf'

  intro: 'welcome to my digital garden. i\'m a cs student at toronto metropolitan university, into firmware and embedded systems.',

  logo: String.raw`
▀▀
██   ▀▀█▄ ████▄
██  ▄█▀██ ██ ██
██▄ ▀█▄██ ██ ██

███▄███▄  ▀▀█▄ ▄████
██ ██ ██ ▄█▀██ ██
██ ██ ██ ▀█▄██ ▀████

██   ██  ▀▀█▄ ████▄
██ █ ██ ▄█▀██ ██ ██
 ██▀██  ▀█▄██ ██ ██
`,
};

return { site };
})();
modules["js/lib/dom.js"] = (() => {
// Small DOM and string helpers shared by every module.
const { site } = modules["content/config.js"];

const $ = (id) => document.getElementById(id);

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (text) => String(text).replace(/[&<>"']/g, (char) => ENTITIES[char]);

// Content files are trusted; this only guards against a pasted javascript: or data: link.
const safeUrl = (url) => (/^\s*(?:javascript|data|vbscript):/i.test(url) ? '#' : url);

// A shell prompt line, e.g. "ian@garden:~$ cat about.md".
const promptLine = (command) =>
  `<div class="ps">${esc(site.user)}<span class="dim">:</span><i>~</i>$ <span class="cmd">${esc(command)}</span></div>`;

return { $, esc, safeUrl, promptLine };
})();
modules["content/posts/uart-shell.js"] = (() => {
const uartShell = {
  slug: 'uart-shell',
  title: 'a uart shell on freertos',
  date: '2026-11-24',
  stage: 'bud',
  tags: ['embedded', 'freertos', 'stm32'],
  summary: 'isr to queue to task, and the race i found in my first design.',
  body: [
    'type <code>led on</code> or <code>status</code> in a serial terminal and the firmware runs it. one task owns each job.',
    { lang: 'sh', code: 'isr -> byte queue -> rx task -> command queue -> command task -> led task' },
    '<h2>the bug</h2>',
    'my first isr wrote bytes straight into a shared line buffer. two bytes before the task ran, and one got overwritten. now the isr only enqueues, and the rx task is the only code that touches the buffer.',
    {
      lang: 'c',
      code: `BaseType_t woken = pdFALSE;
xQueueSendFromISR(byte_queue, &byte, &woken);
portYIELD_FROM_ISR(woken);`,
    },
    '<h2>next</h2>',
    'dma with idle-line detection, and a command table instead of if/else.',
  ],
};

return { uartShell };
})();
modules["content/posts/bananatcp.js"] = (() => {
const bananatcp = {
  slug: 'bananatcp',
  title: 'bananatcp: tcp/ip in userspace',
  date: '2026-11-23',
  stage: 'bud',
  tags: ['networking', 'c', 'linux'],
  summary: 'a tun device, raw ip packets, and a tcp handshake with a nc client.',
  body: [
    'a tun device sends raw ip packets, as a result it uses no ethernet and arp. i parse ipv4, check checksums, answer pings, and run a tcp state machine.',
    '<h2>one buffer, one cursor</h2>',
    'each layer pulls its header off the same buffer. if the packet is too short it gets null back.',
    {
      lang: 'c',
      code: `void *packet_pull(packet_t *p, size_t n) {
  if (p->offset + n > p->len) return NULL;
  void *hdr = p->buf + p->offset;
  p->offset += n;
  return hdr;
}`,
    },
    '<h2>what it skips</h2>',
    'no retransmits, no windows, one connection, a fixed isn. simple tcp, but i know which parts of the spec i left out.',
  ],
};

return { bananatcp };
})();
modules["content/posts/cortex-m3.js"] = (() => {
const cortexM3 = {
  slug: 'bare-metal-cortex-m3',
  title: 'bare-metal cortex-m3',
  date: '2026-11-22',
  stage: 'tree',
  tags: ['embedded', 'arm', 'qemu'],
  summary: 'linker script, vector table and startup code, with no hal and no rtos.',
  body: [
    'i wanted to see what happens between power-on and <code>main()</code>. so i wrote it all: linker script, vector table, startup code, a uart driver and a timer interrupt.',
    '<h2>boot</h2>',
    'the core reads the stack pointer and reset handler from address zero. the reset handler copies <code>.data</code> from flash to ram, zeroes <code>.bss</code>, then calls main.',
    {
      lang: 'c',
      code: `void Reset_Handler(void) {
  copy_data();  // flash -> ram
  zero_bss();
  main();
}`,
    },
    '<h2>debug</h2>',
    'qemu starts halted and gdb attaches. <code>x/16wx 0</code> dumps the vector table.',
    { lang: 'sh', code: 'qemu-system-arm -M lm3s6965evb -kernel fw.elf -S -gdb tcp::1234' },
  ],
};

return { cortexM3 };
})();
modules["content/posts/index.js"] = (() => {
// Register posts here. To add one: copy a post file, edit it, import it below.
// Fields: slug (lowercase-with-dashes), title, date (YYYY-MM-DD), stage (seed | bud | tree),
// tags, summary, body. See js/pages/post.js for the body block formats.
const { uartShell } = modules["content/posts/uart-shell.js"];
const { bananatcp } = modules["content/posts/bananatcp.js"];
const { cortexM3 } = modules["content/posts/cortex-m3.js"];

const posts = [uartShell, bananatcp, cortexM3];

return { posts };
})();
modules["js/lib/scramble.js"] = (() => {
// Text that decodes left to right out of flickering glyphs. The glyph set and the look come from the
// "scramble" piece at ascii.rest (mit, see NOTICE.md); this version decodes once and stays.
const GLYPHS = '!<>-_\\/[]{}=+*^?#%&$@0123456789abcdefxyz';
const TICK_MS = 50; // 20 frames a second
const LEAD_MS = 300; // pure noise before the first character settles
const STEP_MS = 18; // between neighbouring characters settling
const JITTER_MS = 140; // so the front of the decode is ragged

const isGap = (char) => char === ' ';

// What the text looks like `elapsed` ms in: characters already settled show as themselves, the rest as
// noise. Spaces never change, so lines wrap exactly as they will in the end.
function scrambled(text, settleAt, elapsed, pick = Math.random) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    out += isGap(text[i]) || elapsed >= settleAt[i] ? text[i] : GLYPHS[Math.floor(pick() * GLYPHS.length)];
  }
  return out;
}

function settleTimes(length, pick = Math.random) {
  return Array.from({ length }, (_, i) => LEAD_MS + i * STEP_MS + pick() * JITTER_MS);
}

// Decodes element's text in place. isCancelled lets a newer page render stop it.
function scramble(element, isCancelled = () => false) {
  const text = element.textContent;
  const settleAt = settleTimes(text.length);
  const end = Math.max(...settleAt);
  const start = performance.now();

  (function frame() {
    if (isCancelled() || !element.isConnected) return;
    const elapsed = performance.now() - start;
    element.textContent = elapsed >= end ? text : scrambled(text, settleAt, elapsed);
    if (elapsed < end) setTimeout(frame, TICK_MS);
  })();
}

return { scrambled, settleTimes, scramble };
})();
modules["js/lib/anim.js"] = (() => {
// Terminal-style motion: typed prompts, line-by-line reveal, and the first-visit boot screen.
const { site } = modules["content/config.js"];
const { posts } = modules["content/posts/index.js"];
const { scramble } = modules["js/lib/scramble.js"];

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const TYPE_DELAY_MS = 28;
let revealToken = 0; // a newer reveal cancels any still running

function typeInto(element, text, isCancelled) {
  element.textContent = '';
  element.classList.add('typing');
  let shown = 0;
  (function step() {
    if (isCancelled()) {
      element.classList.remove('typing');
      return;
    }
    element.textContent = text.slice(0, ++shown);
    if (shown < text.length) setTimeout(step, TYPE_DELAY_MS);
    else element.classList.remove('typing');
  })();
}

// Hide the children of root, then show them one by one; prompts type out their command.
function reveal(root) {
  if (reduceMotion) return;
  const token = ++revealToken;
  const isCancelled = () => token !== revealToken;
  let delay = 0;

  for (const child of root.children) {
    child.style.visibility = 'hidden';
    const command = child.querySelector('.cmd');
    const text = command ? command.textContent : '';
    setTimeout(() => {
      if (isCancelled()) return;
      child.style.visibility = '';
      child.classList.add('flick');
      if (command) typeInto(command, text, isCancelled);
      for (const element of child.querySelectorAll('[data-scramble]')) scramble(element, isCancelled);
    }, delay);
    delay += command ? text.length * TYPE_DELAY_MS + 160 : 80;
  }
}

// The boot screen shows once per browser session.
function bootSeen(markSeen) {
  try {
    if (markSeen) sessionStorage.setItem('booted', '1');
    else return sessionStorage.getItem('booted') === '1';
  } catch {
    return Boolean(markSeen); // storage blocked: skip the boot screen rather than repeat it
  }
}

function boot(onDone) {
  const screen = document.createElement('div');
  screen.id = 'boot';
  screen.setAttribute('aria-hidden', 'true');
  document.body.append(screen);

  const lines = ['mounting ~/garden', 'loading gruvbox palette', `growing notes (${posts.length} posts)`, 'starting shell'];
  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    removeEventListener('keydown', finish);
    screen.classList.add('out');
    setTimeout(() => screen.remove(), 450);
    onDone();
  }
  screen.addEventListener('click', finish);
  addEventListener('keydown', finish);

  let next = 0;
  (function printNext() {
    if (finished) return;
    if (next < lines.length) {
      screen.insertAdjacentHTML('beforeend', `<div><span class="ok">[ ok ]</span> ${lines[next++]}</div>`);
      setTimeout(printNext, 230);
    } else {
      screen.insertAdjacentHTML('beforeend', `<div class="ps">${site.user}:~$ <span class="cursor"></span></div>`);
      setTimeout(finish, 500);
    }
  })();
}

return { reduceMotion, reveal, bootSeen, boot };
})();
modules["js/lib/paths.js"] = (() => {
// Routing helpers. A route key is one of: home, about, blog, post-<slug>, 404.
// On a host the site uses clean URLs (/about/); in file:// or the single-file preview it uses #hashes.
const { posts } = modules["content/posts/index.js"];
const { esc } = modules["js/lib/dom.js"];

// build.py injects these meta tags: the base path of a project site, and hash mode for the preview.
const meta = (name) => document.querySelector(`meta[name="${name}"]`)?.content ?? '';
const BASE = meta('base-path');
const HASH_MODE = location.protocol === 'file:' || meta('url-mode') === 'hash';

const usesHash = HASH_MODE;
const PAGES = ['home', 'about', ...(posts.length ? ['blog'] : [])];

function pathFor(key) {
  if (key === 'home') return '';
  if (key === 'blog') return 'blogs';
  if (key.startsWith('post-')) return `blogs/${key.slice(5)}`;
  return key;
}

function keyFromPath(path) {
  if (path.startsWith('blogs/')) {
    try {
      return `post-${decodeURIComponent(path.slice('blogs/'.length))}`;
    } catch {
      return '404'; // malformed %-escape in the URL
    }
  }
  return PAGES.find((key) => pathFor(key) === path) ?? '404';
}

function currentKey() {
  if (HASH_MODE) {
    const key = location.hash.slice(1) || 'home';
    return PAGES.includes(key) || key.startsWith('post-') ? key : '404';
  }
  const path = location.pathname.slice(BASE.length).replace(/\/?(?:index\.html)?$/, '').replace(/^\//, '');
  return keyFromPath(path);
}

function urlFor(key) {
  if (HASH_MODE) return `#${key}`;
  const path = pathFor(key);
  return `${BASE}/${path}${path && '/'}`;
}

// href plus the marker the router uses to intercept clicks.
const routeAttrs = (key) => `href="${esc(urlFor(key))}" data-route="${esc(key)}"`;

// Resolve 'assets/x.png' against the site root so it works from any page depth.
function assetUrl(path) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(path) || HASH_MODE) return path;
  return `${BASE}/${path}`;
}

return { usesHash, PAGES, currentKey, urlFor, routeAttrs, assetUrl };
})();
modules["js/lib/links.js"] = (() => {
// The outside links shown on the home page.
const { site } = modules["content/config.js"];
const { esc, safeUrl } = modules["js/lib/dom.js"];
const { assetUrl } = modules["js/lib/paths.js"];

// [label, href] pairs; the resume is left out until a file is configured.
const contactLinks = () =>
  [
    ['github', site.github],
    ['linkedin', site.linkedin],
    ['email', `mailto:${site.email}`],
    ['resume', site.resume],
  ].filter(([, href]) => href);

// An <a> for an outside link; everything except mailto: opens in a new tab.
function linkHtml(text, url) {
  const target = url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"';
  return `<a href="${esc(safeUrl(assetUrl(url)))}"${target}>${esc(text)}</a>`;
}

return { contactLinks, linkHtml };
})();
modules["js/lib/ui.js"] = (() => {
// HTML fragments shared by several pages.
const { esc } = modules["js/lib/dom.js"];
const { routeAttrs } = modules["js/lib/paths.js"];

const STAGES = {
  seed: ['seedling', 's-seed', '.'],
  bud: ['budding', 's-bud', '*'],
  tree: ['evergreen', 's-tree', '#'],
};

const newestFirst = (a, b) => b.date.localeCompare(a.date);

function stageTag(stage) {
  const [label, className, mark] = STAGES[stage];
  return `<span class="stage ${className}">[${mark}] ${label}</span>`;
}

const stageNames = Object.keys(STAGES);

const tagList = (tags) => tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join(' ');

const postMeta = (post) => `${post.date} &nbsp; ${stageTag(post.stage)} &nbsp; ${tagList(post.tags)}`;

// slim drops the tags and summary, for tight spaces such as the home page.
function postRow(post, { slim = false } = {}) {
  const meta = slim ? `${post.date} &nbsp; ${stageTag(post.stage)}` : postMeta(post);
  const summary = slim ? '' : `<div>${esc(post.summary)}</div>`;
  return (
    `<a class="post${slim ? ' slim' : ''}" ${routeAttrs(`post-${post.slug}`)}><div class="pt">${esc(post.title)}</div>` +
    `<div class="meta">${meta}</div>${summary}</a>`
  );
}

return { newestFirst, stageTag, stageNames, postMeta, postRow };
})();
modules["js/pages/home.js"] = (() => {
const { site } = modules["content/config.js"];
const { posts } = modules["content/posts/index.js"];
const { esc, promptLine } = modules["js/lib/dom.js"];
const { contactLinks, linkHtml } = modules["js/lib/links.js"];
const { routeAttrs } = modules["js/lib/paths.js"];
const { newestFirst, postRow } = modules["js/lib/ui.js"];

const LATEST_COUNT = 3;

// [route key, label, short description]
const ENTRIES = [
  ['about', 'about.md', 'more about me'],
  ['blog', 'blogs/', 'my writing and notes'],
];

// The site tree is the main way around: every entry links to its page.
function siteTree() {
  const entries = ENTRIES.filter(([key]) => key !== 'blog' || posts.length > 0);
  const width = Math.max(...entries.map(([, label]) => label.length)) + 2;
  const rows = entries.map(([key, label, description], index) => {
    const branch = index === entries.length - 1 ? '└' : '├';
    const gap = ' '.repeat(width - label.length);
    return `${branch}── <a ${routeAttrs(key)}>${label}</a>${gap}<span class="dim">${esc(description)}</span>`;
  });
  return `<div class="tree out"><b>~</b>\n${rows.join('\n')}\n</div>`;
}

function renderHome() {
  const logo = site.logo.replace(/^\n|\n$/g, '');
  const latest = [...posts].sort(newestFirst).slice(0, LATEST_COUNT);
  const links = contactLinks().map(([label, url]) => linkHtml(label, url));

  const html =
    promptLine('whoami') +
    `<h1 class="sr">${esc(site.name)}</h1>` +
    `<div class="hero"><pre class="logo" aria-hidden="true">${esc(logo)} <span class="cursor"></span></pre>` +
    `<div class="intro"><p class="sr">${esc(site.intro)}</p><p data-scramble aria-hidden="true">${esc(site.intro)}</p><div class="ext-links">${links.join('')}</div></div></div>` +
    promptLine('tree ~') +
    siteTree() +
    (posts.length
      ? promptLine('ls -t blogs | head -3') + `<div class="out">${latest.map((post) => postRow(post, { slim: true })).join('')}</div>`
      : '');

  return { html, path: 'home' };
}

return { renderHome };
})();
modules["content/about.js"] = (() => {
// About page content.
const about = {
  bio: ['third-year cs student at toronto metropolitan university. c, c++, linux, rtos, firmware, and embedded systems.'],

  // Optional photos, shown under the bio. Example:
  //   { src: 'assets/images/me.jpg', alt: 'what it shows', caption: 'optional' }
  photos: [],

  projects: [
    { name: 'bananatcp', url: 'https://github.com/IanMacwan/bananatcp', desc: 'userspace tcp/ip stack in c over tun.' },
    { name: 'freertos-uart-command-shell', url: 'https://github.com/IanMacwan/freertos-uart-command-shell', desc: 'uart shell on an stm32 with freertos.' },
    { name: 'embedded-fw', url: 'https://github.com/IanMacwan/embedded-fw', desc: 'bare-metal cortex-m3 firmware, no hal.' },
  ],
  history: [
    ['2026', 'swe intern, performance & hft infra, luca theory'],
    ['2025', 'ai qa intern, main brain ai'],
  ],
};

return { about };
})();
modules["js/lib/lightbox.js"] = (() => {
// Click-to-enlarge viewer for gallery photos. A click or Escape closes it.
function openLightbox(src, caption) {
  const box = document.createElement('div');
  box.id = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Image viewer');

  const image = document.createElement('img');
  image.src = src;
  image.alt = caption;
  const label = document.createElement('p');
  label.textContent = caption;
  box.append(image, label);

  function close() {
    box.remove();
    removeEventListener('keydown', onKey);
  }
  function onKey(event) {
    if (event.key === 'Escape') close();
  }
  box.addEventListener('click', close);
  addEventListener('keydown', onKey);
  document.body.append(box);
}

return { openLightbox };
})();
modules["js/lib/images.js"] = (() => {
// Photos shared by the about gallery and blog posts: markup, click-to-enlarge, broken-file cleanup.
const { esc } = modules["js/lib/dom.js"];
const { assetUrl } = modules["js/lib/paths.js"];
const { openLightbox } = modules["js/lib/lightbox.js"];

// image is { src, alt, caption? }; src is a path under assets/ or a full url.
function figure({ src, alt, caption }, className = '') {
  const text = caption ? `<figcaption>${esc(caption)}</figcaption>` : '';
  return (
    `<figure class="shot ${className}"><img src="${esc(assetUrl(src))}" alt="${esc(alt)}" loading="lazy" decoding="async">${text}</figure>`
  );
}

// Enlarge on click; drop an image whose file fails to load rather than show a broken one.
function bindFigures(root) {
  for (const image of root.querySelectorAll('.shot img')) {
    image.addEventListener('error', () => image.closest('.shot').remove());
    image.addEventListener('click', () => openLightbox(image.src, image.alt));
  }
}

return { figure, bindFigures };
})();
modules["js/pages/about.js"] = (() => {
const { about } = modules["content/about.js"];
const { esc, promptLine, safeUrl } = modules["js/lib/dom.js"];
const { bindFigures, figure } = modules["js/lib/images.js"];
const { routeAttrs } = modules["js/lib/paths.js"];

// rows are [term html, description text]
const definitionList = (rows) =>
  `<dl class="kv">${rows.map(([term, text]) => `<dt>${term}</dt><dd>${esc(text)}</dd>`).join('')}</dl>`;

const projectTerm = ({ name, url }) =>
  url ? `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);

function renderAbout() {
  const photos = about.photos.filter((item) => item.src);
  const html =
    `<a class="back" ${routeAttrs('home')}>&lt; home</a>` +
    promptLine('cat about.md') +
    '<h1 class="sr">about</h1>' +
    about.bio.map((text) => `<p>${esc(text)}</p>`).join('') +
    (photos.length ? `<h2>photos</h2><div class="gallery">${photos.map((item) => figure(item)).join('')}</div>` : '') +
    `<h2>projects</h2>${definitionList(about.projects.map((item) => [projectTerm(item), item.desc]))}` +
    `<h2>experience</h2>${definitionList(about.history.map(([term, text]) => [esc(term), text]))}`;

  return { html, path: 'about.md', title: 'about', mount: bindFigures };
}

return { renderAbout };
})();
modules["js/pages/blog.js"] = (() => {
const { posts } = modules["content/posts/index.js"];
const { $, esc, promptLine } = modules["js/lib/dom.js"];
const { routeAttrs } = modules["js/lib/paths.js"];
const { newestFirst, postRow } = modules["js/lib/ui.js"];

const filter = { tag: null, query: '' }; // kept across visits to the page

const allTags = () => [...new Set(posts.flatMap((post) => post.tags))].sort();

function showPosts() {
  const query = filter.query.toLowerCase();
  const shown = posts
    .filter((post) => !filter.tag || post.tags.includes(filter.tag))
    .filter((post) => `${post.title} ${post.summary} ${post.tags.join(' ')}`.toLowerCase().includes(query))
    .sort(newestFirst);

  $('list').innerHTML = shown.length ? shown.map((post) => postRow(post)).join('') : '<p class="dim">nothing found.</p>';
  $('count').textContent = `${shown.length} of ${posts.length} posts`;
}

function mountBlog() {
  showPosts();

  $('q').addEventListener('input', (event) => {
    filter.query = event.target.value;
    showPosts();
  });

  $('chips').addEventListener('click', (event) => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    filter.tag = filter.tag === chip.dataset.tag ? null : chip.dataset.tag;
    for (const other of document.querySelectorAll('.chip')) {
      other.setAttribute('aria-pressed', other.dataset.tag === filter.tag);
    }
    showPosts();
  });
}

function renderBlog() {
  const chips = allTags()
    .map((tag) => `<button type="button" class="chip" data-tag="${esc(tag)}" aria-pressed="${tag === filter.tag}">#${esc(tag)}</button>`)
    .join('');

  const html =
    `<a class="back" ${routeAttrs('home')}>&lt; home</a>` +
    promptLine('ls blogs/') +
    '<h1>blogs</h1><p class="dim">[.] seedling, [*] budding, [#] evergreen.</p>' +
    `<input class="q" id="q" type="search" placeholder="grep posts…" aria-label="Search posts" value="${esc(filter.query)}">` +
    `<div class="chips" id="chips">${chips}</div><div id="list" class="out"></div>`;

  return { html, path: 'blogs', title: 'blogs', mount: mountBlog };
}

return { renderBlog };
})();
modules["js/lib/highlight.js"] = (() => {
// Small regex-based syntax highlighter. Emits <span class="k-*"> tokens styled in css/code.css.
const { esc } = modules["js/lib/dom.js"];

const PATTERN = {
  string: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\\n])*'/.source,
  number: /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b/.source,
  word: /[A-Za-z_]\w*/.source,
  slashComment: /\/\/.*|\/\*[\s\S]*?\*\//.source,
  hashComment: /#.*/.source,
  shellVariable: /\$\w+|\$\{[^}]*\}/.source,
  shellFlag: /(?:^|\s)--?[A-Za-z][\w-]*/.source,
  preprocessor: /^[ \t]*#[ \t]*\w+/.source,
};
const NEVER = '(?!)';
const words = (list) => new Set(list.split(' ').filter(Boolean));

const C_LIKE = {
  keywords: words('if else for while do switch case break continue return goto sizeof static const volatile extern inline typedef struct union enum default'),
  types: words('void char short int long float double unsigned signed bool size_t ssize_t uint8_t uint16_t uint32_t uint64_t int8_t int16_t int32_t int64_t BaseType_t TaskHandle_t QueueHandle_t'),
  constants: words('NULL true false pdTRUE pdFALSE pdPASS'),
  comment: PATTERN.slashComment,
  preprocessor: PATTERN.preprocessor,
};

const LANGUAGES = {
  c: C_LIKE,
  cpp: C_LIKE,
  js: {
    keywords: words('const let var function return if else for while of in new class import export from async await try catch throw switch case break continue typeof'),
    types: words(''),
    constants: words('true false null undefined this'),
    comment: PATTERN.slashComment,
  },
  py: {
    keywords: words('def class if elif else for while return import from as with try except finally raise in not and or is lambda yield pass break continue async await'),
    types: words('int str float bool list dict set tuple bytes'),
    constants: words('None True False self'),
    comment: PATTERN.hashComment,
  },
  sh: {
    keywords: words('if then else elif fi for while do done case esac function in export'),
    types: words(''),
    constants: words(''),
    comment: PATTERN.hashComment,
    variable: PATTERN.shellVariable,
    flag: PATTERN.shellFlag,
  },
};

const supportedLanguages = Object.keys(LANGUAGES);

// Capture groups, in order: preprocessor, comment, string, number, word, variable, flag.
function highlight(code, language) {
  const lang = LANGUAGES[language];
  if (!lang) return esc(code);

  const pattern = new RegExp(
    [lang.preprocessor || NEVER, lang.comment, PATTERN.string, PATTERN.number, PATTERN.word, lang.variable || NEVER, lang.flag || NEVER]
      .map((part) => `(${part})`)
      .join('|'),
    'gm'
  );

  let html = '';
  let last = 0;
  let match;
  while ((match = pattern.exec(code))) {
    html += esc(code.slice(last, match.index));
    last = pattern.lastIndex;
    html += tokenHtml(match, lang, code[last]);
  }
  return html + esc(code.slice(last));
}

function tokenHtml(match, lang, nextChar) {
  const [text, preprocessor, comment, string, number, word, variable, flag] = match;
  let kind = '';
  let lead = '';
  let token = text;

  if (preprocessor) kind = 'p';
  else if (comment) kind = 'c';
  else if (string) kind = 's';
  else if (number) kind = 'n';
  else if (word) {
    if (lang.keywords.has(text)) kind = 'k';
    else if (lang.types.has(text)) kind = 't';
    else if (lang.constants.has(text)) kind = 'n';
    else if (nextChar === '(') kind = 'f';
  } else if (variable) kind = 'v';
  else if (flag) {
    kind = 'fl';
    lead = text.match(/^\s*/)[0]; // the flag pattern may swallow the space before it
    token = text.slice(lead.length);
  }
  return kind ? `${esc(lead)}<span class="k-${kind}">${esc(token)}</span>` : esc(text);
}

return { supportedLanguages, highlight };
})();
modules["js/pages/post.js"] = (() => {
const { posts } = modules["content/posts/index.js"];
const { esc, promptLine } = modules["js/lib/dom.js"];
const { highlight } = modules["js/lib/highlight.js"];
const { bindFigures, figure } = modules["js/lib/images.js"];
const { routeAttrs } = modules["js/lib/paths.js"];
const { postMeta } = modules["js/lib/ui.js"];

// Body blocks: a string starting with "<" is raw html, any other string is a paragraph
// (inline html such as <code> is allowed), { lang, code } is a highlighted code block,
// and { image: { src, alt, caption? } } is a photo.
function block(item) {
  if (item.image) return figure(item.image, 'shot-inline');
  if (typeof item === 'object') {
    return `<pre data-lang="${esc(item.lang ?? '')}"><code>${highlight(item.code, item.lang)}</code></pre>`;
  }
  return item.startsWith('<') ? item : `<p>${item}</p>`;
}

function renderPost(slug) {
  const post = posts.find((item) => item.slug === slug);
  if (!post) {
    return {
      html: promptLine(`cat ${slug}`) + `<p class="err">no such post.</p><a ${routeAttrs('blog')}>back to blogs</a>`,
      path: '404',
      title: 'not found',
    };
  }

  const html =
    `<a class="back" ${routeAttrs('blog')}>&lt; back to blogs</a>` +
    promptLine(`cat blogs/${post.slug}.md`) +
    `<h1>${esc(post.title)}</h1><div class="meta">${postMeta(post)}</div>` +
    post.body.map(block).join('');

  return { html, path: `blogs/${post.slug}.md`, title: post.title, mount: bindFigures };
}

return { renderPost };
})();
modules["js/pages/notfound.js"] = (() => {
const { promptLine } = modules["js/lib/dom.js"];
const { routeAttrs } = modules["js/lib/paths.js"];

function renderNotFound() {
  const html =
    promptLine(`cd ${location.pathname}`) +
    `<p class="err">bash: no such file or directory</p><a ${routeAttrs('home')}>cd ~</a>`;

  return { html, path: '404', title: 'not found' };
}

return { renderNotFound };
})();
modules["js/router.js"] = (() => {
// Picks the page for the current URL, renders it, and wires up navigation.
const { site } = modules["content/config.js"];
const { posts } = modules["content/posts/index.js"];
const { $ } = modules["js/lib/dom.js"];
const { currentKey, usesHash } = modules["js/lib/paths.js"];
const { reveal } = modules["js/lib/anim.js"];
const { renderHome } = modules["js/pages/home.js"];
const { renderAbout } = modules["js/pages/about.js"];
const { renderBlog } = modules["js/pages/blog.js"];
const { renderPost } = modules["js/pages/post.js"];
const { renderNotFound } = modules["js/pages/notfound.js"];

// Each view returns { html, path, title?, mount? }.
const VIEWS = { home: renderHome, about: renderAbout, blog: renderBlog };

function renderView(key) {
  if (key === '404') return renderNotFound();
  if (key.startsWith('post-')) return renderPost(key.slice('post-'.length));
  return VIEWS[key]();
}

function route({ animate = true, focus = false } = {}) {
  const key = currentKey();
  const view = renderView(key);
  const main = $('main');

  main.innerHTML = view.html;
  $('bar-title').textContent = `${site.user}: ~/${view.path}`;
  $('path').textContent = `~/${view.path}`;
  $('mode').textContent = key === 'blog' ? 'insert' : 'normal';
  $('count').textContent = posts.length && key !== 'blog' ? `${posts.length} posts` : '';
  document.title = view.title ? `${view.title} — ${site.name}` : `${site.name} — digital garden`;

  view.mount?.(main);
  main.scrollTop = 0;
  if (focus) main.focus({ preventScroll: true });
  if (animate) reveal(main);
}

function initRouter() {
  // Clean-URL mode: swap pages without a reload. Hash mode needs no help.
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[data-route]');
    const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (usesHash || !link || event.defaultPrevented || event.button !== 0 || modified) return;
    event.preventDefault();
    history.pushState(null, '', link.getAttribute('href'));
    route({ focus: true });
  });

  addEventListener('popstate', () => route());
  addEventListener('hashchange', () => route({ focus: true }));
}

return { route, initRouter };
})();
modules["js/main.js"] = (() => {
// Entry point: theme button, uptime counter, router, and the first-visit boot screen.
const { $ } = modules["js/lib/dom.js"];
const { boot, bootSeen, reduceMotion, reveal } = modules["js/lib/anim.js"];
const { currentKey } = modules["js/lib/paths.js"];
const { initRouter, route } = modules["js/router.js"];

function initTheme() {
  $('theme').addEventListener('click', () => {
    const root = document.documentElement;
    const current = root.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.dataset.theme = current === 'dark' ? 'light' : 'dark';
  });
}

function initUptime() {
  const start = Date.now();
  setInterval(() => {
    const seconds = Math.floor((Date.now() - start) / 1000);
    $('up').textContent = seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  }, 1000);
}

initTheme();
initUptime();
initRouter();

const showBoot = !reduceMotion && currentKey() === 'home' && !bootSeen();
if (showBoot) {
  route({ animate: false });
  bootSeen(true);
  boot(() => reveal($('main')));
} else {
  route({ animate: !reduceMotion });
}

return {  };
})();
})();