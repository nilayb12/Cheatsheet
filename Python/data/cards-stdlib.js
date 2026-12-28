// Python Cheatsheet — card details for the Standard Library page
// "example" uses String.raw, so backslashes (\n, \d) stay exactly as typed. Text with a
// backtick or ${ needs a normal template literal instead. §c§ … §/c§ marks inline code.

window.CARD_DATA = Object.assign(window.CARD_DATA || {}, {

// ── imports & system ────────────────────────────────────────────
"imports & system::imports & packages": {
  summary: "Python's import system checks built-in modules first, then searches §c§sys.path§/c§ (script dir → §c§PYTHONPATH§/c§ → standard library → site-packages). A <strong>module</strong> is a single §c§.py§/c§ file; a <strong>package</strong> is a directory containing §c§__init__.py§/c§ (regular package) or no §c§__init__.py§/c§ (namespace package, PEP 420, Python 3.3+). §c§__init__.py§/c§ runs when the package is first imported — use it to define the package's public API. §c§__all__§/c§ controls what §c§from pkg import *§/c§ exports. Relative imports use leading dots: §c§from . import sibling§/c§, §c§from .. import parent_item§/c§. §c§importlib.import_module('pkg.mod')§/c§ imports dynamically by string name. §c§importlib.reload(mod)§/c§ re-executes a module without restarting the interpreter. Imported modules are cached in §c§sys.modules§/c§ — subsequent imports return the cached object. §c§if __name__ == '__main__':§/c§ guards code that should only run when the file is executed directly.",
  when_to_use: "Use relative imports (§c§from . import§/c§) inside a package for intra-package references — they are refactor-safe (don't depend on the package name). Use §c§importlib.import_module()§/c§ for plugin systems or any import driven by runtime data. Use §c§__init__.py§/c§ to re-export internal symbols and keep the public API stable while reorganising internals. Use §c§TYPE_CHECKING§/c§ guard imports to avoid circular imports at runtime: §c§if TYPE_CHECKING: from .models import User§/c§.",
  gotchas: [
    "Relative imports only work inside a package — running a file directly with §c§python pkg/mod.py§/c§ sets §c§__name__§/c§ to §c§'__main__'§/c§ and §c§__package__§/c§ to §c§None§/c§, so §c§from . import x§/c§ raises §c§ImportError§/c§. Run as §c§python -m pkg.mod§/c§ instead",
    "A file named the same as a stdlib module (e.g. §c§json.py§/c§ in your project root) will shadow the stdlib module — Python searches the script directory first",
    "§c§sys.modules§/c§ caching means mutating a module object affects all importers — use §c§importlib.reload()§/c§ only in development/REPL sessions"
  ],
  doc: "https://docs.python.org/3/reference/import.html",
  example: String.raw`# ── Package layout ───────────────────────────────────
# myapp/
# ├── __init__.py          ← marks myapp as a package
# ├── utils.py
# ├── models/
# │   ├── __init__.py      ← re-exports for clean API
# │   └── user.py
# └── services/
#     └── auth.py

# myapp/__init__.py
from .utils import helper   # relative import
__all__ = ["helper"]        # controls "from myapp import *"

# myapp/models/__init__.py
from .user import User      # re-export: "from myapp.models import User"

# myapp/services/auth.py — relative imports
from ..models import User   # .. = the parent package (myapp)
from ..utils import helper  # myapp/utils.py

# ── importlib — dynamic imports ──────────────────────
import importlib, sys

# Import by string name (plugin system pattern)
mod = importlib.import_module("json")
print(mod.dumps({"a": 1}))

# Reload a module (REPL / dev use only)
import myapp.utils
importlib.reload(myapp.utils)

# Check if already imported (avoid re-importing)
if "myapp.utils" in sys.modules:
    utils = sys.modules["myapp.utils"]

# ── __name__ guard ────────────────────────────────────
# myapp/utils.py
def helper(): return 42

if __name__ == "__main__":
    # Only runs when: python myapp/utils.py
    # NOT when:       import myapp.utils
    print(helper())`
},
"imports & system::lazy imports": {
  summary: "§c§lazy import x§/c§ and §c§lazy from x import y§/c§ (Python 3.15, PEP 810) postpone loading a module until its name is first used. Programs start faster, and the imports stay at the top of the file. §c§-X lazy_imports=all§/c§ or §c§PYTHON_LAZY_IMPORTS=all§/c§ makes every eligible import lazy without changing any code.",
  when_to_use: "Use it in command-line tools and large apps where one run needs only some of the modules, and for heavy packages used on a rare path. Find the slow imports first with §c§python -X importtime§/c§.",
  gotchas: [
    "A missing or broken module fails at the first use, not at the import line",
    "Only allowed at the top level of a module: not inside functions, classes or §c§try§/c§ blocks, and not with §c§import *§/c§",
    "Don't make an import lazy when it's there for its side effects, such as registering plugins — that code won't run until the name is used",
    "§c§lazy§/c§ is a syntax error before Python 3.15. For older versions, import inside the function that needs it"
  ],
  doc: "https://docs.python.org/3/whatsnew/3.15.html#whatsnew315-lazy-imports",
  example: String.raw`lazy import tomllib                  # Python 3.15+
lazy from fractions import Fraction
import sys

print("fractions" in sys.modules)    # False: nothing loaded yet
half = Fraction(1, 2)                # first use loads the module
print("fractions" in sys.modules)    # True

# A missing module only fails when you use it
lazy import not_a_real_module
try:
    not_a_real_module.run()
except ImportError as e:
    print("failed on first use:", e.name)  # failed on first use: not_a_real_module

# ── From the terminal ────────────────────────────────
#   python -X importtime app.py        which imports are slow?
#   python -X lazy_imports=all app.py  make all of them lazy

# ── Before Python 3.15: import where it's needed ─────
def export(rows):
    import csv                       # loaded on the first call
    csv.writer(sys.stdout).writerows(rows)`
},
"imports & system::os": {
  summary: "§c§os§/c§ provides portable OS interfaces: §c§os.getcwd()§/c§, §c§os.chdir()§/c§, §c§os.listdir()§/c§, §c§os.makedirs(exist_ok=True)§/c§, §c§os.remove()§/c§, §c§os.rename()§/c§, §c§os.environ§/c§ (dict), §c§os.walk()§/c§ (recursive traversal), §c§os.path§/c§ (path manipulation), §c§os.getpid()§/c§, §c§os.cpu_count()§/c§. Prefer §c§pathlib.Path§/c§ for new path manipulation code.",
  when_to_use: "Use §c§os.environ.get('VAR', 'default')§/c§ for optional settings; §c§os.environ['VAR']§/c§ raises §c§KeyError§/c§ when it's missing, which suits required ones. Use §c§os.makedirs(path, exist_ok=True)§/c§ to avoid §c§FileExistsError§/c§. Use §c§os.walk()§/c§ for recursive directory traversal. Use §c§shutil.rmtree()§/c§ for recursive deletion (§c§os.rmdir§/c§ only works on empty dirs).",
  gotchas: [
    "§c§os.remove()§/c§ deletes files only and §c§os.rmdir()§/c§ deletes empty directories only — use §c§shutil.rmtree()§/c§ for a whole tree",
    "§c§os.makedirs()§/c§ without §c§exist_ok=True§/c§ raises §c§FileExistsError§/c§ if path already exists"
  ],
  doc: "https://docs.python.org/3/library/os.html",
  example: String.raw`import os, shutil
# Environment
db = os.environ.get("DATABASE_URL","sqlite:///local.db")
path = os.environ.get("PATH","")

# Directory operations
os.makedirs("output/reports/2024", exist_ok=True)  # safe

# Walk directory tree
for root, dirs, files in os.walk("src"):
    dirs[:] = [d for d in dirs if not d.startswith(".")]
    for fname in files:
        if fname.endswith(".py"):
            print(os.path.join(root, fname))

# File info
stat = os.stat("file.py")
print(f"Size: {stat.st_size}  Modified: {stat.st_mtime}")
print(f"PID: {os.getpid()}  CPUs: {os.cpu_count()}")

# Safe recursive delete
if os.path.exists("temp"):
    shutil.rmtree("temp")

# Rename / move
os.rename("old.txt","new.txt")
shutil.move("file.txt","subdir/file.txt")`
},
"imports & system::sys": {
  summary: "§c§sys§/c§ provides access to interpreter internals. Key: §c§sys.argv§/c§ (CLI args), §c§sys.stdin§/c§ / §c§sys.stdout§/c§ / §c§sys.stderr§/c§, §c§sys.path§/c§ (module search path), §c§sys.version§/c§, §c§sys.platform§/c§, §c§sys.exit()§/c§, §c§sys.getsizeof()§/c§, §c§sys.getrecursionlimit()§/c§ / §c§sys.setrecursionlimit()§/c§, §c§sys.modules§/c§ (imported module cache).",
  when_to_use: "Use §c§sys.argv§/c§ for simple scripts; argparse for anything complex. Use §c§sys.exit(0)§/c§ for clean exits, §c§sys.exit(1)§/c§ for error exits. Modify §c§sys.path§/c§ for custom imports (but prefer proper package structure). Use §c§sys.modules§/c§ to check or mock imports.",
  gotchas: [
    "§c§sys.argv[0]§/c§ is the script name — user args start at §c§sys.argv[1]§/c§",
    "§c§sys.exit()§/c§ raises §c§SystemExit§/c§ which CAN be caught — use this in tests to verify exit codes"
  ],
  doc: "https://docs.python.org/3/library/sys.html",
  example: String.raw`import sys, io

# Version and platform
print(sys.version_info.major, sys.version_info.minor)
print(sys.platform)     # 'linux', 'darwin', 'win32'

# CLI args
# python script.py --input data.csv
if len(sys.argv) > 1:
    print(sys.argv[1:])

# Capture stdout
old = sys.stdout
sys.stdout = buf = io.StringIO()
print("captured!")
sys.stdout = old
print(repr(buf.getvalue()))  # 'captured!\n'

# Recursion limit
print(sys.getrecursionlimit())   # 1000 default
sys.setrecursionlimit(10_000)

# Module cache
print("json" in sys.modules)    # True if json was imported

def main():
    if len(sys.argv) < 2:
        print("Usage: script.py <input>", file=sys.stderr)
        sys.exit(1)             # non-zero = error`
},
"imports & system::subprocess": {
  summary: "§c§subprocess.run()§/c§ (Python 3.5+) runs a command and blocks until completion. §c§capture_output=True§/c§ captures stdout+stderr. §c§check=True§/c§ raises §c§CalledProcessError§/c§ on non-zero exit. §c§text=True§/c§ decodes to str. Always pass a list — never §c§shell=True§/c§ with user input. §c§subprocess.DEVNULL§/c§ silently discards output (redirects to §c§/dev/null§/c§). §c§stderr=subprocess.STDOUT§/c§ merges stderr into stdout. After a §c§TimeoutExpired§/c§ with §c§Popen§/c§, the child is NOT automatically killed — you must call §c§proc.kill()§/c§ then §c§proc.communicate()§/c§ to clean up properly.",
  when_to_use: "Always pass a list of arguments, not a shell string. Use §c§timeout=§/c§ to prevent hanging. Use §c§Popen§/c§ for streaming large output line-by-line. Use §c§shlex.split()§/c§ to convert a shell string to a safe list when needed.",
  gotchas: [
    "§c§shell=True§/c§ is a security risk if any part of the command comes from user input — always use lists",
    "Captured output is bytes by default — pass §c§text=True§/c§ (or §c§encoding='utf-8'§/c§) to get strings",
    "After §c§TimeoutExpired§/c§ with §c§Popen§/c§, the child is NOT automatically killed — call §c§proc.kill()§/c§ then §c§proc.communicate()§/c§ to clean up"
  ],
  doc: "https://docs.python.org/3/library/subprocess.html",
  example: String.raw`import subprocess

# Basic run
r = subprocess.run(
    ["git","log","--oneline","-5"],
    capture_output=True, text=True, check=True, timeout=30)
print(r.stdout)

# DEVNULL — discard output completely
subprocess.run(["make","clean"],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# stderr=STDOUT — merge stderr into stdout stream
r = subprocess.run(["python","-W","error","-c","import warnings"],
    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
print(r.stdout)   # combined output

# Popen timeout — MUST kill + communicate to clean up
proc = subprocess.Popen(
    ["long_running_cmd"], stdout=subprocess.PIPE, text=True)
try:
    stdout, _ = proc.communicate(timeout=5)
except subprocess.TimeoutExpired:
    proc.kill()              # terminate the child
    stdout, _ = proc.communicate()  # collect remaining output
    print("Timed out")

# Pipeline — pipe stdout of one into stdin of next
p1 = subprocess.run(["cat","file.txt"], capture_output=True, text=True)
p2 = subprocess.run(["grep","python"],
    input=p1.stdout, capture_output=True, text=True)
print(p2.stdout)`
},
"imports & system::argparse": {
  summary: "argparse parses command-line arguments with automatic help generation. §c§add_argument()§/c§ defines expected args. §c§parse_args()§/c§ parses §c§sys.argv§/c§. Supports: positional args, optional flags, defaults, type conversion, choices, nargs, mutually exclusive groups, subcommands (§c§add_subparsers()§/c§). Automatically generates §c§--help§/c§.",
  when_to_use: "Use argparse for any script taking CLI arguments. Use §c§add_subparsers()§/c§ for git-style subcommands. Use §c§type=Path§/c§ (from pathlib) to auto-convert path strings. Use §c§action='store_true'§/c§ for boolean flags. Use §c§formatter_class=ArgumentDefaultsHelpFormatter§/c§ to show defaults in help.",
  gotchas: [
    "§c§parse_args()§/c§ calls §c§sys.exit(2)§/c§ on parse errors — use §c§parse_known_args()§/c§ or pass a list in tests",
    "Argument names with hyphens (§c§--log-level§/c§) become underscores in the namespace: §c§args.log_level§/c§"
  ],
  doc: "https://docs.python.org/3/library/argparse.html",
  example: String.raw`import argparse
from pathlib import Path

def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Data processing tool",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    p.add_argument("input", type=Path)
    p.add_argument("-o","--output", type=Path, default=Path("out.csv"))
    p.add_argument("-v","--verbose", action="store_true")
    p.add_argument("--format", choices=["csv","json","parquet"], default="csv")
    p.add_argument("--verbosity", action="count", default=0)
    grp = p.add_mutually_exclusive_group()
    grp.add_argument("--overwrite", action="store_true")
    grp.add_argument("--append",    action="store_true")
    return p

# Subcommands
parser = argparse.ArgumentParser()
sub = parser.add_subparsers(dest="command")
init_p = sub.add_parser("init")
run_p  = sub.add_parser("run")
run_p.add_argument("--config", type=Path)

def main():
    args = build_parser().parse_args()
    if args.verbose:
        print(f"Processing {args.input} -> {args.output}")

if __name__ == "__main__":
    main()`
},

// ── files & formats ─────────────────────────────────────────────
"files & formats::pathlib": {
  summary: "§c§pathlib.Path§/c§ (Python 3.4+) provides an OO interface for filesystem paths. The §c§/§/c§ operator joins paths cross-platform. Key attributes: §c§.name§/c§, §c§.stem§/c§, §c§.suffix§/c§, §c§.parent§/c§, §c§.parts§/c§. Key methods: §c§.exists()§/c§, §c§.is_file()§/c§, §c§.is_dir()§/c§, §c§.read_text()§/c§/§c§.write_text()§/c§, §c§.glob()§/c§/§c§.rglob()§/c§, §c§.stat()§/c§, §c§.resolve()§/c§. §c§Path.walk()§/c§ (Python 3.12+) is the OO equivalent of §c§os.walk()§/c§, yielding §c§(dirpath, dirnames, filenames)§/c§ tuples. §c§glob()§/c§/§c§rglob()§/c§ gained §c§case_sensitive=§/c§ (3.12) and §c§recurse_symlinks=§/c§ (3.13). §c§relative_to(path, walk_up=True)§/c§ (3.12) allows §c§..§/c§ in the result. §c§copy()§/c§ and §c§move()§/c§ (3.14) work on files and whole folders.",
  when_to_use: "Use §c§Path§/c§ everywhere you used §c§os.path§/c§ string functions. §c§/§/c§ operator for joining is cleaner than §c§os.path.join()§/c§. Use §c§Path.cwd()§/c§ for current dir, §c§Path.home()§/c§ for home. Use §c§Path.resolve()§/c§ for absolute canonical path. Use §c§rglob()§/c§ for recursive file search.",
  gotchas: [
    "§c§Path.glob()§/c§ returns a generator — wrap in §c§list()§/c§ or iterate once. Holding a generator open while modifying the directory can skip files",
    "§c§Path.walk()§/c§ is only available from Python 3.12 — use §c§os.walk()§/c§ for older versions"
  ],
  doc: "https://docs.python.org/3/library/pathlib.html",
  example: String.raw`from pathlib import Path

# Construction
base   = Path("/data")
config = base / "config" / "settings.yaml"  # / operator

# Components
p = Path("reports/2024/annual.csv")
print(p.name, p.stem, p.suffix, p.parent)

# Read / write shortcuts
cfg = Path("config.json")
text = cfg.read_text(encoding="utf-8")
cfg.write_text('{"k":"v"}', encoding="utf-8")

# Glob with case_sensitive (Python 3.12+)
py_files = list(Path("src").rglob("*.py", case_sensitive=True))

# Path.walk() — OO os.walk() (Python 3.12+)
for dirpath, dirnames, filenames in Path("src").walk():
    dirnames[:] = [d for d in dirnames if not d.startswith(".")]  # prune
    for fname in filenames:
        if fname.endswith(".py"):
            print(dirpath / fname)

# relative_to with walk_up (Python 3.12+)
p = Path("/a/b/c")
print(p.relative_to("/a/x", walk_up=True))  # ../b/c

# Change extension
new_path = Path("report.txt").with_suffix(".pdf")

# Copy and move files or whole folders (Python 3.14+)
backup = cfg.copy("config.backup.json")
print(backup.name)               # config.backup.json
backup.move("old.json")`
},
"files & formats::tempfile & shutil": {
  summary: "§c§tempfile§/c§ creates files and folders with safe, unique names and deletes them when the §c§with§/c§ block ends. §c§shutil§/c§ handles whole files and trees: §c§copy2§/c§, §c§copytree§/c§, §c§move§/c§, §c§rmtree§/c§, §c§make_archive§/c§, §c§unpack_archive§/c§, §c§disk_usage§/c§ and §c§which§/c§.",
  when_to_use: "Use §c§TemporaryDirectory§/c§ for downloads, conversions and tests that need real files. Use §c§copy2§/c§ to keep modification times and §c§copytree(dirs_exist_ok=True)§/c§ to copy into an existing folder. Use §c§which§/c§ to check that a program exists before running it.",
  gotchas: [
    "On Windows, another program can't open a §c§NamedTemporaryFile§/c§ while it's open. Pass §c§delete_on_close=False§/c§ (3.12+) and close it first",
    "§c§rmtree§/c§ deletes for good, with no recycle bin. Check the path before you call it",
    "Unpack archives from others with §c§filter=\"data\"§/c§. That's the default since Python 3.14; older versions could write files outside the target folder"
  ],
  doc: "https://docs.python.org/3/library/tempfile.html",
  example: String.raw`import shutil, tempfile
from pathlib import Path

with tempfile.TemporaryDirectory(prefix="demo_") as tmp:
    src = Path(tmp, "src"); (src / "img").mkdir(parents=True)
    (src / "a.txt").write_text("hello")
    (src / "img" / "b.txt").write_text("world")

    # Copy a tree, skipping some files
    dst = Path(tmp, "dst")
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns("*.tmp"))
    print(sorted(p.name for p in dst.rglob("*")))  # ['a.txt', 'b.txt', 'img']

    # Copy one file and keep its timestamps
    shutil.copy2(src / "a.txt", dst / "copy.txt")

    # Zip and unzip
    archive = shutil.make_archive(str(Path(tmp, "out")), "zip", src)
    shutil.unpack_archive(archive, Path(tmp, "unzipped"))
    print(Path(tmp, "unzipped", "a.txt").read_text())   # hello

print(Path(tmp).exists())        # False — cleaned up

# A temporary file another program can open (3.12+)
with tempfile.NamedTemporaryFile("w", suffix=".csv",
                                 delete_on_close=False) as f:
    f.write("a,b\n1,2\n")
    f.close()                    # let others open it
    print(Path(f.name).read_text().splitlines()[1])   # 1,2

usage = shutil.disk_usage(".")
print(f"{usage.free / usage.total:.0%} free")
print(shutil.which("no-such-tool"))   # None`
},
"files & formats::json & csv": {
  summary: "§c§json.dumps()§/c§ serialises Python to JSON string; §c§json.loads()§/c§ parses JSON. §c§json.dump()§/c§ / §c§json.load()§/c§ work with files. Python 3.15 adds §c§array_hook§/c§, so §c§json.loads(s, object_pairs_hook=frozendict, array_hook=tuple)§/c§ returns data that can't be changed. CSV: use §c§csv.DictReader§/c§ / §c§csv.DictWriter§/c§ for named-column access. Always open CSV files with §c§newline=''§/c§ to prevent double-newline on Windows. All §c§csv.reader§/c§ values are strings — convert explicitly.",
  when_to_use: "Use §c§indent=2§/c§ for human-readable JSON. Use §c§sort_keys=True§/c§ for deterministic output. Handle non-serialisable types (§c§datetime§/c§, §c§Decimal§/c§, §c§set§/c§) with a custom §c§JSONEncoder§/c§. Use §c§csv.DictReader§/c§ over §c§csv.reader§/c§ for readability.",
  gotchas: [
    "JSON keys must be strings — integer dict keys become strings on round-trip",
    "CSV files must be opened with newline='' — without it, extra blank rows appear on Windows"
  ],
  doc: "https://docs.python.org/3/library/json.html",
  example: String.raw`import json, csv
from datetime import datetime
from decimal import Decimal

# Custom JSON encoder
class Encoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, datetime): return obj.isoformat()
        if isinstance(obj, Decimal):  return float(obj)
        if isinstance(obj, set):      return sorted(obj)
        return super().default(obj)

result = json.dumps({
    "ts": datetime.now(), "price": Decimal("19.99"),
    "tags": {"python","web"}
}, cls=Encoder, indent=2)

# File I/O
with open("data.json","w") as f:
    json.dump({"key":"val"}, f, indent=2)
with open("data.json") as f:
    data = json.load(f)

# CSV write
employees = [{"name":"Alice","salary":95000},{"name":"Bob","salary":75000}]
with open("emp.csv","w",newline="",encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["name","salary"])
    w.writeheader(); w.writerows(employees)

# CSV read — values are strings!
with open("emp.csv",newline="",encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row["name"], int(row["salary"]))`
},
"files & formats::tomllib & configuration": {
  summary: "§c§tomllib§/c§ (Python 3.11+) reads TOML, the format used by §c§pyproject.toml§/c§. Values arrive with their real types: numbers, booleans, dates, lists and nested dicts. It only reads; to write TOML, install §c§tomli-w§/c§. §c§configparser§/c§ is the older module for §c§.ini§/c§ files, where every value is a string.",
  when_to_use: "Use TOML for configuration people edit by hand: it has comments and clear types, unlike JSON. Load defaults from the file, then let environment variables override them, and keep passwords only in environment variables.",
  gotchas: [
    "Open the file in binary mode (§c§\"rb\"§/c§). Text mode raises §c§TypeError§/c§",
    "A key written below a §c§[section]§/c§ belongs to that section, so top-level keys must come first",
    "§c§bool(os.environ[\"DEBUG\"])§/c§ is §c§True§/c§ for §c§\"false\"§/c§ too, because any text counts as true. Compare the text instead"
  ],
  doc: "https://docs.python.org/3/library/tomllib.html",
  example: String.raw`import os, tomllib
from dataclasses import dataclass
from pathlib import Path

Path("app.toml").write_text("""
debug = false
started = 2026-01-15

[database]
host = "localhost"
port = 5432

[[servers]]          # an array of tables
name = "alpha"
[[servers]]
name = "beta"
""", encoding="utf-8")

with open("app.toml", "rb") as f:      # binary mode
    cfg = tomllib.load(f)

print(cfg["started"].year)             # 2026  (a real date)
print([s["name"] for s in cfg["servers"]])   # ['alpha', 'beta']

# Typed settings: file first, environment wins
@dataclass(frozen=True)
class Settings:
    host: str
    port: int
    debug: bool

def load_settings(cfg, env=os.environ):
    db = cfg["database"]
    return Settings(
        host=env.get("DB_HOST", db["host"]),
        port=int(env.get("DB_PORT", db["port"])),
        debug=env.get("DEBUG", str(cfg["debug"])).lower() in ("1", "true"))

print(load_settings(cfg, {"DB_PORT": "6000", "DEBUG": "true"}))
# Settings(host='localhost', port=6000, debug=True)

# A mistake in the file gives the line number
try:
    tomllib.loads("port = ")
except tomllib.TOMLDecodeError as e:
    print(e)      # Invalid value (at end of document)`
},
"files & formats::sqlite3": {
  summary: "SQLite is a full SQL database in a single file, with no server, and Python includes it. §c§connect()§/c§ opens or creates the file; §c§\":memory:\"§/c§ keeps the database in RAM. §c§con.execute()§/c§ runs a query and returns a cursor you can loop over. §c§with con:§/c§ wraps a transaction: it commits if the block succeeds and rolls back if it raises.",
  when_to_use: "Use it for desktop apps, small tools, caches, tests, and for querying data too big for a dict. For many simultaneous writers or access over a network, use a server such as PostgreSQL.",
  gotchas: [
    "Never build SQL with f-strings: that allows SQL injection. Use §c§?§/c§ or §c§:name§/c§ placeholders",
    "§c§with con:§/c§ ends the transaction but doesn't close the connection. Use §c§contextlib.closing()§/c§ or call §c§con.close()§/c§",
    "A single value still needs a tuple: §c§(30,)§/c§, not §c§(30)§/c§",
    "Foreign keys are ignored until you run §c§PRAGMA foreign_keys = ON§/c§ on each connection"
  ],
  doc: "https://docs.python.org/3/library/sqlite3.html",
  example: String.raw`import sqlite3
from contextlib import closing

with closing(sqlite3.connect(":memory:")) as con:
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")

    with con:
        con.executescript("""
            CREATE TABLE dept(id INTEGER PRIMARY KEY, name TEXT UNIQUE);
            CREATE TABLE emp(id INTEGER PRIMARY KEY, name TEXT,
                             salary INT, dept_id INT REFERENCES dept(id));
        """)
        con.executemany("INSERT INTO dept(name) VALUES(?)", [("Eng",), ("HR",)])
        con.executemany(
            "INSERT INTO emp(name, salary, dept_id) VALUES(:name, :pay, :dept)",
            [{"name": "Ann", "pay": 95, "dept": 1},
             {"name": "Bob", "pay": 70, "dept": 2},
             {"name": "Cat", "pay": 85, "dept": 1}])

    # Loop over the results
    for r in con.execute("""SELECT d.name, AVG(e.salary) AS avg_pay
                            FROM emp e JOIN dept d ON d.id = e.dept_id
                            GROUP BY d.name ORDER BY avg_pay DESC"""):
        print(r["name"], r["avg_pay"])      # Eng 90.0, then HR 70.0

    # Insert, or update if it already exists
    with con:
        con.execute("""INSERT INTO dept(name) VALUES(?)
                       ON CONFLICT(name) DO NOTHING""", ("Eng",))

    # A failed transaction is undone completely
    try:
        with con:
            con.execute("UPDATE emp SET salary = 0")
            con.execute("INSERT INTO emp(name, dept_id) VALUES('Dan', 99)")
    except sqlite3.IntegrityError as e:
        print(e)                            # FOREIGN KEY constraint failed
    print(con.execute("SELECT MAX(salary) FROM emp").fetchone()[0])   # 95`
},
"files & formats::compression & zstandard": {
  summary: "Python 3.14 added §c§compression.zstd§/c§. Zstandard compresses about as well as gzip or better, and is much faster. The new §c§compression§/c§ package also collects §c§gzip§/c§, §c§bz2§/c§, §c§lzma§/c§ and §c§zlib§/c§ under one name; the old top-level names still work. §c§tarfile§/c§, §c§zipfile§/c§ and §c§shutil§/c§ can use Zstandard too.",
  when_to_use: "Use Zstandard for logs, caches, backups and data moving between your own systems. Use gzip when older tools or web browsers must read the file. Use §c§lzma§/c§ for the smallest size when speed doesn't matter.",
  gotchas: [
    "The other side needs Zstandard support: some older unzip tools can't open a zip that uses it",
    "Compressing many small items one by one saves little. Combine them, or train a dictionary with §c§zstd.train_dict()§/c§",
    "Don't compress data that is already compressed, such as JPEG, MP4 or zip files"
  ],
  doc: "https://docs.python.org/3/library/compression.zstd.html",
  example: String.raw`import time
from compression import zstd, gzip, lzma     # Python 3.14+

data = "".join(f"2026-01-01,INFO,user {n} logged in\n"
               for n in range(50_000)).encode()

for name, mod in [("zstd", zstd), ("gzip", gzip), ("lzma", lzma)]:
    start = time.perf_counter()
    packed = mod.compress(data)
    ms = (time.perf_counter() - start) * 1000
    print(f"{name}: {len(packed) / len(data):.1%} of the size, {ms:.0f} ms")
    assert mod.decompress(packed) == data

# Higher level = smaller but slower
best = zstd.compress(data, level=19)
print(len(best) < len(zstd.compress(data)))    # True

# Stream a big file line by line
with zstd.open("log.zst", "wb") as f:
    f.write(data)
with zstd.open("log.zst", "rt", encoding="utf-8") as f:
    print(sum(1 for line in f))                # 50000

# A .tar.zst archive
import tarfile
with tarfile.open("backup.tar.zst", "w:zst") as tar:
    tar.add("log.zst")
with tarfile.open("backup.tar.zst") as tar:    # detected automatically
    print(tar.getnames())                      # ['log.zst']`
},

// ── data structures ─────────────────────────────────────────────
"data structures::deque, counter & defaultdict": {
  summary: "§c§collections.deque§/c§: double-ended queue with O(1) append/pop at both ends (vs O(n) for §c§list.pop(0)§/c§). §c§maxlen§/c§ creates a circular buffer. §c§Counter§/c§: dict subclass for counting, supports arithmetic (+, -, &, |) and §c§most_common(n)§/c§. §c§defaultdict§/c§: auto-creates values via a factory function for missing keys.",
  when_to_use: "Use §c§deque§/c§ for queues and sliding windows — §c§list.pop(0)§/c§ is O(n). Use §c§deque(maxlen=n)§/c§ for rolling buffers. Use §c§Counter§/c§ for frequency counting. Use §c§defaultdict(list)§/c§ for grouping patterns.",
  gotchas: [
    "deque does not support O(1) random access by index — deque[i] for arbitrary i is O(n)",
    "Counter returns 0 for missing keys (no KeyError) — convenient but can mask typos"
  ],
  doc: "https://docs.python.org/3/library/collections.html",
  example: String.raw`from collections import deque, Counter, defaultdict

# deque — O(1) both ends
dq = deque([1,2,3], maxlen=5)
dq.appendleft(0)   # [0,1,2,3]
dq.append(4)       # [0,1,2,3,4]
dq.append(99)      # [1,2,3,4,99] — maxlen auto-drops left
dq.rotate(2)       # [4,99,1,2,3]

# Counter arithmetic
c1 = Counter("aaabbc")
c2 = Counter("abcd")
print(c1 + c2)     # combine
print(c1 - c2)     # subtract (positive only)
print(c1 & c2)     # intersection (min)
print(c1 | c2)     # union (max)
print(c1.most_common(2))   # [('a',3),('b',2)]

# defaultdict grouping
groups = defaultdict(list)
data = [("Alice","Eng"),("Bob","HR"),("Carol","Eng")]
for name, dept in data:
    groups[dept].append(name)
print(dict(groups))  # {'Eng':['Alice','Carol'],'HR':['Bob']}

# defaultdict counter
word_count = defaultdict(int)
for w in "the quick brown fox".split():
    word_count[w] += 1`
},
"data structures::namedtuple & chainmap": {
  summary: "namedtuple creates immutable tuple subclasses with named fields. ChainMap chains multiple dicts for lookup without merging — writes go to the first map only. UserDict/UserList/UserString are wrappers for safe subclassing (direct dict/list subclassing can have subtle issues with methods calling each other).",
  when_to_use: "Use namedtuple for simple immutable records with named fields (lightweight vs dataclasses). Use ChainMap for configuration layering: user settings > env vars > defaults, without merging. Use UserDict when you want to subclass dict and override methods safely.",
  gotchas: [
    "namedtuple field names cannot start with _ or be Python keywords",
    "ChainMap reads from all maps but writes/deletes only affect the first map — this asymmetry surprises people"
  ],
  doc: "https://docs.python.org/3/library/collections.html#collections.namedtuple",
  example: String.raw`from collections import namedtuple, ChainMap

# namedtuple
Point = namedtuple("Point", ["x","y"])
p = Point(3, 4)
print(p.x, p.y)          # 3 4
print(p._asdict())        # {'x': 3, 'y': 4}
print(p._replace(x=10))  # Point(x=10, y=4)
x, y = p                 # unpackable

# CSV-style usage
import csv, io
Employee = namedtuple("Employee", ["name","age","dept"])
data = "Alice,30,Eng\nBob,25,Mkt"
rows = [Employee(*r) for r in csv.reader(io.StringIO(data))]
print(rows[0].name)       # Alice

# ChainMap — layered config
system = {"debug":False,"log":"INFO","workers":4}
env    = {"log":"DEBUG"}
cli    = {"workers":8}
cfg = ChainMap(cli, env, system)
print(cfg["log"])         # 'DEBUG' (env wins)
print(cfg["workers"])     # 8       (cli wins)
print(cfg["debug"])       # False   (system default)

# Write goes to FIRST map only
cfg["new_key"] = "value"
print(cli["new_key"])     # 'value'
print("new_key" in system)  # False`
},
"data structures::enum": {
  summary: "§c§enum.Enum§/c§ (Python 3.4+) creates symbolic named constants. Members have a §c§.name§/c§ (str) and a §c§.value§/c§. §c§auto()§/c§ assigns values automatically: for §c§Enum§/c§/§c§IntEnum§/c§ it increments from 1; for §c§Flag§/c§ it uses powers of two; for §c§StrEnum§/c§ it lowercases the member name. §c§IntEnum§/c§ members are also §c§int§/c§ subclasses (comparable to integers). §c§StrEnum§/c§ (Python 3.11+) members are also §c§str§/c§ subclasses — useful for string constants like status codes. §c§Flag§/c§ members support bitwise operators (§c§&§/c§, §c§|§/c§, §c§^§/c§, §c§~§/c§) and can be combined without losing §c§Flag§/c§ membership. §c§@unique§/c§ decorator enforces that no two members share a value.",
  when_to_use: "Use §c§Enum§/c§ instead of bare string or integer constants — members are self-documenting, type-checkable, and iterable. Use §c§StrEnum§/c§ for HTTP status labels, config keys, or any constant that must also behave as a plain string (e.g. in JSON serialisation). Use §c§Flag§/c§ for bitmask permissions or option sets. Prefer §c§Enum§/c§ / §c§Flag§/c§ over §c§IntEnum§/c§ / §c§IntFlag§/c§ for new code — the docs note that §c§IntEnum§/c§ breaks some semantic promises of enumeration by being comparable to unrelated integers.",
  gotchas: [
    "Enum members are singletons — use §c§Color.RED is Color.RED§/c§ (identity) for comparison, not §c§==§/c§ (though §c§==§/c§ also works)",
    "Duplicate values create aliases, not new members — §c§Color.CRIMSON = 1§/c§ when §c§RED = 1§/c§ already exists makes §c§CRIMSON§/c§ an alias for §c§RED§/c§. Use §c§@unique§/c§ to prevent this",
    "§c§IntEnum§/c§ members compare equal to plain integers: §c§Status.OK == 200§/c§ is §c§True§/c§ — this can cause subtle bugs when mixing enum members with raw ints"
  ],
  doc: "https://docs.python.org/3/library/enum.html",
  example: String.raw`from enum import Enum, IntEnum, Flag, StrEnum, auto, unique

# Basic Enum — access by name or value
class Color(Enum):
    RED   = 1
    GREEN = 2
    BLUE  = 3

print(Color.RED)           # Color.RED
print(Color.RED.name)      # 'RED'
print(Color.RED.value)     # 1
print(Color(2))            # Color.GREEN  (lookup by value)
print(Color["BLUE"])       # Color.BLUE   (lookup by name)
print(list(Color))         # [<Color.RED: 1>, <Color.GREEN: 2>, <Color.BLUE: 3>]

# auto() — values assigned automatically
@unique
class Direction(Enum):
    NORTH = auto()  # 1
    SOUTH = auto()  # 2
    EAST  = auto()  # 3
    WEST  = auto()  # 4

# StrEnum (Python 3.11+) — members ARE strings
class Status(StrEnum):
    PENDING  = auto()   # "pending"
    ACTIVE   = auto()   # "active"
    ARCHIVED = auto()   # "archived"

print(Status.ACTIVE == "active")  # True
print(f"Status: {Status.ACTIVE}") # "Status: active" (no .value needed)

# Flag — bitwise combination
class Permission(Flag):
    READ    = auto()   # 1
    WRITE   = auto()   # 2
    EXECUTE = auto()   # 4

user = Permission.READ | Permission.WRITE
print(Permission.READ in user)     # True
print(Permission.EXECUTE in user)  # False
admin = Permission.READ | Permission.WRITE | Permission.EXECUTE`
},
"data structures::heapq & bisect": {
  summary: "§c§heapq§/c§ turns a normal list into a heap, where the smallest item is always first. Adding and removing take O(log n). §c§nlargest§/c§ and §c§nsmallest§/c§ pick the top few, and §c§merge§/c§ combines sorted streams. Python 3.14 adds largest-first versions such as §c§heappush_max§/c§. §c§bisect§/c§ finds a position in a sorted list in O(log n), and §c§insort§/c§ inserts there.",
  when_to_use: "Use a heap for schedulers, \"top 10\" lists, shortest-path searches and merging sorted files. Use §c§bisect§/c§ to turn numbers into grades or price bands, and to search a list that rarely changes.",
  gotchas: [
    "A heap is not a sorted list: only §c§heap[0]§/c§ is in a known place. Pop items one by one to get them in order",
    "Tuples compare item by item. If two priorities are equal, Python compares the next field and fails when it can't be ordered — add a counter as a tie-breaker",
    "§c§insort§/c§ finds the place quickly, but inserting still shifts the list, so it's O(n)",
    "§c§bisect§/c§ gives wrong answers, without an error, on an unsorted list"
  ],
  doc: "https://docs.python.org/3/library/heapq.html",
  example: String.raw`import heapq, bisect
from itertools import count

# Priority queue with a tie-breaker
order = count()
queue = []
def add(priority, task):
    heapq.heappush(queue, (priority, next(order), task))

add(2, {"name": "report"})
add(1, {"name": "server"})
add(1, {"name": "backup"})      # same priority: first in, first out
while queue:
    priority, _, task = heapq.heappop(queue)
    print(priority, task["name"])    # 1 server, 1 backup, 2 report

# Top N by a key
sales = {"ann": 50, "bob": 90, "cat": 70}
print(heapq.nlargest(2, sales, key=sales.get))    # ['bob', 'cat']

# Merge sorted inputs without loading them all
print(list(heapq.merge([1, 4, 7], [2, 5], [3])))  # [1, 2, 3, 4, 5, 7]

# Largest first (Python 3.14+)
big = [3, 9, 5]
heapq.heapify_max(big)
print(heapq.heappop_max(big))                     # 9

# bisect — turn a number into a band
def grade(score):
    return "FDCBA"[bisect.bisect([60, 70, 80, 90], score)]
print([grade(s) for s in (55, 60, 89, 95)])       # ['F', 'D', 'B', 'A']

# Is a value in a big sorted list? O(log n)
def contains(items, x):
    i = bisect.bisect_left(items, x)
    return i < len(items) and items[i] == x
print(contains(range(0, 10**9, 7), 700))          # True`
},

// ── iteration & functions ───────────────────────────────────────
"iteration & functions::itertools": {
  summary: "§c§itertools§/c§ provides memory-efficient iterator building blocks. Infinite: §c§count§/c§, §c§cycle§/c§, §c§repeat§/c§. Finite: §c§chain§/c§, §c§chain.from_iterable§/c§, §c§islice§/c§, §c§takewhile§/c§, §c§dropwhile§/c§, §c§filterfalse§/c§, §c§compress§/c§, §c§groupby§/c§, §c§accumulate§/c§, §c§starmap§/c§, §c§batched§/c§ (3.12+). §c§pairwise(iterable)§/c§ (Python 3.10+) yields successive overlapping pairs: §c§pairwise('ABCD')§/c§ → §c§(A,B),(B,C),(C,D)§/c§. §c§starmap(func, iterable)§/c§ applies a function to arguments from an iterable of tuples — like §c§map()§/c§ but unpacks each element. §c§compress(data, selectors)§/c§ filters data by a boolean selector iterable. Combinatorics: §c§product§/c§, §c§permutations§/c§, §c§combinations§/c§.",
  when_to_use: "Use §c§chain.from_iterable()§/c§ to flatten one level of nesting. Use §c§groupby()§/c§ after sorting to group consecutive elements. Use §c§islice()§/c§ to limit infinite generators. Use §c§batched()§/c§ (3.12+) or manual chunking with §c§zip_longest§/c§ for fixed-size batches.",
  gotchas: [
    "§c§groupby()§/c§ only groups CONSECUTIVE equal keys — sort first if you want all matching items together",
    "itertools objects are lazy and single-use — call the function again to re-iterate"
  ],
  doc: "https://docs.python.org/3/library/itertools.html",
  example: String.raw`from itertools import (chain, islice, groupby, accumulate,
                        batched, pairwise, starmap, compress,
                        product, combinations, permutations)

# pairwise — overlapping pairs (Python 3.10+)
print(list(pairwise('ABCD')))   # [('A','B'),('B','C'),('C','D')]
print(list(pairwise(range(5)))) # [(0,1),(1,2),(2,3),(3,4)]

# starmap — unpack tuple args
print(list(starmap(pow, [(2,3),(3,2),(10,2)])))  # [8, 9, 100]

# compress — filter by boolean selector
data      = ["a","b","c","d","e"]
selectors = [1, 0, 1, 0, 1]
print(list(compress(data, selectors)))  # ["a","c","e"]

# chain.from_iterable — flatten one level
print(list(chain.from_iterable([[1,2],[3,4]])))  # [1,2,3,4]

# groupby — MUST sort first
data = [("A","x"),("B","y"),("A","z")]
for k, g in groupby(sorted(data), key=lambda t: t[0]):
    print(k, list(g))

# accumulate — running totals
print(list(accumulate([100,200,150])))  # [100,300,450]

# batched (Python 3.12)
for batch in batched(range(10), 3): print(batch)

# Combinatorics
print(list(combinations("ABC",2)))   # 3 pairs`
},
"iteration & functions::functools": {
  summary: "§c§functools§/c§ provides higher-order function utilities. §c§@lru_cache(maxsize=n)§/c§ memoises with LRU eviction; §c§@cache§/c§ (Python 3.9+) is unbounded memoisation — equivalent to §c§lru_cache(maxsize=None)§/c§. §c§partial(func, *args)§/c§ fixes arguments to create a new callable. §c§reduce(func, iterable)§/c§ applies a two-argument function cumulatively. §c§@singledispatch§/c§ enables type-based function dispatch. See also §c§@total_ordering§/c§ (Dunder methods card) and §c§@cached_property§/c§ (Built-in decorators card).",
  when_to_use: "Use §c§@cache§/c§ (Python 3.9+, unbounded) or §c§@lru_cache(maxsize=128)§/c§ for repeated pure function calls. Use §c§@singledispatch§/c§ for type-based dispatch instead of §c§isinstance§/c§ chains. Use §c§partial§/c§ to bind arguments for callbacks or sort keys.",
  gotchas: [
    "§c§@lru_cache§/c§ requires all arguments to be hashable — raises §c§TypeError§/c§ for list/dict args",
    "§c§functools.reduce§/c§ requires a non-empty iterable if no initial value is provided — always pass the third initialiser argument",
    "On a method, §c§@cache§/c§ also stores §c§self§/c§, so those objects are never freed. Use §c§@cached_property§/c§, or cache a plain function instead"
  ],
  doc: "https://docs.python.org/3/library/functools.html",
  example: String.raw`from functools import cache, lru_cache, partial, reduce, singledispatch

# @cache — unbounded memoisation (Python 3.9+)
@cache
def fib(n: int) -> int:
    return n if n < 2 else fib(n-1) + fib(n-2)
print(fib(50))
print(fib.cache_info())   # CacheInfo(hits=..., misses=..., ...)

# @lru_cache — keep only the most recent results
@lru_cache(maxsize=128)
def load(user_id: int) -> str:
    print("loading", user_id)
    return f"user-{user_id}"
load(1); load(1)          # prints "loading 1" once
load.cache_clear()        # forget everything

# partial — bind arguments
double = partial(map, lambda x: x*2)
print(list(double([1,2,3])))  # [2, 4, 6]

# @singledispatch — type-based dispatch
@singledispatch
def process(val):
    raise NotImplementedError(f"No handler for {type(val)}")

@process.register(int)
def _(val): return val * 2

@process.register(str)
def _(val): return val.upper()

print(process(5), process("hi"))  # 10  HI

# reduce
print(reduce(lambda a,b: a*b, [1,2,3,4,5]))  # 120`
},

// ── text, time & numbers ────────────────────────────────────────
"text, time & numbers::datetime": {
  summary: "The §c§datetime§/c§ module provides §c§date§/c§, §c§time§/c§, §c§datetime§/c§, §c§timedelta§/c§, §c§timezone§/c§. §c§datetime.now()§/c§ is naive; §c§datetime.now(tz=timezone.utc)§/c§ is aware. Python 3.11+ adds §c§UTC§/c§ (§c§from datetime import UTC§/c§) as a shorthand for §c§timezone.utc§/c§. §c§datetime.utcnow()§/c§ and §c§datetime.utcfromtimestamp()§/c§ are <strong>deprecated since Python 3.12</strong> — use §c§datetime.now(UTC)§/c§ instead. §c§datetime.fromisoformat()§/c§ was enhanced in Python 3.11 to support the full ISO 8601 format; on Python 3.10 and earlier it only accepted strings that §c§isoformat()§/c§ itself would produce. §c§zoneinfo.ZoneInfo§/c§ (Python 3.9+) is the modern timezone library — replaces §c§pytz§/c§.",
  when_to_use: "Always store datetimes in UTC internally, convert to local time only for display. Use §c§timedelta§/c§ for arithmetic. Use §c§datetime.fromisoformat()§/c§ (enhanced in 3.11 to fully support ISO 8601). Use §c§zoneinfo.ZoneInfo§/c§ instead of pytz for new code.",
  gotchas: [
    "Naive and aware datetimes cannot be compared or subtracted — Python raises §c§TypeError§/c§. Be consistent throughout",
    "§c§datetime.utcnow()§/c§ is deprecated in Python 3.12 — it returns a naive datetime despite the name. Use §c§datetime.now(UTC)§/c§",
    "§c§fromisoformat()§/c§ on Python ≤ 3.10 cannot parse arbitrary ISO 8601 strings (e.g. §c§'2024-11-15T10:30:00Z'§/c§ fails — the §c§Z§/c§ suffix is not supported until 3.11)"
  ],
  doc: "https://docs.python.org/3/library/datetime.html",
  example: String.raw`from datetime import datetime, date, timedelta, timezone, UTC  # UTC alias: Python 3.11+
from zoneinfo import ZoneInfo

# UTC alias (Python 3.11+) — shorter than timezone.utc
now = datetime.now(UTC)          # preferred
# datetime.utcnow()              # DEPRECATED in 3.12!
print(now.isoformat())           # "2024-...+00:00"

# Convert to local timezone
ist = ZoneInfo("Asia/Kolkata")
print(now.astimezone(ist).strftime("%Y-%m-%d %H:%M %Z"))

# fromisoformat — full ISO 8601 support in Python 3.11+
dt = datetime.fromisoformat("2024-11-15T10:30:00+05:30")  # OK in 3.11+
dt2 = datetime.fromisoformat("2024-11-15T10:30:00Z")      # OK in 3.11+ (Z=UTC)
# On Python 3.10: only isoformat()-produced strings work

# Arithmetic
deadline = now + timedelta(days=30, hours=8)
print((deadline - now).days)    # 30

# Date-only
today    = date.today()
birthday = date(1990, 3, 15)
print((today - birthday).days // 365, "years old")`
},
"text, time & numbers::regular expressions (re)": {
  summary: "Python's §c§re§/c§ module provides PCRE-like regex. Three anchoring levels: §c§re.match()§/c§ anchors to the START only; §c§re.fullmatch()§/c§ anchors both START and END (use for validation); §c§re.search()§/c§ matches anywhere. Group syntax: §c§(...)§/c§ capturing, §c§(?:...)§/c§ non-capturing (no group number assigned), §c§(?P&lt;name&gt;...)§/c§ named. Lookarounds: §c§(?=...)§/c§ positive lookahead, §c§(?!...)§/c§ negative lookahead, §c§(?&lt;=...)§/c§ positive lookbehind, §c§(?&lt;!...)§/c§ negative lookbehind — all are zero-width (they match a position, not characters). Lookbehind patterns must be fixed-width. In §c§re.sub()§/c§ replacement strings, §c§\\g&lt;name&gt;§/c§ references a named group and §c§\\g&lt;0&gt;§/c§ substitutes the entire match. Match objects always evaluate as §c§True§/c§ — enables the walrus pattern. Atomic groups §c§(?&gt;...)§/c§ (Python 3.11+) prevent backtracking.",
  when_to_use: "Compile with §c§re.compile()§/c§ when using a pattern multiple times. Use named groups for readability. Use §c§re.VERBOSE§/c§ for complex patterns with comments. Use §c§re.fullmatch()§/c§ when the entire string must match (not just the start).",
  gotchas: [
    "§c§re.match()§/c§ only anchors the START — §c§re.match(r'\\d+', '123abc')§/c§ succeeds! Use §c§re.fullmatch()§/c§ to require the entire string to match",
    "Greedy vs lazy: §c§.*§/c§ matches as much as possible; §c§.*?§/c§ as little. On complex patterns greedy can cause catastrophic backtracking — use atomic groups §c§(?>...)§/c§ (3.11+) to prevent it",
    "§c§re.sub()§/c§ with a function argument — the function receives a match object, not the matched string"
  ],
  doc: "https://docs.python.org/3/library/re.html",
  example: String.raw`import re

# match vs fullmatch vs search
print(bool(re.match(r"\d+", "123abc")))     # True  (anchors start only)
print(bool(re.fullmatch(r"\d+", "123abc"))) # False (anchors both ends)
print(bool(re.search(r"\d+", "abc123")))    # True  (anywhere)

# Non-capturing group (?:...) — group but no group number
pat = re.compile(r"(?:Mr|Ms|Dr)\.\s+(\w+)")  # group 1 = name only
print(pat.search("Dr. Smith").group(1))     # "Smith"

# Lookahead / lookbehind — zero-width, no characters consumed
text = "100px 200em 300px"
# Positive lookahead: digits followed by "px"
print(re.findall(r"\d+(?=px)", text))       # ["100", "300"]
# Negative lookahead: digits NOT followed by "px"
print(re.findall(r"\d+(?!px|\d)", text))   # ["200"]
# Positive lookbehind: word after "Dr. "
print(re.search(r"(?<=Dr\.\s)\w+", "Dr. Watson").group())  # "Watson"
# Negative lookbehind: price NOT preceded by USD
# (\b stops it matching "0.00" inside "20.00")
print(re.findall(r"(?<!USD )\b\d+\.\d+", "10.00 USD 20.00")) # ["10.00"]

# Named groups + named backreference in re.sub()
date = "2024-11-15"
result = re.sub(
    r"(?P<y>\d{4})-(?P<m>\d{2})-(?P<d>\d{2})",
    r"\g<d>/\g<m>/\g<y>",   # \g<name> in replacement
    date)
print(result)  # "15/11/2024"

# Walrus pattern — match objects are always truthy
if m := re.search(r"line (\d+)", "Error on line 42"):
    print(m.group(1))  # "42"`
},
"text, time & numbers::statistics & random": {
  summary: "§c§statistics§/c§ covers the everyday measures: §c§fmean§/c§, §c§median§/c§, §c§mode§/c§, §c§stdev§/c§, §c§quantiles§/c§, §c§correlation§/c§, §c§linear_regression§/c§ and §c§NormalDist§/c§. §c§random§/c§ generates pseudo-random numbers: §c§randint§/c§, §c§uniform§/c§, §c§gauss§/c§, §c§choice§/c§, §c§choices§/c§ (repeats allowed), §c§sample§/c§ (no repeats) and §c§shuffle§/c§.",
  when_to_use: "Use §c§statistics§/c§ for small datasets when NumPy would be overkill. Use §c§median§/c§ when a few extreme values would distort the mean. Create your own §c§random.Random(seed)§/c§ for repeatable tests and simulations.",
  gotchas: [
    "Never use §c§random§/c§ for passwords, tokens or anything security-related. Use §c§secrets§/c§",
    "§c§shuffle()§/c§ changes the list and returns §c§None§/c§",
    "§c§stdev§/c§ is for a sample of the data and §c§pstdev§/c§ for the whole population",
    "§c§randint(1, 6)§/c§ includes 6, unlike §c§range(1, 6)§/c§"
  ],
  doc: "https://docs.python.org/3/library/statistics.html",
  example: String.raw`import random, statistics as st

times = [120, 135, 118, 122, 131, 940]       # ms, one outlier
print(st.fmean(times))                       # 261.0
print(st.median(times))                      # 126.5
q1, q2, q3 = st.quantiles(times, n=4)        # quartiles
print(q1 < q2 < q3)                          # True

# Do two things move together? (-1 to 1)
hours, marks = [1, 2, 3, 4], [50, 55, 65, 70]
print(round(st.correlation(hours, marks), 2))    # 0.99
slope, start = st.linear_regression(hours, marks)
print(slope, start)                          # 7.0 42.5

# Normal distribution
iq = st.NormalDist(mu=100, sigma=15)
print(f"{1 - iq.cdf(130):.1%} score above 130")  # 2.3% score above 130

# Repeatable randomness: your own generator with a seed
a, b = random.Random(7), random.Random(7)
print(a.random() == b.random())              # True

# Weighted choice, then count the results
rng = random.Random(1)
picks = rng.choices(["common", "rare"], weights=[95, 5], k=10_000)
print(0.04 < picks.count("rare") / 10_000 < 0.06)   # True

# Shuffle a copy, keep the original
cards = [1, 2, 3, 4]
shuffled = rng.sample(cards, k=len(cards))
print(cards)                                 # [1, 2, 3, 4]`
},
"text, time & numbers::secrets, hashlib & uuid": {
  summary: "§c§secrets§/c§ produces random values that can't be predicted, for tokens, passwords and keys. §c§hashlib§/c§ calculates fingerprints (hashes) of data: use SHA-256 or BLAKE2 for checksums, and §c§scrypt§/c§ for passwords. §c§uuid§/c§ creates unique IDs; §c§uuid7()§/c§ (3.14+) starts with the time, so the IDs sort in creation order.",
  when_to_use: "Use §c§secrets.token_urlsafe()§/c§ for API keys and reset links. Use §c§hashlib.file_digest()§/c§ (3.11+) to verify downloads or find duplicate files. Use §c§uuid7§/c§ for database keys, because new rows go at the end of the index.",
  gotchas: [
    "Never store passwords as plain SHA-256: it's so fast that they can be guessed. Use §c§hashlib.scrypt§/c§, or a package such as §c§argon2-cffi§/c§",
    "MD5 and SHA-1 are broken for security. They're only acceptable for non-security checksums",
    "Compare tokens with §c§secrets.compare_digest()§/c§. §c§==§/c§ can leak information through its timing",
    "A §c§uuid7§/c§ shows when it was created. Use §c§uuid4§/c§ if that should stay private"
  ],
  doc: "https://docs.python.org/3/library/secrets.html",
  example: String.raw`import hashlib, secrets, string, uuid

# API key and a readable password
api_key = secrets.token_urlsafe(32)
print(len(api_key))                         # 43
alphabet = string.ascii_letters + string.digits
password = "".join(secrets.choice(alphabet) for _ in range(16))
print(len(password))                        # 16

# Verify a download (3.11+)
with open("file.bin", "wb") as f: f.write(b"data" * 1000)
with open("file.bin", "rb") as f:
    digest = hashlib.file_digest(f, "sha256").hexdigest()
print(digest == hashlib.sha256(b"data" * 1000).hexdigest())  # True

# Store passwords: random salt + a deliberately slow hash
def hash_password(pw: str) -> bytes:
    salt = secrets.token_bytes(16)
    return salt + hashlib.scrypt(pw.encode(), salt=salt,
                                 n=2**14, r=8, p=1)

def check_password(pw: str, stored: bytes) -> bool:
    salt, expected = stored[:16], stored[16:]
    actual = hashlib.scrypt(pw.encode(), salt=salt, n=2**14, r=8, p=1)
    return secrets.compare_digest(actual, expected)

saved = hash_password("hunter2")
print(check_password("hunter2", saved))     # True
print(check_password("wrong", saved))       # False

# uuid7 sorts by creation time (Python 3.14+)
ids = [uuid.uuid7() for _ in range(3)]
print(ids == sorted(ids))                   # True
# The same input always gives the same ID
print(uuid.uuid5(uuid.NAMESPACE_URL, "https://python.org").version)  # 5`
},

// ── logging & debugging ─────────────────────────────────────────
"logging & debugging::logging": {
  summary: "Python's logging module provides a hierarchical, configurable system. Levels: §c§DEBUG < INFO < WARNING < ERROR < CRITICAL§/c§. Always use §c§logging.getLogger(__name__)§/c§ in modules. §c§logging.basicConfig(force=True)§/c§ (Python 3.8+) re-configures even if handlers are already attached — without §c§force=True§/c§, §c§basicConfig()§/c§ silently does nothing if any handler exists. §c§QueueHandler§/c§ + §c§QueueListener§/c§ is the recommended production pattern: logging calls push to a queue (fast, non-blocking) while a background thread drains it to the actual handlers — preventing slow handlers (file rotation, SMTP) from blocking web-serving threads. Always use §c§%s§/c§ lazy formatting in log calls — f-strings evaluate eagerly even if the message is never emitted.",
  when_to_use: "Configure the root logger in application entry points using §c§dictConfig§/c§. Library code should only add a §c§NullHandler§/c§. Use §c§logging.config.dictConfig()§/c§ for production configuration. Use lazy formatting: §c§log.debug('value: %s', val)§/c§ not f-strings — the f-string evaluates even if the message won't be logged.",
  gotchas: [
    "§c§logging.basicConfig()§/c§ has no effect if the root logger already has handlers — pass §c§force=True§/c§ (Python 3.8+) to override, or call it before any other logging code",
    "Always use §c§%s§/c§ lazy formatting in log calls — f-strings evaluate eagerly even if the message is never emitted"
  ],
  doc: "https://docs.python.org/3/library/logging.html",
  example: String.raw`import logging, logging.config, logging.handlers, queue

# Module-level logger (use in all modules)
log = logging.getLogger(__name__)

# basicConfig with force=True — re-configures existing setup
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(name)s %(levelname)s %(message)s",
    force=True   # without this, silently no-ops if handlers exist!
)

# Production: QueueHandler + QueueListener (non-blocking)
log_queue = queue.Queue(-1)   # unbounded
queue_handler = logging.handlers.QueueHandler(log_queue)

file_handler = logging.handlers.RotatingFileHandler(
    "app.log", maxBytes=10_485_760, backupCount=5)
file_handler.setFormatter(
    logging.Formatter("%(asctime)s %(levelname)s %(message)s"))

# Listener runs in background thread — file writes don't block callers
listener = logging.handlers.QueueListener(
    log_queue, file_handler, respect_handler_level=True)
listener.start()   # starts background thread

# Route root logger to queue (fast, non-blocking)
logging.getLogger().handlers = [queue_handler]

# Lazy %s formatting — NOT f-strings
log.info("User %s logged in from %s", "alice", "192.0.2.1")
try:
    1 / 0
except ZeroDivisionError:
    log.exception("Calculation failed")   # adds the traceback

# listener.stop() on shutdown to flush queue`
},
"logging & debugging::debugging with pdb": {
  summary: "§c§breakpoint()§/c§ pauses the program at that line and opens §c§pdb§/c§, where you can look at variables, run code and step line by line. §c§python -m pdb script.py§/c§ debugs a script without editing it, and post-mortem mode inspects a crash after it happens. Python 3.14 can attach to a process that's already running with §c§python -m pdb -p PID§/c§.",
  when_to_use: "Use §c§print(f\"{x=}\")§/c§ for a quick look, §c§breakpoint()§/c§ when you don't know what is wrong yet, and logging for anything that should stay in the code. IDE breakpoints do the same with a visual interface.",
  gotchas: [
    "Remove §c§breakpoint()§/c§ before you commit: in a service or CI job the program just waits. §c§PYTHONBREAKPOINT=0§/c§ turns them all off",
    "A variable named like a command (§c§n§/c§, §c§c§/c§, §c§l§/c§) needs §c§p n§/c§ or §c§!n§/c§, otherwise pdb runs the command",
    "§c§python -m pdb -p PID§/c§ usually needs administrator rights, and both sides must run the same Python version (3.14 or later)"
  ],
  doc: "https://docs.python.org/3/library/pdb.html",
  example: String.raw`import traceback

def average(nums):
    return sum(nums) / len(nums)

# Quick look without a debugger
x = [1, 2, 3]
print(f"{average(x)=}")            # average(x)=2.0

# Pause only in the interesting case
for i, row in enumerate([[1], [2, 3]]):
    if not row:
        breakpoint()               # opens (Pdb) here
    average(row)

# Read a crash from the bottom up
try:
    average([])
except ZeroDivisionError as e:
    last = traceback.extract_tb(e.__traceback__)[-1]
    print(last.name, "->", e)      # average -> division by zero

# ── (Pdb) commands ───────────────────────────────────
#   n / s / r / c   next, step into, return, continue
#   p expr          print a value      a   function arguments
#   l / ll          code around here / the whole function
#   w / u / d       call stack, move up, move down
#   b file.py:42, x > 5    breakpoint with a condition
#   interact        a full Python prompt with these variables

# ── From the terminal ────────────────────────────────
#   python -m pdb script.py               start paused
#   python -m pdb -c continue script.py   stop at the crash
#   python -m pdb -p 12345                running program (3.14+)
#   python -X dev script.py               extra warnings and checks
#   PYTHONBREAKPOINT=0 python script.py   ignore breakpoint()`
},

});
