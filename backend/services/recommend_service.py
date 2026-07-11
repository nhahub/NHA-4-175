import json
from pathlib import Path

from services.llm_service import llm_service
from tracing import TraceSpan


def _load_prompt(name: str) -> str:
    return (Path(__file__).parent.parent / "prompts" / name).read_text(encoding="utf-8")


async def recommend_topics(job_title: str, existing_skills: list[str], score: float) -> list[dict]:
    async with TraceSpan("Recommender", color="teal") as span:
        span.set_input({
            "job_title": job_title,
            "skill_count": len(existing_skills),
            "score": round(score, 1),
        })

        async with TraceSpan("Ollama — recommend", color="purple") as sub:
            sub.set_input({"job_title": job_title, "skills": existing_skills})
            template = _load_prompt("recommend.txt")
            prompt = (
                template
                .replace("{job_title}", job_title)
                .replace("{existing_skills}", json.dumps(existing_skills))
                .replace("{score}", str(round(score, 1)))
            )
            result = await llm_service.generate_json(prompt, task="recommend")
            topics = result if isinstance(result, list) else []
            sub.set_output({"topics_returned": len(topics)})

        span.set_output({"topics": len(topics)})
        return topics