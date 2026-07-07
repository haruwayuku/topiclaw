import type { ToolDefinition } from "@/core/types";

export function createSystemToolDefs(_cwd: string): ToolDefinition[] {
  return [
    {
      id: "sys-read", name: "read", description: "Read file contents at the given path.",
      type: "system", system: { action: "read" },
      parameters: { type: "object", properties: { path: { type: "string", description: "Path to the file to read" } }, required: ["path"] },
      shared: true,
    },
    {
      id: "sys-write", name: "write", description: "Write content to a file. Creates the file if it does not exist.",
      type: "system", system: { action: "write" },
      parameters: { type: "object", properties: { path: { type: "string", description: "Path to the file to write" }, content: { type: "string", description: "Content to write" } }, required: ["path", "content"] },
      shared: true,
    },
    {
      id: "sys-edit", name: "edit", description: "Make a precise text replacement in a file.",
      type: "system", system: { action: "edit" },
      parameters: { type: "object", properties: { path: { type: "string" }, oldText: { type: "string" }, newText: { type: "string" } }, required: ["path", "oldText", "newText"] },
      shared: true,
    },
    {
      id: "sys-bash", name: "bash", description: "Execute a bash command.",
      type: "system", system: { action: "bash" },
      parameters: { type: "object", properties: { command: { type: "string", description: "The bash command to execute" }, timeout: { type: "number", description: "Timeout in seconds" } }, required: ["command"] },
      shared: true,
    },
    {
      id: "sys-fetch", name: "fetch", description: "Make an HTTP request to a URL.",
      type: "system", system: { action: "fetch" },
      parameters: { type: "object", properties: { url: { type: "string" }, method: { type: "string", default: "GET" }, headers: { type: "object" }, body: { type: "string" } }, required: ["url"] },
      shared: true,
    },
  ];
}
