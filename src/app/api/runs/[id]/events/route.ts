// src/app/api/runs/[id]/events/route.ts
import { NextRequest } from "next/server";
import { runEventChannels } from "../../route";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      if (!runEventChannels.has(id)) {
        runEventChannels.set(id, new Set());
      }

      const send = (_event: string, payload: string) => {
        if (!closed) {
          controller.enqueue(encoder.encode(payload));
        }
      };

      runEventChannels.get(id)!.add(send);
      controller.enqueue(encoder.encode(`event: connected\ndata: {"runId":"${id}"}\n\n`));

      req.signal.addEventListener("abort", () => {
        closed = true;
        const channels = runEventChannels.get(id);
        if (channels) {
          channels.delete(send);
          if (channels.size === 0) runEventChannels.delete(id);
        }
        try { controller.close(); } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
