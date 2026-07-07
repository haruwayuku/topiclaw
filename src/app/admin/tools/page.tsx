"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/stores/admin-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";

export default function ToolsPage() {
  const { tools, loadTools, createTool, deleteTool } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", type: "api" as "system"|"api", method: "GET", url: "" });

  useEffect(() => { loadTools(); }, []);

  const handleCreate = async () => {
    await createTool({
      name: form.name, description: form.description, type: form.type,
      api: form.type === "api" ? { method: form.method, url: form.url, timeout: 30000 } : undefined,
      system: form.type === "system" ? { action: "bash" } : undefined,
    });
    setOpen(false);
    setForm({ name: "", description: "", type: "api", method: "GET", url: "" });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tools</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2"><Plus className="mr-2 h-4 w-4" />New Tool</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Tool</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <Select value={form.type} onValueChange={v => setForm({ ...form, type: (v ?? "api") as "system"|"api" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="api">API Tool</SelectItem>
                  <SelectItem value="system">System Tool</SelectItem>
                </SelectContent>
              </Select>
              {form.type === "api" && (
                <>
                  <Select value={form.method} onValueChange={v => setForm({ ...form, method: v ?? "GET" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GET">GET</SelectItem>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="PUT">PUT</SelectItem>
                      <SelectItem value="DELETE">DELETE</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input placeholder="URL" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} />
                </>
              )}
              <Button onClick={handleCreate} disabled={!form.name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {tools.map(t => (
          <Card key={t.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">{t.name}</CardTitle>
                <Badge variant="outline">{t.type}</Badge>
              </div>
              <Button variant="ghost" size="icon" onClick={() => deleteTool(t.id)}><Trash2 className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>{t.description}</p>
              {t.api && <p className="mt-1">{t.api.method} {t.api.url}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
