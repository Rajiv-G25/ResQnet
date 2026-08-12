import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateReportId(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(100000 + Math.random() * 900000);
  return `RQ-${year}-${num}`;
}

export function generateIncidentId(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(100000 + Math.random() * 900000);
  return `INC-${year}-${num}`;
}

export function formatDateTime(date: Date | string | null): string {
  if (!date) return "N/A";
  return new Date(date).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function formatTime(date: Date | string | null): string {
  if (!date) return "N/A";
  return new Date(date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function timeAgo(date: Date | string | null): string {
  if (!date) return "N/A";
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function severityColor(severity: string): string {
  switch (severity) {
    case "CRITICAL": return "text-red-400 bg-red-400/10 border-red-400/30";
    case "HIGH": return "text-orange-400 bg-orange-400/10 border-orange-400/30";
    case "MODERATE": return "text-yellow-400 bg-yellow-400/10 border-yellow-400/30";
    case "LOW": return "text-green-400 bg-green-400/10 border-green-400/30";
    default: return "text-gray-400 bg-gray-400/10 border-gray-400/30";
  }
}

export function statusColor(status: string): string {
  switch (status) {
    case "RECEIVED": return "text-blue-400 bg-blue-400/10";
    case "VERIFIED": return "text-cyan-400 bg-cyan-400/10";
    case "RESPONSE_ASSIGNED": return "text-indigo-400 bg-indigo-400/10";
    case "DISPATCHED": return "text-purple-400 bg-purple-400/10";
    case "EN_ROUTE": return "text-yellow-400 bg-yellow-400/10";
    case "ON_SCENE": return "text-orange-400 bg-orange-400/10";
    case "BEING_MANAGED": return "text-amber-400 bg-amber-400/10";
    case "RESOLVED": return "text-green-400 bg-green-400/10";
    case "CLOSED": return "text-gray-400 bg-gray-400/10";
    case "CANCELLED": return "text-red-400 bg-red-400/10";
    default: return "text-gray-400 bg-gray-400/10";
  }
}

export function riskColor(risk: string): string {
  switch (risk) {
    case "CRITICAL": return "text-red-400";
    case "HIGH": return "text-orange-400";
    case "MEDIUM": return "text-yellow-400";
    case "LOW": return "text-green-400";
    default: return "text-gray-400";
  }
}

export function incidentTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    MEDICAL: "Medical Emergency",
    FIRE: "Fire",
    ROAD_ACCIDENT: "Road Accident",
    FLOOD: "Flood",
    PUBLIC_SAFETY: "Public Safety",
    INFRASTRUCTURE: "Infrastructure",
    GAS_CHEMICAL: "Gas/Chemical",
    OTHER: "Other",
  };
  return labels[type] || type;
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    RECEIVED: "Received",
    VERIFIED: "Verified",
    RESPONSE_ASSIGNED: "Response Assigned",
    DISPATCHED: "Dispatched",
    EN_ROUTE: "Team En Route",
    ON_SCENE: "On Scene",
    BEING_MANAGED: "Being Managed",
    RESOLVED: "Resolved",
    CLOSED: "Closed",
    CANCELLED: "Cancelled",
  };
  return labels[status] || status;
}

export function apiError(message: string, status: number = 400) {
  return Response.json({ success: false, error: message }, { status });
}

export function apiSuccess(data: unknown, status: number = 200) {
  return Response.json({ success: true, ...((typeof data === "object" && data !== null) ? data : { data }) }, { status });
}
