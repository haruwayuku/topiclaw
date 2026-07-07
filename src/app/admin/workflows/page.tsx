"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useWorkflowStore } from "@/stores/workflow-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, ArrowRight } from "lucide-react";

export default function WorkflowsPage() {
  const { workflows, loadWorkflows, createWorkflow, deleteWorkflow } = useWorkflowStore();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const router = useRouter();

  useEffect(() => { loadWorkflows(); }, []);

  const handleCreate = async () => {
    const wf = await createWorkflow(name);
    setOpen(false);
    setName("");
    router.push(`/admin/workflows/${wf.id}`);
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Workflows</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2"><Plus className="mr-2 h-4 w-4" />New Workflow</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Workflow</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Workflow name" value={name} onChange={e => setName(e.target.value)} />
              <Button onClick={handleCreate} disabled={!name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {workflows.map(w => (
          <Card key={w.id} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => router.push(`/admin/workflows/${w.id}`)}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">{w.name}</CardTitle>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={e => { e.stopPropagation(); router.push(`/admin/workflows/${w.id}`); }}>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={e => { e.stopPropagation(); deleteWorkflow(w.id); }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>v{w.version} · {w.nodes.length} nodes · {w.edges.length} edges</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
