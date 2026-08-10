import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { api, clearToken, setToken } from "@/lib/api";

type Delivery = {
  id: string;
  status: string;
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
  const [email, setEmail] = useState("driver1@greenleaf.demo");
  const [password, setPassword] = useState("password123");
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
    } catch (err) {
      setAuthed(false);
      setDeliveries([]);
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
    await clearToken();
    setAuthed(false);
    setDeliveries([]);
  }

  if (!authed) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Driver sign in</Text>
        <Text style={styles.muted}>Use your pharmacy driver account</Text>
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
        <Pressable onPress={logout}>
          <Text style={styles.link}>Sign out</Text>
        </Pressable>
      </View>
      {loading ? <ActivityIndicator color="#0f6b4c" /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={deliveries}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.muted}>No assigned deliveries right now.</Text>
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
            <Text style={styles.badge}>{item.status.replaceAll("_", " ")}</Text>
          </Pressable>
        )}
      />
      <Link href="/scan" asChild>
        <Pressable style={[styles.button, { marginTop: 8 }]}>
          <Text style={styles.buttonText}>Open scanner</Text>
        </Pressable>
      </Link>
      <Pressable
        onPress={() =>
          Linking.openURL(
            "https://www.google.com/maps/search/?api=1&query=Austin+TX"
          )
        }
      >
        <Text style={[styles.link, { marginTop: 12 }]}>Maps help</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 10 },
  title: { fontSize: 24, fontWeight: "700", color: "#14201a" },
  muted: { color: "#5c6b63" },
  input: {
    borderWidth: 1,
    borderColor: "#d7e0db",
    borderRadius: 10,
    padding: 12,
    backgroundColor: "white",
  },
  button: {
    backgroundColor: "#0f6b4c",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "700" },
  error: { color: "#b42318" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  link: { color: "#0f6b4c", fontWeight: "700" },
  card: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#d7e0db",
    marginBottom: 10,
    gap: 4,
  },
  cardTitle: { fontWeight: "700", fontSize: 16 },
  badge: {
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "#fff1e0",
    color: "#b54708",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "700",
  },
});
