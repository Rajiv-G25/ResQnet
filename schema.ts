import {
  pgTable,
  text,
  integer,
  real,
  boolean,
  timestamp,
  pgEnum,
  serial,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ─────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum("user_role", ["CITIZEN", "OPERATOR", "ADMIN"]);
export const riskLevelEnum = pgEnum("risk_level", ["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
export const incidentTypeEnum = pgEnum("incident_type", [
  "MEDICAL", "FIRE", "ROAD_ACCIDENT", "FLOOD", "PUBLIC_SAFETY",
  "INFRASTRUCTURE", "GAS_CHEMICAL", "OTHER",
]);
export const severityEnum = pgEnum("severity", ["LOW", "MODERATE", "HIGH", "CRITICAL"]);
export const incidentStatusEnum = pgEnum("incident_status", [
  "RECEIVED", "VERIFIED", "RESPONSE_ASSIGNED", "DISPATCHED",
  "EN_ROUTE", "ON_SCENE", "BEING_MANAGED", "RESOLVED", "CLOSED", "CANCELLED",
]);
export const responderTeamTypeEnum = pgEnum("responder_team_type", [
  "MEDICAL", "FIRE", "POLICE", "RESCUE", "HAZMAT", "FLOOD_RESPONSE",
]);
export const responderStatusEnum = pgEnum("responder_status", [
  "AVAILABLE", "DEPLOYED", "ON_SCENE", "RETURNING", "OFF_DUTY",
]);
export const ambulanceStatusEnum = pgEnum("ambulance_status", [
  "AVAILABLE", "DISPATCHED", "ON_SCENE", "TRANSPORTING", "MAINTENANCE",
]);
export const resourceTypeEnum = pgEnum("resource_type", [
  "EQUIPMENT", "VEHICLE", "MEDICINE", "COMMUNICATION", "SHELTER",
]);
export const deploymentStatusEnum = pgEnum("deployment_status", [
  "DISPATCHED", "EN_ROUTE", "ON_SCENE", "COMPLETED", "CANCELLED",
]);
export const reportStatusEnum = pgEnum("report_status", [
  "RECEIVED", "VERIFIED", "RESPONSE_ASSIGNED", "DISPATCHED",
  "EN_ROUTE", "ON_SCENE", "BEING_MANAGED", "RESOLVED", "CLOSED", "CANCELLED",
]);
export const missionStatusEnum = pgEnum("mission_status", [
  "ACTIVE", "COMPLETED", "ARCHIVED",
]);
export const widgetTypeEnum = pgEnum("widget_type", [
  "BAR", "LINE", "PIE", "SCATTER", "TABLE", "METRIC",
]);
export const hospitalStatusEnum = pgEnum("hospital_status", [
  "OPERATIONAL", "PARTIAL", "OVERLOADED", "OFFLINE",
]);

// ─── Tables ────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("CITIZEN"),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("users_email_idx").on(t.email),
]);

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  zone: text("zone").notNull(),
  district: text("district").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  address: text("address").notNull(),
  riskLevel: riskLevelEnum("risk_level").notNull().default("LOW"),
  population: integer("population").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("locations_zone_idx").on(t.zone),
]);

export const incidents = pgTable("incidents", {
  id: serial("id").primaryKey(),
  incidentId: text("incident_id").notNull().unique(),
  type: incidentTypeEnum("type").notNull(),
  severity: severityEnum("severity").notNull(),
  status: incidentStatusEnum("status").notNull().default("RECEIVED"),
  description: text("description").notNull(),
  locationId: integer("location_id").notNull().references(() => locations.id),
  reportedAt: timestamp("reported_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
  responseTimeMinutes: real("response_time_minutes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  index("incidents_status_idx").on(t.status),
  index("incidents_severity_idx").on(t.severity),
  index("incidents_type_idx").on(t.type),
  index("incidents_location_idx").on(t.locationId),
]);

export const responders = pgTable("responders", {
  id: serial("id").primaryKey(),
  responderId: text("responder_id").notNull().unique(),
  name: text("name").notNull(),
  teamType: responderTeamTypeEnum("team_type").notNull(),
  locationId: integer("location_id").notNull().references(() => locations.id),
  availability: boolean("availability").notNull().default(true),
  status: responderStatusEnum("status").notNull().default("AVAILABLE"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("responders_status_idx").on(t.status),
  index("responders_location_idx").on(t.locationId),
]);

export const deployments = pgTable("deployments", {
  id: serial("id").primaryKey(),
  deploymentId: text("deployment_id").notNull().unique(),
  incidentId: integer("incident_id").notNull().references(() => incidents.id),
  responderId: integer("responder_id").notNull().references(() => responders.id),
  dispatchTime: timestamp("dispatch_time").defaultNow().notNull(),
  arrivalTime: timestamp("arrival_time"),
  outcome: text("outcome"),
  status: deploymentStatusEnum("status").notNull().default("DISPATCHED"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("deployments_incident_idx").on(t.incidentId),
  index("deployments_responder_idx").on(t.responderId),
]);

export const hospitals = pgTable("hospitals", {
  id: serial("id").primaryKey(),
  hospitalId: text("hospital_id").notNull().unique(),
  name: text("name").notNull(),
  locationId: integer("location_id").notNull().references(() => locations.id),
  icuCapacity: integer("icu_capacity").notNull().default(0),
  icuAvailable: integer("icu_available").notNull().default(0),
  emergencyBeds: integer("emergency_beds").notNull().default(0),
  emergencyBedsAvailable: integer("emergency_beds_available").notNull().default(0),
  occupancy: real("occupancy").notNull().default(0),
  status: hospitalStatusEnum("status").notNull().default("OPERATIONAL"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("hospitals_location_idx").on(t.locationId),
]);

export const ambulances = pgTable("ambulances", {
  id: serial("id").primaryKey(),
  ambulanceId: text("ambulance_id").notNull().unique(),
  locationId: integer("location_id").notNull().references(() => locations.id),
  status: ambulanceStatusEnum("status").notNull().default("AVAILABLE"),
  eta: integer("eta"),
  fuelLevel: real("fuel_level").notNull().default(100),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
}, (t) => [
  index("ambulances_status_idx").on(t.status),
  index("ambulances_location_idx").on(t.locationId),
]);

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  resourceId: text("resource_id").notNull().unique(),
  type: resourceTypeEnum("type").notNull(),
  quantity: integer("quantity").notNull().default(0),
  locationId: integer("location_id").notNull().references(() => locations.id),
  status: text("status").notNull().default("AVAILABLE"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("resources_location_idx").on(t.locationId),
]);

export const citizenReports = pgTable("citizen_reports", {
  id: serial("id").primaryKey(),
  reportId: text("report_id").notNull().unique(),
  citizenId: integer("citizen_id").notNull().references(() => users.id),
  incidentId: integer("incident_id").references(() => incidents.id),
  reportType: incidentTypeEnum("report_type").notNull(),
  description: text("description").notNull(),
  citizenSeverity: severityEnum("citizen_severity"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  address: text("address"),
  zone: text("zone"),
  contactPhone: text("contact_phone"),
  status: reportStatusEnum("status").notNull().default("RECEIVED"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("citizen_reports_report_id_idx").on(t.reportId),
  index("citizen_reports_citizen_idx").on(t.citizenId),
  index("citizen_reports_status_idx").on(t.status),
]);

export const incidentUpdates = pgTable("incident_updates", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => citizenReports.id),
  status: reportStatusEnum("status").notNull(),
  internalMessage: text("internal_message"),
  publicMessage: text("public_message").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  createdBy: integer("created_by").references(() => users.id),
}, (t) => [
  index("incident_updates_report_idx").on(t.reportId),
]);

export const responseAssignments = pgTable("response_assignments", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => citizenReports.id),
  responderId: integer("responder_id").references(() => responders.id),
  ambulanceId: integer("ambulance_id").references(() => ambulances.id),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  eta: integer("eta"),
  status: text("status").notNull().default("ASSIGNED"),
}, (t) => [
  index("response_assignments_report_idx").on(t.reportId),
]);

export const missions = pgTable("missions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  objective: text("objective"),
  userId: integer("user_id").notNull().references(() => users.id),
  question: text("question").notNull(),
  status: missionStatusEnum("status").notNull().default("ACTIVE"),
  resultJson: text("result_json"),
  sqlUsed: text("sql_used"),
  tablesUsed: text("tables_used"),
  executionTime: integer("execution_time"),
  stepCount: integer("step_count").notNull().default(0),
  chartCount: integer("chart_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  index("missions_user_idx").on(t.userId),
]);

export const missionSteps = pgTable("mission_steps", {
  id: serial("id").primaryKey(),
  missionId: integer("mission_id").notNull().references(() => missions.id),
  stepNumber: integer("step_number").notNull(),
  name: text("name").notNull(),
  status: text("status").notNull().default("PENDING"),
  result: text("result"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("mission_steps_mission_idx").on(t.missionId),
]);

export const dashboardWidgets = pgTable("dashboard_widgets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  widgetType: widgetTypeEnum("widget_type").notNull(),
  configuration: text("configuration").notNull(),
  missionId: integer("mission_id").references(() => missions.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("dashboard_widgets_user_idx").on(t.userId),
]);

// ─── Relations ──────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
  citizenReports: many(citizenReports),
  missions: many(missions),
  dashboardWidgets: many(dashboardWidgets),
}));

export const locationsRelations = relations(locations, ({ many }) => ({
  incidents: many(incidents),
  responders: many(responders),
  hospitals: many(hospitals),
  ambulances: many(ambulances),
  resources: many(resources),
}));

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  location: one(locations, { fields: [incidents.locationId], references: [locations.id] }),
  deployments: many(deployments),
  citizenReports: many(citizenReports),
}));

export const respondersRelations = relations(responders, ({ one, many }) => ({
  location: one(locations, { fields: [responders.locationId], references: [locations.id] }),
  deployments: many(deployments),
  responseAssignments: many(responseAssignments),
}));

export const deploymentsRelations = relations(deployments, ({ one }) => ({
  incident: one(incidents, { fields: [deployments.incidentId], references: [incidents.id] }),
  responder: one(responders, { fields: [deployments.responderId], references: [responders.id] }),
}));

export const hospitalsRelations = relations(hospitals, ({ one }) => ({
  location: one(locations, { fields: [hospitals.locationId], references: [locations.id] }),
}));

export const ambulancesRelations = relations(ambulances, ({ one }) => ({
  location: one(locations, { fields: [ambulances.locationId], references: [locations.id] }),
}));

export const resourcesRelations = relations(resources, ({ one }) => ({
  location: one(locations, { fields: [resources.locationId], references: [locations.id] }),
}));

export const citizenReportsRelations = relations(citizenReports, ({ one, many }) => ({
  citizen: one(users, { fields: [citizenReports.citizenId], references: [users.id] }),
  incident: one(incidents, { fields: [citizenReports.incidentId], references: [incidents.id] }),
  updates: many(incidentUpdates),
  assignments: many(responseAssignments),
}));

export const incidentUpdatesRelations = relations(incidentUpdates, ({ one }) => ({
  report: one(citizenReports, { fields: [incidentUpdates.reportId], references: [citizenReports.id] }),
  createdByUser: one(users, { fields: [incidentUpdates.createdBy], references: [users.id] }),
}));

export const responseAssignmentsRelations = relations(responseAssignments, ({ one }) => ({
  report: one(citizenReports, { fields: [responseAssignments.reportId], references: [citizenReports.id] }),
  responder: one(responders, { fields: [responseAssignments.responderId], references: [responders.id] }),
  ambulance: one(ambulances, { fields: [responseAssignments.ambulanceId], references: [ambulances.id] }),
}));

export const missionsRelations = relations(missions, ({ one, many }) => ({
  user: one(users, { fields: [missions.userId], references: [users.id] }),
  steps: many(missionSteps),
  widgets: many(dashboardWidgets),
}));

export const missionStepsRelations = relations(missionSteps, ({ one }) => ({
  mission: one(missions, { fields: [missionSteps.missionId], references: [missions.id] }),
}));

export const dashboardWidgetsRelations = relations(dashboardWidgets, ({ one }) => ({
  user: one(users, { fields: [dashboardWidgets.userId], references: [users.id] }),
  mission: one(missions, { fields: [dashboardWidgets.missionId], references: [missions.id] }),
}));
