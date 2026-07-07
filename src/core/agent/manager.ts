import { AgentFactory } from "./factory";
import type { AgentTemplate, ToolDefinition, Skill } from "@/core/types";
import type { AgentSession } from "@earendil-works/pi-coding-agent";
import { v4 as uuid } from "uuid";

interface PoolEntry {
  id: string;
  templateId: string;
  session: AgentSession;
  status: "active" | "idle";
  acquiredAt: number;
  lastUsedAt: number;
}

interface PoolConfig {
  maxSize: number;
  idleTTL: number;
}

export class AgentManager {
  private factory: AgentFactory;
  private pool: Map<string, PoolEntry> = new Map();
  private config: PoolConfig;

  constructor(factory: AgentFactory, config: PoolConfig = { maxSize: 5, idleTTL: 600 }) {
    this.factory = factory;
    this.config = config;
  }

  async acquire(
    template: AgentTemplate,
    tools: ToolDefinition[],
    skills: Skill[],
    workspaceDir: string
  ): Promise<{ id: string; session: AgentSession }> {
    // Try to find an idle session for the same template
    for (const entry of this.pool.values()) {
      if (entry.status === "idle" && entry.templateId === template.id) {
        entry.status = "active";
        entry.acquiredAt = Date.now();
        return { id: entry.id, session: entry.session };
      }
    }

    // Enforce max size
    const activeCount = [...this.pool.values()].filter(e => e.status === "active").length;
    if (activeCount >= this.config.maxSize) {
      throw new Error(`Agent pool exhausted: ${activeCount}/${this.config.maxSize} active`);
    }

    // Evict stale idle entries
    const now = Date.now();
    for (const [id, entry] of this.pool) {
      if (entry.status === "idle" && now - entry.lastUsedAt > this.config.idleTTL * 1000) {
        try { entry.session.dispose(); } catch {}
        this.pool.delete(id);
      }
    }

    // Create new session
    const session = await this.factory.createSession(template, tools, skills, workspaceDir);
    const entryId = uuid();
    this.pool.set(entryId, {
      id: entryId,
      templateId: template.id,
      session,
      status: "active",
      acquiredAt: now,
      lastUsedAt: now,
    });

    return { id: entryId, session };
  }

  release(entryId: string): void {
    const entry = this.pool.get(entryId);
    if (!entry) return;
    entry.status = "idle";
    entry.lastUsedAt = Date.now();
  }

  trackAcquired(templateId: string, session: AgentSession): string {
    const entryId = uuid();
    this.pool.set(entryId, {
      id: entryId,
      templateId,
      session,
      status: "active",
      acquiredAt: Date.now(),
      lastUsedAt: Date.now(),
    });
    return entryId;
  }

  async destroyAll(): Promise<void> {
    for (const entry of this.pool.values()) {
      try { entry.session.dispose(); } catch {}
    }
    this.pool.clear();
  }

  getStats() {
    let active = 0;
    let idle = 0;
    for (const entry of this.pool.values()) {
      if (entry.status === "active") active++;
      else idle++;
    }
    return { active, idle, total: this.pool.size, maxSize: this.config.maxSize };
  }
}
