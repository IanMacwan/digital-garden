// Routing helpers. A route key is one of: home, about, blog, post-<slug>, 404.
// On a host the site uses clean URLs (/about/); in file:// or the single-file preview it uses #hashes.
import { posts } from '../../content/posts/index.js';
import { esc } from './dom.js';

// build.py injects these meta tags: the base path of a project site, and hash mode for the preview.
const meta = (name) => document.querySelector(`meta[name="${name}"]`)?.content ?? '';
const BASE = meta('base-path');
const HASH_MODE = location.protocol === 'file:' || meta('url-mode') === 'hash';

export const usesHash = HASH_MODE;
export const PAGES = ['home', 'about', ...(posts.length ? ['blog'] : [])];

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

export function currentKey() {
  if (HASH_MODE) {
    const key = location.hash.slice(1) || 'home';
    return PAGES.includes(key) || key.startsWith('post-') ? key : '404';
  }
  const path = location.pathname.slice(BASE.length).replace(/\/?(?:index\.html)?$/, '').replace(/^\//, '');
  return keyFromPath(path);
}

export function urlFor(key) {
  if (HASH_MODE) return `#${key}`;
  const path = pathFor(key);
  return `${BASE}/${path}${path && '/'}`;
}

// href plus the marker the router uses to intercept clicks.
export const routeAttrs = (key) => `href="${esc(urlFor(key))}" data-route="${esc(key)}"`;

// Resolve 'assets/x.png' against the site root so it works from any page depth.
export function assetUrl(path) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(path) || HASH_MODE) return path;
  return `${BASE}/${path}`;
}
