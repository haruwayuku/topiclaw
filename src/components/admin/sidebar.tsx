"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Workflow, FileCode, Wrench, BookOpen } from "lucide-react";

const links = [
  { href: "/admin/workflows", label: "Workflows", icon: Workflow },
  { href: "/admin/templates", label: "Agent Templates", icon: FileCode },
  { href: "/admin/tools", label: "Tools", icon: Wrench },
  { href: "/admin/skills", label: "Skills", icon: BookOpen },
];

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <nav className="w-56 border-r h-full p-3 space-y-1 bg-muted/30">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={`flex items-center gap-2 w-full rounded-md text-sm font-medium px-4 py-2 transition-colors ${
            pathname.startsWith(href) ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"
          }`}
        >
          <Icon className="h-4 w-4" />{label}
        </Link>
      ))}
    </nav>
  );
}
