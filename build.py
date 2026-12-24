#!/usr/bin/env python3
"""Build the site.

    python3 build.py [--base /repo]

Writes two things (both git-ignored):
  docs/            what gets deployed: one hashed css file, one hashed js file, assets/,
                   and a copy of the page for every URL (/about/, /blogs/<slug>/, 404.html).
  dist/garden.html the whole site inlined into a single file, with #hash links.

--base is the path prefix of a project site (username.github.io/repo). Leave it out for a root site.
"""
import argparse
import base64
import hashlib
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
STYLESHEET = '<link rel="stylesheet" href="css/main.css">'
SCRIPT = '<script type="module" src="js/main.js"></script>'
CSP_TAG = re.compile(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?')
CSS_IMPORT = re.compile(r"@import\s+['\"]([^'\"]+)['\"]\s*;")
JS_IMPORT = re.compile(r"import\s*\{([^}]*)\}\s*from\s*['\"]([^'\"]+)['\"]\s*;")
JS_EXPORT_NAMES = re.compile(r"^export\s+(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)", re.M)


def read(path):
    return path.read_text(encoding="utf-8")


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()[:10]


def add_meta(html, name, content):
    return html.replace("</head>", f'<meta name="{name}" content="{content}">\n</head>', 1)


def replace_once(html, old, new):
    if old not in html:
        sys.exit(f"index.html is missing: {old}")
    return html.replace(old, new, 1)


def post_slugs():
    slugs = []
    for path in sorted((ROOT / "content/posts").glob("*.js")):
        slugs += re.findall(r"""\bslug:\s*['"]([^'"]+)['"]""", read(path))
    if len(set(slugs)) != len(slugs):
        sys.exit("duplicate post slugs")
    return slugs


def routes():
    return ["about", "blogs", *(f"blogs/{slug}" for slug in post_slugs())]


def css_bundle():
    return CSS_IMPORT.sub(lambda m: read(ROOT / "css" / m[1]), read(ROOT / "css/main.css"))


def js_bundle():
    """Concatenate the ES modules into one script. Handles the import/export forms used here."""
    order, seen = [], set()

    def visit(path):
        if path in seen:
            return
        seen.add(path)
        for match in JS_IMPORT.finditer(read(path)):
            visit((path.parent / match[2]).resolve())
        order.append(path)

    visit(ROOT / "js/main.js")

    parts = ["(() => {", "'use strict';", "const modules = {};"]
    for path in order:
        key = path.relative_to(ROOT).as_posix()
        source = read(path)

        def to_destructure(match, folder=path.parent):
            names = ", ".join(n.strip().replace(" as ", ": ") for n in match[1].split(",") if n.strip())
            dep = (folder / match[2]).resolve().relative_to(ROOT).as_posix()
            return f"const {{ {names} }} = modules[{json.dumps(dep)}];"

        source = JS_IMPORT.sub(to_destructure, source)
        exported = JS_EXPORT_NAMES.findall(source)
        source = re.sub(r"^export\s+", "", source, flags=re.M)
        if re.search(r"^\s*(?:import|export)\b", source, re.M):
            sys.exit(f"{key}: unsupported import/export syntax for the bundler")
        parts.append(f"modules[{json.dumps(key)}] = (() => {{\n{source}\nreturn {{ {', '.join(exported)} }};\n}})();")
    parts.append("})();")
    script = "\n".join(parts)
    if "</script" in script.lower():
        sys.exit("a source file contains </script, which would break inlining")
    return script


def build_docs(base):
    docs = ROOT / "docs"
    shutil.rmtree(docs, ignore_errors=True)
    docs.mkdir()

    css, js = css_bundle(), js_bundle()
    css_name, js_name = f"app.{digest(css)}.css", f"app.{digest(js)}.js"
    (docs / css_name).write_text(css, encoding="utf-8")
    (docs / js_name).write_text(js, encoding="utf-8")

    html = read(ROOT / "index.html")
    html = replace_once(html, STYLESHEET, f'<link rel="stylesheet" href="{base}/{css_name}">')
    html = replace_once(html, SCRIPT, f'<script src="{base}/{js_name}" defer></script>')
    html = add_meta(html, "base-path", base)

    pages = ["index.html", "404.html", *(f"{route}/index.html" for route in routes())]
    for page in pages:
        target = docs / page
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html, encoding="utf-8")

    shutil.copytree(ROOT / "assets", docs / "assets")
    if (ROOT / "CNAME").exists():
        shutil.copy(ROOT / "CNAME", docs / "CNAME")
    (docs / ".nojekyll").write_text("")
    print(f"docs/  {len(pages)} pages, {css_name}, {js_name}")


def inline_images(script):
    """Swap assets/images/<file> paths in the script for data: URIs (small files only)."""
    types = {".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".gif": "gif", ".webp": "webp"}
    for image in sorted((ROOT / "assets/images").iterdir()):
        kind = types.get(image.suffix.lower())
        if kind and image.stat().st_size < 1_500_000:
            uri = f"data:image/{kind};base64,{base64.b64encode(image.read_bytes()).decode()}"
            script = script.replace(f"assets/images/{image.name}", uri)
    return script


def build_dist():
    html = read(ROOT / "index.html")
    html = replace_once(html, STYLESHEET, f"<style>\n{css_bundle()}</style>")
    html = replace_once(html, SCRIPT, f"<script>\n{inline_images(js_bundle())}\n</script>")
    html = CSP_TAG.sub("", html)  # the policy forbids inline code, which this single-file preview needs
    html = add_meta(html, "url-mode", "hash")
    (ROOT / "dist").mkdir(exist_ok=True)
    (ROOT / "dist/garden.html").write_text(html, encoding="utf-8")
    print(f"dist/garden.html  {len(html) // 1024} KB")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--base", default="", help="path prefix of a project site, e.g. /repo")
    args = parser.parse_args()
    base = args.base.rstrip("/")
    if base and not base.startswith("/"):
        sys.exit("--base must start with /")
    build_docs(base)
    build_dist()
