"""Claude API client wrapper."""

from anthropic import AsyncAnthropic

from app.config import settings


class LLMClient:
    """Async wrapper around Anthropic Claude API."""

    def __init__(self, api_key: str | None = None, model: str | None = None):
        self.client = AsyncAnthropic(api_key=api_key or settings.anthropic_api_key)
        self.model = model or settings.llm_model

    async def chat(self, system: str, messages: list[dict], max_tokens: int | None = None) -> str:
        """Send a chat completion request."""
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=max_tokens or settings.llm_max_tokens,
            system=system,
            messages=messages,
        )
        return response.content[0].text

    async def embed(self, text: str) -> list[float]:
        """Generate embedding vector for a text.

        Uses a deterministic hash-based pseudo-embedding for MVP.
        Replace with a real embedding API in production.
        """
        import hashlib

        h = hashlib.sha256(text.encode()).digest()
        # Generate 1536-dimensional pseudo-embedding from hash
        result = []
        for i in range(1536):
            idx = i % len(h)
            result.append(float(h[idx]) / 255.0)
        return result


llm_client = LLMClient()
