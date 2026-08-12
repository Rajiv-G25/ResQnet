"use client";
import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, LayersControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function createColoredIcon(color: string) {
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="width:14px;height:14px;background:${color};border:2px solid white;border-radius:50%;box-shadow:0 0 6px ${color}"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

const RISK_COLORS: Record<string, string> = {
  CRITICAL: "#ef4444",
  HIGH: "#f97316",
  MEDIUM: "#eab308",
  LOW: "#22c55e",
};

const STATIC_ZONES = [
  { zone: "Zone 1", lat: 14.5995, lng: 120.9842, risk: "LOW", incidents: 30 },
  { zone: "Zone 2", lat: 14.6200, lng: 121.0100, risk: "MEDIUM", incidents: 48 },
  { zone: "Zone 3", lat: 14.5890, lng: 120.9780, risk: "MEDIUM", incidents: 52 },
  { zone: "Zone 4", lat: 14.5700, lng: 120.9900, risk: "HIGH", incidents: 71 },
  { zone: "Zone 5", lat: 14.6100, lng: 120.9600, risk: "LOW", incidents: 25 },
  { zone: "Zone 6", lat: 14.6300, lng: 121.0200, risk: "MEDIUM", incidents: 44 },
  { zone: "Zone 7", lat: 14.6050, lng: 121.0400, risk: "CRITICAL", incidents: 120 },
  { zone: "Zone 8", lat: 14.5950, lng: 121.0050, risk: "HIGH", incidents: 89 },
  { zone: "Zone 9", lat: 14.5080, lng: 121.0190, risk: "MEDIUM", incidents: 35 },
  { zone: "Zone 10", lat: 14.6050, lng: 120.9900, risk: "LOW", incidents: 28 },
];

const STATIC_HOSPITALS = [
  { name: "Metro General Hospital", lat: 14.5950, lng: 121.0050, occupancy: 86, status: "OVERLOADED" },
  { name: "North Harbor Medical Center", lat: 14.5995, lng: 120.9842, occupancy: 42, status: "OPERATIONAL" },
  { name: "Zone 7 District Hospital", lat: 14.6050, lng: 121.0400, occupancy: 89, status: "OVERLOADED" },
  { name: "Central City Hospital", lat: 14.5890, lng: 120.9780, occupancy: 65, status: "OPERATIONAL" },
  { name: "South Bay Medical", lat: 14.5700, lng: 120.9900, occupancy: 58, status: "OPERATIONAL" },
];

const LEGEND_ITEMS = [
  { color: "#ef4444", label: "Critical Risk Zone" },
  { color: "#f97316", label: "High Risk Zone" },
  { color: "#eab308", label: "Medium Risk Zone" },
  { color: "#22c55e", label: "Low Risk Zone / Hospital" },
  { color: "#3b82f6", label: "Active Incident" },
];

export default function OperationsMapContent() {
  const [mapData, setMapData] = useState<{
    incidents: Array<Record<string, unknown>>;
    hospitals: Array<Record<string, unknown>>;
    ambulances: Array<Record<string, unknown>>;
  } | null>(null);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("resqnet_token") : null;
    fetch("/api/operations/map", {
      headers: { "Authorization": `Bearer ${token || ""}` },
    }).then(r => r.json()).then(d => {
      if (d.success) setMapData(d);
    }).catch(() => {});
  }, []);

  const incidents = (mapData?.incidents || []).slice(0, 30) as Array<{
    id: number; type: string; severity: string; location?: { latitude: number; longitude: number; zone: string } | null
  }>;

  const hospitals = mapData?.hospitals as Array<{
    name: string; occupancy: number; status: string; location?: { latitude: number; longitude: number } | null
  }> || STATIC_HOSPITALS.map(h => ({ ...h, location: { latitude: h.lat, longitude: h.lng } }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Active Incidents", value: incidents.length, color: "text-red-400" },
          { label: "Hospitals Monitored", value: STATIC_HOSPITALS.length, color: "text-blue-400" },
          { label: "Critical Zones", value: STATIC_ZONES.filter(z => z.risk === "CRITICAL").length, color: "text-orange-400" },
          { label: "Ambulances Active", value: 18, color: "text-green-400" },
        ].map((stat, i) => (
          <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <p className="text-slate-400 text-xs">{stat.label}</p>
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden" style={{ height: "480px" }}>
        <MapContainer center={[14.5995, 120.9842]} zoom={12} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {/* Zone circles */}
          {STATIC_ZONES.map((z, i) => (
            <Circle key={i} center={[z.lat, z.lng]} radius={900}
              pathOptions={{
                color: RISK_COLORS[z.risk] || "#22c55e",
                fillColor: RISK_COLORS[z.risk] || "#22c55e",
                fillOpacity: 0.08,
                weight: 1.5,
              }}>
              <Popup>
                <div style={{ color: "#0f172a" }}>
                  <strong>{z.zone}</strong><br />
                  Risk: <span style={{ color: RISK_COLORS[z.risk] }}>{z.risk}</span><br />
                  Incidents: {z.incidents}
                </div>
              </Popup>
            </Circle>
          ))}

          {/* Hospitals */}
          {STATIC_HOSPITALS.map((h, i) => (
            <Marker key={i} position={[h.lat, h.lng]} icon={createColoredIcon("#22c55e")}>
              <Popup>
                <div style={{ color: "#0f172a" }}>
                  <strong>{h.name}</strong><br />
                  Occupancy: {h.occupancy}%<br />
                  Status: <span style={{ color: h.status === "OVERLOADED" ? "red" : "green" }}>{h.status}</span>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Active incidents from DB */}
          {incidents.filter(i => i.location).map((inc, idx) => (
            <Marker key={idx}
              position={[inc.location!.latitude, inc.location!.longitude]}
              icon={createColoredIcon("#3b82f6")}>
              <Popup>
                <div style={{ color: "#0f172a" }}>
                  <strong>{inc.type}</strong><br />
                  Severity: {inc.severity}<br />
                  Zone: {inc.location!.zone}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h3 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">Map Legend</h3>
        <div className="flex flex-wrap gap-4">
          {LEGEND_ITEMS.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: item.color }}></div>
              <span className="text-slate-400 text-xs">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
