// The outside links shown on the home page.
import { site } from '../../content/config.js';
import { esc, safeUrl } from './dom.js';
import { assetUrl } from './paths.js';

// [label, href] pairs; the resume is left out until a file is configured.
export const contactLinks = () =>
  [
    ['github', site.github],
    ['linkedin', site.linkedin],
    ['email', `mailto:${site.email}`],
    ['resume', site.resume],
  ].filter(([, href]) => href);

// An <a> for an outside link; everything except mailto: opens in a new tab.
export function linkHtml(text, url) {
  const target = url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"';
  return `<a href="${esc(safeUrl(assetUrl(url)))}"${target}>${esc(text)}</a>`;
}
