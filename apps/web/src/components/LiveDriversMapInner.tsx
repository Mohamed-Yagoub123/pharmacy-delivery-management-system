"use client";

import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";

type DriverPin = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  pharmacyName: string | null;
  lat: number | null;
  lng: number | null;
  online: boolean;
  currentDelivery: {
    orderNumber: string;
    status: string;
  } | null;
};

const onlineIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export default function LiveDriversMapInner({ drivers }: { drivers: DriverPin[] }) {
  const center =
    drivers.length > 0 && drivers[0].lat != null && drivers[0].lng != null
      ? { lat: drivers[0].lat, lng: drivers[0].lng }
      : { lat: 45.4215, lng: -75.6972 };

  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={12}
        style={{ height: 480, width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {drivers.map((d) =>
          d.lat != null && d.lng != null ? (
            <Marker key={d.id} position={[d.lat, d.lng]} icon={onlineIcon}>
              <Popup>
                <strong>
                  {d.firstName} {d.lastName}
                </strong>
                <br />
                {d.pharmacyName || "Pharmacy"}
                <br />
                {d.online ? "Online" : "Last known location"}
                <br />
                {d.currentDelivery
                  ? `${d.currentDelivery.orderNumber} · ${d.currentDelivery.status}`
                  : "No active delivery"}
                {d.phone ? (
                  <>
                    <br />
                    {d.phone}
                  </>
                ) : null}
              </Popup>
            </Marker>
          ) : null
        )}
      </MapContainer>
      {drivers.length === 0 ? (
        <div style={{ padding: "0.85rem 1rem", color: "var(--muted)" }}>
          No driver locations available.
        </div>
      ) : null}
    </div>
  );
}
