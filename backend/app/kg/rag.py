"""RAG memory system — store and search diagnosis cases by embedding similarity."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.case import Case
from app.llm.client import llm_client


class RAGStore:
    """Stores and retrieves diagnosis cases using pgvector similarity search."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def add_case(
        self,
        symptom_text: str,
        diagnosis_json: dict,
        root_cause_module_id: int | None = None,
        confidence: float = 0.0,
    ) -> Case:
        """Store a completed diagnosis case with its embedding."""
        embedding = await llm_client.embed(symptom_text)
        case = Case(
            symptom_text=symptom_text,
            symptom_embedding=embedding,
            root_cause_module_id=root_cause_module_id,
            confidence=confidence,
            diagnosis_json=diagnosis_json,
        )
        self.session.add(case)
        await self.session.flush()
        return case

    async def search_similar(self, symptom_text: str, top_k: int = 5) -> list[Case]:
        """Find top-K similar historical cases by embedding similarity."""
        embedding = await llm_client.embed(symptom_text)
        result = await self.session.execute(
            select(Case)
            .where(Case.symptom_embedding.is_not(None))
            .order_by(Case.symptom_embedding.cosine_distance(embedding))
            .limit(top_k)
        )
        return list(result.scalars().all())

    async def list_cases(self, limit: int = 20) -> list[Case]:
        """List recent cases."""
        result = await self.session.execute(
            select(Case).order_by(Case.created_at.desc()).limit(limit)
        )
        return list(result.scalars().all())
