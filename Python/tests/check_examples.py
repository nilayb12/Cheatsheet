"""Runs every Python example and card preview in the cheatsheet.

    pip install numpy pandas matplotlib pydantic sqlalchemy polars httpx requests pytest pyarrow
    python tests/check_examples.py            # everything
    python tests/check_examples.py regex      # only cards whose name contains "regex"
    python tests/check_examples.py --outputs  # also compare printed results with the comments

FAIL  the code doesn't run → exit code 1
CHECK the printed result differs from the comment beside it. Look at it yourself: many
      comments explain the line instead of showing its output, and those are fine

Use the newest Python: some cards need 3.15.
"""
import html, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Not runnable on their own: shell commands, a real API, or a project that doesn't exist
SKIP = {"imports & system::imports & packages", "web & data::requests", "testing::pytest",
        "project setup::venv, pip, uv & pyproject.toml", "project setup::ruff & mypy"}

# Names and files that some examples expect
FILES = {"big.log": "a\nb\n", "config.json": "{}", "cfg.json": "{}", "a.txt": "x", "b.txt": "x", "c.txt": "x",
         "file.py": "", "old.txt": "x", "file.txt": "python\n", "src/m.py": "", "temp/x": "", "subdir/x": ""}
SETUP = """
def process(x): pass
class Calculator:
    def reset(self): pass
    def add(self, a, b): return a + b
    def divide(self, a, b): return a / b
    def fetch_remote(self, url):
        import mymodule; return mymodule.requests.get(url).json()["result"]
    def remote(self):
        import mymod; return mymod.requests.get("").json()["r"]
import sys, types
for _name in ("mymodule", "mymod"):
    _m = types.ModuleType(_name); _m.requests = types.SimpleNamespace(get=None); sys.modules[_name] = _m
"""
RUNNER = r"""
import atexit, builtins, json, sys
_lines, _print = [], print
def _p(*a, **k):
    f = sys._getframe(1)
    if k.get("file") is None and f.f_code.co_filename == "example.py":
        _lines.append((f.f_lineno, k.get("sep", " ").join(map(str, a))))
    _print(*a, **k)
builtins.print = _p
atexit.register(lambda: open("out.json", "w", encoding="utf-8").write(json.dumps(_lines)))
exec(open("setup.py", encoding="utf-8").read())
if __name__ == "__main__":
    sys.argv = ["example.py", "input.csv"] if "argparse" in open("example.txt", encoding="utf-8").read() else ["example.py"]
exec(compile(open("example.txt", encoding="utf-8").read(), "example.py", "exec"))
"""


def cards():
    """Yields (key, kind, code) for every popup example and every preview."""
    for f in sorted((ROOT / "data").glob("cards-*.js")):
        text = f.read_text(encoding="utf-8")
        for key, raw, code in re.findall(r'^("(?:[^"\\]|\\.)*"): \{$[\s\S]*?^  example: (String\.raw)?`((?:[^`\\]|\\[\s\S])*)`$', text, re.M):
            if not raw:
                code = re.sub(r"\\([\\`$])", r"\1", code)
            yield json.loads(key), "example", code
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    for key, pre in re.findall(r'data-key="([^"]*)">[\s\S]*?<pre>([\s\S]*?)</pre>', page):
        yield html.unescape(key), "preview", html.unescape(re.sub(r"<[^>]+>", "", pre))


def check(job):
    key, kind, code = job
    if re.search(r"[\x00-\x08\x0b-\x1f]", code):
        return key, kind, ["FAIL  control character in the code (a lost backslash?)"]
    if key in SKIP:
        return key, kind, []
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        for name, content in FILES.items():
            p = Path(tmp, name); p.parent.mkdir(exist_ok=True); p.write_text(content)
        for name, content in {"setup.py": SETUP, "example.txt": code, "main.py": RUNNER}.items():
            Path(tmp, name).write_text(content, encoding="utf-8")
        if "subprocess" in key:
            for cmd in (["git", "init", "-q"], ["git", "-c", "user.name=a", "-c", "user.email=a@b", "commit", "-qm", "x", "--allow-empty"]):
                subprocess.run(cmd, cwd=tmp)
            if os.name != "nt":
                for name, body in {"make": "exit 0", "long_running_cmd": "exec sleep 30", "python": "echo py"}.items():
                    p = Path(tmp, "bin", name); p.parent.mkdir(exist_ok=True); p.write_text(f"#!/bin/sh\n{body}\n"); p.chmod(0o755)
        env = {**os.environ, "MPLBACKEND": "Agg", "PYTHONUTF8": "1", "PATH": str(Path(tmp, "bin")) + os.pathsep + os.environ["PATH"]}
        try:
            r = subprocess.run([sys.executable, "-W", "ignore::ResourceWarning", "main.py"], cwd=tmp, env=env, timeout=120,
                               capture_output=True, text=True, encoding="utf-8", stdin=subprocess.DEVNULL)
        except subprocess.TimeoutExpired:
            return key, kind, ["FAIL  took longer than 2 minutes"]
        notes = []
        if r.returncode:
            notes.append("FAIL  " + " | ".join(r.stderr.strip().splitlines()[-2:])[:300])
        elif "DeprecationWarning" in r.stderr or "SyntaxWarning" in r.stderr:
            notes.append("CHECK " + next(l for l in r.stderr.splitlines() if "Warning" in l)[:200])
        out = Path(tmp, "out.json")
        source = code.splitlines()
        plain = lambda s: re.sub(r"[\s\"'`]", "", s)
        for line, printed in json.loads(out.read_text(encoding="utf-8")) if out.exists() else []:
            m = re.search(r"\)\s*#\s?(.*)$", source[line - 1])
            if m and plain(printed) and not plain(m[1]).startswith(plain(printed)):
                notes.append(f"CHECK line {line}: {source[line - 1].strip()[:80]}   → {printed[:90]!r}")
        return key, kind, notes


def main():
    outputs = "--outputs" in sys.argv
    want = " ".join(a for a in sys.argv[1:] if a != "--outputs").lower()
    jobs = [j for j in cards() if want in j[0]]
    failed = 0
    with ThreadPoolExecutor(4) as pool:
        for key, kind, notes in pool.map(check, jobs):
            for n in notes:
                if n.startswith("CHECK") and not outputs:
                    continue
                print(f"{n[:5]} {key} ({kind}) — {n[6:]}", flush=True)
            failed += any(n.startswith("FAIL") for n in notes)
    print(f"\n{len(jobs)} snippets, {failed} failed")
    return bool(failed)


if __name__ == "__main__":
    sys.exit(main())
