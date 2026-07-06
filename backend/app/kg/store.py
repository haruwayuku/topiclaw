"""Knowledge Graph CRUD store."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.module import Module
from app.models.topic import Topic
from app.models.schema_def import SchemaDef


class KGStore:
    """CRUD operations for the Knowledge Graph."""

    def __init__(self, session: AsyncSession):
        self.session = session

    # --- Modules ---

    async def add_module(
        self, name: str, version: str = "unknown", repo_url: str = "", code_path: str = ""
    ) -> Module:
        existing = await self.get_module(name)
        if existing:
            raise ValueError(f"Module '{name}' already exists")
        module = Module(name=name, version=version, repo_url=repo_url, code_path=code_path)
        self.session.add(module)
        await self.session.flush()
        return module

    async def get_module(self, name: str) -> Module | None:
        result = await self.session.execute(
            select(Module).where(Module.name == name)
        )
        return result.scalar_one_or_none()

    async def list_modules(self) -> list[Module]:
        result = await self.session.execute(select(Module).order_by(Module.name))
        return list(result.scalars().all())

    # --- Topics ---

    async def add_topic(
        self,
        name: str,
        msg_type: str = "",
        publisher_module_name: str | None = None,
        qos_profile: dict | None = None,
    ) -> Topic:
        existing = await self.get_topic(name)
        if existing:
            raise ValueError(f"Topic '{name}' already exists")
        topic = Topic(
            name=name,
            msg_type=msg_type,
            qos_profile=qos_profile or {},
        )
        if publisher_module_name:
            publisher = await self.get_module(publisher_module_name)
            if publisher is None:
                raise ValueError(f"Publisher module '{publisher_module_name}' not found")
            topic.module = publisher
        self.session.add(topic)
        await self.session.flush()
        return topic

    async def get_topic(self, name: str) -> Topic | None:
        result = await self.session.execute(
            select(Topic)
            .where(Topic.name == name)
            .options(selectinload(Topic.module), selectinload(Topic.subscribers))
        )
        return result.scalar_one_or_none()

    async def list_topics(self) -> list[Topic]:
        result = await self.session.execute(
            select(Topic).options(selectinload(Topic.module)).order_by(Topic.name)
        )
        return list(result.scalars().all())

    # --- Subscriptions ---

    async def add_subscription(
        self, topic_name: str, module_name: str, qos: dict | None = None
    ) -> None:
        topic = await self.get_topic(topic_name)
        if topic is None:
            raise ValueError(f"Topic '{topic_name}' not found")
        module = await self.get_module(module_name)
        if module is None:
            raise ValueError(f"Module '{module_name}' not found")
        if module not in topic.subscribers:
            topic.subscribers.append(module)
        await self.session.flush()

    # --- Schemas ---

    async def add_schema(
        self, topic_name: str, fields: list[dict], description: str = "", version: int = 1
    ) -> SchemaDef:
        topic = await self.get_topic(topic_name)
        if topic is None:
            raise ValueError(f"Topic '{topic_name}' not found")
        schema = SchemaDef(
            topic_id=topic.id,
            version=version,
            fields=fields,
            description=description,
        )
        self.session.add(schema)
        await self.session.flush()
        return schema

    # --- Demo data seeding ---

    async def seed_demo_data(self) -> None:
        """Seed the KG with a representative autonomous driving module topology."""
        modules = [
            ("perception", "v2.0.0", "git://perception", "perception/"),
            ("prediction", "v1.5.0", "git://prediction", "prediction/"),
            ("planning", "v2.3.1", "git://planning", "planning/"),
            ("control", "v1.8.0", "git://control", "control/"),
            ("localization", "v3.0.0", "git://localization", "localization/"),
        ]
        for name, ver, repo, path in modules:
            try:
                await self.add_module(name, ver, repo, path)
            except ValueError:
                pass

        topics_spec = [
            ("/perception/objects", "ObjectsMsg", "perception", {"reliability": "reliable", "frequency_hz": 20}),
            ("/perception/lanes", "LanesMsg", "perception", {"reliability": "reliable", "frequency_hz": 20}),
            ("/localization/pose", "PoseMsg", "localization", {"reliability": "reliable", "frequency_hz": 100}),
            ("/prediction/trajs", "TrajectoriesMsg", "prediction", {"reliability": "reliable", "frequency_hz": 10}),
            ("/planning/trajectory", "TrajectoryMsg", "planning", {"reliability": "reliable", "frequency_hz": 10}),
            ("/control/steering_cmd", "SteeringCmd", "control", {"reliability": "reliable", "frequency_hz": 50}),
            ("/control/brake_cmd", "BrakeCmd", "control", {"reliability": "reliable", "frequency_hz": 50}),
        ]
        topic_objects = {}
        for name, mtype, pub, qos in topics_spec:
            try:
                t = await self.add_topic(name, mtype, pub, qos)
                topic_objects[name] = t
            except ValueError:
                result = await self.session.execute(select(Topic).where(Topic.name == name))
                topic_objects[name] = result.scalar_one()

        subscriptions = [
            ("/perception/objects", "prediction"),
            ("/perception/lanes", "prediction"),
            ("/perception/objects", "planning"),
            ("/perception/lanes", "planning"),
            ("/localization/pose", "planning"),
            ("/localization/pose", "control"),
            ("/prediction/trajs", "planning"),
            ("/planning/trajectory", "control"),
        ]
        for topic_name, mod_name in subscriptions:
            try:
                await self.add_subscription(topic_name, mod_name)
            except ValueError:
                pass

        # Add schemas
        for topic_name, topic_obj in topic_objects.items():
            await self.add_schema(
                topic_name,
                [{"name": "timestamp", "type": "uint64"}, {"name": "data", "type": "bytes"}],
                f"Schema for {topic_name}",
            )
