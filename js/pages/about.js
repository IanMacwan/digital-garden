import { about } from '../../content/about.js';
import { esc, promptLine, safeUrl } from '../lib/dom.js';
import { bindFigures, figure } from '../lib/images.js';
import { routeAttrs } from '../lib/paths.js';

// rows are [term html, description text]
const definitionList = (rows) =>
  `<dl class="kv">${rows.map(([term, text]) => `<dt>${term}</dt><dd>${esc(text)}</dd>`).join('')}</dl>`;

const projectTerm = ({ name, url }) =>
  url ? `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);

export function renderAbout() {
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
