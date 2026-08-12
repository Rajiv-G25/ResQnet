import { db } from "./index";
import {
  users, locations, incidents, responders, deployments,
  hospitals, ambulances, resources, citizenReports, incidentUpdates,
} from "./schema";
import bcrypt from "bcryptjs";

const ZONES = [
  { zone: "Zone 1", district: "North Harbor", lat: 14.5995, lng: 120.9842, risk: "LOW" as const, population: 45000 },
  { zone: "Zone 2", district: "East Ridge", lat: 14.6200, lng: 121.0100, risk: "MEDIUM" as const, population: 62000 },
  { zone: "Zone 3", district: "Central Market", lat: 14.5890, lng: 120.9780, risk: "MEDIUM" as const, population: 88000 },
  { zone: "Zone 4", district: "South Bay", lat: 14.5700, lng: 120.9900, risk: "HIGH" as const, population: 73000 },
  { zone: "Zone 5", district: "West Hills", lat: 14.6100, lng: 120.9600, risk: "LOW" as const, population: 39000 },
  { zone: "Zone 6", district: "Riverside", lat: 14.6300, lng: 121.0200, risk: "MEDIUM" as const, population: 55000 },
  { zone: "Zone 7", district: "Industrial East", lat: 14.6050, lng: 121.0400, risk: "CRITICAL" as const, population: 91000 },
  { zone: "Zone 8", district: "Metro Core", lat: 14.5950, lng: 121.0050, risk: "HIGH" as const, population: 120000 },
  { zone: "Zone 9", district: "Airport Area", lat: 14.5080, lng: 121.0190, risk: "MEDIUM" as const, population: 34000 },
  { zone: "Zone 10", district: "University Belt", lat: 14.6050, lng: 120.9900, risk: "LOW" as const, population: 67000 },
];

const INCIDENT_TYPES = ["MEDICAL", "FIRE", "ROAD_ACCIDENT", "FLOOD", "PUBLIC_SAFETY", "INFRASTRUCTURE", "GAS_CHEMICAL", "OTHER"] as const;
const SEVERITIES = ["LOW", "MODERATE", "HIGH", "CRITICAL"] as const;
const STATUSES = ["RECEIVED", "VERIFIED", "RESPONSE_ASSIGNED", "DISPATCHED", "EN_ROUTE", "ON_SCENE", "BEING_MANAGED", "RESOLVED"] as const;

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pastDate(daysAgo: number, hoursVariance = 12): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(d.getHours() - randomInt(0, hoursVariance));
  return d;
}

async function seed() {
  console.log("🌱 Seeding ResQNet AI database...");

  // Clear existing data
  await db.delete(incidentUpdates);
  await db.delete(resources);
  await db.delete(ambulances);
  await db.delete(deployments);
  await db.delete(citizenReports);
  await db.delete(incidents);
  await db.delete(responders);
  await db.delete(hospitals);
  await db.delete(users);
  await db.delete(locations);

  console.log("✓ Cleared existing data");

  // ─── Users ────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("password123", 10);
  const adminHash = await bcrypt.hash("admin123", 10);

  const [citizen] = await db.insert(users).values([
    { name: "Maria Santos", email: "citizen@resqnet.ai", passwordHash, role: "CITIZEN", phone: "+63-912-345-6789" },
    { name: "Carlos Reyes", email: "operator@resqnet.ai", passwordHash, role: "OPERATOR", phone: "+63-917-234-5678" },
    { name: "Admin User", email: "admin@resqnet.ai", passwordHash: adminHash, role: "ADMIN", phone: "+63-919-876-5432" },
  ]).returning();

  console.log("✓ Created users");

  // ─── Locations ────────────────────────────────────────────────────────────
  const locationRows = await db.insert(locations).values(
    ZONES.map(z => ({
      zone: z.zone,
      district: z.district,
      latitude: z.lat + (Math.random() - 0.5) * 0.01,
      longitude: z.lng + (Math.random() - 0.5) * 0.01,
      address: `${z.district}, ${z.zone}, Metro City`,
      riskLevel: z.risk,
      population: z.population,
    }))
  ).returning();

  console.log("✓ Created locations");

  // ─── Hospitals ────────────────────────────────────────────────────────────
  const hospitalData = [
    { name: "Metro General Hospital", locIdx: 7, icuCap: 80, icuAvail: 12, emBeds: 120, emAvail: 18, occ: 0.86 }, // Zone 8 - high occ
    { name: "North Harbor Medical Center", locIdx: 0, icuCap: 40, icuAvail: 22, emBeds: 60, emAvail: 35, occ: 0.42 },
    { name: "East Ridge Community Hospital", locIdx: 1, icuCap: 30, icuAvail: 8, emBeds: 50, emAvail: 12, occ: 0.74 },
    { name: "Zone 7 District Hospital", locIdx: 6, icuCap: 50, icuAvail: 5, emBeds: 80, emAvail: 8, occ: 0.89 }, // Zone 7 - critically high
    { name: "South Bay Medical", locIdx: 3, icuCap: 35, icuAvail: 15, emBeds: 55, emAvail: 28, occ: 0.58 },
    { name: "Central City Hospital", locIdx: 2, icuCap: 60, icuAvail: 20, emBeds: 90, emAvail: 30, occ: 0.65 },
    { name: "West Hills Clinic", locIdx: 4, icuCap: 20, icuAvail: 14, emBeds: 30, emAvail: 20, occ: 0.35 },
    { name: "Riverside Health Center", locIdx: 5, icuCap: 25, icuAvail: 10, emBeds: 40, emAvail: 18, occ: 0.62 },
    { name: "Airport Emergency Facility", locIdx: 8, icuCap: 15, icuAvail: 9, emBeds: 25, emAvail: 15, occ: 0.45 },
    { name: "University Medical Institute", locIdx: 9, icuCap: 45, icuAvail: 18, emBeds: 70, emAvail: 35, occ: 0.55 },
  ];

  const hospitalRows = await db.insert(hospitals).values(
    hospitalData.map((h, i) => ({
      hospitalId: `HSP-${String(i + 1).padStart(3, "0")}`,
      name: h.name,
      locationId: locationRows[h.locIdx].id,
      icuCapacity: h.icuCap,
      icuAvailable: h.icuAvail,
      emergencyBeds: h.emBeds,
      emergencyBedsAvailable: h.emAvail,
      occupancy: h.occ,
      status: h.occ > 0.85 ? ("OVERLOADED" as const) : h.occ > 0.7 ? ("PARTIAL" as const) : ("OPERATIONAL" as const),
    }))
  ).returning();

  console.log("✓ Created hospitals");

  // ─── Responders ───────────────────────────────────────────────────────────
  const responderData: Array<{name: string; team: typeof responders.$inferInsert["teamType"]; locIdx: number; avail: boolean; status: typeof responders.$inferInsert["status"]}> = [];
  const teams = ["MEDICAL", "FIRE", "POLICE", "RESCUE", "HAZMAT", "FLOOD_RESPONSE"] as const;

  // Zone 7 has fewer available responders (design choice)
  for (let i = 0; i < 55; i++) {
    const isZone7 = i >= 20 && i < 30; // Zone 7 responders
    const avail = isZone7 ? Math.random() > 0.65 : Math.random() > 0.35; // Zone 7 only 35% available
    const locIdx = isZone7 ? 6 : Math.floor(Math.random() * 10);
    responderData.push({
      name: `Team ${String.fromCharCode(65 + (i % 26))}-${i + 1}`,
      team: randomFrom(teams),
      locIdx,
      avail,
      status: avail ? "AVAILABLE" : (Math.random() > 0.5 ? "DEPLOYED" : "ON_SCENE"),
    });
  }

  const responderRows = await db.insert(responders).values(
    responderData.map((r, i) => ({
      responderId: `RSP-${String(i + 1).padStart(3, "0")}`,
      name: r.name,
      teamType: r.team,
      locationId: locationRows[r.locIdx].id,
      availability: r.avail,
      status: r.status,
    }))
  ).returning();

  console.log("✓ Created responders");

  // ─── Ambulances ───────────────────────────────────────────────────────────
  const ambStatuses = ["AVAILABLE", "DISPATCHED", "ON_SCENE", "TRANSPORTING", "MAINTENANCE"] as const;
  const ambulanceRows = await db.insert(ambulances).values(
    Array.from({ length: 30 }, (_, i) => {
      const isZone7 = i >= 12 && i < 18;
      const locIdx = isZone7 ? 6 : Math.floor(Math.random() * 10);
      const status = isZone7
        ? (Math.random() > 0.7 ? "AVAILABLE" : randomFrom(["DISPATCHED", "ON_SCENE", "TRANSPORTING"] as const))
        : randomFrom(ambStatuses);
      return {
        ambulanceId: `AMB-${String(i + 1).padStart(3, "0")}`,
        locationId: locationRows[locIdx].id,
        status,
        eta: status === "AVAILABLE" ? null : randomInt(5, 45),
        fuelLevel: randomInt(40, 100),
        lastUpdated: new Date(),
      };
    })
  ).returning();

  console.log("✓ Created ambulances");

  // ─── Resources ────────────────────────────────────────────────────────────
  const resTypes = ["EQUIPMENT", "VEHICLE", "MEDICINE", "COMMUNICATION", "SHELTER"] as const;
  await db.insert(resources).values(
    Array.from({ length: 100 }, (_, i) => ({
      resourceId: `RES-${String(i + 1).padStart(4, "0")}`,
      type: randomFrom(resTypes),
      quantity: randomInt(5, 200),
      locationId: locationRows[Math.floor(Math.random() * 10)].id,
      status: Math.random() > 0.2 ? "AVAILABLE" : "DEPLOYED",
    }))
  );

  console.log("✓ Created resources");

  // ─── Incidents ────────────────────────────────────────────────────────────
  const incidentRows = [];
  let reportCounter = 800;

  const incidentDescriptions: Record<string, string[]> = {
    MEDICAL: ["Person collapsed on the street", "Cardiac arrest reported", "Severe injury from fall", "Unconscious individual found"],
    FIRE: ["Building fire spreading to adjacent structures", "Vehicle fire on highway", "Electrical fire in apartment complex", "Warehouse fire with possible trapped workers"],
    ROAD_ACCIDENT: ["Two vehicles collided at intersection", "Motorcycle accident with casualties", "Multi-vehicle pile-up on expressway", "Pedestrian hit by vehicle"],
    FLOOD: ["Floodwaters rising in residential area", "Road submerged, vehicles stranded", "Basement flooding in commercial building", "River overflow threatening homes"],
    PUBLIC_SAFETY: ["Crowd disturbance at public venue", "Reports of suspicious package", "Violent altercation with injuries", "Missing person in high-risk area"],
    INFRASTRUCTURE: ["Power line down across road", "Water main break flooding street", "Bridge structure compromised", "Gas pipe rupture detected"],
    GAS_CHEMICAL: ["Gas leak reported from residential building", "Chemical spill at industrial facility", "Fuel truck leak on highway", "Explosion at factory with toxic release"],
    OTHER: ["Unknown emergency reported by bystander", "Unusual situation requiring response", "Multiple calls about unidentified event"],
  };

  // Create 500+ incidents (more for Zone 7)
  for (let i = 0; i < 520; i++) {
    reportCounter++;
    const daysAgo = randomInt(0, 180); // 6 months
    const isZone7 = i < 120; // Zone 7 has 120+ incidents (high volume)
    const locIdx = isZone7 ? 6 : Math.floor(Math.random() * 10);
    const loc = locationRows[locIdx];

    // Zone 7 has more critical/high severity
    const sevRoll = Math.random();
    let severity: typeof SEVERITIES[number];
    if (isZone7) {
      severity = sevRoll < 0.35 ? "CRITICAL" : sevRoll < 0.65 ? "HIGH" : sevRoll < 0.85 ? "MODERATE" : "LOW";
    } else {
      severity = sevRoll < 0.12 ? "CRITICAL" : sevRoll < 0.35 ? "HIGH" : sevRoll < 0.65 ? "MODERATE" : "LOW";
    }

    const type = randomFrom(INCIDENT_TYPES);
    const resolvedRatio = isZone7 ? 0.55 : 0.75; // Zone 7 fewer resolved
    const statusRoll = Math.random();
    let status: typeof STATUSES[number];
    if (statusRoll < 0.05) status = "RECEIVED";
    else if (statusRoll < 0.1) status = "VERIFIED";
    else if (statusRoll < 0.15) status = "RESPONSE_ASSIGNED";
    else if (statusRoll < 0.18) status = "DISPATCHED";
    else if (statusRoll < 0.22) status = "EN_ROUTE";
    else if (statusRoll < 0.27) status = "ON_SCENE";
    else if (statusRoll < 0.30) status = "BEING_MANAGED";
    else status = "RESOLVED";

    // Zone 7 slower response
    const responseTime = isZone7 ? randomInt(12, 45) : randomInt(6, 25);
    const reportedAt = pastDate(daysAgo, 20);
    const resolvedAt = status === "RESOLVED" ? new Date(reportedAt.getTime() + responseTime * 60000 * 3) : null;

    const descriptions = incidentDescriptions[type] || incidentDescriptions.OTHER;

    const [inc] = await db.insert(incidents).values({
      incidentId: `INC-2026-${String(reportCounter).padStart(6, "0")}`,
      type,
      severity,
      status: status as typeof incidents.$inferInsert["status"],
      description: randomFrom(descriptions),
      locationId: loc.id,
      reportedAt,
      resolvedAt,
      responseTimeMinutes: status === "RESOLVED" ? responseTime : null,
      createdAt: reportedAt,
    }).returning();

    incidentRows.push(inc);
  }

  console.log(`✓ Created ${incidentRows.length} incidents`);

  // ─── Deployments ──────────────────────────────────────────────────────────
  let deplCount = 0;
  for (let i = 0; i < Math.min(incidentRows.length, 320); i++) {
    const inc = incidentRows[i];
    const status = inc.status;
    if (!["RECEIVED", "VERIFIED"].includes(status)) {
      const responder = responderRows[randomInt(0, responderRows.length - 1)];
      const dispatchTime = new Date(inc.reportedAt!.getTime() + randomInt(3, 15) * 60000);
      const arrivalTime = ["ON_SCENE", "BEING_MANAGED", "RESOLVED"].includes(status)
        ? new Date(dispatchTime.getTime() + randomInt(8, 30) * 60000) : null;

      await db.insert(deployments).values({
        deploymentId: `DEP-${String(i + 1).padStart(5, "0")}`,
        incidentId: inc.id,
        responderId: responder.id,
        dispatchTime,
        arrivalTime,
        outcome: status === "RESOLVED" ? "SUCCESSFUL" : null,
        status: status === "RESOLVED" ? "COMPLETED" : "DISPATCHED",
      });
      deplCount++;
    }
  }

  console.log(`✓ Created ${deplCount} deployments`);

  // ─── Citizen Reports ──────────────────────────────────────────────────────
  const allUsers = await db.select().from(users);
  const citizenUser = allUsers.find(u => u.email === "citizen@resqnet.ai");
  const publicStatuses = ["RECEIVED", "VERIFIED", "RESPONSE_ASSIGNED", "EN_ROUTE", "ON_SCENE", "RESOLVED"] as const;

  const reportPublicMessages: Record<string, string[]> = {
    RECEIVED: ["Your report has been received. Our team is reviewing it."],
    VERIFIED: ["Your incident has been verified by our team."],
    RESPONSE_ASSIGNED: ["A response team has been assigned to your incident."],
    EN_ROUTE: ["Your emergency response team is currently on the way."],
    ON_SCENE: ["Emergency responders are now on scene."],
    RESOLVED: ["Your incident has been resolved. Thank you for reporting."],
  };

  const citizenReportRows = [];
  for (let i = 0; i < 55; i++) {
    const inc = incidentRows[i];
    const status = randomFrom(publicStatuses);
    const reportId = `RQ-2026-${String(800 + i + 1).padStart(6, "0")}`;
    const zone = ZONES[Math.floor(Math.random() * 10)];

    const [cr] = await db.insert(citizenReports).values({
      reportId,
      citizenId: citizenUser!.id,
      incidentId: inc.id,
      reportType: inc.type,
      description: inc.description,
      citizenSeverity: inc.severity,
      latitude: zone.lat + (Math.random() - 0.5) * 0.01,
      longitude: zone.lng + (Math.random() - 0.5) * 0.01,
      address: `${randomInt(1, 999)} Main Street, ${zone.district}`,
      zone: zone.zone,
      status: status as typeof citizenReports.$inferInsert["status"],
      createdAt: inc.reportedAt,
    }).returning();

    citizenReportRows.push(cr);

    // Create timeline updates
    const timeline = ["RECEIVED", "VERIFIED", "RESPONSE_ASSIGNED", "EN_ROUTE", "ON_SCENE", "RESOLVED"];
    const currentIdx = timeline.indexOf(status);
    for (let j = 0; j <= currentIdx; j++) {
      const s = timeline[j] as typeof incidentUpdates.$inferInsert["status"];
      await db.insert(incidentUpdates).values({
        reportId: cr.id,
        status: s,
        publicMessage: randomFrom(reportPublicMessages[s] || ["Status updated."]),
        internalMessage: `Internal: ${s} - auto-generated`,
        createdAt: new Date(inc.reportedAt!.getTime() + j * 600000),
      });
    }
  }

  console.log(`✓ Created ${citizenReportRows.length} citizen reports`);
  console.log("\n✅ Seed complete!");
  console.log("\n📋 Demo Accounts:");
  console.log("  Citizen:  citizen@resqnet.ai  / password123");
  console.log("  Operator: operator@resqnet.ai / password123");
  console.log("  Admin:    admin@resqnet.ai    / admin123");
}

seed().catch(console.error).finally(() => process.exit(0));
