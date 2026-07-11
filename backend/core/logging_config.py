import logging


def setup_logging() -> None:
    """Console logging (stdout) — the right sink for a containerized app;
    let the platform (Docker/Compose, hosting provider) handle collection."""
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
