import * as Location from "expo-location";
import { api } from "./api";

let watchSub: Location.LocationSubscription | null = null;
let lastSentAt = 0;

export async function startLocationSharing() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Location permission is required for live tracking");
  }

  if (watchSub) return;

  watchSub = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 10000,
      distanceInterval: 25,
    },
    async (pos) => {
      const now = Date.now();
      if (now - lastSentAt < 8000) return;
      lastSentAt = now;
      try {
        await api("/api/drivers/location", {
          method: "POST",
          body: JSON.stringify({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }),
        });
      } catch {
        // Keep watching; next tick may succeed
      }
    }
  );
}

export function stopLocationSharing() {
  watchSub?.remove();
  watchSub = null;
}
