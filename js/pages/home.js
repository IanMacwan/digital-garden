import { site } from '../../content/config.js';
import { posts } from '../../content/posts/index.js';
import { esc, promptLine } from '../lib/dom.js';
import { contactLinks, linkHtml } from '../lib/links.js';
import { routeAttrs } from '../lib/paths.js';
import { newestFirst, postRow } from '../lib/ui.js';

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

export function renderHome() {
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
