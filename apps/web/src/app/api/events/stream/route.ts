import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { subscribeRealtime, type RealtimeEvent } from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: RealtimeEvent | { type: "connected" | "ping"; at: string }) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          // stream closed
        }
      };

      send({ type: "connected", at: new Date().toISOString() });

      const unsubscribe = subscribeRealtime((event) => {
        if (user.role === "SUPER_ADMIN") {
          send(event);
          return;
        }
        if (!event.pharmacyId || event.pharmacyId === user.pharmacyId) {
          send(event);
        }
      });

      const heartbeat = setInterval(() => {
        send({ type: "ping", at: new Date().toISOString() });
      }, 15000);

      cleanup = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };

      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
