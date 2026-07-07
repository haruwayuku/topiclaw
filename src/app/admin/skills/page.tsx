"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/stores/admin-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";

export default function SkillsPage() {
  const { skills, loadSkills, createSkill, deleteSkill } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", markdownContent: "" });

  useEffect(() => { loadSkills(); }, []);

  const handleCreate = async () => {
    await createSkill({ name: form.name, description: form.description, markdownContent: form.markdownContent });
    setOpen(false);
    setForm({ name: "", description: "", markdownContent: "" });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Skills</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2"><Plus className="mr-2 h-4 w-4" />New Skill</DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Create Skill</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <Textarea placeholder="Markdown content (skill instructions)" value={form.markdownContent} onChange={e => setForm({ ...form, markdownContent: e.target.value })} rows={8} />
              <Button onClick={handleCreate} disabled={!form.name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {skills.map(s => (
          <Card key={s.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">{s.name}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => deleteSkill(s.id)}><Trash2 className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p className="line-clamp-3 whitespace-pre-wrap">{s.markdownContent}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
