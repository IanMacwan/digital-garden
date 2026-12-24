#!/usr/bin/env python3
"""Check, build and publish the site to the prod branch. Run it from the development branch.

    python3 deploy.py                # check, build, push the result to prod
    python3 deploy.py --dry-run      # do everything except the push
    python3 deploy.py --base /repo   # override the detected base path
    python3 deploy.py --force        # skip the branch, clean-tree and content checks

GitHub Pages should serve the prod branch (Settings > Pages > Deploy from a branch > prod, / (root)).
"""
import argparse
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent


def git(*args, cwd=ROOT, check=True):
    result = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)
    if check and result.returncode:
        sys.exit(f"git {' '.join(args)} failed:\n{result.stderr.strip()}")
    return result.stdout.strip()


def detect_base(remote_url):
    """No prefix for username.github.io repos or custom domains (a CNAME file), else /<repo>."""
    name = re.search(r"([^/:]+?)(?:\.git)?/?$", remote_url).group(1)
    if (ROOT / "CNAME").exists() or name.endswith(".github.io"):
        return ""
    return f"/{name}"


def run_content_check():
    node = shutil.which("node")
    if not node:
        print("node not found: skipping the content check (tests/check.mjs)")
        return
    if subprocess.run([node, "tests/check.mjs"], cwd=ROOT).returncode:
        sys.exit("Content check failed. Fix the problems above, or use --force.")


def require_clean_source(source_branch):
    here = git("branch", "--show-current")
    if here != source_branch:
        sys.exit(f"You are on '{here}', not '{source_branch}'. Switch branches or use --force.")
    if git("status", "--porcelain"):
        sys.exit("You have uncommitted changes. Commit them first (so prod matches development) or use --force.")


def prepare_checkout(remote, branch, folder):
    """Clone the existing prod branch, or start an empty one."""
    if git("ls-remote", "--heads", remote, branch):
        git("clone", "--quiet", "--branch", branch, "--single-branch", remote, str(folder))
    else:
        print(f"Branch '{branch}' does not exist yet: creating it.")
        git("init", "--quiet", "-b", branch, cwd=folder)
        git("remote", "add", "origin", remote, cwd=folder)
    for key in ("user.name", "user.email"):  # commit as you
        value = git("config", key, check=False)
        if value:
            git("config", key, value, cwd=folder)


def replace_contents(folder, build):
    for item in folder.iterdir():
        if item.name != ".git":
            shutil.rmtree(item) if item.is_dir() else item.unlink()
    shutil.copytree(build, folder, dirs_exist_ok=True)


def main():
    parser = argparse.ArgumentParser(description="Check, build and publish to the prod branch.")
    parser.add_argument("--remote", default="origin")
    parser.add_argument("--source-branch", default="development")
    parser.add_argument("--branch", default="prod", help="branch GitHub Pages serves")
    parser.add_argument("--base", help="base path, e.g. /repo (default: detected)")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    if git("rev-parse", "--is-inside-work-tree", check=False) != "true":
        sys.exit("Run this inside the git repository.")
    remote = git("remote", "get-url", args.remote, check=False)
    if not remote:
        sys.exit(f"No git remote named '{args.remote}'. Add one: git remote add {args.remote} <url>")

    if not args.force:
        require_clean_source(args.source_branch)
        run_content_check()

    base = detect_base(remote) if args.base is None else args.base
    print(f"Building with base path '{base}' ...")
    subprocess.run([sys.executable, str(ROOT / "build.py"), "--base", base], cwd=ROOT, check=True)

    sha = git("rev-parse", "--short", "HEAD")
    checkout = pathlib.Path(tempfile.mkdtemp(prefix="garden-prod-"))
    prepare_checkout(remote, args.branch, checkout)
    replace_contents(checkout, ROOT / "docs")

    git("add", "-A", cwd=checkout)
    if not git("status", "--porcelain", cwd=checkout):
        print(f"{args.branch} is already up to date.")
    elif args.dry_run:
        git("commit", "--quiet", "-m", f"Deploy {sha} from {args.source_branch}", cwd=checkout)
        print(f"Dry run: committed locally in {checkout}, nothing pushed.")
        return
    else:
        git("commit", "--quiet", "-m", f"Deploy {sha} from {args.source_branch}", cwd=checkout)
        git("push", "--quiet", "origin", args.branch, cwd=checkout)
        print(f"Deployed {sha} to '{args.branch}'. Pages will update in about a minute.")
    shutil.rmtree(checkout, ignore_errors=True)


if __name__ == "__main__":
    main()
