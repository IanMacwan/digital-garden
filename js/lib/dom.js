// Small DOM and string helpers shared by every module.
import { site } from '../../content/config.js';

export const $ = (id) => document.getElementById(id);

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (text) => String(text).replace(/[&<>"']/g, (char) => ENTITIES[char]);

// Content files are trusted; this only guards against a pasted javascript: or data: link.
export const safeUrl = (url) => (/^\s*(?:javascript|data|vbscript):/i.test(url) ? '#' : url);

// A shell prompt line, e.g. "ian@garden:~$ cat about.md".
export const promptLine = (command) =>
  `<div class="ps">${esc(site.user)}<span class="dim">:</span><i>~</i>$ <span class="cmd">${esc(command)}</span></div>`;
