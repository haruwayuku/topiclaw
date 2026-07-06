"""Test ORM model creation and relationships."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.module import Module
from app.models.topic import Topic
from app.models.schema_def import SchemaDef


@pytest.mark.asyncio
async def test_create_module(db_session: AsyncSession):
    module = Module(name="planning", version="v2.3.1", repo_url="git://planning", code_path="planning/")
    db_session.add(module)
    await db_session.flush()
    assert module.id is not None
    assert module.name == "planning"


@pytest.mark.asyncio
async def test_create_topic_with_module(db_session: AsyncSession):
    module = Module(name="perception", version="v1.0", repo_url="git://perc", code_path="perc/")
    db_session.add(module)
    await db_session.flush()

    topic = Topic(name="/perception/objects", msg_type="ObjectsMsg", module_id=module.id)
    db_session.add(topic)
    await db_session.flush()

    assert topic.id is not None
    assert topic.name == "/perception/objects"
    assert topic.module_id == module.id


@pytest.mark.asyncio
async def test_schema_def_relationship(db_session: AsyncSession):
    module = Module(name="control", version="v1.0", repo_url="git://ctrl", code_path="ctrl/")
    topic = Topic(name="/control/cmd", msg_type="CmdMsg", module_id=None)
    db_session.add_all([module, topic])
    await db_session.flush()

    topic.module_id = module.id
    schema = SchemaDef(
        topic_id=topic.id,
        version=1,
        fields=[{"name": "speed", "type": "float64"}, {"name": "angle", "type": "float64"}],
    )
    db_session.add(schema)
    await db_session.flush()

    assert schema.id is not None
    assert schema.topic_id == topic.id
    assert len(schema.fields) == 2
