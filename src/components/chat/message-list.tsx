"use client";

import { useChatStore, ChatMessage } from "@/stores/chat-store";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User, Bot, Info } from "lucide-react";
import ReactMarkdown from "react-markdown";

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const icons = { user: User, agent: Bot, system: Info };
  const Icon = icons[msg.role];
  const isUser = msg.role === "user";

  return (
    <div className={`flex gap-3 p-3 ${isUser ? "justify-end" : ""}`}>
      {!isUser && <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0"><Icon className="h-4 w-4" /></div>}
      <div className={`max-w-[75%] rounded-lg px-4 py-2 ${isUser ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
        {msg.role === "agent" ? (
          <div className="prose prose-sm dark:prose-invert max-w-none"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
        ) : (
          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
        )}
      </div>
      {isUser && <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0"><Icon className="h-4 w-4 text-primary-foreground" /></div>}
    </div>
  );
}

export function MessageList() {
  const { messages, streamingContent } = useChatStore();

  return (
    <ScrollArea className="flex-1 p-4">
      {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
      {streamingContent && (
        <MessageBubble msg={{ id: "streaming", role: "agent", content: streamingContent, timestamp: Date.now() }} />
      )}
    </ScrollArea>
  );
}
