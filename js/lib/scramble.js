// Text that decodes left to right out of flickering glyphs. The glyph set and the look come from the
// "scramble" piece at ascii.rest (mit, see NOTICE.md); this version decodes once and stays.
const GLYPHS = '!<>-_\\/[]{}=+*^?#%&$@0123456789abcdefxyz';
const TICK_MS = 50; // 20 frames a second
const LEAD_MS = 300; // pure noise before the first character settles
const STEP_MS = 18; // between neighbouring characters settling
const JITTER_MS = 140; // so the front of the decode is ragged

const isGap = (char) => char === ' ';

// What the text looks like `elapsed` ms in: characters already settled show as themselves, the rest as
// noise. Spaces never change, so lines wrap exactly as they will in the end.
export function scrambled(text, settleAt, elapsed, pick = Math.random) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    out += isGap(text[i]) || elapsed >= settleAt[i] ? text[i] : GLYPHS[Math.floor(pick() * GLYPHS.length)];
  }
  return out;
}

export function settleTimes(length, pick = Math.random) {
  return Array.from({ length }, (_, i) => LEAD_MS + i * STEP_MS + pick() * JITTER_MS);
}

// Decodes element's text in place. isCancelled lets a newer page render stop it.
export function scramble(element, isCancelled = () => false) {
  const text = element.textContent;
  const settleAt = settleTimes(text.length);
  const end = Math.max(...settleAt);
  const start = performance.now();

  (function frame() {
    if (isCancelled() || !element.isConnected) return;
    const elapsed = performance.now() - start;
    element.textContent = elapsed >= end ? text : scrambled(text, settleAt, elapsed);
    if (elapsed < end) setTimeout(frame, TICK_MS);
  })();
}
