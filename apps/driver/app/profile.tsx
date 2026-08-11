import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { api } from "@/lib/api";

type ProfileResponse = {
  profile: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    homePharmacy: {
      id: string;
      name: string;
      phone: string;
      addressLine1: string;
      city: string;
      state: string;
    } | null;
  };
  stats: {
    pharmaciesAssigned: number;
    activeOrders: number;
    completedOrders: number;
    failedOrders: number;
    totalOrders: number;
    totalEstimatedMinutes: number;
  };
  pharmacies: { id: string; name: string; city?: string | null }[];
  orders: {
    deliveryId: string;
    orderNumber: string;
    status: string;
    assignedAt: string | null;
    estimatedMinutes: number | null;
    estimatedArrivalAt: string | null;
    pharmacy: { name: string };
    patient: { firstName: string; lastName: string };
    address: { addressLine1: string; city: string };
  }[];
};

function formatEta(minutes: number | null, arrivalAt: string | null) {
  if (minutes == null) return "—";
  const clock = arrivalAt
    ? new Date(arrivalAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "";
  return `~${minutes} min${clock ? ` · ${clock}` : ""}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<ProfileResponse>("/api/drivers/profile");
      setData(res);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading && !data) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color="#0f6b4c" />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{error || "Profile unavailable"}</Text>
      </View>
    );
  }

  const { profile, stats, pharmacies, orders } = data;

  return (
    <View style={styles.container}>
      <Pressable style={styles.supportBtn} onPress={() => router.push("/chat")}>
        <Text style={styles.supportBtnText}>Support chat</Text>
      </Pressable>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.deliveryId}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 8 }}>
            <View style={styles.card}>
              <Text style={styles.name}>
                {profile.firstName} {profile.lastName}
              </Text>
              <Text style={styles.muted}>{profile.email}</Text>
              {profile.phone ? <Text style={styles.muted}>{profile.phone}</Text> : null}
              {profile.homePharmacy ? (
                <Text style={styles.homePharmacy}>
                  Home pharmacy: {profile.homePharmacy.name}
                </Text>
              ) : null}
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.pharmaciesAssigned}</Text>
                <Text style={styles.statLabel}>Pharmacies</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.activeOrders}</Text>
                <Text style={styles.statLabel}>Active orders</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.completedOrders}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>ETA</Text>
              <Text style={styles.etaBig}>
                {stats.totalEstimatedMinutes > 0
                  ? `~${stats.totalEstimatedMinutes} min`
                  : "—"}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Pharmacies</Text>
              {pharmacies.map((p) => (
                <Text key={p.id} style={styles.listLine}>
                  {p.name}
                </Text>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Orders</Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.muted}>No orders assigned yet.</Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/deliveries/${item.deliveryId}`)}
          >
            <Text style={styles.cardTitle}>{item.orderNumber}</Text>
            <Text>
              {item.patient.firstName} {item.patient.lastName}
            </Text>
            <Text style={styles.muted}>
              {item.address.addressLine1}, {item.address.city}
            </Text>
            <Text style={styles.muted}>Pharmacy: {item.pharmacy.name}</Text>
            <Text style={styles.muted}>
              Assigned:{" "}
              {item.assignedAt
                ? new Date(item.assignedAt).toLocaleString()
                : "—"}
            </Text>
            <View style={styles.badgeRow}>
              <Text style={styles.badge}>{item.status.replaceAll("_", " ")}</Text>
              {item.estimatedMinutes != null ? (
                <Text style={styles.etaBadge}>
                  ETA {formatEta(item.estimatedMinutes, item.estimatedArrivalAt)}
                </Text>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#d7e0db",
    marginBottom: 10,
    gap: 4,
  },
  name: { fontSize: 22, fontWeight: "700", color: "#14201a" },
  muted: { color: "#5c6b63" },
  homePharmacy: { marginTop: 6, fontWeight: "600", color: "#0f6b4c" },
  statsRow: { flexDirection: "row", gap: 8 },
  statBox: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d7e0db",
    paddingVertical: 14,
    alignItems: "center",
  },
  statValue: { fontSize: 22, fontWeight: "700", color: "#0f6b4c" },
  statLabel: { fontSize: 12, color: "#5c6b63", marginTop: 2, textAlign: "center" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#14201a" },
  etaBig: { fontSize: 15, fontWeight: "600", color: "#0f2b22", marginTop: 4 },
  listLine: { color: "#14201a", marginTop: 4 },
  cardTitle: { fontWeight: "700", fontSize: 16 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  badge: {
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
  etaBadge: {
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
  error: { color: "#b42318" },
  supportBtn: {
    backgroundColor: "#0f6b4c",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 4,
  },
  supportBtnText: { color: "white", fontWeight: "700" },
});
