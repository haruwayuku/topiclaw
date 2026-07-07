"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdminStore } from "@/stores/admin-store";
import { useEffect } from "react";

interface NodeConfigProps {
  node: { id: string; type: string; data: any } | null;
  onChange: (data: any) => void;
}

export function NodeConfigPanel({ node, onChange }: NodeConfigProps) {
  const { templates, loadTemplates } = useAdminStore();
  useEffect(() => { loadTemplates(); }, []);

  if (!node) {
    return <div className="w-64 border-l p-4 text-sm text-muted-foreground">Select a node to edit</div>;
  }

  return (
    <div className="w-72 border-l p-4 space-y-4 overflow-auto">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">{node.data.label || node.id}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-xs">Label</Label>
            <Input value={node.data.label || ""} onChange={e => onChange({ ...node.data, label: e.target.value })} />
          </div>
          {node.type === "agentNode" && (
            <>
              <div>
                <Label className="text-xs">Agent Template</Label>
                <Select value={node.data.agentTemplateId || ""} onValueChange={v => onChange({ ...node.data, agentTemplateId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select template..." /></SelectTrigger>
                  <SelectContent>
                    {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Timeout (s)</Label>
                <Input type="number" value={node.data.timeout || 300} onChange={e => onChange({ ...node.data, timeout: Number(e.target.value) })} />
              </div>
              <div>
                <Label className="text-xs">Retry Count</Label>
                <Input type="number" value={node.data.retryCount || 0} onChange={e => onChange({ ...node.data, retryCount: Number(e.target.value) })} />
              </div>
              <div>
                <Label className="text-xs">Failure Strategy</Label>
                <Select value={node.data.failureStrategy || "stop"} onValueChange={v => onChange({ ...node.data, failureStrategy: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stop">Stop</SelectItem>
                    <SelectItem value="skip">Skip</SelectItem>
                    <SelectItem value="fallback">Fallback</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
