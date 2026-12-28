// Python Cheatsheet — card details for the Advanced Python page
// "example" uses String.raw, so backslashes (\n, \d) stay exactly as typed. Text with a
// backtick or ${ needs a normal template literal instead. §c§ … §/c§ marks inline code.

window.CARD_DATA = Object.assign(window.CARD_DATA || {}, {

// ── object-oriented python ──────────────────────────────────────
"object-oriented python::classes & inheritance": {
  summary: "Python classes support single and multiple inheritance, cooperative §c§super()§/c§, class/static methods, properties, slots, and ABCs. The Method Resolution Order (MRO) uses C3 linearisation. §c§@property§/c§ creates managed attributes without changing the calling interface. §c§__slots__§/c§ replaces the instance §c§__dict__§/c§ to reduce memory usage on classes with many instances. §c§__init_subclass__(cls, **kwargs)§/c§ is called on the base class whenever it is subclassed — a lightweight hook for registering or validating subclasses without needing a metaclass. Metaclasses (classes whose instances are classes) are the deepest customisation layer — use them only when §c§__init_subclass__§/c§, class decorators, or §c§__class_getitem__§/c§ are insufficient.",
  when_to_use: "Use §c§@property§/c§ to add computed attributes or validation without changing the public API. Use §c§@classmethod§/c§ for alternative constructors. Use §c§@staticmethod§/c§ for utility functions logically belonging to the class. Use §c§__slots__§/c§ when creating millions of instances.",
  gotchas: [
    "In multiple inheritance, every class should call §c§super().__init__()§/c§ for cooperative MRO to work correctly",
    "Defining §c§__slots__§/c§ prevents arbitrary attributes — instances can only have the declared attributes"
  ],
  doc: "https://docs.python.org/3/tutorial/classes.html",
  example: String.raw`class Animal:
    def __init__(self, name: str): self.name = name
    def speak(self) -> str: raise NotImplementedError

    # __init_subclass__ — runs when Animal is subclassed
    def __init_subclass__(cls, sound: str = "", **kw):
        super().__init_subclass__(**kw)
        cls._sound = sound  # auto-set on each subclass

class Dog(Animal, sound="Woof"):
    def speak(self): return f"{self.name}: {self._sound}"

class Cat(Animal, sound="Meow"):
    def speak(self): return f"{self.name}: {self._sound}"

print(Dog("Rex").speak())  # "Rex: Woof"

# @property — computed attribute
class Circle:
    def __init__(self, r): self._r = r
    @property
    def radius(self): return self._r
    @radius.setter
    def radius(self, v):
        if v < 0: raise ValueError("negative radius")
        self._r = v
    @property
    def area(self): return 3.14159 * self._r ** 2

# @classmethod alternative constructor
class Date:
    def __init__(self, y, m, d): self.y,self.m,self.d = y,m,d
    @classmethod
    def from_iso(cls, s: str):
        return cls(*map(int, s.split("-")))

print(Date.from_iso("2024-11-15").y)  # 2024

# Multiple inheritance — cooperative super()
class A:
    def method(self): return "A"
class B(A):
    def method(self): return "B→" + super().method()
class C(A):
    def method(self): return "C→" + super().method()
class D(B, C): pass  # MRO: D→B→C→A
print(D().method())  # "B→C→A"`
},
"object-oriented python::protocols & abstract classes": {
  summary: "Abstract base classes (§c§abc.ABC§/c§ + §c§@abstractmethod§/c§) enforce interface contracts at instantiation time. Protocols (§c§typing.Protocol§/c§, Python 3.8+) enable structural subtyping — a class satisfies a Protocol by having the right methods without inheriting from it. §c§@runtime_checkable§/c§ allows §c§isinstance()§/c§ checks at runtime.",
  when_to_use: "Use ABC for explicit inheritance hierarchies where you own all implementing classes. Use Protocol for duck-typed interfaces and third-party code. Protocols are preferred in modern Python for type safety without tight coupling.",
  gotchas: [
    "§c§isinstance(obj, MyProtocol)§/c§ only works if the Protocol is decorated §c§@runtime_checkable§/c§",
    "ABCs raise §c§TypeError§/c§ at instantiation (not class definition) if abstract methods are not overridden"
  ],
  doc: "https://docs.python.org/3/library/abc.html",
  example: String.raw`from abc import ABC, abstractmethod
from typing import Protocol, runtime_checkable
class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...
    @abstractmethod
    def perimeter(self) -> float: ...
    def describe(self) -> str: return f"area={self.area():.2f}"
class Circle(Shape):
    def __init__(self, r): self.r = r
    def area(self):      return 3.14159 * self.r**2
    def perimeter(self): return 2 * 3.14159 * self.r
@runtime_checkable
class Drawable(Protocol):
    def draw(self) -> None: ...
class Button:
    def draw(self): print("button")
def render_all(items: list[Drawable]):
    for item in items: item.draw()
render_all([Button()])
print(isinstance(Button(), Drawable))  # True`
},
"object-oriented python::dunder methods": {
  summary: "Special methods define how objects behave with Python built-in operations. §c§__repr__§/c§ for unambiguous repr (ideally eval-able). §c§__str__§/c§ for user-friendly string. §c§__len__§/c§, §c§__getitem__§/c§ / §c§__setitem__§/c§ / §c§__delitem__§/c§ for sequences/mappings. §c§__iter__§/c§ / §c§__next__§/c§ for iteration. §c§__call__§/c§ for callable objects. §c§__eq__§/c§ / §c§__hash__§/c§ for equality and hashing. §c§functools.total_ordering§/c§ derives comparison methods from §c§__eq__§/c§ + one comparison.",
  when_to_use: "Implement §c§__repr__§/c§ for all non-trivial classes. If you define §c§__eq__§/c§, also define §c§__hash__§/c§ (or set to §c§None§/c§ to make unhashable). Use §c§total_ordering§/c§ to avoid implementing all 6 comparison methods manually.",
  gotchas: [
    "Defining §c§__eq__§/c§ implicitly sets §c§__hash__ = None§/c§ — explicitly define §c§__hash__§/c§ if instances need to be in sets or as dict keys",
    "If only §c§__repr__§/c§ is defined, Python uses it for §c§str(obj)§/c§ too"
  ],
  doc: "https://docs.python.org/3/reference/datamodel.html#special-method-names",
  example: String.raw`from functools import total_ordering
@total_ordering
class Money:
    def __init__(self, amount: float, currency: str = "USD"):
        self.amount = round(amount, 2); self.currency = currency
    def __repr__(self):
        return f"Money({self.amount!r}, {self.currency!r})"
    def __str__(self):
        return f"{self.currency} {self.amount:.2f}"
    def __add__(self, other):
        if self.currency != other.currency: raise ValueError
        return Money(self.amount + other.amount, self.currency)
    def __eq__(self, other):
        if not isinstance(other, Money): return NotImplemented
        return (self.amount, self.currency) == (other.amount, other.currency)
    def __lt__(self, other):
        if self.currency != other.currency: raise ValueError
        return self.amount < other.amount
    def __hash__(self):    # must use the same fields as __eq__
        return hash((self.amount, self.currency))
a, b = Money(10.50), Money(5.25)
print(a + b)   # USD 15.75
print(a > b)   # True (total_ordering)
prices = {a, b}`
},
"object-oriented python::dataclasses": {
  summary: "§c§@dataclass§/c§ (Python 3.7+) auto-generates §c§__init__§/c§, §c§__repr__§/c§, §c§__eq__§/c§. Options: §c§frozen=True§/c§ (immutable + hashable), §c§order=True§/c§ (comparison methods), §c§slots=True§/c§ (Python 3.10+), §c§kw_only=True§/c§ (Python 3.10+). §c§KW_ONLY§/c§ sentinel (Python 3.10+) makes all subsequent fields keyword-only. §c§field()§/c§ customises per-field behaviour. §c§__post_init__§/c§ runs after §c§__init__§/c§ for validation. Python 3.13+: §c§copy.replace(obj, **changes)§/c§ is the new generic replacement function that works on dataclasses, namedtuples, and any class defining §c§__replace__()§/c§.",
  when_to_use: "Use §c§@dataclass§/c§ for DTOs, value objects, and structured data. Use §c§frozen=True§/c§ for immutable records. Use §c§field(default_factory=list)§/c§ for mutable defaults. Use §c§InitVar§/c§ for init-only parameters not stored as fields.",
  gotchas: [
    "§c§items: list = []§/c§ raises §c§ValueError§/c§ — mutable defaults must use §c§field(default_factory=list)§/c§",
    "Frozen and non-frozen dataclasses can't inherit from each other — Python raises §c§TypeError§/c§, even if the parent has no fields"
  ],
  doc: "https://docs.python.org/3/library/dataclasses.html",
  example: String.raw`from dataclasses import dataclass, field, KW_ONLY, replace
from typing import ClassVar
import copy

@dataclass(order=True, slots=True)   # slots=True: Python 3.10+
class Version:
    major: int
    minor: int = 0
    patch: int = 0
    _: KW_ONLY                        # 3.10+: all below are kw-only
    pre: str = field(default="", compare=False)
    _count: ClassVar[int] = 0

    def __post_init__(self):
        if self.major < 0: raise ValueError("major must be >= 0")
    def __str__(self) -> str:
        b = f"{self.major}.{self.minor}.{self.patch}"
        return f"{b}-{self.pre}" if self.pre else b

@dataclass(frozen=True)
class Point:
    x: float; y: float
    tags: tuple = field(default_factory=tuple)

v1 = Version(2, 1, 3)
v2 = Version(3, 0)
print(v1 < v2)                  # True (order=True)

p = Point(1.0, 2.0)
# dataclasses.replace() — all Python versions
p2 = replace(p, x=5.0)          # Point(x=5.0, y=2.0, tags=())
# copy.replace() — Python 3.13+ generic version
p3 = copy.replace(p, y=10.0)    # also works on namedtuples
seen = {p, p2, p3}              # hashable (frozen=True)`
},

// ── decorators & iterators ──────────────────────────────────────
"decorators & iterators::writing decorators": {
  summary: "A decorator is a callable that wraps a function. Always use §c§@functools.wraps(func)§/c§ inside to preserve §c§__name__§/c§, §c§__doc__§/c§. Parametrised decorators require three levels: factory→decorator→wrapper. Decorators are applied bottom-up at definition time — they run when the module is imported.",
  when_to_use: "Use decorators for cross-cutting concerns: logging, timing, retrying, caching, auth checks. For caching, use the ready-made §c§@functools.cache§/c§ (see functools). Compose decorators by stacking.",
  gotchas: [
    "Forgetting §c§@wraps(func)§/c§ breaks introspection — §c§decorated_func.__name__§/c§ returns the wrapper name",
    "Stacked decorators apply bottom-up: the decorator closest to the function runs first"
  ],
  doc: "https://docs.python.org/3/glossary.html#term-decorator",
  example: String.raw`import functools, time
def log_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print(f"Calling {func.__name__}")
        result = func(*args, **kwargs)
        return result
    return wrapper

def retry(max_attempts=3, delay=1.0, exceptions=(Exception,)):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(max_attempts):
                try:
                    return func(*args, **kwargs)
                except exceptions as e:
                    if attempt == max_attempts - 1: raise
                    time.sleep(delay * (2 ** attempt))
        return wrapper
    return decorator

@retry(max_attempts=3, delay=0.5, exceptions=(ConnectionError,))
@log_calls
def fetch(url: str) -> str:
    import urllib.request
    return urllib.request.urlopen(url).read().decode()

@log_calls
def add(a, b):
    """Add two numbers."""
    return a + b

print(add(2, 3))         # 5
print(add.__name__)      # add  (thanks to @wraps)`
},
"decorators & iterators::built-in decorators": {
  summary: "§c§@property§/c§ turns a method into a managed attribute. §c§@classmethod§/c§ receives the class instead of the instance. §c§@staticmethod§/c§ receives neither. §c§@functools.cached_property§/c§ (3.8+) computes a value once and stores it on the instance.",
  when_to_use: "Use §c§@property§/c§ to add validation or a computed value without changing how callers use it. Use §c§@classmethod§/c§ for alternative constructors like §c§from_json§/c§. Use §c§@cached_property§/c§ for expensive values that don't change.",
  gotchas: [
    "§c§@cached_property§/c§ has no lock since Python 3.12, so two threads can both compute the value. §c§@lru_cache§/c§ doesn't prevent that either — use your own §c§threading.Lock§/c§ if the work must run only once",
    "A cached value isn't updated when the data behind it changes. Delete it (§c§del obj.area§/c§) to compute it again"
  ],
  doc: "https://docs.python.org/3/library/functions.html#property",
  example: String.raw`import functools, math

class Circle:
    def __init__(self, r: float):
        self.radius = r                 # goes through the setter

    @property
    def radius(self) -> float: return self._r

    @radius.setter
    def radius(self, v: float):
        if v < 0: raise ValueError("negative radius")
        self._r = v
        self.__dict__.pop("area", None)  # forget the old area

    @functools.cached_property
    def area(self) -> float:
        print("Computing...")            # runs only once
        return math.pi * self._r ** 2

    @classmethod
    def from_diameter(cls, d: float) -> "Circle": return cls(d / 2)

    @staticmethod
    def is_valid(r: float) -> bool: return r >= 0

c = Circle(2)
print(round(c.area, 2))      # 12.57
print(round(c.area, 2))      # 12.57
c.radius = 1                 # clears the cached area
print(round(c.area, 2))      # 3.14
print(Circle.from_diameter(10).radius)  # 5.0
print(Circle.is_valid(-1))   # False`
},
"decorators & iterators::iterator protocol & send()": {
  summary: "An iterable has §c§__iter__§/c§, which returns an iterator. An iterator has §c§__next__§/c§, which returns the next value or raises §c§StopIteration§/c§. Generator functions write both for you. Generators also accept values through §c§send(value)§/c§, and §c§yield from§/c§ passes §c§send()§/c§ and §c§throw()§/c§ on to a sub-generator.",
  when_to_use: "Use a generator function unless you need extra methods or attributes on the iterator. Write §c§__iter__§/c§ as a generator to make your own class loopable. Use §c§itertools.islice(gen, n)§/c§ to take a few items from an endless generator.",
  gotchas: [
    "§c§StopIteration§/c§ raised inside a generator becomes §c§RuntimeError§/c§ in Python 3.7+ (PEP 479) — use §c§return§/c§ to end a generator",
    "An iterator can be used once; an iterable can be looped over again, because each loop asks it for a fresh iterator",
    "Call §c§next(gen)§/c§ once before the first §c§send()§/c§, so the generator reaches its first §c§yield§/c§"
  ],
  doc: "https://docs.python.org/3/library/stdtypes.html#iterator-types",
  example: String.raw`from itertools import islice

# Iterator class: __iter__ + __next__
class Countdown:
    def __init__(self, start): self.n = start
    def __iter__(self): return self
    def __next__(self):
        if self.n <= 0: raise StopIteration
        self.n -= 1
        return self.n + 1

print(list(Countdown(3)))              # [3, 2, 1]

# Iterable class: a fresh iterator for every loop
class Playlist:
    def __init__(self, *songs): self.songs = songs
    def __iter__(self): yield from self.songs

p = Playlist("a", "b")
print(list(p), list(p))                # ['a', 'b'] ['a', 'b']

# Take a few items from an endless generator
def integers(n=0):
    while True: yield n; n += 1
print(list(islice(integers(10), 5)))   # [10, 11, 12, 13, 14]

# send() — pass values in
def accumulator():
    total = 0
    while True:
        value = yield total
        if value is None: break
        total += value
acc = accumulator()
next(acc)              # run to the first yield
acc.send(10)
acc.send(20)
print(acc.send(5))     # 35

# Pipeline: each line flows through one at a time
import re
def read_lines(path):
    with open(path, encoding="utf-8") as f: yield from f
def grep(pattern, lines):
    return (l for l in lines if re.search(pattern, l))`
},

// ── type hints ──────────────────────────────────────────────────
"type hints::typing essentials": {
  summary: "Type hints (PEP 484) annotate code for static analysis by mypy/pyright. Python 3.9+: built-in generics §c§list[int]§/c§. Python 3.10+: §c§X | Y§/c§ union syntax. Python 3.12 (PEP 695): new §c§type§/c§ alias statement and §c§class Foo[T]:§/c§ generic class syntax. Python 3.13 (PEP 696): §c§TypeVar§/c§ now supports §c§default=§/c§. Python 3.13 (PEP 702): §c§@warnings.deprecated()§/c§ marks deprecations in the type system and at runtime. Python 3.13 (PEP 705): §c§typing.ReadOnly§/c§ marks §c§TypedDict§/c§ items read-only. Python 3.13 (PEP 742): §c§TypeIs§/c§ is a more intuitive alternative to §c§TypeGuard§/c§ for type narrowing. Not enforced at runtime — use Pydantic or beartype for that.",
  when_to_use: "On Python 3.13 and older, add §c§from __future__ import annotations§/c§ for forward references. Python 3.14+ evaluates annotations lazily, so it isn't needed there and is now deprecated. Use §c§TypeVar§/c§ for generic functions. Use §c§ParamSpec§/c§ for type-safe decorator signatures. Use §c§TYPE_CHECKING§/c§ block to avoid circular imports at runtime.",
  gotchas: [
    "Type hints are NOT enforced at runtime — use pydantic or §c§beartype§/c§ for runtime validation",
    "Circular imports: put type-only imports under §c§if TYPE_CHECKING:§/c§. On Python 3.13 and older, also quote those names or use §c§from __future__ import annotations§/c§"
  ],
  doc: "https://docs.python.org/3/library/typing.html",
  example: String.raw`from collections.abc import Callable
from typing import TypeVar, TypedDict, TypeIs
from typing import ReadOnly   # Python 3.13+
import warnings, functools

# Python 3.12+ — type alias + generic syntax (PEP 695)
type Vector = list[float]         # new type statement

class Stack[T]:                   # generic class (PEP 695)
    def __init__(self) -> None: self._items: list[T] = []
    def push(self, item: T) -> None: self._items.append(item)
    def pop(self) -> T: return self._items.pop()

# TypeVar with default (Python 3.13+, PEP 696)
T = TypeVar("T", default=int)

# TypedDict with ReadOnly items (Python 3.13+, PEP 705)
class Config(TypedDict):
    host: str
    port: ReadOnly[int]           # type checkers reject mutation

# TypeIs — better narrowing than TypeGuard (Python 3.13+, PEP 742)
# The narrowed type must be a subtype of the input type
def is_str(val: object) -> TypeIs[str]:
    return isinstance(val, str)

# @deprecated (Python 3.13+, PEP 702)
@warnings.deprecated("Use new_func() instead")
def old_func(): pass

# ParamSpec for type-safe decorators
from typing import ParamSpec
P = ParamSpec("P")
def timed(func: Callable[P, T]) -> Callable[P, T]:
    @functools.wraps(func)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> T:
        import time; s = time.perf_counter()
        r = func(*args, **kwargs)
        print(f"{time.perf_counter()-s:.3f}s"); return r
    return wrapper`
},
"type hints::typing extras": {
  summary: "§c§Annotated[T, metadata]§/c§ (Python 3.9+, PEP 593) attaches arbitrary metadata to a type — used by Pydantic, FastAPI, and other frameworks for validation constraints. The type checker sees §c§T§/c§; the metadata is available at runtime via §c§typing.get_type_hints(include_extras=True)§/c§. §c§TypeAlias§/c§ (Python 3.10+, PEP 613) explicitly marks a variable as a type alias, preventing type checkers from treating it as an assignment. Python 3.12 introduced the §c§type§/c§ statement (PEP 695) as a cleaner syntax: §c§type Vector = list[float]§/c§. §c§TypeVarTuple§/c§ (Python 3.11+, PEP 646) enables variadic generics — functions or classes that are generic over an arbitrary number of types (e.g. typed §c§*args§/c§). §c§ParamSpec§/c§ (Python 3.10+, PEP 612) captures the full parameter specification of a callable for type-safe decorators. §c§TypeIs[T]§/c§ (Python 3.13+, PEP 742) is a narrowing-only form of type guard — stricter than §c§TypeGuard§/c§. Python 3.15 adds §c§closed=§/c§ and §c§extra_items=§/c§ to §c§TypedDict§/c§ (PEP 728), and §c§TypeForm§/c§ (PEP 747) for functions that take a type as an argument.",
  when_to_use: "Use §c§Annotated§/c§ to attach validation constraints, units, or documentation metadata to a type without losing the base type information. Use the §c§type§/c§ statement (3.12+) or §c§TypeAlias§/c§ (3.10+) to mark complex type aliases explicitly — bare assignments like §c§Vector = list[float]§/c§ are ambiguous to type checkers. Use §c§ParamSpec§/c§ when writing decorators that must preserve the wrapped function's full signature. Use §c§TypeVarTuple§/c§ for tuple-like generics where the number of type parameters varies.",
  gotchas: [
    "§c§Annotated§/c§ metadata is stripped by §c§get_type_hints()§/c§ by default — pass §c§include_extras=True§/c§ to retain it",
    "§c§TypeAlias§/c§ is deprecated in Python 3.12+ in favour of the §c§type§/c§ statement — use §c§type Alias = ...§/c§ in new 3.12+ code",
    "Type hints are NOT enforced at runtime regardless of these constructs — use Pydantic or §c§beartype§/c§ for runtime validation"
  ],
  doc: "https://docs.python.org/3/library/typing.html",
  example: String.raw`from typing import Annotated, TypeAlias, TypeVarTuple, Unpack, ParamSpec, TypeVar
from collections.abc import Callable

# Annotated — type + metadata (used by Pydantic, FastAPI, etc.)
Positive = Annotated[int, "must be > 0"]
Name     = Annotated[str, "max 100 chars"]

def create_user(age: Positive, name: Name) -> None: ...

# Access metadata at runtime
import typing
hints = typing.get_type_hints(create_user, include_extras=True)
print(hints["age"])       # Annotated[int, 'must be > 0']
print(hints["age"].__metadata__)  # ('must be > 0',)

# TypeAlias (3.10+) — explicit alias declaration
Vector: TypeAlias = list[float]

# type statement (3.12+) — cleaner syntax, lazy evaluation
# type Vector = list[float]
# type Matrix[T] = list[list[T]]  # generic alias

# ParamSpec — preserve decorator signature (3.10+)
P = ParamSpec("P")
T = TypeVar("T")

def logged(fn: Callable[P, T]) -> Callable[P, T]:
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> T:
        print(f"calling {fn.__name__}")
        return fn(*args, **kwargs)
    return wrapper

@logged
def add(x: int, y: int) -> int:  # signature fully preserved
    return x + y

# TypeVarTuple — variadic generics (3.11+)
Ts = TypeVarTuple("Ts")

def zip_map(fn: Callable[[*Ts], T], *args: *Ts) -> T:
    return fn(*args)

# TypeIs (3.13+) — narrowing type guard
from typing import TypeIs

def is_str(val: object) -> TypeIs[str]:
    return isinstance(val, str)

# TypedDict that allows no other keys (3.15+)
from typing import TypedDict
class Point(TypedDict, closed=True):
    x: int
    y: int

# TypeForm — "this argument is a type" (3.15+)
from typing import TypeForm, Any
def parse[V](tp: TypeForm[V], raw: Any) -> V: ...`
},
"type hints::lazy annotations": {
  summary: "Since Python 3.14 (PEP 649 and 749), annotations are stored and only evaluated when something asks for them. A class can refer to itself or to a class defined later without quotes, and annotations no longer slow down imports. §c§annotationlib§/c§ reads them in three formats: §c§VALUE§/c§ (real objects), §c§FORWARDREF§/c§ (placeholders for names that don't exist) and §c§STRING§/c§ (source text).",
  when_to_use: "You mostly get this for free: remove the quotes and the §c§from __future__ import annotations§/c§ line once you only support 3.14+. Use §c§annotationlib§/c§ when you write tools that read annotations, such as validators, dependency injection or documentation generators.",
  gotchas: [
    "Reading §c§func.__annotations__§/c§ still raises §c§NameError§/c§ if a name doesn't exist. Use §c§get_annotations(..., format=Format.FORWARDREF)§/c§ instead",
    "§c§from __future__ import annotations§/c§ still turns every annotation into a string. It's deprecated, and won't be removed before Python 3.13 reaches end of life in 2029",
    "Names imported only under §c§if TYPE_CHECKING:§/c§ don't exist at runtime, so libraries that read annotations can still fail on them"
  ],
  doc: "https://docs.python.org/3/library/annotationlib.html",
  example: String.raw`from annotationlib import get_annotations, Format

# No quotes needed for a class that refers to itself (3.14+)
class Node:
    def __init__(self, value: int, next: Node | None = None):
        self.value, self.next = value, next

# Or for names defined later in the file
def load(path: str) -> Config: ...
class Config: ...

print(get_annotations(load)["return"].__name__)   # Config

# A name that never exists
def broken(x: Missing) -> int: ...

try:
    broken.__annotations__
except NameError as e:
    print(e)                           # name 'Missing' is not defined

print(get_annotations(broken, format=Format.STRING))
# {'x': 'Missing', 'return': 'int'}

hints = get_annotations(broken, format=Format.FORWARDREF)
print(type(hints["x"]).__name__)       # ForwardRef
print(hints["return"])                 # <class 'int'>`
},

// ── concurrency ─────────────────────────────────────────────────
"concurrency::asyncio": {
  summary: "§c§asyncio§/c§ implements cooperative multitasking via an event loop. §c§async def§/c§ defines coroutines. §c§await§/c§ suspends until the awaitable completes. §c§asyncio.TaskGroup§/c§ (Python 3.11+) is the modern structured-concurrency primitive: it cancels all tasks if any fails and raises an §c§ExceptionGroup§/c§. §c§asyncio.gather()§/c§ is still fully supported, but it doesn't cancel the other tasks when one fails, so the docs suggest §c§TaskGroup§/c§ for stronger safety. §c§asyncio.timeout()§/c§ added in Python 3.11. Python 3.15 adds §c§TaskGroup.cancel()§/c§ to stop a group early. Critical: §c§TaskGroup§/c§ and §c§timeout()§/c§ use cancellation internally — never swallow §c§CancelledError§/c§ inside a task group.",
  when_to_use: "Use asyncio for I/O-bound concurrency. Use §c§asyncio.gather()§/c§ when you just want a list of results in order. Use §c§asyncio.Semaphore§/c§ to throttle concurrent operations. Use §c§TaskGroup§/c§ (Python 3.11+) for structured concurrency with automatic cancellation on error.",
  gotchas: [
    "Calling blocking functions (§c§time.sleep§/c§, §c§requests.get§/c§) inside async code blocks the entire event loop — use §c§await asyncio.sleep()§/c§ and aiohttp",
    "Never swallow §c§asyncio.CancelledError§/c§ inside a TaskGroup — structured cancellation depends on it propagating correctly",
    "If one task in §c§asyncio.gather()§/c§ raises, the others keep running in the background — §c§TaskGroup§/c§ cancels them",
    "Stuck program? §c§python -m asyncio ps PID§/c§ lists the running tasks and §c§pstree PID§/c§ shows what each one waits for (Python 3.14+)"
  ],
  doc: "https://docs.python.org/3/library/asyncio.html",
  example: String.raw`import asyncio

async def fetch(name: str, delay: float) -> str:
    await asyncio.sleep(delay)
    return f"{name}: done"

# TaskGroup (Python 3.11+) — preferred structured concurrency
async def with_taskgroup():
    async with asyncio.TaskGroup() as tg:
        t1 = tg.create_task(fetch("A", 1.0))
        t2 = tg.create_task(fetch("B", 0.5))
    return [t1.result(), t2.result()]

# asyncio.timeout() (Python 3.11+)
async def with_timeout():
    try:
        async with asyncio.timeout(5.0):
            return await fetch("slow", 10)
    except TimeoutError:
        return None

# Queue — async producer/consumer
async def producer_consumer():
    q = asyncio.Queue(maxsize=10)
    async def produce():
        for i in range(5):
            await q.put(i);  await asyncio.sleep(0)
        await q.put(None)   # sentinel
    async def consume():
        while (item := await q.get()) is not None:
            print(f"got {item}"); q.task_done()
    async with asyncio.TaskGroup() as tg:
        tg.create_task(produce())
        tg.create_task(consume())

# Event — signal between tasks
async def use_event():
    ready = asyncio.Event()
    async def setter():
        await asyncio.sleep(1); ready.set()
    async def waiter():
        await ready.wait()  # blocks until set()
        print("ready!")
    async with asyncio.TaskGroup() as tg:
        tg.create_task(setter())
        tg.create_task(waiter())

# Lock — mutual exclusion
async def use_lock():
    lock = asyncio.Lock()
    shared = []
    async def worker(val):
        async with lock:
            shared.append(val)  # safe
    async with asyncio.TaskGroup() as tg:
        for i in range(5): tg.create_task(worker(i))
    return shared

# Stop a whole group early (Python 3.15+)
async def first_result():
    async with asyncio.TaskGroup() as tg:
        async def race(name, delay):
            print(await fetch(name, delay), "first")
            tg.cancel()          # ends the others quietly
        tg.create_task(race("fast", 0.01))
        tg.create_task(race("slow", 5))

print(asyncio.run(with_taskgroup()))   # ['A: done', 'B: done']
asyncio.run(first_result())            # fast: done first`
},
"concurrency::threads, processes & futures": {
  summary: "§c§threading§/c§ is suitable for I/O-bound work. The GIL limits true CPU-parallel execution in the standard CPython build — but Python 3.13 (PEP 703) introduced an optional free-threaded build (§c§python3.13t§/c§) and Python 3.14 (PEP 779) promoted it to officially supported. The standard GIL build still achieves true parallelism during I/O waits and C extension calls. §c§multiprocessing§/c§ spawns separate processes — bypasses the GIL on all builds. §c§ThreadPoolExecutor§/c§ / §c§ProcessPoolExecutor§/c§ provide a high-level futures API. §c§queue.Queue§/c§ is the safest way to pass data between threads.",
  when_to_use: "Use ThreadPoolExecutor for I/O-bound concurrent tasks. Use ProcessPoolExecutor for CPU-bound parallel work. Use asyncio for very high concurrency I/O. Use queue.Queue for safe inter-thread data passing.",
  gotchas: [
    "Workers don't inherit your running program on Windows and macOS (§c§spawn§/c§), or on Linux since Python 3.14 (§c§forkserver§/c§). Worker functions must be importable (no lambdas), and the pool must be started under §c§if __name__ == '__main__':§/c§",
    "Free-threaded Python 3.13t / 3.14t is opt-in (separate executable). Many C extensions are not yet thread-safe without the GIL — check py-free-threading.github.io for library status",
    "Data between processes is pickle-serialised — unpicklable objects (lambdas, file handles) cannot be passed directly"
  ],
  doc: "https://docs.python.org/3/library/concurrent.futures.html",
  example: String.raw`from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor, as_completed
import math, threading, queue, time

# ThreadPoolExecutor — I/O bound
def fetch(url):
    import urllib.request
    return urllib.request.urlopen(url, timeout=10).read()

def download_all(urls):
    with ThreadPoolExecutor(max_workers=5) as ex:
        futures = {ex.submit(fetch, url): url for url in urls}
        for fut in as_completed(futures):
            print(futures[fut], len(fut.result()))

# ProcessPoolExecutor — CPU bound
def is_prime(n):
    if n < 2: return False
    return all(n%i!=0 for i in range(2,int(math.sqrt(n))+1))

if __name__ == "__main__":     # required — see "Watch out for"
    with ProcessPoolExecutor() as ex:
        results = list(ex.map(is_prime, range(10_000, 10_100)))
    print(sum(results), "primes")   # 11 primes

# Thread-safe producer-consumer
q = queue.Queue(maxsize=10)
def producer():
    for i in range(20): q.put(i); time.sleep(0.01)
    q.put(None)
def consumer():
    while True:
        item = q.get()
        if item is None: break
        q.task_done()

# Thread-safe counter with Lock
lock = threading.Lock()
counter = 0
def safe_inc():
    global counter
    with lock: counter += 1`
},
"concurrency::subinterpreters": {
  summary: "A subinterpreter is a second, isolated Python inside the same process, with its own modules, globals and GIL. Several can therefore run Python code on several CPU cores at once. Python 3.14 (PEP 734) added §c§concurrent.interpreters§/c§ and §c§InterpreterPoolExecutor§/c§. Nothing is shared by default: arguments and results are copied, and queues pass messages between interpreters.",
  when_to_use: "Use §c§InterpreterPoolExecutor§/c§ for CPU-heavy pure-Python work when processes feel too heavy. Stay with §c§ProcessPoolExecutor§/c§ when you depend on packages that don't support subinterpreters, or when a crash must not take down the whole program.",
  gotchas: [
    "Many third-party C extensions can't be imported in a subinterpreter yet. The whole standard library works",
    "Changes to globals stay inside that interpreter; return values or use a queue instead",
    "Functions and data are copied over (usually with pickle), so lambdas and open files can't be sent",
    "Creating an interpreter is slow and uses extra memory, so reuse a pool rather than making one per task"
  ],
  doc: "https://docs.python.org/3/library/concurrent.interpreters.html",
  example: String.raw`from concurrent.futures import InterpreterPoolExecutor
from concurrent import interpreters

def is_prime(n):
    return n > 1 and all(n % i for i in range(2, int(n**.5) + 1))

def worker(q_in, q_out):
    while (item := q_in.get()) is not None:
        q_out.put(item * 2)

if __name__ == "__main__":
    # Pool: same API as the thread and process pools
    with InterpreterPoolExecutor(max_workers=4) as ex:
        print(sum(ex.map(is_prime, range(10_000))))   # 1229

    # One interpreter: exec() keeps its state between calls
    interp = interpreters.create()
    interp.exec("import math; x = math.factorial(5)")
    interp.exec("print(x)")              # 120
    print(interp.call(pow, 2, 10))       # 1024
    interp.close()

    # Pass messages through queues
    q_in, q_out = interpreters.create_queue(), interpreters.create_queue()
    interp = interpreters.create()
    thread = interp.call_in_thread(worker, q_in, q_out)
    for n in (1, 2, 3): q_in.put(n)
    q_in.put(None)                       # tell the worker to stop
    thread.join()
    print([q_out.get() for _ in range(3)])   # [2, 4, 6]
    interp.close()`
},
"concurrency::contextvars": {
  summary: "A §c§ContextVar§/c§ is like a global variable with a separate value for each asyncio task and each thread. It lets deeply nested code read things like the current request ID or user without passing them through every function. §c§var.set()§/c§ returns a token, and §c§var.reset(token)§/c§ restores the previous value.",
  when_to_use: "Use it for request IDs in logs, the current user, a database session or a temporary setting. In async code it replaces §c§threading.local()§/c§, which can't tell tasks on the same thread apart.",
  gotchas: [
    "Create §c§ContextVar§/c§ objects at module level, not inside functions, or they can't be garbage collected properly",
    "A task gets a copy of the context when it's created, so values set inside it aren't visible to the caller",
    "§c§get()§/c§ raises §c§LookupError§/c§ if there is no value and no default"
  ],
  doc: "https://docs.python.org/3/library/contextvars.html",
  example: String.raw`import asyncio, logging
from contextvars import ContextVar

request_id: ContextVar[str] = ContextVar("request_id", default="-")

# Add the ID to every log line automatically
class AddRequestId(logging.Filter):
    def filter(self, record):
        record.rid = request_id.get()
        return True

handler = logging.StreamHandler()
handler.addFilter(AddRequestId())
handler.setFormatter(logging.Formatter("[%(rid)s] %(message)s"))
log = logging.getLogger("app")
log.addHandler(handler); log.setLevel("INFO")

async def query():
    await asyncio.sleep(0)
    log.info("query")          # knows the ID without a parameter

async def handle(rid):
    request_id.set(rid)
    await query()
    return request_id.get()

async def main():
    print(await asyncio.gather(handle("a1"), handle("b2")))

asyncio.run(main())            # ['a1', 'b2']
print(request_id.get())        # -

# Set a value for a while, then restore it
token = request_id.set("temp")
print(request_id.get())        # temp
request_id.reset(token)
print(request_id.get())        # -`
},

// ── performance & memory ────────────────────────────────────────
"performance & memory::profiling & optimisation": {
  summary: "Measure before you optimise. Python 3.15 adds §c§profiling.sampling§/c§, which takes snapshots of a running program many times a second: almost no slowdown, no code changes, and it can attach to a process that's already running. §c§profiling.tracing§/c§ (called §c§cProfile§/c§ before 3.15, and that name still works) records every call exactly, but slows the program down. §c§timeit§/c§ compares small snippets, and §c§tracemalloc§/c§ shows which lines allocate memory.",
  when_to_use: "Start with §c§python -m profiling.sampling run script.py§/c§ to find the slow part. Use the tracing profiler when you need exact call counts. Then try, in this order: a better algorithm or data structure, caching, built-ins and generators, NumPy or Polars, and §c§__slots__§/c§ for millions of small objects.",
  gotchas: [
    "§c§sys.getsizeof(lst)§/c§ only measures the list container overhead, not the contained objects",
    "Tracing profilers add time to every call, so code with many small function calls looks slower than it is",
    "Run §c§timeit§/c§ several times and trust the lowest number. The others include noise from other programs",
    "§c§sys.monitoring§/c§ (3.12+) is the low-overhead hook for writing your own profiler or debugger"
  ],
  doc: "https://docs.python.org/3/library/profiling.sampling.html",
  example: String.raw`import sys, timeit, tracemalloc

# ── Whole program, from the terminal (Python 3.15+) ──
#   python -m profiling.sampling run script.py
#   python -m profiling.sampling run --live script.py
#   python -m profiling.sampling run --flamegraph script.py
#   python -m profiling.sampling attach 12345     # running process

# ── One block of code, exact call counts ─────────────
import cProfile                 # profiling.tracing in 3.15+
def slow(n): return sum(i * i for i in range(n))
with cProfile.Profile() as prof:
    slow(100_000)
prof.print_stats("cumulative")

# ── Compare two snippets ─────────────────────────────
a = min(timeit.repeat("''.join(str(n) for n in range(100))", number=2000))
b = min(timeit.repeat("''.join(map(str, range(100)))", number=2000))
print("map is faster:", b < a)

# ── Which lines allocate memory? ─────────────────────
tracemalloc.start()
rows = [str(n) for n in range(100_000)]
for stat in tracemalloc.take_snapshot().statistics("lineno")[:2]:
    print(stat)                 # file:line: size, count, average
tracemalloc.stop()

# ── __slots__: smaller objects ───────────────────────
class Normal:
    def __init__(self, x, y): self.x = x; self.y = y
class Slots:
    __slots__ = ("x", "y")
    def __init__(self, x, y): self.x = x; self.y = y
print(sys.getsizeof(Slots(1, 2)))   # 48  (64-bit)
print(hasattr(Slots(1, 2), "__dict__"))   # False`
},
"performance & memory::weakref & reference cycles": {
  summary: "Python's reference counting frees most objects immediately when their refcount reaches zero. However, <strong>reference cycles</strong> (A → B → A) keep refcounts above zero permanently — the cyclic garbage collector (§c§gc§/c§ module) handles these by periodically scanning for cycles. §c§weakref.ref(obj)§/c§ creates a weak reference that does NOT prevent garbage collection — calling it returns the object if still alive, or §c§None§/c§ if already collected. §c§weakref.WeakValueDictionary§/c§ maps keys to weakly-referenced values; entries are automatically removed when values are collected. §c§weakref.WeakKeyDictionary§/c§ does the same for keys. §c§weakref.finalize(obj, fn)§/c§ registers a cleanup callback called when §c§obj§/c§ is garbage collected.",
  when_to_use: "Use §c§weakref§/c§ for caches, observer/event systems, and any mapping where the presence in the cache should not prevent the cached object from being freed. Use §c§gc.collect()§/c§ to force a collection cycle in long-running processes with known cyclic data structures. Use §c§gc.get_count()§/c§ to inspect how many objects are pending collection in each generation.",
  gotchas: [
    "Not all objects support weak references — built-in types like §c§int§/c§, §c§str§/c§, §c§list§/c§, §c§dict§/c§, §c§tuple§/c§ do NOT. User-defined classes do by default, unless §c§__slots__§/c§ is used without §c§__weakref__§/c§",
    "A weak reference can become §c§None§/c§ between when you check it and when you use it in a multi-threaded program — store the result of §c§ref()§/c§ in a local variable and check that"
  ],
  doc: "https://docs.python.org/3/library/weakref.html",
  example: String.raw`import gc, weakref

# ── Reference cycles ──────────────────────────────────
class Node:
    def __init__(self, val): self.val = val; self.next = None

a, b = Node(1), Node(2)
a.next = b; b.next = a    # cycle — refcount never reaches 0
del a, b
print(gc.get_count())     # (n, n, n) — objects pending collection
collected = gc.collect()  # force cycle collection
print(f"collected {collected} objects")

# ── weakref.ref ───────────────────────────────────────
class Resource:
    def __repr__(self): return "Resource()"

obj = Resource()
ref = weakref.ref(obj)   # weak reference
print(ref())             # Resource()  — still alive
del obj
print(ref())             # None        — collected

# ── WeakValueDictionary — auto-evicting cache ─────────
cache = weakref.WeakValueDictionary()

def get_resource(key):
    if (r := cache.get(key)) is None:
        r = Resource()
        cache[key] = r   # stored weakly
    return r

r = get_resource("a")
print(len(cache))        # 1
del r                    # no other strong references
print(len(cache))        # 0 — auto-removed

# ── finalize — cleanup callback ───────────────────────
def on_collected():
    print("Resource freed!")

obj2 = Resource()
weakref.finalize(obj2, on_collected)
del obj2                 # prints "Resource freed!"`
},

});
