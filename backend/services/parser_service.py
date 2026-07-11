import json
from pathlib import Path

from services.llm_service import llm_service
from services.file_service import extract_text
from tracing import TraceSpan


def _load_prompt(name: str) -> str:
    return (Path(__file__).parent.parent / "prompts" / name).read_text(encoding="utf-8")


async def parse_cv(raw_text: str, file_name: str = "", file_size: int = 0) -> dict:
    async with TraceSpan("CV Parser", color="amber") as span:
        span.set_input({
            "file_name": file_name,
            "file_size_kb": round(file_size / 1024, 1) if file_size else None,
            "text_chars": len(raw_text),
        })

        template = _load_prompt("extract_cv.txt")
        prompt = template.replace("{cv_text}", raw_text[:8000])
        result = await llm_service.generate_json(prompt, task="CV extract")

        skills = (
            (result.get("skills") or [])
            + (result.get("programming_languages") or [])
            + (result.get("frameworks_and_tools") or [])
        )
        span.set_output({
            "skills_found": len(skills),
            "experience_years": result.get("experience_years"),
        })
        return result


async def parse_jd(raw_text: str, file_name: str = "", file_size: int = 0) -> dict:
    async with TraceSpan("JD Parser", color="amber") as span:
        span.set_input({
            "file_name": file_name,
            "file_size_kb": round(file_size / 1024, 1) if file_size else None,
            "text_chars": len(raw_text),
        })

        template = _load_prompt("extract_jd.txt")
        prompt = template.replace("{jd_text}", raw_text[:8000])
        result = await llm_service.generate_json(prompt, task="JD extract")

        reqs = (result.get("required_skills") or []) + (result.get("preferred_skills") or [])
        span.set_output({"requirements_found": len(reqs)})
        return result


async def extract_with_trace(file_path: str) -> str:
    """PyMuPDF/DOCX extraction wrapped as its own sub-span."""
    async with TraceSpan("PyMuPDF extract", color="gray") as span:
        span.set_input({"path": Path(file_path).name})
        text = extract_text(file_path)
        span.set_output({"chars": len(text)})
        return text


async def predict_titles(profile: dict) -> list[dict]:
    template = _load_prompt("predict_title.txt")
    prompt = template.replace("{profile_json}", json.dumps(profile, indent=2))
    result = await llm_service.generate_json(prompt, task="predict titles")
    return result if isinstance(result, list) else []