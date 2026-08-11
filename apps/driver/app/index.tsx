import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { api, clearToken, setToken } from "@/lib/api";
import { startLocationSharing, stopLocationSharing } from "@/lib/location";

type Delivery = {
  id: string;
  status: string;
  estimatedMinutes?: number | null;
  estimatedArrivalAt?: string | null;
  assignedAt?: string | null;
  order: {
    id: string;
    orderNumber: string;
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
    instructions?: string | null;
    patient: { firstName: string; lastName: string; phone: string };
    pharmacy: { name: string };
  };
};

export default function HomeScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await api<{ deliveries: Delivery[] }>("/api/deliveries/mine");
      setDeliveries(data.deliveries);
      setAuthed(true);
      try {
        await startLocationSharing();
      } catch (locErr) {
        setError(
          locErr instanceof Error
            ? locErr.message
            : "Location sharing unavailable"
        );
      }
    } catch (err) {
      setAuthed(false);
      setDeliveries([]);
      stopLocationSharing();
      if (!(err instanceof Error && err.message.includes("Unauthorized"))) {
        setError(err instanceof Error ? err.message : "Failed to load");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function login() {
    setLoading(true);
    setError("");
    try {
      const data = await api<{ token: string; user: { role: string } }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        }
      );
      if (data.user.role !== "DRIVER") {
        throw new Error("This app is for drivers only");
      }
      await setToken(data.token);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    stopLocationSharing();
    await clearToken();
    setAuthed(false);
    setDeliveries([]);
  }

  if (!authed) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Sign in</Text>
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
        />
        <TextInput
          style={styles.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={login} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Signing in…" : "Sign in"}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.title}>My deliveries</Text>
        <View style={styles.rowActions}>
          <Pressable onPress={() => router.push("/chat")}>
            <Text style={styles.link}>Support</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/profile")}>
            <Text style={styles.link}>Profile</Text>
          </Pressable>
          <Pressable onPress={logout}>
            <Text style={styles.link}>Sign out</Text>
          </Pressable>
        </View>
      </View>
      {loading ? <ActivityIndicator color="#0f6b4c" /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={deliveries}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.muted}>No assigned deliveries.</Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/deliveries/${item.id}`)}
          >
            <Text style={styles.cardTitle}>{item.order.orderNumber}</Text>
            <Text>
              {item.order.patient.firstName} {item.order.patient.lastName}
            </Text>
            <Text style={styles.muted}>
              {item.order.addressLine1}, {item.order.city}
            </Text>
            <Text style={styles.muted}>Pharmacy: {item.order.pharmacy.name}</Text>
            {item.estimatedMinutes != null ? (
              <Text style={styles.eta}>
                ETA ~{item.estimatedMinutes} min
                {item.estimatedArrivalAt
                  ? ` · ${new Date(item.estimatedArrivalAt).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}`
                  : ""}
              </Text>
            ) : null}
            <Text style={styles.badge}>{item.status.replaceAll("_", " ")}</Text>
          </Pressable>
        )}
      />
      <Link href="/scan" asChild>
        <Pressable style={[styles.button, { marginTop: 8 }]}>
          <Text style={styles.buttonText}>Scan</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 10 },
  title: { fontSize: 28, fontWeight: "700", color: "#12241c", letterSpacing: -0.3 },
  muted: { color: "#5a6d63" },
  input: {
    borderWidth: 1,
    borderColor: "#d3dfd8",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "white",
  },
  button: {
    backgroundColor: "#0f6b4c",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "700" },
  error: { color: "#b42318" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowActions: { flexDirection: "row", gap: 14, alignItems: "center" },
  link: { color: "#0f6b4c", fontWeight: "700" },
  card: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#d3dfd8",
    marginBottom: 10,
    gap: 4,
    shadowColor: "#12241c",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardTitle: { fontWeight: "700", fontSize: 16, color: "#0a4d37" },
  eta: { color: "#0a4d37", fontWeight: "700", marginTop: 2 },
  badge: {
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "#e8f3ee",
    color: "#0a4d37",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "700",
  },
  buttonSecondary: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#d3dfd8",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonSecondaryText: { color: "#14201a", fontWeight: "700" },
});
