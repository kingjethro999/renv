import { getAccessibleRepo } from "@/lib/server/db";
import { subscribeWorkspaceEvents } from "@/lib/server/events";
import { handle, HttpError, requireUser } from "@/lib/server/http";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const repoId = url.searchParams.get("repoId")?.trim() || null;

    if (repoId) {
      const acc = getAccessibleRepo(repoId, user.id);
      if (!acc) throw new HttpError("Repository not found.", 404);
    }

    const encoder = new TextEncoder();
    let cleanup = () => {};

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let closed = false;
        const safeEnqueue = (chunk: string) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(chunk));
          } catch {
            cleanup();
          }
        };

        const unsubscribe = subscribeWorkspaceEvents((ev) => {
          if (repoId) {
            if (ev.repoId !== repoId) return;
          } else {
            const allowed =
              ev.userId === user.id ||
              (ev.repoId !== null && Boolean(getAccessibleRepo(ev.repoId, user.id)));
            if (!allowed) return;
          }

          safeEnqueue(
            `event: update\ndata: ${JSON.stringify({
              type: ev.type,
              repoId: ev.repoId,
              at: ev.at,
            })}\n\n`
          );
        });

        const heartbeat = setInterval(() => {
          safeEnqueue(": ping\n\n");
        }, 25_000);

        cleanup = () => {
          if (closed) return;
          closed = true;
          clearInterval(heartbeat);
          unsubscribe();
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        };

        req.signal.addEventListener("abort", cleanup, { once: true });
        safeEnqueue(": connected\n\n");
      },
      cancel() {
        cleanup();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    return handle("events.stream", err);
  }
}
