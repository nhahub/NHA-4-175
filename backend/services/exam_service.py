import re
import json
import random
import asyncio
from pathlib import Path

from services.llm_service import llm_service
from tracing import TraceSpan


def _load_prompt(name: str) -> str:
    return (Path(__file__).parent.parent / "prompts" / name).read_text(encoding="utf-8")


def _slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")


async def _generate_for_skill(skill: str, job_title: str, exam_type: str) -> list[dict]:
    """يولّد كل أسئلة الـ skill (2 MCQ + 2 essay) في استدعاء واحد."""
    slug = _slug(skill)
    template = _load_prompt("gen_skill.txt")
    prompt = (
        template
        .replace("{exam_type}", exam_type)
        .replace("{job_title}", job_title)
        .replace("{skill}", skill)
        .replace("{skill_slug}", slug)
    )

    async with TraceSpan(f"Skill — {skill}", color="green") as span:
        span.set_input({"skill": skill, "job_title": job_title})
        try:
            questions = await llm_service.generate_json(prompt, task=f"gen {skill}")
        except Exception:
            questions = []
        if not isinstance(questions, list):
            questions = []
        span.set_output({"questions_generated": len(questions)})
        return questions


async def generate_exam(skills: list[str], job_title: str, doc_type: str) -> list[dict]:
    """
    يولّد كل أسئلة كل الـ skills بالتوازي (parallel)، كل skill في استدعاء واحد.
    """
    exam_type = "knowledge quiz" if doc_type == "cv" else "technical interview"

    async with TraceSpan("Exam Generator", color="coral") as span:
        span.set_input({"skill_count": len(skills), "skills": skills, "exam_type": exam_type})

        # شغّل كل الـ skills بالتوازي
        tasks = [_generate_for_skill(skill, job_title, exam_type) for skill in skills]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        all_questions: list[dict] = []
        for r in results:
            if isinstance(r, list):
                all_questions.extend(r)

        random.shuffle(all_questions)
        span.set_output({"total_questions": len(all_questions)})
        return all_questions