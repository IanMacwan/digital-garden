import { posts } from '../../content/posts/index.js';
import { esc, promptLine } from '../lib/dom.js';
import { highlight } from '../lib/highlight.js';
import { bindFigures, figure } from '../lib/images.js';
import { routeAttrs } from '../lib/paths.js';
import { postMeta } from '../lib/ui.js';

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

export function renderPost(slug) {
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
