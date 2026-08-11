"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type EventType = "orders" | "deliveries" | "support" | "drivers" | "all" | "connected" | "ping";

function useEventSource(onEvent: (type: string) => void, enabled = true) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let source: EventSource | null = null;
    let closed = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    function connect() {
      if (closed) return;
      source = new EventSource("/api/events/stream");
      source.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data) as { type?: string };
          if (!data.type) return;
          onEventRef.current(data.type);
        } catch {
          // ignore
        }
      };
      source.onerror = () => {
        source?.close();
        if (!closed) {
          retryTimer = setTimeout(connect, 3000);
        }
      };
    }

    connect();
    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      source?.close();
    };
  }, [enabled]);
}

/** Subscribe to server-sent events and refresh the current route on changes. */
export function useRealtimeRefresh(enabled = true) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEventSource((type) => {
    if (type === "connected" || type === "ping") return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => router.refresh(), 250);
  }, enabled);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
}

/** Call a callback when matching realtime events arrive. */
export function useRealtimeEvent(
  types: EventType[],
  onEvent: () => void,
  enabled = true
) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const typesKey = types.join(",");

  useEventSource((type) => {
    if (type === "connected" || type === "ping") return;
    if (!types.includes(type as EventType) && type !== "all") return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onEventRef.current(), 200);
  }, enabled);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [typesKey]);
}

export function RealtimeRefresh({ enabled = true }: { enabled?: boolean }) {
  useRealtimeRefresh(enabled);
  return null;
}
