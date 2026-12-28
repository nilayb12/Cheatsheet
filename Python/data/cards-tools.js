// Python Cheatsheet — card details for the Tooling & Libraries page
// "example" uses String.raw, so backslashes (\n, \d) stay exactly as typed. Text with a
// backtick or ${ needs a normal template literal instead. §c§ … §/c§ marks inline code.

window.CARD_DATA = Object.assign(window.CARD_DATA || {}, {

// ── web & data ──────────────────────────────────────────────────
"web & data::requests": {
  summary: "§c§requests§/c§ is the standard Python HTTP client. §c§requests.get§/c§ / §c§post§/c§ / §c§put§/c§ / §c§delete§/c§ / §c§patch()§/c§ are convenience methods. Response: §c§r.status_code§/c§, §c§r.json()§/c§, §c§r.text§/c§, §c§r.content§/c§ (bytes), §c§r.headers§/c§. §c§r.raise_for_status()§/c§ raises §c§HTTPError§/c§ for 4xx/5xx. Sessions reuse TCP connections and persist headers/cookies. Always set §c§timeout=§/c§ to prevent indefinite blocking.",
  when_to_use: "Use §c§requests.Session()§/c§ when making multiple requests to the same host — TCP connection reuse. Always pass §c§timeout=(connect, read)§/c§ as a tuple. Use §c§HTTPAdapter§/c§ with §c§Retry§/c§ for automatic retry. Use §c§stream=True§/c§ and §c§iter_content()§/c§ for large downloads.",
  gotchas: [
    "§c§requests§/c§ has NO default timeout — a slow server can hang forever. Always pass §c§timeout=(5, 30)§/c§",
    "§c§stream=True§/c§ keeps the connection open — use it as a context manager to ensure it closes"
  ],
  doc: "https://requests.readthedocs.io/en/latest/user/quickstart/",
  example: String.raw`import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

session = requests.Session()
retry = Retry(total=3, backoff_factor=0.3,
              status_forcelist=[429,500,502,503,504])
adapter = HTTPAdapter(max_retries=retry)
session.mount("https://", adapter)
session.mount("http://", adapter)
session.headers.update({"Authorization":"Bearer TOKEN"})

# GET with params
r = session.get(
    "https://api.example.com/users",
    params={"page":1,"per_page":100},
    timeout=(5, 30)    # (connect, read) seconds
)
r.raise_for_status()   # HTTPError for 4xx/5xx
users = r.json()

# POST JSON
resp = session.post(
    "https://api.example.com/users",
    json={"name":"Alice","email":"alice@example.com"},
    timeout=(5, 30)
)
resp.raise_for_status()
created = resp.json()

# Stream large download
with session.get("https://example.com/big.zip",
                 stream=True, timeout=(5,60)) as r:
    r.raise_for_status()
    with open("big.zip","wb") as f:
        for chunk in r.iter_content(8192):
            f.write(chunk)`
},
"web & data::httpx": {
  summary: "§c§httpx§/c§ is an HTTP client with nearly the same interface as §c§requests§/c§, plus async support, optional HTTP/2 and a default timeout of 5 seconds. Use §c§Client§/c§ for normal code and §c§AsyncClient§/c§ inside §c§async def§/c§. Both reuse connections, so create one and share it.",
  when_to_use: "Use it when you need many requests at once, when you're already in async code (FastAPI, bots), or when you want HTTP/2. §c§requests§/c§ is still a fine choice for simple scripts.",
  gotchas: [
    "Redirects are not followed by default, unlike in §c§requests§/c§. Pass §c§follow_redirects=True§/c§",
    "Create one client and reuse it. A new client per request loses connection reuse and is much slower",
    "§c§httpx.get()§/c§ inside §c§async def§/c§ blocks the event loop. Use §c§AsyncClient§/c§ with §c§await§/c§",
    "§c§raise_for_status()§/c§ is still needed: a 404 or 500 response is not an error by itself"
  ],
  doc: "https://www.python-httpx.org/",
  example: String.raw`import asyncio, httpx

# A fake server, so this example runs without a network
def handler(request: httpx.Request) -> httpx.Response:
    if request.url.path == "/missing":
        return httpx.Response(404)
    return httpx.Response(200, json={"path": request.url.path,
                                     "page": request.url.params.get("page")})
transport = httpx.MockTransport(handler)      # leave out in real code

# One shared client with common settings
with httpx.Client(transport=transport,
                  base_url="https://api.example.com",
                  headers={"Authorization": "Bearer TOKEN"},
                  timeout=httpx.Timeout(10, connect=5),
                  follow_redirects=True) as client:
    r = client.get("/users", params={"page": 2})
    r.raise_for_status()
    print(r.json())             # {'path': '/users', 'page': '2'}

    try:
        client.get("/missing").raise_for_status()
    except httpx.HTTPStatusError as e:
        print(e.response.status_code)   # 404
    except httpx.RequestError as e:     # no connection, timeout …
        print("network problem", e)

# Many requests at once, at most 5 at a time
async def fetch_all(paths):
    limit = asyncio.Semaphore(5)
    async with httpx.AsyncClient(transport=transport,
                                 base_url="https://api.example.com") as client:
        async def one(path):
            async with limit:
                return (await client.get(path)).json()["path"]
        return await asyncio.gather(*(one(p) for p in paths))

print(asyncio.run(fetch_all(["/a", "/b", "/c"])))   # ['/a', '/b', '/c']`
},
"web & data::pydantic": {
  summary: "Pydantic v2 (2023, Rust-powered, 5-50x faster than v1) validates data using Python type annotations. §c§BaseModel§/c§ subclasses define schemas. §c§model_validate()§/c§ validates from dict/object. §c§model_dump()§/c§ serialises. §c§model_dump(mode='json')§/c§ gives JSON-serialisable output. §c§field_validator§/c§, §c§model_validator§/c§, §c§computed_field§/c§ for custom logic. §c§ConfigDict§/c§ controls behaviour.",
  when_to_use: "Use Pydantic for API request/response models, config parsing, and any external data. Use §c§model_validate(dict)§/c§ not direct construction for external data. Use §c§ConfigDict(strict=True)§/c§ to disable type coercion. Use §c§computed_field§/c§ for derived properties included in serialisation.",
  gotchas: [
    "Pydantic v2 has breaking changes from v1 — §c§.dict()§/c§ is deprecated (use §c§.model_dump()§/c§), §c§.parse_obj()§/c§ is deprecated (use §c§.model_validate()§/c§)",
    "By default Pydantic coerces types: §c§'42'§/c§ is accepted for §c§int§/c§. Use §c§ConfigDict(strict=True)§/c§ to disable coercion"
  ],
  doc: "https://docs.pydantic.dev/latest/concepts/models/",
  example: String.raw`from pydantic import (BaseModel, Field, field_validator,
                        model_validator, computed_field, ConfigDict)
from typing import Annotated
from datetime import datetime, UTC

PositiveInt = Annotated[int, Field(gt=0)]

class Address(BaseModel):
    street: str; city: str; postcode: str

class User(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    id:         PositiveInt
    name:       str = Field(min_length=2, max_length=100)
    email:      str = Field(pattern=r"^[\w.+-]+@[\w-]+\.[\w.]+$")
    age:        int = Field(ge=0, le=150)
    address:    Address
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

    @field_validator("name")
    @classmethod
    def titlecase_name(cls, v: str) -> str:
        return v.title()

    @computed_field
    @property
    def is_adult(self) -> bool:
        return self.age >= 18

user = User.model_validate({
    "id": 1, "name": "alice smith", "email": "alice@example.com",
    "age": 30, "address": {"street":"123 Main","city":"Delhi","postcode":"110001"}
})
print(user.name)           # 'Alice Smith'
print(user.is_adult)       # True
print(user.model_dump(mode="json"))`
},
"web & data::sqlalchemy": {
  summary: "SQLAlchemy provides Core (SQL expression language) and ORM (object-relational mapping). Since version 2.0 both share one style: §c§Session.execute(select(Model))§/c§. Models inherit from §c§Base = DeclarativeBase()§/c§. Relationships use §c§Mapped[]§/c§ type annotations. Async support via §c§create_async_engine§/c§ and §c§AsyncSession§/c§. §c§selectinload()§/c§ / §c§joinedload()§/c§ for eager loading to avoid N+1 queries.",
  when_to_use: "Use ORM for application-level CRUD. Use Core for bulk operations and complex SQL. Use §c§with Session() as session:§/c§ to auto-close. Use §c§selectinload()§/c§ for relationships to avoid N+1. Use alembic for schema migrations.",
  gotchas: [
    "Lazy loading (default) triggers new SQL when accessing a relationship outside a session — causes §c§DetachedInstanceError§/c§. Use eager loading or access inside session",
    "Write queries as §c§session.execute(select(Model))§/c§. The older §c§session.query(Model)§/c§ still works, but the docs class it as legacy"
  ],
  doc: "https://docs.sqlalchemy.org/en/21/orm/quickstart.html",
  example: String.raw`from sqlalchemy import create_engine, select, String, Integer, ForeignKey
from sqlalchemy.orm import (DeclarativeBase, Mapped, mapped_column,
                              relationship, Session, selectinload)
from typing import List, Optional

class Base(DeclarativeBase): pass

class Dept(Base):
    __tablename__ = "depts"
    id:    Mapped[int] = mapped_column(primary_key=True)
    name:  Mapped[str] = mapped_column(String(100), unique=True)
    emps:  Mapped[List["Emp"]] = relationship(back_populates="dept")

class Emp(Base):
    __tablename__ = "emps"
    id:      Mapped[int]           = mapped_column(primary_key=True)
    name:    Mapped[str]           = mapped_column(String(100))
    salary:  Mapped[Optional[int]] = mapped_column(Integer)
    dept_id: Mapped[int]           = mapped_column(ForeignKey("depts.id"))
    dept:    Mapped["Dept"]        = relationship(back_populates="emps")

engine = create_engine("sqlite:///:memory:")   # file: "sqlite:///app.db"
Base.metadata.create_all(engine)

with Session(engine) as s:
    eng = Dept(name="Engineering")
    s.add(eng); s.flush()
    s.add(Emp(name="Alice", salary=95000, dept_id=eng.id))
    s.commit()

    # Eager loading — no N+1
    stmt = (select(Dept)
            .options(selectinload(Dept.emps))
            .where(Dept.name == "Engineering"))
    dept = s.execute(stmt).scalar_one()
    for e in dept.emps:
        print(e.name, e.salary)`
},

// ── testing ─────────────────────────────────────────────────────
"testing::pytest": {
  summary: "pytest is Python's most popular test framework. Tests are functions starting with §c§test_§/c§. §c§assert§/c§ statements work natively. Fixtures (§c§@pytest.fixture§/c§) provide reusable setup with dependency injection. Parametrisation (§c§@pytest.mark.parametrize§/c§) runs one test with multiple inputs. Built-in fixtures: §c§tmp_path§/c§, §c§monkeypatch§/c§, §c§capsys§/c§, §c§capfd§/c§. §c§conftest.py§/c§ shares fixtures across files.",
  when_to_use: "Use §c§scope='session'§/c§ for expensive setup (DB connections) shared across all tests. Use §c§scope='function'§/c§ (default) for isolation. Use §c§pytest.approx()§/c§ for float comparisons. Use §c§monkeypatch.setenv()§/c§ for environment variables. Use §c§tmp_path§/c§ for temporary files.",
  gotchas: [
    "Fixtures are injected by name — the fixture function name must match the test parameter name exactly",
    "pytest.raises(ExcType) is a context manager — put only the raising line inside it, not cleanup code"
  ],
  doc: "https://docs.pytest.org/en/stable/how-to/index.html",
  example: String.raw`# conftest.py
import pytest
from myapp import create_app, db as _db

@pytest.fixture(scope="session")
def app():
    app = create_app(testing=True)
    with app.app_context():
        _db.create_all()
        yield app
        _db.drop_all()

@pytest.fixture
def client(app):
    return app.test_client()

# test_calc.py
import pytest

@pytest.mark.parametrize("a,b,expected", [
    (1,2,3),(0,0,0),(-1,1,0),(100,-50,50)
])
def test_add(a, b, expected):
    assert add(a, b) == expected

def test_divide_by_zero():
    with pytest.raises(ZeroDivisionError, match="division by zero"):
        divide(10, 0)

def test_float():
    assert 0.1 + 0.2 == pytest.approx(0.3)

def test_env(monkeypatch, tmp_path):
    monkeypatch.setenv("API_KEY","test-key-123")
    cfg = tmp_path / "config.json"
    cfg.write_text('{"debug":true}')
    result = load_config(cfg)
    assert result["debug"] is True

@pytest.mark.slow     # custom mark — run with -m slow
def test_expensive():
    assert big_computation() > 0`
},
"testing::unittest & mock": {
  summary: "§c§unittest§/c§ is Python's built-in xUnit-style test framework. Tests are methods in §c§TestCase§/c§ subclasses starting with §c§test_§/c§. §c§setUp()§/c§ / §c§tearDown()§/c§ run before/after each test. §c§setUpClass()§/c§ / §c§tearDownClass()§/c§ are class-level. Key assertions: §c§assertEqual§/c§, §c§assertTrue§/c§, §c§assertRaises§/c§, §c§assertAlmostEqual§/c§, §c§assertIn§/c§, §c§assertIsNone§/c§. §c§unittest.mock§/c§ provides §c§Mock§/c§, §c§MagicMock§/c§, §c§patch§/c§, §c§patch.object§/c§.",
  when_to_use: "Use §c§unittest§/c§ for xUnit-style testing (enterprise/legacy codebases). For new projects prefer pytest. §c§unittest.mock§/c§ is excellent regardless of test runner. Use §c§patch()§/c§ as a context manager or decorator for clean, scoped mocking.",
  gotchas: [
    "Test methods MUST start with test_ — other methods are silently ignored",
    "assertAlmostEqual checks 7 decimal places by default — use places= or delta= for different precision"
  ],
  doc: "https://docs.python.org/3/library/unittest.html",
  example: String.raw`import unittest
from unittest.mock import patch, MagicMock

class CalculatorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.calc = Calculator()

    def setUp(self):
        self.calc.reset()

    def test_add(self):
        self.assertEqual(self.calc.add(2,3), 5)

    def test_divide_by_zero(self):
        with self.assertRaises(ZeroDivisionError):
            self.calc.divide(10, 0)

    def test_float(self):
        self.assertAlmostEqual(0.1+0.2, 0.3, places=7)

    def test_with_mock(self):
        with patch("mymodule.requests.get") as mock_get:
            mock_get.return_value = MagicMock(
                status_code=200,
                json=lambda: {"result": 42}
            )
            result = self.calc.fetch_remote("http://api.test")
            mock_get.assert_called_once_with("http://api.test")
            self.assertEqual(result, 42)

if __name__ == "__main__":
    unittest.main(verbosity=2)`
},

// ── project setup ───────────────────────────────────────────────
"project setup::venv, pip, uv & pyproject.toml": {
  summary: "§c§venv§/c§ creates isolated Python environments so project dependencies don't conflict with each other or the system Python. Activate with §c§source .venv/bin/activate§/c§ (Unix) or §c§.venv\\Scripts\\activate§/c§ (Windows); deactivate with §c§deactivate§/c§. §c§pip install§/c§ installs into the active environment. §c§pip freeze§/c§ outputs pinned versions; §c§pip install -r requirements.txt§/c§ reproduces them. §c§pip install -e .§/c§ installs the current project in editable mode — changes to source take effect immediately without reinstalling. §c§pyproject.toml§/c§ (PEP 518/621) is the modern single-file standard for project metadata, build system config, and tool settings, replacing §c§setup.py§/c§ + §c§setup.cfg§/c§. §c§uv§/c§ (Astral, 2024) is a Rust-powered drop-in replacement for §c§pip§/c§ + §c§venv§/c§ that is 10-100x faster — it also manages Python versions, creates lock files (§c§uv.lock§/c§), and can scaffold new projects.",
  when_to_use: "Always use a virtual environment — one per project, usually in a §c§.venv/§/c§ folder that you add to §c§.gitignore§/c§. Use §c§pyproject.toml§/c§ for any project you might share or deploy — it replaces §c§setup.py§/c§, §c§setup.cfg§/c§, and §c§MANIFEST.in§/c§. Use §c§uv§/c§ for new projects or anywhere install speed matters (CI pipelines, Docker builds). Use §c§pip install -e .§/c§ during development of a library so imports always reflect the latest source.",
  gotchas: [
    "Never §c§pip install§/c§ without an active virtual environment — you will pollute the system Python and cause hard-to-debug conflicts",
    "Committing §c§requirements.txt§/c§ without pinning exact versions (§c§pip freeze§/c§) causes non-reproducible installs — use a lock file or pin everything",
    "§c§uv.lock§/c§ should be committed to version control; §c§.venv/§/c§ should not"
  ],
  doc: "https://packaging.python.org/en/latest/guides/writing-pyproject-toml/",
  example: String.raw`# ── venv (built-in) ──────────────────────────────────
python -m venv .venv             # create virtual environment
source .venv/bin/activate        # Unix/macOS
# .venv\Scripts\activate         # Windows

pip install requests pandas      # install into active env
pip install -e .                 # editable install (dev mode)
pip freeze > requirements.txt    # pin all installed versions
pip install -r requirements.txt  # reproduce environment
deactivate                       # exit virtual environment

# ── pyproject.toml (PEP 518 / 621) ──────────────────
[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"

[project]
name = "my-package"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = ["requests>=2.28", "pandas>=2.0"]

[project.optional-dependencies]
dev = ["pytest", "ruff", "mypy"]

[tool.ruff]        # tool-specific config lives here
line-length = 88

# ── uv (fast modern alternative) ────────────────────
# Install: curl -LsSf https://astral.sh/uv/install.sh | sh
uv init my-project           # scaffold + pyproject.toml
uv add requests pandas       # add deps (updates uv.lock)
uv add --dev pytest ruff     # dev-only deps
uv run python main.py        # run in managed env
uv sync                      # install exact lock file versions
uv pip install -r req.txt    # drop-in pip replacement`
},
"project setup::ruff & mypy": {
  summary: "Ruff is a very fast linter and formatter that replaces Flake8, isort, Black and pyupgrade. It finds unused imports, likely bugs and outdated syntax, and fixes many of them itself. §c§mypy§/c§ reads your type hints and reports mistakes such as passing a §c§str§/c§ where an §c§int§/c§ is expected, without running the code.",
  when_to_use: "Add both at the start of a project and run them before every commit (with §c§pre-commit§/c§) and in CI. In an existing project, start with Ruff's default rules and mypy without §c§strict§/c§, then tighten them step by step.",
  gotchas: [
    "§c§--fix§/c§ only applies safe fixes. §c§--unsafe-fixes§/c§ can change what the code does, so review the result",
    "Silence one line with the exact code, §c§# noqa: B006§/c§ or §c§# type: ignore[arg-type]§/c§, so other problems still show",
    "mypy skips functions without type hints unless you turn on §c§strict§/c§ or §c§check_untyped_defs§/c§",
    "Pin the versions: a new release can add rules and make CI fail"
  ],
  doc: "https://docs.astral.sh/ruff/",
  example: String.raw`# ── Everyday commands ────────────────────────────────
uv add --dev ruff mypy pre-commit
ruff check .                 # lint
ruff check --fix .           # lint and fix
ruff format --check .        # is everything formatted? (for CI)
mypy src/                    # type-check

# ── pyproject.toml ───────────────────────────────────
[tool.ruff]
line-length = 88
target-version = "py314"     # oldest version you support

[tool.ruff.lint]
extend-select = [
    "B",     # flake8-bugbear: likely bugs
    "UP",    # pyupgrade: newer syntax
    "SIM",   # simpler code
    "S",     # security problems
]
[tool.ruff.lint.per-file-ignores]
"tests/*" = ["S101"]         # allow assert in tests

[tool.mypy]
strict = true
python_version = "3.14"
[[tool.mypy.overrides]]
module = "untyped_package.*"
ignore_missing_imports = true

# ── .pre-commit-config.yaml ──────────────────────────
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.17.8
    hooks:
      - id: ruff-check
        args: [--fix]
      - id: ruff-format

# Then, once per clone:
pre-commit install`
},

});
