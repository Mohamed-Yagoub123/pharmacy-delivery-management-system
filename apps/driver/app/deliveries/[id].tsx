import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api } from "@/lib/api";

type Delivery = {
  id: string;
  status: string;
  order: {
    id: string;
    orderNumber: string;
    qrPayload: string;
    instructions?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    patient: { firstName: string; lastName: string; phone: string };
    pharmacy: { name: string; phone: string };
  };
};

export default function DeliveryDetailScreen() {
  const { id, scanned } = useLocalSearchParams<{ id: string; scanned?: string }>();
  const router = useRouter();
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failReason, setFailReason] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [notes, setNotes] = useState("");
  const [signatureName, setSignatureName] = useState("");
  const [proofPhoto, setProofPhoto] = useState<string | null>(null);
  const [failPhoto, setFailPhoto] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const data = await api<{ delivery: Delivery }>(`/api/deliveries/${id}`);
      setDelivery(data.delivery);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  const addressQuery = useMemo(() => {
    if (!delivery) return "";
    const o = delivery.order;
    return encodeURIComponent(
      `${o.addressLine1} ${o.city} ${o.state} ${o.postalCode}`
    );
  }, [delivery]);

  async function pickPhoto(kind: "proof" | "fail") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setError("Camera permission is required for proof photos");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.55,
      base64: true,
      exif: false,
    });
    if (result.canceled || !result.assets?.[0]?.base64) return;
    const asset = result.assets[0];
    const mime = asset.mimeType || "image/jpeg";
    const dataUrl = `data:${mime};base64,${asset.base64}`;
    if (kind === "proof") setProofPhoto(dataUrl);
    else setFailPhoto(dataUrl);
  }

  async function startDelivery() {
    if (!delivery) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/deliveries/${delivery.id}/start`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Start failed");
    } finally {
      setBusy(false);
    }
  }

  async function completeDelivery(qrPayload: string) {
    if (!delivery) return;
    setBusy(true);
    setError("");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") throw new Error("Location permission required");
      const loc = await Location.getCurrentPositionAsync({});
      await api(`/api/deliveries/${delivery.id}/complete`, {
        method: "POST",
        body: JSON.stringify({
          qrPayload,
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          notes: notes.trim() || undefined,
          signatureName: signatureName.trim() || undefined,
          proofPhotoBase64: proofPhoto || undefined,
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Complete failed");
    } finally {
      setBusy(false);
    }
  }

  async function failDelivery() {
    if (!delivery || failReason.trim().length < 3) {
      setError("Enter a failure reason");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(`/api/deliveries/${delivery.id}/fail`, {
        method: "POST",
        body: JSON.stringify({
          failureReason: failReason.trim(),
          notes: notes.trim() || undefined,
          failurePhotoBase64: failPhoto || undefined,
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (scanned && delivery?.status === "OUT_FOR_DELIVERY") {
      setManualCode(String(scanned));
    }
  }, [scanned, delivery?.id, delivery?.status]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color="#0f6b4c" />
      </View>
    );
  }

  if (!delivery) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{error || "Delivery not found"}</Text>
      </View>
    );
  }

  const o = delivery.order;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{o.orderNumber}</Text>
      <Text style={styles.badge}>{delivery.status.replaceAll("_", " ")}</Text>
      <Text style={styles.section}>
        {o.patient.firstName} {o.patient.lastName} · {o.patient.phone}
      </Text>
      <Text>
        {o.addressLine1}
        {o.addressLine2 ? `, ${o.addressLine2}` : ""}
      </Text>
      <Text>
        {o.city}, {o.state} {o.postalCode}
      </Text>
      <Text style={styles.muted}>Instructions: {o.instructions || "None"}</Text>
      <Text style={styles.muted}>
        Pharmacy: {o.pharmacy.name} · {o.pharmacy.phone}
      </Text>

      <MapView
        style={styles.map}
        initialRegion={{
          latitude: 45.4215,
          longitude: -75.6972,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
      >
        <Marker
          coordinate={{ latitude: 45.4215, longitude: -75.6972 }}
          title="Delivery area"
          description={o.addressLine1}
        />
      </MapView>

      <Pressable
        style={styles.buttonSecondary}
        onPress={() => {
          const url = Platform.select({
            ios: `maps:0,0?q=${addressQuery}`,
            android: `geo:0,0?q=${addressQuery}`,
            default: `https://www.google.com/maps/dir/?api=1&destination=${addressQuery}`,
          });
          if (url) Linking.openURL(url);
        }}
      >
        <Text style={styles.buttonSecondaryText}>Navigate</Text>
      </Pressable>

      {delivery.status === "ASSIGNED" ? (
        <Pressable style={styles.button} onPress={startDelivery} disabled={busy}>
          <Text style={styles.buttonText}>Start delivery</Text>
        </Pressable>
      ) : null}

      {delivery.status === "OUT_FOR_DELIVERY" ? (
        <>
          <Text style={styles.section}>Proof of delivery</Text>
          <TextInput
            style={styles.input}
            placeholder="Signed by (recipient name)"
            value={signatureName}
            onChangeText={setSignatureName}
          />
          <TextInput
            style={[styles.input, styles.notes]}
            placeholder="Delivery notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <Pressable style={styles.buttonSecondary} onPress={() => pickPhoto("proof")}>
            <Text style={styles.buttonSecondaryText}>
              {proofPhoto ? "Retake proof photo" : "Take proof photo"}
            </Text>
          </Pressable>
          {proofPhoto ? (
            <Image source={{ uri: proofPhoto }} style={styles.preview} />
          ) : null}

          <Pressable
            style={styles.button}
            onPress={() =>
              router.push({ pathname: "/scan", params: { deliveryId: delivery.id } })
            }
          >
            <Text style={styles.buttonText}>Scan QR / barcode</Text>
          </Pressable>
          <TextInput
            style={styles.input}
            placeholder="Or enter QR / order number"
            value={manualCode}
            onChangeText={setManualCode}
            autoCapitalize="characters"
          />
          <Pressable
            style={styles.button}
            disabled={busy || !manualCode}
            onPress={() => completeDelivery(manualCode.trim())}
          >
            <Text style={styles.buttonText}>Confirm delivered</Text>
          </Pressable>
        </>
      ) : null}

      {!["DELIVERED", "CANCELLED", "FAILED"].includes(delivery.status) ? (
        <>
          <Text style={styles.section}>Cannot complete</Text>
          <TextInput
            style={styles.input}
            placeholder="Failure reason"
            value={failReason}
            onChangeText={setFailReason}
          />
          <TextInput
            style={[styles.input, styles.notes]}
            placeholder="Extra notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <Pressable style={styles.buttonSecondary} onPress={() => pickPhoto("fail")}>
            <Text style={styles.buttonSecondaryText}>
              {failPhoto ? "Retake failure photo" : "Take failure photo"}
            </Text>
          </Pressable>
          {failPhoto ? <Image source={{ uri: failPhoto }} style={styles.preview} /> : null}
          <Pressable style={styles.danger} onPress={failDelivery} disabled={busy}>
            <Text style={styles.buttonText}>Mark failed</Text>
          </Pressable>
        </>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {busy ? <ActivityIndicator color="#0f6b4c" /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 8, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "700", color: "#12241c" },
  section: { fontWeight: "700", marginTop: 8, color: "#0a4d37" },
  muted: { color: "#5a6d63" },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#e8f3ee",
    color: "#0a4d37",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
    fontWeight: "700",
    fontSize: 12,
  },
  map: { height: 180, borderRadius: 12, marginVertical: 8 },
  button: {
    backgroundColor: "#0f6b4c",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonSecondary: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#d3dfd8",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "700" },
  buttonSecondaryText: { color: "#14201a", fontWeight: "700" },
  danger: {
    backgroundColor: "#b42318",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#d3dfd8",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "white",
  },
  notes: { minHeight: 72, textAlignVertical: "top" },
  preview: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    backgroundColor: "#eef3f0",
  },
  error: { color: "#b42318" },
});
