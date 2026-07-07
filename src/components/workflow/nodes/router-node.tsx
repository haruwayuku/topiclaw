"use client";
import { Handle, Position } from "@xyflow/react";
import { GitFork } from "lucide-react";

export function RouterNode({ data }: { data: { label: string } }) {
  return (
    <div className="px-4 py-2 shadow-md rounded-lg bg-amber-50 border-2 border-amber-300 min-w-[140px]">
      <Handle type="target" position={Position.Top} className="!bg-amber-400" />
      <div className="flex items-center gap-2">
        <GitFork className="h-4 w-4 text-amber-600" />
        <span className="font-medium text-sm">{data.label}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-amber-400" id="a" />
      <Handle type="source" position={Position.Bottom} className="!bg-amber-400" id="b" style={{ left: "70%" }} />
    </div>
  );
}
