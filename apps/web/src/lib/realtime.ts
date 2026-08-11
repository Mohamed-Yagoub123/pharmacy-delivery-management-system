import { EventEmitter } from "events";

export type RealtimeEvent = {
  type: "orders" | "deliveries" | "support" | "drivers" | "all";
  pharmacyId?: string | null;
  at: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __pdmsRealtime: EventEmitter | undefined;
}

function bus() {
  if (!global.__pdmsRealtime) {
    global.__pdmsRealtime = new EventEmitter();
    global.__pdmsRealtime.setMaxListeners(100);
  }
  return global.__pdmsRealtime;
}

export function publishRealtime(
  type: RealtimeEvent["type"],
  pharmacyId?: string | null
) {
  const event: RealtimeEvent = {
    type,
    pharmacyId: pharmacyId ?? null,
    at: new Date().toISOString(),
  };
  bus().emit("event", event);
}

export function subscribeRealtime(listener: (event: RealtimeEvent) => void) {
  const b = bus();
  b.on("event", listener);
  return () => b.off("event", listener);
}
