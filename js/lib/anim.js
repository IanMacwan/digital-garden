// Terminal-style motion: typed prompts, line-by-line reveal, and the first-visit boot screen.
import { site } from '../../content/config.js';
import { posts } from '../../content/posts/index.js';
import { scramble } from './scramble.js';

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const TYPE_DELAY_MS = 28;
let revealToken = 0; // a newer reveal cancels any still running

function typeInto(element, text, isCancelled) {
  element.textContent = '';
  element.classList.add('typing');
  let shown = 0;
  (function step() {
    if (isCancelled()) {
      element.classList.remove('typing');
      return;
    }
    element.textContent = text.slice(0, ++shown);
    if (shown < text.length) setTimeout(step, TYPE_DELAY_MS);
    else element.classList.remove('typing');
  })();
}

// Hide the children of root, then show them one by one; prompts type out their command.
export function reveal(root) {
  if (reduceMotion) return;
  const token = ++revealToken;
  const isCancelled = () => token !== revealToken;
  let delay = 0;

  for (const child of root.children) {
    child.style.visibility = 'hidden';
    const command = child.querySelector('.cmd');
    const text = command ? command.textContent : '';
    setTimeout(() => {
      if (isCancelled()) return;
      child.style.visibility = '';
      child.classList.add('flick');
      if (command) typeInto(command, text, isCancelled);
      for (const element of child.querySelectorAll('[data-scramble]')) scramble(element, isCancelled);
    }, delay);
    delay += command ? text.length * TYPE_DELAY_MS + 160 : 80;
  }
}

// The boot screen shows once per browser session.
export function bootSeen(markSeen) {
  try {
    if (markSeen) sessionStorage.setItem('booted', '1');
    else return sessionStorage.getItem('booted') === '1';
  } catch {
    return Boolean(markSeen); // storage blocked: skip the boot screen rather than repeat it
  }
}

export function boot(onDone) {
  const screen = document.createElement('div');
  screen.id = 'boot';
  screen.setAttribute('aria-hidden', 'true');
  document.body.append(screen);

  const lines = ['mounting ~/garden', 'loading gruvbox palette', `growing notes (${posts.length} posts)`, 'starting shell'];
  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    removeEventListener('keydown', finish);
    screen.classList.add('out');
    setTimeout(() => screen.remove(), 450);
    onDone();
  }
  screen.addEventListener('click', finish);
  addEventListener('keydown', finish);

  let next = 0;
  (function printNext() {
    if (finished) return;
    if (next < lines.length) {
      screen.insertAdjacentHTML('beforeend', `<div><span class="ok">[ ok ]</span> ${lines[next++]}</div>`);
      setTimeout(printNext, 230);
    } else {
      screen.insertAdjacentHTML('beforeend', `<div class="ps">${site.user}:~$ <span class="cursor"></span></div>`);
      setTimeout(finish, 500);
    }
  })();
}
