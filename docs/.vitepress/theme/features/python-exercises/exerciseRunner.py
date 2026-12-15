"""Execution harness evaluated inside Pyodide's worker-only CPython runtime.

The JavaScript side supplies only a JSON string in ``__exercise_payload_json``.
No application state, authentication data, cookies, or API clients cross this boundary.
This is defence in depth, not a security boundary: determined code can potentially
escape Python-level restrictions, and all client-side tests are inspectable.
"""

import builtins as _builtins
import json as _json
import time as _time
import traceback as _traceback
from typing import Any as _Any

import numpy as _np


_MAX_DIAGNOSTIC_LENGTH = 600
_MAX_ERROR_LENGTH = 10_000
_MAX_TESTS = 50
_ALLOWED_IMPORT_ROOTS = {
    "numpy",
    "math",
    "statistics",
    "random",
    "decimal",
    "fractions",
    "collections",
    "itertools",
    "functools",
    "operator",
    "typing",
    "dataclasses",
    "re",
    "string",
}
_BLOCKED_BUILTINS = {"open", "input", "breakpoint", "help", "exit", "quit"}
_HIDDEN_TEST_TITLE = "Дополнительная проверка"
_HIDDEN_TEST_FAILURE = "Не пройдена дополнительная проверка."
_real_import = _builtins.__import__


class _TestFailure(AssertionError):
    def __init__(
        self,
        message: str,
        expected: str | None = None,
        actual: str | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.expected = expected
        self.actual = actual


def _restricted_import(
    name: str,
    globals: dict[str, _Any] | None = None,
    locals: dict[str, _Any] | None = None,
    fromlist: tuple[str, ...] = (),
    level: int = 0,
) -> _Any:
    root = name.split(".", 1)[0]
    if level or root not in _ALLOWED_IMPORT_ROOTS:
        raise ImportError(
            f"Импорт '{name}' недоступен в учебной среде. "
            "Разрешены NumPy и безопасные модули стандартной библиотеки."
        )
    return _real_import(name, globals, locals, fromlist, level)


def _safe_builtins() -> dict[str, _Any]:
    result = dict(vars(_builtins))
    result["__import__"] = _restricted_import
    for name in _BLOCKED_BUILTINS:
        result.pop(name, None)
    return result


def _clip(value: _Any, limit: int = _MAX_DIAGNOSTIC_LENGTH) -> str:
    text = str(value)
    if len(text) <= limit:
        return text
    return text[:limit] + "…"


def _compact(value: _Any) -> str:
    if isinstance(value, _np.ndarray):
        flat = value.reshape(-1)
        preview = _np.array2string(
            flat[:12], threshold=12, edgeitems=6, precision=6, suppress_small=False
        )
        suffix = " …" if value.size > 12 else ""
        return _clip(
            f"ndarray(shape={value.shape}, dtype={value.dtype}, values={preview}{suffix})"
        )
    return _clip(repr(value))


def _format_exception(error: BaseException) -> str:
    frames = _traceback.extract_tb(error.__traceback__)
    relevant = [
        frame
        for frame in frames
        if frame.filename.startswith("<user-code>")
        or frame.filename.startswith("<public-test:")
    ]
    parts: list[str] = []
    if relevant:
        parts.append("Traceback (most recent call last):\n")
        parts.extend(_traceback.format_list(relevant))
    parts.extend(_traceback.format_exception_only(type(error), error))
    return _clip("".join(parts), _MAX_ERROR_LENGTH)


def _error_payload(error: BaseException) -> dict[str, str]:
    return {
        "type": type(error).__name__,
        "message": _clip(str(error), _MAX_ERROR_LENGTH),
        "traceback": _format_exception(error),
    }


def assert_scalar_equal(
    actual: _Any, expected: _Any, message: str | None = None
) -> None:
    if isinstance(actual, _np.generic):
        actual = actual.item()
    if isinstance(expected, _np.generic):
        expected = expected.item()
    if actual != expected:
        raise _TestFailure(
            message or "Скалярное значение отличается от ожидаемого.",
            _compact(expected),
            _compact(actual),
        )


def assert_array_equal(
    actual: _Any, expected: _Any, equal_nan: bool = False, message: str | None = None
) -> None:
    try:
        passed = bool(_np.array_equal(actual, expected, equal_nan=equal_nan))
    except (TypeError, ValueError):
        passed = False
    if not passed:
        raise _TestFailure(
            message or "Массив отличается от ожидаемого.",
            _compact(expected),
            _compact(actual),
        )


def assert_allclose(
    actual: _Any,
    expected: _Any,
    rtol: float = 1e-7,
    atol: float = 1e-9,
    equal_nan: bool = True,
    message: str | None = None,
) -> None:
    try:
        passed = bool(
            _np.allclose(actual, expected, rtol=rtol, atol=atol, equal_nan=equal_nan)
        )
    except (TypeError, ValueError):
        passed = False
    if not passed:
        raise _TestFailure(
            message
            or f"Числа отличаются с учётом rtol={rtol:g} и atol={atol:g}.",
            _compact(expected),
            _compact(actual),
        )


def assert_shape(
    actual: _Any, expected_shape: tuple[int, ...], message: str | None = None
) -> None:
    actual_shape = getattr(actual, "shape", None)
    if actual_shape != tuple(expected_shape):
        raise _TestFailure(
            message or "Форма результата неверна.",
            _compact(tuple(expected_shape)),
            _compact(actual_shape),
        )


def assert_type(actual: _Any, expected_type: type, message: str | None = None) -> None:
    if not isinstance(actual, expected_type):
        raise _TestFailure(
            message or "Тип результата неверен.",
            expected_type.__name__,
            type(actual).__name__,
        )


def assert_dtype(actual: _Any, expected_dtype: _Any, message: str | None = None) -> None:
    actual_dtype = getattr(actual, "dtype", None)
    expected = _np.dtype(expected_dtype)
    if actual_dtype != expected:
        raise _TestFailure(
            message or "dtype результата неверен.",
            str(expected),
            str(actual_dtype),
        )


def assert_not_mutated(before: _Any, after: _Any, message: str | None = None) -> None:
    try:
        unchanged = bool(_np.array_equal(before, after, equal_nan=True))
    except (TypeError, ValueError):
        unchanged = False
    if not unchanged:
        raise _TestFailure(
            message or "Функция изменила входной массив.",
            _compact(before),
            _compact(after),
        )


_test_helpers: dict[str, _Any] = {
    "assert_scalar_equal": assert_scalar_equal,
    "assert_array_equal": assert_array_equal,
    "assert_allclose": assert_allclose,
    "assert_shape": assert_shape,
    "assert_type": assert_type,
    "assert_dtype": assert_dtype,
    "assert_not_mutated": assert_not_mutated,
}


# --- Рисунки для лабораторий ------------------------------------------------
# Пользовательский код вызывает vectors(), points() и bars(); каждый вызов
# добавляет одно описание рисунка в JSON. Рисует их Vue (LabFigure.vue),
# matplotlib в браузер не грузим.
_MAX_FIGURES = 8
_MAX_FIGURE_ITEMS = 400


def _finite_or_none(value: _Any) -> float | None:
    number = float(value)
    return number if _np.isfinite(number) else None


def _label_list(labels: _Any, count: int) -> list[str]:
    if labels is None:
        return ["" for _ in range(count)]
    labels = [str(label) for label in labels]
    if len(labels) != count:
        raise ValueError(f"Подписей {len(labels)}, а объектов {count}.")
    return [_clip(label, 40) for label in labels]


def _as_points(data: _Any, name: str) -> _Any:
    array = _np.asarray(data, dtype=float)
    if array.ndim == 1:
        array = array.reshape(1, -1)
    if array.ndim != 2 or array.shape[1] != 2:
        raise ValueError(
            f"{name}() рисует на плоскости: нужны пары (x, y), а пришла форма {array.shape}."
        )
    if array.shape[0] > _MAX_FIGURE_ITEMS:
        raise ValueError(f"{name}(): не больше {_MAX_FIGURE_ITEMS} объектов на рисунке.")
    return array


def _make_figure_helpers(figures: list[dict[str, _Any]]) -> dict[str, _Any]:
    def add(figure: dict[str, _Any]) -> None:
        if len(figures) >= _MAX_FIGURES:
            raise RuntimeError(f"Не больше {_MAX_FIGURES} рисунков за один запуск.")
        figures.append(figure)

    def plane(
        kind: str, data: _Any, labels: _Any, title: _Any, name: str, lines: _Any = None
    ) -> None:
        array = _as_points(data, name)
        names = _label_list(labels, array.shape[0])
        items = []
        for (x, y), label in zip(array, names):
            fx, fy = _finite_or_none(x), _finite_or_none(y)
            if fx is None or fy is None:
                continue
            items.append({"type": kind, "x": fx, "y": fy, "label": label})
        figure: dict[str, _Any] = {"kind": "plane", "title": _clip(title or "", 120), "items": items}
        if lines is not None:
            figure["lines"] = _lines(lines)
        add(figure)

    def _lines(lines: _Any) -> list[dict[str, _Any]]:
        result = []
        for line in list(lines)[:8]:
            line = tuple(line)
            if len(line) not in (2, 3):
                raise ValueError("lines: каждая прямая — (a, b) или (a, b, подпись) для y = a + b·x.")
            a, b = _finite_or_none(line[0]), _finite_or_none(line[1])
            if a is None or b is None:
                continue
            result.append({"a": a, "b": b, "label": _clip(line[2], 40) if len(line) == 3 else ""})
        return result

    def vectors(*vs: _Any, labels: _Any = None, title: _Any = None) -> None:
        """Стрелки из начала координат: vectors(a, b) или vectors(M) для строк M."""
        data = vs[0] if len(vs) == 1 else _np.vstack([_np.asarray(v, dtype=float) for v in vs])
        plane("arrow", data, labels, title, "vectors")

    def points(P: _Any, labels: _Any = None, title: _Any = None, lines: _Any = None) -> None:
        """Точки на плоскости: строки P — пары (x, y). lines=[(a, b, "подпись")] — прямые y = a + b·x."""
        plane("point", P, labels, title, "points", lines)

    def bars(values: _Any, labels: _Any = None, title: _Any = None) -> None:
        """Горизонтальные столбики: по одному на каждое число."""
        array = _np.asarray(values, dtype=float).reshape(-1)
        if array.size > 60:
            raise ValueError("bars(): не больше 60 столбиков.")
        names = _label_list(labels, array.size)
        add({
            "kind": "bars",
            "title": _clip(title or "", 120),
            "labels": names,
            "values": [_finite_or_none(v) for v in array],
        })

    return {"vectors": vectors, "points": points, "bars": bars}


def _elapsed_ms(started: float) -> float:
    return (_time.perf_counter() - started) * 1000


def _failed_run(started: float, error: BaseException) -> dict[str, _Any]:
    return {
        "passed": False,
        "durationMs": _elapsed_ms(started),
        "error": _error_payload(error),
        "tests": [],
    }


def _run_test(
    test: dict[str, _Any], index: int, user_namespace: dict[str, _Any]
) -> dict[str, _Any]:
    """Execute one test in a copy of the user namespace and report the outcome.

    Hidden-test failures are reported without diagnostics so the interface
    never leaks their contents.
    """
    visible = bool(test.get("visible"))
    result: dict[str, _Any] = {
        "id": test["id"] if visible else f"hidden-{index}",
        "title": test["title"] if visible else _HIDDEN_TEST_TITLE,
        "visible": visible,
        "passed": True,
    }
    test_namespace = dict(user_namespace)
    test_namespace.update(_test_helpers)
    filename = f"<public-test:{test['id']}>" if visible else "<hidden-test>"

    try:
        compiled_test = compile(test["code"], filename, "exec")
        exec(compiled_test, test_namespace, test_namespace)
        return result
    except _TestFailure as error:
        result["passed"] = False
        if not visible:
            result["message"] = _HIDDEN_TEST_FAILURE
            return result
        result["message"] = error.message
        if error.expected is not None:
            result["expected"] = error.expected
        if error.actual is not None:
            result["actual"] = error.actual
        return result
    except BaseException as error:
        result["passed"] = False
        if not visible:
            result["message"] = _HIDDEN_TEST_FAILURE
            return result
        result["message"] = f"{type(error).__name__}: {_clip(str(error))}"
        result["traceback"] = _format_exception(error)
        return result


def _execute(payload: dict[str, _Any]) -> dict[str, _Any]:
    started = _time.perf_counter()
    user_namespace: dict[str, _Any] = {
        "__name__": "__exercise__",
        "__builtins__": _safe_builtins(),
    }
    figures: list[dict[str, _Any]] = []
    user_namespace.update(_make_figure_helpers(figures))

    try:
        compiled = compile(payload["code"], "<user-code>", "exec")
        exec(compiled, user_namespace, user_namespace)
    except BaseException as error:
        failed = _failed_run(started, error)
        if payload["mode"] == "run":
            failed["figures"] = figures
        return failed

    if payload["mode"] == "run":
        return {"durationMs": _elapsed_ms(started), "figures": figures}

    entry_point = payload.get("entryPoint")
    if entry_point and not callable(user_namespace.get(entry_point)):
        return _failed_run(
            started,
            NameError(f"Ожидалась функция '{entry_point}', но она не найдена."),
        )

    results = [
        _run_test(test, index, user_namespace)
        for index, test in enumerate(payload.get("tests", [])[:_MAX_TESTS], start=1)
    ]
    return {
        "passed": bool(results) and all(result["passed"] for result in results),
        "durationMs": _elapsed_ms(started),
        "tests": results,
    }


_exercise_payload = _json.loads(__exercise_payload_json)  # noqa: F821
_exercise_result_json = _json.dumps(_execute(_exercise_payload), ensure_ascii=False)
_exercise_result_json
