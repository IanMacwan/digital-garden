// Small regex-based syntax highlighter. Emits <span class="k-*"> tokens styled in css/code.css.
import { esc } from './dom.js';

const PATTERN = {
  string: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\\n])*'/.source,
  number: /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b/.source,
  word: /[A-Za-z_]\w*/.source,
  slashComment: /\/\/.*|\/\*[\s\S]*?\*\//.source,
  hashComment: /#.*/.source,
  shellVariable: /\$\w+|\$\{[^}]*\}/.source,
  shellFlag: /(?:^|\s)--?[A-Za-z][\w-]*/.source,
  preprocessor: /^[ \t]*#[ \t]*\w+/.source,
};
const NEVER = '(?!)';
const words = (list) => new Set(list.split(' ').filter(Boolean));

const C_LIKE = {
  keywords: words('if else for while do switch case break continue return goto sizeof static const volatile extern inline typedef struct union enum default'),
  types: words('void char short int long float double unsigned signed bool size_t ssize_t uint8_t uint16_t uint32_t uint64_t int8_t int16_t int32_t int64_t BaseType_t TaskHandle_t QueueHandle_t'),
  constants: words('NULL true false pdTRUE pdFALSE pdPASS'),
  comment: PATTERN.slashComment,
  preprocessor: PATTERN.preprocessor,
};

const LANGUAGES = {
  c: C_LIKE,
  cpp: C_LIKE,
  js: {
    keywords: words('const let var function return if else for while of in new class import export from async await try catch throw switch case break continue typeof'),
    types: words(''),
    constants: words('true false null undefined this'),
    comment: PATTERN.slashComment,
  },
  py: {
    keywords: words('def class if elif else for while return import from as with try except finally raise in not and or is lambda yield pass break continue async await'),
    types: words('int str float bool list dict set tuple bytes'),
    constants: words('None True False self'),
    comment: PATTERN.hashComment,
  },
  sh: {
    keywords: words('if then else elif fi for while do done case esac function in export'),
    types: words(''),
    constants: words(''),
    comment: PATTERN.hashComment,
    variable: PATTERN.shellVariable,
    flag: PATTERN.shellFlag,
  },
};

export const supportedLanguages = Object.keys(LANGUAGES);

// Capture groups, in order: preprocessor, comment, string, number, word, variable, flag.
export function highlight(code, language) {
  const lang = LANGUAGES[language];
  if (!lang) return esc(code);

  const pattern = new RegExp(
    [lang.preprocessor || NEVER, lang.comment, PATTERN.string, PATTERN.number, PATTERN.word, lang.variable || NEVER, lang.flag || NEVER]
      .map((part) => `(${part})`)
      .join('|'),
    'gm'
  );

  let html = '';
  let last = 0;
  let match;
  while ((match = pattern.exec(code))) {
    html += esc(code.slice(last, match.index));
    last = pattern.lastIndex;
    html += tokenHtml(match, lang, code[last]);
  }
  return html + esc(code.slice(last));
}

function tokenHtml(match, lang, nextChar) {
  const [text, preprocessor, comment, string, number, word, variable, flag] = match;
  let kind = '';
  let lead = '';
  let token = text;

  if (preprocessor) kind = 'p';
  else if (comment) kind = 'c';
  else if (string) kind = 's';
  else if (number) kind = 'n';
  else if (word) {
    if (lang.keywords.has(text)) kind = 'k';
    else if (lang.types.has(text)) kind = 't';
    else if (lang.constants.has(text)) kind = 'n';
    else if (nextChar === '(') kind = 'f';
  } else if (variable) kind = 'v';
  else if (flag) {
    kind = 'fl';
    lead = text.match(/^\s*/)[0]; // the flag pattern may swallow the space before it
    token = text.slice(lead.length);
  }
  return kind ? `${esc(lead)}<span class="k-${kind}">${esc(token)}</span>` : esc(text);
}
