"use client";
import ReactFlow, {
  Background, Controls, MiniMap, Node, Edge,
} from "reactflow";
import "reactflow/dist/style.css";

interface FlowNode {
  id: string;
  position: { x: number; y: number };
  data: { label: string; description?: string };
  style?: Record<string, unknown>;
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
}

interface Props {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export default function FlowchartViewer({ nodes, edges }: Props) {
  const rfNodes: Node[] = nodes.map(n => ({
    id: n.id,
    position: n.position,
    data: {
      label: (
        <div>
          <div style={{ fontWeight: 600, fontSize: "12px" }}>{n.data.label}</div>
          {n.data.description && <div style={{ fontSize: "10px", opacity: 0.7, marginTop: "2px" }}>{n.data.description}</div>}
        </div>
      ),
    },
    style: n.style as React.CSSProperties | undefined,
  }));

  const rfEdges: Edge[] = edges.map(e => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    animated: e.animated || false,
    style: { stroke: "#475569" },
    labelStyle: { fill: "#94a3b8", fontSize: "10px" },
  }));

  return (
    <div style={{ height: "500px", background: "#0f172a", borderRadius: "8px" }}>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        fitView
        attributionPosition="bottom-right"
      >
        <Background color="#1e293b" gap={24} />
        <Controls style={{ background: "#1e293b", border: "1px solid #334155" }} />
        <MiniMap style={{ background: "#0f172a" }} nodeColor="#1e293b" />
      </ReactFlow>
    </div>
  );
}
