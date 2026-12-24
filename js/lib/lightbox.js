// Click-to-enlarge viewer for gallery photos. A click or Escape closes it.
export function openLightbox(src, caption) {
  const box = document.createElement('div');
  box.id = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Image viewer');

  const image = document.createElement('img');
  image.src = src;
  image.alt = caption;
  const label = document.createElement('p');
  label.textContent = caption;
  box.append(image, label);

  function close() {
    box.remove();
    removeEventListener('keydown', onKey);
  }
  function onKey(event) {
    if (event.key === 'Escape') close();
  }
  box.addEventListener('click', close);
  addEventListener('keydown', onKey);
  document.body.append(box);
}
