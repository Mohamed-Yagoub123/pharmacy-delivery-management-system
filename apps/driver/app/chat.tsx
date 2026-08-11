import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { api } from "@/lib/api";

type Person = {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
};

type Message = {
  id: string;
  body: string;
  createdAt: string;
  senderId: string;
  sender: Person;
};

export default function SupportChatScreen() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  const load = useCallback(async () => {
    try {
      const conv = await api<{
        conversation: { id: string; participantId: string };
      }>("/api/support/conversations/mine");
      setConversationId(conv.conversation.id);
      setMyId(conv.conversation.participantId);
      const msg = await api<{ messages: Message[] }>(
        `/api/support/conversations/${conv.conversation.id}/messages`
      );
      setMessages(msg.messages || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load chat");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
      const timer = setInterval(load, 4000);
      return () => clearInterval(timer);
    }, [load])
  );

  useEffect(() => {
    if (messages.length) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages.length]);

  async function send() {
    if (!conversationId || !draft.trim()) return;
    setSending(true);
    setError("");
    try {
      const data = await api<{ message: Message }>(
        `/api/support/conversations/${conversationId}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body: draft.trim() }),
        }
      );
      setDraft("");
      setMessages((prev) => [...prev, data.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={80}
    >
      <Text style={styles.subtitle}>Chat with Super Admin</Text>
      {loading ? <ActivityIndicator color="#0f6b4c" /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        ref={listRef}
        style={styles.list}
        data={messages}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.muted}>No messages yet. Ask support anything.</Text>
          ) : null
        }
        renderItem={({ item }) => {
          const mine = item.senderId === myId;
          return (
            <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
              <Text style={[styles.meta, mine && styles.metaMine]}>
                {mine
                  ? "You"
                  : `${item.sender.firstName} ${item.sender.lastName}`}{" "}
                ·{" "}
                {new Date(item.createdAt).toLocaleString([], {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </Text>
              <Text style={[styles.body, mine && styles.bodyMine]}>{item.body}</Text>
            </View>
          );
        }}
      />
      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Type a message…"
          editable={!sending}
        />
        <Pressable
          style={[styles.send, (!draft.trim() || sending) && styles.sendDisabled]}
          onPress={send}
          disabled={!draft.trim() || sending}
        >
          <Text style={styles.sendText}>{sending ? "…" : "Send"}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 10, backgroundColor: "#f4f8f6" },
  subtitle: { color: "#5a6d63", marginBottom: 4, fontWeight: "600" },
  list: { flex: 1 },
  muted: { color: "#5a6d63", marginTop: 20 },
  error: { color: "#b42318" },
  bubble: {
    maxWidth: "82%",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  bubbleMine: {
    alignSelf: "flex-end",
    backgroundColor: "#0f6b4c",
  },
  bubbleOther: {
    alignSelf: "flex-start",
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#d3dfd8",
  },
  meta: { fontSize: 11, color: "#5a6d63", marginBottom: 4 },
  metaMine: { color: "#d9efe4" },
  body: { color: "#12241c" },
  bodyMine: { color: "white" },
  composer: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d3dfd8",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "white",
  },
  send: {
    backgroundColor: "#0f6b4c",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  sendDisabled: { opacity: 0.5 },
  sendText: { color: "white", fontWeight: "700" },
});
