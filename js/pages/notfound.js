import { promptLine } from '../lib/dom.js';
import { routeAttrs } from '../lib/paths.js';

export function renderNotFound() {
  const html =
    promptLine(`cd ${location.pathname}`) +
    `<p class="err">bash: no such file or directory</p><a ${routeAttrs('home')}>cd ~</a>`;

  return { html, path: '404', title: 'not found' };
}
