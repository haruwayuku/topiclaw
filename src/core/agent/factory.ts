import {
  createAgentSession,
  SessionManager,
  AuthStorage,
  ModelRegistry,
  defineTool,
  DefaultResourceLoader,
} from "@earendil-works/pi-coding-agent";
import type { AgentTemplate, ToolDefinition, Skill } from "@/core/types";
import type { AgentSession, ResourceLoader } from "@earendil-works/pi-coding-agent";

export class AgentFactory {
  private authStorage = AuthStorage.create();
  private modelRegistry = ModelRegistry.create(this.authStorage);

  async createSession(
    template: AgentTemplate,
    tools: ToolDefinition[],
    skills: Skill[],
    workspaceDir: string
  ): Promise<AgentSession> {
    // Build system prompt with skills appended
    let systemPrompt = template.systemPrompt;
    if (skills.length > 0) {
      systemPrompt += "\n\n## Available Skills\n\n";
      for (const skill of skills) {
        systemPrompt += skill.markdownContent + "\n\n";
      }
      systemPrompt += "When the user's request matches a skill's description, use the skill's instructions.\n";
    }

    // Determine which built-in pi tools to enable
    const toolNames = tools.map(t => t.name);
    const builtInTools = ["read", "bash", "edit", "write", "grep", "find", "ls"];
    const toolsToEnable = builtInTools.filter(t => toolNames.includes(t));

    // Build custom tools for API tools
    const customTools = tools
      .filter(t => t.type === "api" && t.api)
      .map(t => {
        return defineTool({
          name: t.name,
          label: t.name,
          description: t.description,
          parameters: t.parameters as any,
          execute: async (_toolCallId: string, params: any) => {
            const { executeApiTool } = await import("../tools/api-tool");
            const result = await executeApiTool(t.api!, params);
            return {
              content: [{ type: "text", text: JSON.stringify(result.body) }],
              details: { status: result.status },
            };
          },
        });
      });

    // Resolve model
    const model = this.modelRegistry.find(template.provider, template.modelId);
    if (!model) {
      throw new Error(`Model not found: ${template.provider}/${template.modelId}`);
    }

    const { session } = await createAgentSession({
      sessionManager: SessionManager.inMemory(),
      authStorage: this.authStorage,
      modelRegistry: this.modelRegistry,
      model,
      thinkingLevel: template.thinkingLevel,
      tools: [...toolsToEnable, ...customTools.map((t: any) => t.name)],
      customTools,
      cwd: workspaceDir,
      resourceLoader: await this.createResourceLoader(systemPrompt),
    });

    return session;
  }

  private async createResourceLoader(systemPrompt: string): Promise<ResourceLoader> {
    const loader = new DefaultResourceLoader({
      cwd: process.cwd(),
      agentDir: process.env.PI_CODING_AGENT_DIR || "~/.pi/agent",
      systemPromptOverride: () => systemPrompt,
    });
    await loader.reload();
    return loader;
  }
}
