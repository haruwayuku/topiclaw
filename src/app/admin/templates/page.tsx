"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/stores/admin-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";

export default function TemplatesPage() {
  const { templates, loadTemplates, createTemplate, deleteTemplate } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", systemPrompt: "", provider: "anthropic", modelId: "claude-sonnet-4-5", thinkingLevel: "off" });

  useEffect(() => { loadTemplates(); }, []);

  const handleCreate = async () => {
    await createTemplate(form);
    setOpen(false);
    setForm({ name: "", systemPrompt: "", provider: "anthropic", modelId: "claude-sonnet-4-5", thinkingLevel: "off" });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Agent Templates</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2"><Plus className="mr-2 h-4 w-4" />New Template</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Agent Template</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <Textarea placeholder="System Prompt" value={form.systemPrompt} onChange={e => setForm({ ...form, systemPrompt: e.target.value })} rows={4} />
              <Select value={form.provider} onValueChange={v => setForm({ ...form, provider: v ?? "" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="deepseek">DeepSeek</SelectItem>
                </SelectContent>
              </Select>
              <Input placeholder="Model ID" value={form.modelId} onChange={e => setForm({ ...form, modelId: e.target.value })} />
              <Select value={form.thinkingLevel} onValueChange={v => setForm({ ...form, thinkingLevel: v ?? "" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="off">Off</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleCreate} disabled={!form.name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {templates.map(t => (
          <Card key={t.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">{t.name}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => deleteTemplate(t.id)}><Trash2 className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>{t.provider} / {t.modelId}</p>
              <p className="mt-1 line-clamp-2">{t.systemPrompt}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
