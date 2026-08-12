"use client";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix leaflet icon
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const HOSPITALS = [
  { name: "Metro General Hospital", lat: 14.5950, lng: 121.0050, status: "OVERLOADED" },
  { name: "North Harbor Medical Center", lat: 14.5995, lng: 120.9842, status: "OPERATIONAL" },
  { name: "Zone 7 District Hospital", lat: 14.6050, lng: 121.0400, status: "OVERLOADED" },
  { name: "Central City Hospital", lat: 14.5890, lng: 120.9780, status: "OPERATIONAL" },
  { name: "South Bay Medical", lat: 14.5700, lng: 120.9900, status: "OPERATIONAL" },
];

const ZONES = [
  { name: "Zone 7 — HIGH RISK", lat: 14.6050, lng: 121.0400, risk: "CRITICAL", color: "#ef4444" },
  { name: "Zone 8 — HIGH RISK", lat: 14.5950, lng: 121.0050, risk: "HIGH", color: "#f97316" },
  { name: "Zone 4 — MEDIUM RISK", lat: 14.5700, lng: 120.9900, risk: "HIGH", color: "#f97316" },
  { name: "Zone 3 — MEDIUM RISK", lat: 14.5890, lng: 120.9780, risk: "MEDIUM", color: "#eab308" },
];

export default function CitizenMapContent() {
  return (
    <div className="space-y-4">
      <div className="rounded-xl overflow-hidden border border-slate-200" style={{ height: "360px" }}>
        <MapContainer center={[14.5995, 120.9842]} zoom={12} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
          {HOSPITALS.map((h, i) => (
            <Marker key={i} position={[h.lat, h.lng]}>
              <Popup>
                <div>
                  <strong>{h.name}</strong><br />
                  Status: <span style={{ color: h.status === "OVERLOADED" ? "red" : "green" }}>{h.status}</span>
                </div>
              </Popup>
            </Marker>
          ))}
          {ZONES.map((z, i) => (
            <Circle key={i} center={[z.lat, z.lng]} radius={800}
              pathOptions={{ color: z.color, fillColor: z.color, fillOpacity: 0.1, weight: 2 }}>
              <Popup><strong>{z.name}</strong></Popup>
            </Circle>
          ))}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Map Legend</h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0"></span><span className="text-slate-600">Critical Risk Zone</span></div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-orange-500 flex-shrink-0"></span><span className="text-slate-600">High Risk Zone</span></div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-yellow-500 flex-shrink-0"></span><span className="text-slate-600">Medium Risk Zone</span></div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-blue-500 flex-shrink-0"></span><span className="text-slate-600">Hospital / Facility</span></div>
        </div>
      </div>

      {/* Hospitals */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-2">Nearby Emergency Facilities</h3>
        <div className="space-y-2">
          {HOSPITALS.map((h, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-900">{h.name}</p>
                <p className="text-xs text-slate-500">Emergency Services Available</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                h.status === "OVERLOADED" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
              }`}>{h.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
