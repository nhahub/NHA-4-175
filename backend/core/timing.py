import time
from contextlib import contextmanager


@contextmanager
def measure():
    """Context manager بيقيس الوقت بالثواني."""
    start = time.perf_counter()
    result = {"seconds": 0.0}
    try:
        yield result
    finally:
        result["seconds"] = round(time.perf_counter() - start, 2)