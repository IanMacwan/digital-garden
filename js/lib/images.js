// Photos shared by the about gallery and blog posts: markup, click-to-enlarge, broken-file cleanup.
import { esc } from './dom.js';
import { assetUrl } from './paths.js';
import { openLightbox } from './lightbox.js';

// image is { src, alt, caption? }; src is a path under assets/ or a full url.
export function figure({ src, alt, caption }, className = '') {
  const text = caption ? `<figcaption>${esc(caption)}</figcaption>` : '';
  return (
    `<figure class="shot ${className}"><img src="${esc(assetUrl(src))}" alt="${esc(alt)}" loading="lazy" decoding="async">${text}</figure>`
  );
}

// Enlarge on click; drop an image whose file fails to load rather than show a broken one.
export function bindFigures(root) {
  for (const image of root.querySelectorAll('.shot img')) {
    image.addEventListener('error', () => image.closest('.shot').remove());
    image.addEventListener('click', () => openLightbox(image.src, image.alt));
  }
}
