"""Test RAG similarity search."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.rag import RAGStore


@pytest.fixture
def rag(db_session: AsyncSession) -> RAGStore:
    return RAGStore(db_session)


@pytest.mark.asyncio
async def test_add_and_search(rag: RAGStore):
    await rag.add_case(
        symptom_text="车辆在高速路段偏左",
        diagnosis_json={"root_cause": {"module": "planning"}},
        confidence=0.85,
    )
    await rag.add_case(
        symptom_text="制动踏板响应延迟",
        diagnosis_json={"root_cause": {"module": "control"}},
        confidence=0.92,
    )

    # Search for similar steering-related symptom
    results = await rag.search_similar("方向盘偏左，高速时出现", top_k=3)
    assert len(results) >= 1
    # First result should be the steering-related case
    assert "偏左" in results[0].symptom_text


@pytest.mark.asyncio
async def test_list_cases(rag: RAGStore):
    await rag.add_case(
        symptom_text="test symptom A",
        diagnosis_json={"root_cause": {"module": "perception"}},
        confidence=0.5,
    )
    await rag.add_case(
        symptom_text="test symptom B",
        diagnosis_json={"root_cause": {"module": "localization"}},
        confidence=0.7,
    )

    cases = await rag.list_cases(limit=5)
    assert len(cases) >= 2
    # Most recent first
    assert cases[0].symptom_text == "test symptom B"
