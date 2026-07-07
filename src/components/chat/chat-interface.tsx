"use client";

import { useState, useEffect } from "react";
import { useChatStore } from "@/stores/chat-store";
import { useWorkflowStore } from "@/stores/workflow-store";
import { MessageList } from "./message-list";
import { ProgressBar } from "./progress-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Loader2 } from "lucide-react";

export function ChatInterface() {
  const [input, setInput] = useState("");
  const { messages, workflowId, setWorkflowId, isRunning, progress, addMessage, startRun, endRun, appendStream, commitStream, updateProgress } = useChatStore();
  const { workflows, loadWorkflows } = useWorkflowStore();

  useEffect(() => { loadWorkflows(); }, []);

  const handleSend = async () => {
    if (!input.trim() || !workflowId || isRunning) return;

    addMessage({ id: crypto.randomUUID(), role: "user", content: input, timestamp: Date.now() });
    setInput("");

    // Pre-generate runId and connect SSE before triggering the run
    const runId = crypto.randomUUID();
    startRun(runId);

    const evtSource = new EventSource(`/api/runs/${runId}/events`);
    let ready = false;

    const trigger = () => {
      if (ready) return;
      ready = true;
      fetch("/api/runs", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflowId, input: { message: input }, runId }),
      }).then(async (res) => {
        if (!res.ok) {
          addMessage({ id: crypto.randomUUID(), role: "system", content: "Failed to start workflow.", timestamp: Date.now() });
          endRun();
          evtSource.close();
        }
      }).catch(() => {
        addMessage({ id: crypto.randomUUID(), role: "system", content: "Failed to connect.", timestamp: Date.now() });
        endRun();
        evtSource.close();
      });
    };

    evtSource.addEventListener("connected", () => trigger());
    // Fallback: trigger after 500ms even if connected event doesn't fire
    setTimeout(trigger, 500);

    evtSource.addEventListener("node_started", (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      updateProgress(useChatStore.getState().progress.concat({ nodeId: d.nodeId, label: d.nodeId, status: "running" }));
    });

    evtSource.addEventListener("node_completed", (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      updateProgress(useChatStore.getState().progress.map(p => p.nodeId === d.nodeId ? { ...p, status: "completed" as const } : p));
    });

    evtSource.addEventListener("agent_message", (e: MessageEvent) => {
      appendStream(JSON.parse(e.data).delta);
    });

    evtSource.addEventListener("run_completed", () => {
      commitStream();
      endRun();
      evtSource.close();
    });

    evtSource.addEventListener("run_failed", (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      addMessage({ id: crypto.randomUUID(), role: "system", content: `Workflow failed: ${d.error}`, timestamp: Date.now() });
      endRun();
      evtSource.close();
    });

    evtSource.onerror = () => { commitStream(); endRun(); evtSource.close(); };
  };

  return (
    <div className="flex flex-col h-full">
      <div className="border-b p-3 flex items-center gap-2">
        <Select value={workflowId || ""} onValueChange={setWorkflowId}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Select workflow..." /></SelectTrigger>
          <SelectContent>
            {workflows.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {isRunning && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
      </div>
      <ProgressBar nodes={progress} />
      <MessageList />
      <div className="border-t p-3 flex gap-2">
        <Input
          placeholder={isRunning ? "Workflow running..." : "Type your message..."}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSend()}
          disabled={isRunning}
        />
        <Button onClick={handleSend} disabled={!input.trim() || !workflowId || isRunning}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
