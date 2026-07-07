"use client";

import { ProgressNode } from "@/stores/chat-store";
import { CheckCircle, Loader2, Circle } from "lucide-react";

export function ProgressBar({ nodes }: { nodes: ProgressNode[] }) {
  if (nodes.length === 0) return null;

  return (
    <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-lg text-sm mx-3 mt-2 overflow-x-auto">
      {nodes.map((n, i) => (
        <div key={n.nodeId} className="flex items-center gap-1 whitespace-nowrap">
          {n.status === "completed" ? <CheckCircle className="h-4 w-4 text-green-500" />
           : n.status === "running" ? <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
           : <Circle className="h-4 w-4 text-muted-foreground" />}
          <span className={n.status === "running" ? "font-medium" : "text-muted-foreground"}>{n.label}</span>
          {i < nodes.length - 1 && <span className="text-muted-foreground mx-1">→</span>}
        </div>
      ))}
    </div>
  );
}
