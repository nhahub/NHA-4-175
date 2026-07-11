import json
import re
import httpx
from core.config import settings
from tracing import TraceSpan


class LLMService:
    def __init__(self):
        self.provider = settings.LLM_PROVIDER
        self.timeout = httpx.Timeout(300.0)

        self.ollama_url = settings.OLLAMA_BASE_URL
        self.ollama_model = settings.OLLAMA_MODEL

        self.hf_token = settings.HF_API_TOKEN
        self.hf_model = settings.HF_MODEL

    async def generate(self, prompt: str, system: str = "", task: str = "generate") -> str:
        async with TraceSpan(f"Ollama — {task}", color="purple") as span:
            model = self.hf_model if self.provider == "huggingface" else self.ollama_model
            span.set_input({
                "provider": self.provider,
                "model": model,
                "prompt_chars": len(prompt),
                "prompt_preview": prompt[:150],
            })

            if self.provider == "huggingface":
                text = await self._generate_hf(prompt, system)
            else:
                text = await self._generate_ollama(prompt, system)

            span.set_output({
                "response_chars": len(text),
                "response_preview": text[:150],
            })
            return text

    async def _generate_ollama(self, prompt: str, system: str = "") -> str:
        payload = {
            "model": self.ollama_model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "num_predict": 8192,
                "temperature": 0.1,
                "num_gpu": 28,
                "num_ctx": 4096,
            }
        }
        if system:
            payload["system"] = system

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(f"{self.ollama_url}/api/generate", json=payload)
            resp.raise_for_status()
            return resp.json()["response"]

    async def _generate_hf(self, prompt: str, system: str = "") -> str:
        url = "https://router.huggingface.co/v1/chat/completions"
        headers = {"Authorization": f"Bearer {self.hf_token}"}

        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": self.hf_model,
            "messages": messages,
            "temperature": 0.1,
            "max_tokens": 4096,
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]

    async def generate_json(self, prompt: str, system: str = "", task: str = "generate") -> dict | list:
        raw = await self.generate(prompt, system, task=task)

        cleaned = re.sub(r"<think>.*?</think>", "", raw, flags=re.DOTALL).strip()
        cleaned = re.sub(r"```(?:json)?", "", cleaned).replace("```", "").strip()

        match = re.search(r"(\{.*\}|\[.*\])", cleaned, re.DOTALL)
        if match:
            cleaned = match.group(1)

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            for pattern in [r"(\[[\s\S]*\])", r"(\{[\s\S]*\})"]:
                m = re.search(pattern, cleaned)
                if m:
                    try:
                        return json.loads(m.group(1))
                    except Exception:
                        continue
            raise ValueError(f"No valid JSON found in LLM response:\n{raw[:500]}")


llm_service = LLMService()
