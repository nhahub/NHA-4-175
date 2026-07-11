import json
from pathlib import Path

from services.llm_service import llm_service
from tracing import TraceSpan


def _load_prompt(name: str) -> str:
    return (Path(__file__).parent.parent / "prompts" / name).read_text(encoding="utf-8")


def _clamp(val, lo=0, hi=10):
    try:
        return max(lo, min(hi, float(val)))
    except (TypeError, ValueError):
        return 0


async def evaluate_answers(questions: list[dict], answers: dict[str, str], job_title: str) -> dict:
    async with TraceSpan("Evaluator", color="coral") as span:
        types = [q["type"] for q in questions]
        span.set_input({
            "question_count": len(questions),
            "mcq_count": types.count("mcq"),
            "essay_count": types.count("essay"),
            "answered": sum(1 for q in questions if (answers.get(q["id"]) or "").strip()),
        })

        mcq_tmpl = _load_prompt("evaluate_mcq.txt")
        essay_tmpl = _load_prompt("evaluate_essay.txt")

        per_question = []
        mcq_scores = []
        essay_scores = []

        for q in questions:
            qid = q["id"]
            user_answer = (answers.get(qid) or "").strip()

            if not user_answer:
                if q["type"] == "mcq":
                    mcq_scores.append(0)
                    per_question.append({
                        "question_id": qid, "type": "mcq", "skill": q.get("skill", ""),
                        "score": 0, "feedback": "No answer provided.", "is_correct": False,
                    })
                else:
                    essay_scores.append(0)
                    per_question.append({
                        "question_id": qid, "type": "essay", "skill": q.get("skill", ""),
                        "score": 0, "correctness_score": 0, "depth_score": 0, "clarity_score": 0,
                        "correctness_feedback": "No answer provided.",
                        "depth_feedback": "No answer provided.",
                        "clarity_feedback": "No answer provided.",
                        "overall_feedback": "This question was left unanswered.",
                    })
                continue

            if q["type"] == "mcq":
                async with TraceSpan("Ollama — MCQ eval", color="purple") as sub:
                    sub.set_input({"skill": q.get("skill", ""), "answer": user_answer})
                    prompt = (
                        mcq_tmpl
                        .replace("{job_title}", job_title)
                        .replace("{question}", q["question"])
                        .replace("{options}", json.dumps(q["options"]))
                        .replace("{correct_answer}", q["correct_answer"])
                        .replace("{user_answer}", user_answer)
                    )
                    try:
                        result = await llm_service.generate_json(prompt, task="MCQ eval")
                    except Exception:
                        result = {}
                    is_correct = user_answer.upper().strip() == q["correct_answer"].upper().strip()
                    score = 10 if is_correct else 0
                    sub.set_output({"is_correct": is_correct, "score": score})

                mcq_scores.append(score)
                per_question.append({
                    "question_id": qid, "type": "mcq", "skill": q.get("skill", ""),
                    "score": score,
                    "feedback": result.get("feedback", q.get("explanation", "")),
                    "is_correct": is_correct,
                })

            elif q["type"] == "essay":
                async with TraceSpan("Ollama — essay eval", color="purple") as sub:
                    sub.set_input({"skill": q.get("skill", ""), "answer_chars": len(user_answer)})
                    prompt = (
                        essay_tmpl
                        .replace("{job_title}", job_title)
                        .replace("{question}", q["question"])
                        .replace("{criteria}", json.dumps(q.get("evaluation_criteria", [])))
                        .replace("{expected_depth}", q.get("expected_depth", "moderate"))
                        .replace("{user_answer}", user_answer)
                    )
                    try:
                        result = await llm_service.generate_json(prompt, task="essay eval")
                    except Exception:
                        result = {}

                    correctness = _clamp(result.get("correctness_score", 0))
                    depth = _clamp(result.get("depth_score", 0))
                    clarity = _clamp(result.get("clarity_score", 0))
                    total = result.get("total_score")
                    if total is None:
                        total = round((correctness + depth + clarity) / 3, 1)
                    total = _clamp(total)
                    sub.set_output({"total_score": total})

                essay_scores.append(total)
                per_question.append({
                    "question_id": qid, "type": "essay", "skill": q.get("skill", ""),
                    "score": total,
                    "correctness_score": correctness, "depth_score": depth, "clarity_score": clarity,
                    "correctness_feedback": result.get("correctness_feedback", ""),
                    "depth_feedback": result.get("depth_feedback", ""),
                    "clarity_feedback": result.get("clarity_feedback", ""),
                    "overall_feedback": result.get("overall_feedback", ""),
                })

        def avg_pct(scores):
            return round(sum(scores) / len(scores) * 10, 2) if scores else None

        mcq_pct = avg_pct(mcq_scores)
        essay_pct = avg_pct(essay_scores)

        if mcq_pct is not None and essay_pct is not None:
            total_score = round(mcq_pct * 0.5 + essay_pct * 0.5, 2)
        elif mcq_pct is not None:
            total_score = mcq_pct
        elif essay_pct is not None:
            total_score = essay_pct
        else:
            total_score = 0.0

        span.set_output({
            "total_score": total_score,
            "mcq_score": mcq_pct or 0.0,
            "essay_score": essay_pct or 0.0,
        })

        return {
            "total_score": total_score,
            "mcq_score": mcq_pct if mcq_pct is not None else 0.0,
            "essay_score": essay_pct if essay_pct is not None else 0.0,
            "per_question": per_question,
        }