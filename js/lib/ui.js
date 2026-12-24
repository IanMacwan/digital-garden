// HTML fragments shared by several pages.
import { esc } from './dom.js';
import { routeAttrs } from './paths.js';

const STAGES = {
  seed: ['seedling', 's-seed', '.'],
  bud: ['budding', 's-bud', '*'],
  tree: ['evergreen', 's-tree', '#'],
};

export const newestFirst = (a, b) => b.date.localeCompare(a.date);

export function stageTag(stage) {
  const [label, className, mark] = STAGES[stage];
  return `<span class="stage ${className}">[${mark}] ${label}</span>`;
}

export const stageNames = Object.keys(STAGES);

const tagList = (tags) => tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join(' ');

export const postMeta = (post) => `${post.date} &nbsp; ${stageTag(post.stage)} &nbsp; ${tagList(post.tags)}`;

// slim drops the tags and summary, for tight spaces such as the home page.
export function postRow(post, { slim = false } = {}) {
  const meta = slim ? `${post.date} &nbsp; ${stageTag(post.stage)}` : postMeta(post);
  const summary = slim ? '' : `<div>${esc(post.summary)}</div>`;
  return (
    `<a class="post${slim ? ' slim' : ''}" ${routeAttrs(`post-${post.slug}`)}><div class="pt">${esc(post.title)}</div>` +
    `<div class="meta">${meta}</div>${summary}</a>`
  );
}
