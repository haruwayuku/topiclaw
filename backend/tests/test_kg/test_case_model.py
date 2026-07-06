"""Test Case model with pgvector embedding."""

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.case import Case
from app.models.module import Module


@pytest.mark.asyncio
async def test_create_case_with_embedding(db_session: AsyncSession):
    module = Module(name="planning", version="v1.0", repo_url="", code_path="")
    db_session.add(module)
    await db_session.flush()

    embedding = [0.1] * 1536
    case = Case(
        symptom_text="车辆偏左，高速100km/h持续5秒",
        symptom_embedding=embedding,
        root_cause_module_id=module.id,
        confidence=0.87,
        diagnosis_json={"root_cause": {"module": "planning"}},
    )
    db_session.add(case)
    await db_session.flush()

    assert case.id is not None
    assert case.symptom_text == "车辆偏左，高速100km/h持续5秒"
    assert len(case.symptom_embedding) == 1536


@pytest.mark.asyncio
async def test_similarity_search(db_session: AsyncSession):
    """Test pgvector cosine similarity query."""
    # Insert two cases with different embeddings
    emb1 = [1.0] + [0.0] * 1535  # "steering" direction
    emb2 = [0.0] * 1535 + [1.0]  # "braking" direction

    case1 = Case(symptom_text="转向异常", symptom_embedding=emb1, confidence=0.9)
    case2 = Case(symptom_text="制动异常", symptom_embedding=emb2, confidence=0.8)
    db_session.add_all([case1, case2])
    await db_session.flush()

    # Search with an embedding close to emb1
    query_emb = [0.9] + [0.0] * 1535
    result = await db_session.execute(
        text(
            "SELECT symptom_text, 1 - (symptom_embedding <=> :embedding) AS similarity "
            "FROM cases ORDER BY symptom_embedding <=> :embedding LIMIT 1"
        ),
        {"embedding": query_emb},
    )
    row = result.fetchone()
    assert row is not None
    assert "转向" in row[0]
    assert row[1] > 0.9  # high similarity
