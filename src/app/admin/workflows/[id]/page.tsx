"use client";

import { useParams } from "next/navigation";
import { WorkflowDesigner } from "@/components/workflow/designer";
import { useEffect } from "react";
import { useWorkflowStore } from "@/stores/workflow-store";

export default function WorkflowDesignerPage() {
  const { id } = useParams<{ id: string }>();
  const { loadWorkflows } = useWorkflowStore();

  useEffect(() => { loadWorkflows(); }, []);

  return <div className="h-full"><WorkflowDesigner workflowId={id} /></div>;
}
