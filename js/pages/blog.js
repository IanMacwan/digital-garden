import { posts } from '../../content/posts/index.js';
import { $, esc, promptLine } from '../lib/dom.js';
import { routeAttrs } from '../lib/paths.js';
import { newestFirst, postRow } from '../lib/ui.js';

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

export function renderBlog() {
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
