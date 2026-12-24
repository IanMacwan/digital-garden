// Entry point: theme button, uptime counter, router, and the first-visit boot screen.
import { $ } from './lib/dom.js';
import { boot, bootSeen, reduceMotion, reveal } from './lib/anim.js';
import { currentKey } from './lib/paths.js';
import { initRouter, route } from './router.js';

function initTheme() {
  $('theme').addEventListener('click', () => {
    const root = document.documentElement;
    const current = root.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.dataset.theme = current === 'dark' ? 'light' : 'dark';
  });
}

function initUptime() {
  const start = Date.now();
  setInterval(() => {
    const seconds = Math.floor((Date.now() - start) / 1000);
    $('up').textContent = seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  }, 1000);
}

initTheme();
initUptime();
initRouter();

const showBoot = !reduceMotion && currentKey() === 'home' && !bootSeen();
if (showBoot) {
  route({ animate: false });
  bootSeen(true);
  boot(() => reveal($('main')));
} else {
  route({ animate: !reduceMotion });
}
