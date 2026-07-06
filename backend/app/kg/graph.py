"""Graph traversal queries for module-topic topology."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.module import Module
from app.models.topic import Topic


class GraphTraversal:
    """Graph traversal operations on the KG."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def upstream_trace(self, topic_name: str) -> list[dict]:
        """Trace upstream from a topic: find publisher, then its input topics, recursively.

        Returns a chain of {step, module, topic_in, topic_out} dicts.
        """
        chain = []
        current_topic = topic_name
        visited: set[str] = set()

        while current_topic and current_topic not in visited:
            visited.add(current_topic)
            topic = await self._get_topic(current_topic)
            if topic is None:
                break

            publisher = topic.module
            if publisher is None:
                break

            # Find what topics this publisher subscribes to (inputs)
            module_with_subs = await self._get_module_with_subs(publisher.name)
            input_topics = [t.name for t in (module_with_subs.subscriptions if module_with_subs else [])]

            chain.append({
                "step": len(chain) + 1,
                "module": publisher.name,
                "topic_out": current_topic,
                "topic_ins": input_topics,
            })

            # Follow the first input topic upstream (primary data flow)
            current_topic = input_topics[0] if input_topics else None

        return chain

    async def downstream_impact(self, module_name: str) -> list[dict]:
        """Find all topics published by this module and their downstream subscribers."""
        module = await self._get_module_with_topics(module_name)
        if module is None:
            return []

        impact = []
        for topic in module.topics:
            subscribers = [s.name for s in topic.subscribers]
            impact.append({
                "topic": topic.name,
                "subscribers": subscribers,
                "affected_modules": subscribers,
            })
        return impact

    async def find_path(self, from_module: str, to_module: str) -> list[dict] | None:
        """BFS to find a topic-dataflow path between two modules."""
        if from_module == to_module:
            return [{"from_module": from_module, "topic": None, "to_module": to_module}]

        from_mod = await self._get_module_with_topics(from_module)
        if from_mod is None:
            return None

        # BFS: (current_module, path)
        from collections import deque

        queue: deque[tuple[str, list[dict]]] = deque([(from_module, [])])
        visited = {from_module}

        while queue:
            current, path = queue.popleft()
            mod = await self._get_module_with_topics(current)
            if mod is None:
                continue

            for topic in mod.topics:
                for sub in topic.subscribers:
                    new_path = path + [{
                        "from_module": current,
                        "topic": topic.name,
                        "to_module": sub.name,
                    }]
                    if sub.name == to_module:
                        return new_path
                    if sub.name not in visited:
                        visited.add(sub.name)
                        queue.append((sub.name, new_path))

        return None

    async def get_full_topology(self) -> dict:
        """Return the full module-topic graph as nodes + edges for visualization."""
        modules = await self._list_all_modules()
        topics = await self._list_all_topics()

        nodes = []
        edges = []

        for m in modules:
            nodes.append({
                "data": {
                    "id": m.name,
                    "label": m.name,
                    "type": "module",
                    "properties": {
                        "name": m.name,
                        "version": m.version,
                        "repo_url": m.repo_url,
                        "code_path": m.code_path,
                    },
                }
            })

        for t in topics:
            nodes.append({
                "data": {
                    "id": t.name,
                    "label": t.name.split("/")[-1],
                    "type": "topic",
                    "properties": {
                        "name": t.name,
                        "msg_type": t.msg_type,
                        "schema_hash": t.schema_hash,
                        "qos_profile": t.qos_profile,
                    },
                }
            })
            # Publisher edge
            if t.module:
                edges.append({
                    "data": {
                        "id": f"{t.module.name}->{t.name}",
                        "source": t.module.name,
                        "target": t.name,
                        "label": "PUBLISHES",
                        "properties": {},
                    }
                })
            # Subscriber edges
            for sub in t.subscribers:
                edges.append({
                    "data": {
                        "id": f"{t.name}->{sub.name}",
                        "source": t.name,
                        "target": sub.name,
                        "label": "SUBSCRIBES",
                        "properties": {},
                    }
                })

        return {"nodes": nodes, "edges": edges}

    async def _get_topic(self, name: str) -> Topic | None:
        result = await self.session.execute(
            select(Topic).where(Topic.name == name).options(selectinload(Topic.module))
        )
        return result.scalar_one_or_none()

    async def _get_module_with_subs(self, name: str) -> Module | None:
        result = await self.session.execute(
            select(Module)
            .where(Module.name == name)
            .options(selectinload(Module.subscriptions))
        )
        return result.scalar_one_or_none()

    async def _get_module_with_topics(self, name: str) -> Module | None:
        result = await self.session.execute(
            select(Module)
            .where(Module.name == name)
            .options(selectinload(Module.topics).selectinload(Topic.subscribers))
        )
        return result.scalar_one_or_none()

    async def _list_all_modules(self) -> list[Module]:
        result = await self.session.execute(select(Module).order_by(Module.name))
        return list(result.scalars().all())

    async def _list_all_topics(self) -> list[Topic]:
        result = await self.session.execute(
            select(Topic)
            .options(
                selectinload(Topic.module),
                selectinload(Topic.subscribers),
            )
            .order_by(Topic.name)
        )
        return list(result.scalars().all())
