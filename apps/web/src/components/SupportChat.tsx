"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRealtimeEvent } from "@/components/RealtimeRefresh";

type Person = {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  pharmacy?: { id: string; name: string } | null;
};

type Message = {
  id: string;
  body: string;
  createdAt: string;
  senderId: string;
  sender: Person;
};

type Conversation = {
  id: string;
  channel: string;
  participantId: string;
  participant: Person;
  unreadCount?: number;
  lastMessage: {
    id: string;
    body: string;
    createdAt: string;
    senderId: string;
  } | null;
};

function fullName(p: { firstName: string; lastName: string }) {
  return `${p.firstName} ${p.lastName}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function SupportAdminChat({
  channel,
  currentUserId,
}: {
  channel: "DRIVER" | "PHARMACY";
  currentUserId: string;
}) {
  const [participants, setParticipants] = useState<Person[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<string | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const loadDirectory = useCallback(async () => {
    try {
      const res = await fetch(`/api/support/conversations?channel=${channel}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setParticipants(data.participants || []);
      setConversations(data.conversations || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [channel]);

  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      const res = await fetch(
        `/api/support/conversations/${conversationId}/messages`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load messages");
      setMessages(data.messages || []);
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load messages");
    }
  }, []);

  useEffect(() => {
    setActiveId(null);
    setMessages([]);
    setLoading(true);
    loadDirectory();
  }, [channel, loadDirectory]);

  useEffect(() => {
    if (!activeId) return;
    loadMessages(activeId);
    const timer = setInterval(() => {
      if (activeIdRef.current) loadMessages(activeIdRef.current);
      loadDirectory();
    }, 20000);
    return () => clearInterval(timer);
  }, [activeId, loadMessages, loadDirectory]);

  useRealtimeEvent(
    ["support", "all"],
    () => {
      loadDirectory();
      if (activeIdRef.current) loadMessages(activeIdRef.current);
    },
    true
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function openWith(participantId: string) {
    setError("");
    try {
      const existing = conversations.find((c) => c.participantId === participantId);
      if (existing) {
        setActiveId(existing.id);
        return;
      }
      const res = await fetch("/api/support/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, participantId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to open chat");
      await loadDirectory();
      setActiveId(data.conversation.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open chat");
    }
  }

  async function onSend(e: FormEvent) {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/support/conversations/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Send failed");
      setDraft("");
      setMessages((prev) => [...prev, data.message]);
      await loadDirectory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  const active = conversations.find((c) => c.id === activeId);
  const title = channel === "DRIVER" ? "Drivers" : "Pharmacy staff";

  return (
    <div className="card support-shell" style={{ padding: 0 }}>
      <aside
        style={{
          borderRight: "1px solid var(--line)",
          display: "flex",
          flexDirection: "column",
          maxHeight: 560,
          background: "#f7fbf8",
        }}
      >
        <div style={{ padding: "0.9rem 1rem", borderBottom: "1px solid var(--line)" }}>
          <strong>{title}</strong>
        </div>
        <div style={{ overflowY: "auto", flex: 1 }}>
          {loading ? (
            <div style={{ padding: "1rem", color: "var(--muted)" }}>Loading…</div>
          ) : participants.length === 0 ? (
            <div style={{ padding: "1rem", color: "var(--muted)" }}>No users found.</div>
          ) : (
            participants.map((p) => {
              const thread = conversations.find((c) => c.participantId === p.id);
              const selected = thread?.id === activeId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openWith(p.id)}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    border: "none",
                    borderBottom: "1px solid var(--line)",
                    background: selected ? "#eef7f2" : "transparent",
                    padding: "0.85rem 1rem",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ fontWeight: 600 }}>{fullName(p)}</div>
                    {thread?.unreadCount ? (
                      <span className="badge warn">{thread.unreadCount}</span>
                    ) : null}
                  </div>
                  <div style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                    {p.role === "PHARMACY_ADMIN"
                      ? "Pharmacy admin"
                      : p.role === "PHARMACY_STAFF"
                        ? "Staff"
                        : "Driver"}
                    {p.pharmacy?.name ? ` · ${p.pharmacy.name}` : ""}
                  </div>
                  {thread?.lastMessage ? (
                    <div
                      style={{
                        color: "var(--muted)",
                        fontSize: "0.8rem",
                        marginTop: 4,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {thread.lastMessage.body}
                    </div>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section style={{ display: "flex", flexDirection: "column", minHeight: 520 }}>
        <div style={{ padding: "0.9rem 1rem", borderBottom: "1px solid var(--line)" }}>
          {active ? (
            <strong>{fullName(active.participant)}</strong>
          ) : (
            <span style={{ color: "var(--muted)" }}>Select someone to chat</span>
          )}
        </div>
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "1rem",
            display: "grid",
            gap: "0.65rem",
            alignContent: "start",
            background: "#f8faf9",
            maxHeight: 400,
          }}
        >
          {!activeId ? (
            <div style={{ color: "var(--muted)" }}>No conversation selected.</div>
          ) : messages.length === 0 ? (
            <div style={{ color: "var(--muted)" }}>No messages yet. Say hello.</div>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === currentUserId;
              return (
                <div
                  key={m.id}
                  style={{
                    justifySelf: mine ? "end" : "start",
                    maxWidth: "75%",
                    background: mine ? "var(--brand)" : "white",
                    color: mine ? "white" : "var(--ink)",
                    border: mine ? "none" : "1px solid var(--line)",
                    borderRadius: 12,
                    padding: "0.65rem 0.85rem",
                  }}
                >
                  <div style={{ fontSize: "0.78rem", opacity: 0.85, marginBottom: 4 }}>
                    {mine ? "You" : fullName(m.sender)} · {formatTime(m.createdAt)}
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
        {error ? (
          <div style={{ color: "var(--danger)", padding: "0 1rem" }}>{error}</div>
        ) : null}
        <form
          onSubmit={onSend}
          style={{
            display: "flex",
            gap: "0.65rem",
            padding: "0.85rem 1rem",
            borderTop: "1px solid var(--line)",
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={activeId ? "Type a message…" : "Select a conversation first"}
            disabled={!activeId || sending}
            style={{
              flex: 1,
              border: "1px solid var(--line)",
              borderRadius: 10,
              padding: "0.65rem 0.75rem",
              background: "white",
            }}
          />
          <button className="btn btn-primary" type="submit" disabled={!activeId || sending || !draft.trim()}>
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
      </section>
    </div>
  );
}

export function SupportParticipantChat({ currentUserId }: { currentUserId: string }) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const convRes = await fetch("/api/support/conversations/mine");
      const convData = await convRes.json();
      if (!convRes.ok) throw new Error(convData.error || "Failed to open chat");
      const id = convData.conversation.id as string;
      setConversationId(id);
      const msgRes = await fetch(`/api/support/conversations/${id}/messages`);
      const msgData = await msgRes.json();
      if (!msgRes.ok) throw new Error(msgData.error || "Failed to load messages");
      setMessages(msgData.messages || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  useRealtimeEvent(["support", "all"], load, true);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function onSend(e: FormEvent) {
    e.preventDefault();
    if (!conversationId || !draft.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/support/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Send failed");
      setDraft("");
      setMessages((prev) => [...prev, data.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card" style={{ display: "grid", gap: "0.85rem", maxWidth: 820, padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "0.9rem 1rem", borderBottom: "1px solid var(--line)" }}>
        <strong>Support · Super Admin</strong>
      </div>
      <div
        style={{
          minHeight: 360,
          maxHeight: 420,
          overflowY: "auto",
          padding: "1rem",
          display: "grid",
          gap: "0.65rem",
          alignContent: "start",
          background: "#f8faf9",
        }}
      >
        {loading ? (
          <div style={{ color: "var(--muted)" }}>Loading…</div>
        ) : messages.length === 0 ? (
          <div style={{ color: "var(--muted)" }}>No messages yet. Ask support anything.</div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                style={{
                  justifySelf: mine ? "end" : "start",
                  maxWidth: "75%",
                  background: mine ? "var(--brand)" : "white",
                  color: mine ? "white" : "var(--ink)",
                  border: mine ? "none" : "1px solid var(--line)",
                  borderRadius: 12,
                  padding: "0.65rem 0.85rem",
                }}
              >
                <div style={{ fontSize: "0.78rem", opacity: 0.85, marginBottom: 4 }}>
                  {mine ? "You" : fullName(m.sender)} · {formatTime(m.createdAt)}
                </div>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
      {error ? (
        <div style={{ color: "var(--danger)", padding: "0 1rem" }}>{error}</div>
      ) : null}
      <form
        onSubmit={onSend}
        style={{
          display: "flex",
          gap: "0.65rem",
          padding: "0.85rem 1rem",
          borderTop: "1px solid var(--line)",
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message…"
          disabled={sending || !conversationId}
          style={{
            flex: 1,
            border: "1px solid var(--line)",
            borderRadius: 10,
            padding: "0.65rem 0.75rem",
            background: "white",
          }}
        />
        <button
          className="btn btn-primary"
          type="submit"
          disabled={sending || !conversationId || !draft.trim()}
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
    </div>
  );
}
