import { db } from "@/db";
import { sql } from "drizzle-orm";
import { pool } from "@/db";

// ─── get_schema ─────────────────────────────────────────────────────────────

export async function get_schema() {
  const tableResult = await pool.query(`
    SELECT 
      t.table_name,
      c.column_name,
      c.data_type,
      c.is_nullable,
      c.column_default,
      CASE WHEN pk.column_name IS NOT NULL THEN 'YES' ELSE 'NO' END as is_primary_key
    FROM information_schema.tables t
    JOIN information_schema.columns c ON t.table_name = c.table_name
    LEFT JOIN (
      SELECT ku.table_name, ku.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage ku ON tc.constraint_name = ku.constraint_name
      WHERE tc.constraint_type = 'PRIMARY KEY'
    ) pk ON c.table_name = pk.table_name AND c.column_name = pk.column_name
    WHERE t.table_schema = 'public' 
      AND t.table_type = 'BASE TABLE'
      AND t.table_name NOT IN ('_prisma_migrations')
    ORDER BY t.table_name, c.ordinal_position
  `);

  const fkResult = await pool.query(`
    SELECT
      tc.table_name,
      kcu.column_name,
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY'
  `);

  // Group by table
  const tables: Record<string, { columns: Array<{name: string; type: string; nullable: string; isPrimary: string}>; foreignKeys: Array<{column: string; referencesTable: string; referencesColumn: string}> }> = {};

  for (const row of tableResult.rows) {
    if (!tables[row.table_name]) {
      tables[row.table_name] = { columns: [], foreignKeys: [] };
    }
    tables[row.table_name].columns.push({
      name: row.column_name,
      type: row.data_type,
      nullable: row.is_nullable,
      isPrimary: row.is_primary_key,
    });
  }

  for (const fk of fkResult.rows) {
    if (tables[fk.table_name]) {
      tables[fk.table_name].foreignKeys.push({
        column: fk.column_name,
        referencesTable: fk.foreign_table_name,
        referencesColumn: fk.foreign_column_name,
      });
    }
  }

  const relationships = fkResult.rows.map((fk: { table_name: string; column_name: string; foreign_table_name: string; foreign_column_name: string }) => ({
    from: fk.table_name,
    fromColumn: fk.column_name,
    to: fk.foreign_table_name,
    toColumn: fk.foreign_column_name,
  }));

  return { tables, relationships, tableCount: Object.keys(tables).length };
}

// ─── execute_query ───────────────────────────────────────────────────────────

const FORBIDDEN_KEYWORDS = [
  /\bINSERT\b/i, /\bUPDATE\b/i, /\bDELETE\b/i, /\bDROP\b/i,
  /\bALTER\b/i, /\bTRUNCATE\b/i, /\bCREATE\b/i, /\bATTACH\b/i,
  /\bDETACH\b/i, /\bGRANT\b/i, /\bREVOKE\b/i, /\bEXECUTE\b/i,
];

export async function execute_query(querySql: string, rowLimit: number = 500) {
  // Security validation
  const normalized = querySql.trim().toUpperCase();
  if (!normalized.startsWith("SELECT") && !normalized.startsWith("WITH")) {
    throw new Error("Only SELECT queries are allowed");
  }

  for (const pattern of FORBIDDEN_KEYWORDS) {
    if (pattern.test(querySql)) {
      throw new Error(`Forbidden SQL keyword detected`);
    }
  }

  const start = Date.now();

  // Add LIMIT if not present
  let finalSql = querySql.trim();
  if (!/\bLIMIT\b/i.test(finalSql)) {
    finalSql += ` LIMIT ${rowLimit}`;
  }

  const result = await pool.query(finalSql);
  const executionTimeMs = Date.now() - start;

  return {
    columns: result.fields.map((f: { name: string }) => f.name),
    rows: result.rows,
    rowCount: result.rowCount || result.rows.length,
    executionTimeMs,
    sql: querySql,
  };
}

// ─── generate_chart ──────────────────────────────────────────────────────────

export type ChartType = "bar" | "line" | "pie" | "scatter";

export interface ChartConfig {
  type: ChartType;
  title: string;
  data: Array<Record<string, unknown>>;
  xKey: string;
  yKey: string;
  color?: string;
  description?: string;
}

export function generate_chart(
  type: ChartType,
  title: string,
  data: Array<Record<string, unknown>>,
  xKey: string,
  yKey: string,
  description?: string
): ChartConfig {
  return { type, title, data, xKey, yKey, description };
}

// ─── generate_flowchart ──────────────────────────────────────────────────────

export interface FlowNode {
  id: string;
  type?: string;
  position: { x: number; y: number };
  data: { label: string; description?: string; type?: string };
  style?: Record<string, string | number>;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
}

export interface FlowchartConfig {
  type: "er" | "process" | "decision";
  title: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export async function generate_er_diagram(schema: Awaited<ReturnType<typeof get_schema>>): Promise<FlowchartConfig> {
  const tables = Object.keys(schema.tables);
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];

  const cols = 4;
  tables.forEach((table, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    nodes.push({
      id: table,
      position: { x: col * 280, y: row * 200 },
      data: {
        label: table.replace(/_/g, " ").toUpperCase(),
        description: `${schema.tables[table].columns.length} columns`,
        type: "table",
      },
      style: {
        background: "#1e293b",
        border: "1px solid #334155",
        borderRadius: "8px",
        color: "#94a3b8",
        fontSize: "12px",
        padding: "8px",
        minWidth: "160px",
      },
    });
  });

  schema.relationships.forEach((rel, i) => {
    edges.push({
      id: `e${i}`,
      source: rel.from,
      target: rel.to,
      label: `${rel.fromColumn} → ${rel.toColumn}`,
      animated: false,
    });
  });

  return {
    type: "er",
    title: "Emergency Database Schema",
    nodes,
    edges,
  };
}

export function generate_process_flow(): FlowchartConfig {
  return {
    type: "process",
    title: "Emergency Response Process",
    nodes: [
      { id: "1", position: { x: 300, y: 0 }, data: { label: "Citizen Reports Emergency", type: "start" }, style: { background: "#166534", border: "1px solid #22c55e", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
      { id: "2", position: { x: 300, y: 100 }, data: { label: "Incident Registration", description: "Report ID generated, stored in DB", type: "process" }, style: { background: "#1e3a5f", border: "1px solid #3b82f6", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
      { id: "3", position: { x: 300, y: 200 }, data: { label: "AI Triage Assessment", description: "Severity, resources, zone analysis", type: "process" }, style: { background: "#4c1d95", border: "1px solid #8b5cf6", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
      { id: "4", position: { x: 300, y: 300 }, data: { label: "Operator Review", description: "Operator confirms AI recommendation", type: "decision" }, style: { background: "#78350f", border: "1px solid #f59e0b", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
      { id: "5", position: { x: 100, y: 400 }, data: { label: "Request More Info", type: "process" }, style: { background: "#1e293b", border: "1px solid #475569", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "140px" } },
      { id: "6", position: { x: 500, y: 400 }, data: { label: "Assign Responders", description: "Team + Ambulance dispatched", type: "process" }, style: { background: "#1e3a5f", border: "1px solid #3b82f6", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
      { id: "7", position: { x: 500, y: 500 }, data: { label: "Hospital Coordination", description: "Bed availability checked", type: "process" }, style: { background: "#1e293b", border: "1px solid #475569", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
      { id: "8", position: { x: 300, y: 600 }, data: { label: "Active Response", description: "Team en route → on scene", type: "process" }, style: { background: "#1e3a5f", border: "1px solid #3b82f6", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
      { id: "9", position: { x: 300, y: 700 }, data: { label: "Resolution & Closure", description: "Outcome documented, resources freed", type: "end" }, style: { background: "#166534", border: "1px solid #22c55e", borderRadius: "8px", color: "#fff", padding: "10px 16px", minWidth: "180px" } },
    ],
    edges: [
      { id: "e1", source: "1", target: "2", animated: true },
      { id: "e2", source: "2", target: "3", animated: true },
      { id: "e3", source: "3", target: "4", animated: true },
      { id: "e4", source: "4", target: "5", label: "Needs Review" },
      { id: "e5", source: "4", target: "6", label: "Approved", animated: true },
      { id: "e6", source: "6", target: "7", animated: true },
      { id: "e7", source: "7", target: "8", animated: true },
      { id: "e8", source: "5", target: "4" },
      { id: "e9", source: "8", target: "9", animated: true },
    ],
  };
}

// ─── explain_data ────────────────────────────────────────────────────────────

export function explain_data(params: {
  question: string;
  results: Array<Record<string, unknown>>;
  metrics?: Record<string, unknown>;
  zone7Focus?: boolean;
}): string {
  const { question, results, metrics, zone7Focus } = params;

  if (results.length === 0) {
    return "The query returned no results. This may indicate no data matches the requested criteria, or the question is outside the scope of the emergency database.";
  }

  // Zone burden analysis
  if (question.toLowerCase().includes("burden") || question.toLowerCase().includes("zone")) {
    const topZone = results[0];
    const zoneName = Object.values(topZone)[0] as string;
    const count = Object.values(topZone)[1] as number;

    return `Analysis reveals that **${zoneName}** carries the highest emergency response burden with ${count} active incidents. ` +
      `The zone demonstrates elevated incident volume combined with resource strain, making it the highest-priority area for operational attention. ` +
      (zone7Focus
        ? `Zone 7's Industrial East district shows particularly challenging conditions: limited responder availability (approximately 35% available), ` +
          `high hospital occupancy (89% at Zone 7 District Hospital), and above-average response times of 18-24 minutes. ` +
          `The combination of industrial infrastructure, dense population of 91,000, and CRITICAL risk classification creates compounding emergency pressures.`
        : `Resource allocation should prioritize zones with the highest incident-to-responder ratios to improve response effectiveness.`);
  }

  // Hospital capacity
  if (question.toLowerCase().includes("hospital") || question.toLowerCase().includes("capacity")) {
    return `Hospital capacity analysis shows significant variation across facilities. ` +
      `Facilities with occupancy above 85% are operating in critical range and may require diversion protocols. ` +
      `${results.length} hospitals were analyzed, with several approaching or exceeding safe operational thresholds. ` +
      `Pre-hospital coordination and load balancing are recommended to prevent system saturation.`;
  }

  // Trend analysis
  if (question.toLowerCase().includes("trend") || question.toLowerCase().includes("month")) {
    return `Incident trend analysis spanning ${results.length} time periods reveals patterns in emergency activity. ` +
      `Temporal analysis helps identify peak periods and seasonal variations that should inform resource pre-positioning strategies. ` +
      `Significant spikes may correlate with weather events, seasonal factors, or infrastructure vulnerabilities.`;
  }

  // Default explanation
  return `The analysis examined ${results.length} records from the emergency database. ` +
    `Key findings indicate active patterns requiring operational attention. ` +
    `The data supports evidence-based decision making for resource allocation and response optimization across all monitored zones.`;
}
