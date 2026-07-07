// src/storage/seed.ts
import { getDb } from "./db";
import { ToolRepo } from "./tool-repo";
import { createSystemToolDefs } from "@/core/tools/system-tools";
import { v4 as uuid } from "uuid";

export async function seedBuiltInTools() {
  const db = getDb();
  const toolRepo = new ToolRepo(db);

  const existingTools = await toolRepo.list();
  const existingNames = new Set(existingTools.map(t => t.name));

  const systemTools = createSystemToolDefs("/tmp/default");

  for (const tool of systemTools) {
    if (!existingNames.has(tool.name)) {
      await toolRepo.create({
        ...tool,
        id: uuid(),
      });
      console.log(`Seeded built-in tool: ${tool.name}`);
    }
  }
}

// Run directly
if (require.main === module) {
  seedBuiltInTools().then(() => {
    console.log("Seed complete");
    process.exit(0);
  }).catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}
