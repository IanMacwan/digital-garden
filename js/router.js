// Picks the page for the current URL, renders it, and wires up navigation.
import { site } from '../content/config.js';
import { posts } from '../content/posts/index.js';
import { $ } from './lib/dom.js';
import { currentKey, usesHash } from './lib/paths.js';
import { reveal } from './lib/anim.js';
import { renderHome } from './pages/home.js';
import { renderAbout } from './pages/about.js';
import { renderBlog } from './pages/blog.js';
import { renderPost } from './pages/post.js';
import { renderNotFound } from './pages/notfound.js';

// Each view returns { html, path, title?, mount? }.
const VIEWS = { home: renderHome, about: renderAbout, blog: renderBlog };

function renderView(key) {
  if (key === '404') return renderNotFound();
  if (key.startsWith('post-')) return renderPost(key.slice('post-'.length));
  return VIEWS[key]();
}

export function route({ animate = true, focus = false } = {}) {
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

export function initRouter() {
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
