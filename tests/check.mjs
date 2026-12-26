// Validates the content files and renders every page. Run: node tests/check.mjs
// Exits non-zero on any problem; deploy.py runs it before publishing.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Minimal browser stand-ins: the modules only touch these while importing and rendering.
globalThis.location = { protocol: 'https:', pathname: '/', hash: '' };
globalThis.document = { querySelector: () => null };
globalThis.matchMedia = () => ({ matches: false });

const root = fileURLToPath(new URL('..', import.meta.url));
const load = (path) => import(`../${path}`);

const { site } = await load('content/config.js');
const { about } = await load('content/about.js');
const { posts } = await load('content/posts/index.js');
const { supportedLanguages } = await load('js/lib/highlight.js');
const { stageNames } = await load('js/lib/ui.js');
const { renderHome } = await load('js/pages/home.js');
const { renderAbout } = await load('js/pages/about.js');
const { renderBlog } = await load('js/pages/blog.js');
const { renderPost } = await load('js/pages/post.js');
const { scrambled, settleTimes } = await load('js/lib/scramble.js');

const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};
const isLocalPath = (value) => value && !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(value);

// site settings
for (const field of ['name', 'user', 'email', 'github', 'linkedin', 'intro', 'logo']) {
  check(site[field]?.trim(), `config: "${field}" is empty`);
}
check(/^https:\/\//.test(site.github), 'config: github should be an https:// url');
check(/^https:\/\//.test(site.linkedin), 'config: linkedin should be an https:// url');

// posts
const slugs = new Set();
for (const post of posts) {
  const where = `post "${post.slug}"`;
  check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug), `${where}: slug must be lowercase-with-dashes`);
  check(!slugs.has(post.slug), `${where}: duplicate slug`);
  slugs.add(post.slug);
  check(/^\d{4}-\d{2}-\d{2}$/.test(post.date) && !Number.isNaN(Date.parse(post.date)), `${where}: date must be YYYY-MM-DD`);
  check(stageNames.includes(post.stage), `${where}: stage must be one of ${stageNames.join(', ')}`);
  check(post.title?.trim() && post.summary?.trim(), `${where}: title and summary are required`);
  check(Array.isArray(post.tags) && post.tags.length > 0, `${where}: needs at least one tag`);
  check(Array.isArray(post.body) && post.body.length > 0, `${where}: body is empty`);
  for (const block of post.body ?? []) {
    if (typeof block === 'string') {
      check(!/<script|\son\w+\s*=|javascript:/i.test(block), `${where}: html in body must not contain scripts or handlers`);
    } else if (block.image) {
      check(block.image.src && block.image.alt, `${where}: image needs "src" and "alt"`);
    } else {
      check(typeof block.code === 'string', `${where}: code block is missing "code"`);
      check(!block.lang || supportedLanguages.includes(block.lang), `${where}: unsupported language "${block.lang}"`);
    }
  }
}

// files referenced from content must exist under the project root
for (const photo of about.photos) {
  check(!photo.src || photo.alt, `about: photo "${photo.src}" needs an "alt"`);
}
const postImages = posts.flatMap((post) => post.body.filter((block) => block.image).map((block) => block.image.src));
const referenced = [site.resume, ...about.photos.map((photo) => photo.src), ...postImages].filter(isLocalPath);
for (const path of referenced) {
  check(existsSync(`${root}${path}`), `missing file: ${path}`);
}

// home links to its pages and carries the outside links
const homeHtml = renderHome().html;
for (const label of ['github', 'linkedin', 'email']) {
  check(homeHtml.includes(`>${label}</a>`), `home: missing ${label} link`);
}
check(homeHtml.includes('data-route="about"'), 'home: tree should link to about');
check(posts.length === 0 || homeHtml.includes('data-route="blog"'), 'home: tree should link to blogs');

// the intro decodes into itself and keeps its spaces, so lines wrap the same before and after
const settle = settleTimes(site.intro.length);
check(scrambled(site.intro, settle, 0).length === site.intro.length, 'scramble: length changed');
check(scrambled(site.intro, settle, 0).split(' ').map((w) => w.length).join() === site.intro.split(' ').map((w) => w.length).join(), 'scramble: words moved');
check(scrambled(site.intro, settle, 1e9) === site.intro, 'scramble: did not settle into the intro');
check(homeHtml.includes('data-scramble'), 'home: intro should carry data-scramble');

// every page renders without errors or undefined values
const renderers = {
  home: renderHome,
  about: renderAbout,
  blog: renderBlog,
  ...Object.fromEntries(posts.map((post) => [`post ${post.slug}`, () => renderPost(post.slug)])),
};
for (const [name, render] of Object.entries(renderers)) {
  try {
    check(!/undefined|\[object|NaN/.test(render().html), `page "${name}" rendered an undefined value`);
  } catch (error) {
    problems.push(`page "${name}" failed to render: ${error.message}`);
  }
}

if (problems.length) {
  console.error(`check failed:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
  process.exit(1);
}
console.log(`check ok: ${Object.keys(renderers).length} pages, ${posts.length} posts`);
