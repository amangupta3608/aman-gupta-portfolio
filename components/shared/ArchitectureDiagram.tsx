import type { ArchEdge, ArchGroup, ArchNode } from "@/data/portfolio";

const CELL_W = 220;
const CELL_H = 124;
const NODE_W = 164;
const NODE_H = 64;

const tone: Record<NonNullable<ArchNode["tone"]>, { stroke: string; dot: string }> = {
  edge: { stroke: "var(--console-info)", dot: "var(--console-info)" },
  core: { stroke: "var(--console-accent)", dot: "var(--console-accent)" },
  data: { stroke: "var(--console-ok)", dot: "var(--console-ok)" },
  ext: { stroke: "var(--console-muted)", dot: "var(--console-muted)" },
};

function center(node: ArchNode) {
  return { x: node.col * CELL_W + CELL_W / 2, y: node.row * CELL_H + CELL_H / 2 };
}

/** Clip a centre-to-centre segment to the node rectangles so arrows touch the box edges. */
function segment(a: ArchNode, b: ArchNode) {
  const ca = center(a);
  const cb = center(b);
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  const hw = NODE_W / 2 + 6;
  const hh = NODE_H / 2 + 6;
  const scale = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return {
    x1: ca.x + dx * scale,
    y1: ca.y + dy * scale,
    x2: cb.x - dx * scale,
    y2: cb.y - dy * scale,
  };
}

export function ArchitectureDiagram({
  id,
  title,
  nodes,
  edges,
  groups = [],
  className = "h-auto w-full min-w-[560px]",
}: {
  id: string;
  title: string;
  /** Defaults to a minimum width with horizontal scroll; card previews pass a fluid size instead. */
  className?: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  groups?: ArchGroup[];
}) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const cols = Math.max(...nodes.map((node) => node.col)) + 1;
  const rows = Math.max(...nodes.map((node) => node.row)) + 1;
  const width = Math.max(4, cols) * CELL_W;
  const height = rows * CELL_H + 20;
  const description = edges
    .map((edge) => `${byId.get(edge.from)?.label} to ${byId.get(edge.to)?.label}${edge.label ? ` (${edge.label})` : ""}`)
    .join("; ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={`${id}-title ${id}-desc`}
      className={className}
    >
      <title id={`${id}-title`}>{title}</title>
      <desc id={`${id}-desc`}>{description}</desc>
      <defs>
        <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--console-muted)" />
        </marker>
      </defs>

      {groups.map((group) => {
        const x = group.cols[0] * CELL_W + 10;
        const y = group.rows[0] * CELL_H + 4;
        const w = (group.cols[1] - group.cols[0] + 1) * CELL_W - 20;
        const h = (group.rows[1] - group.rows[0] + 1) * CELL_H + 10;
        return (
          <g key={group.label}>
            <rect x={x} y={y} width={w} height={h} rx={14} fill="rgba(255,255,255,0.015)" stroke="var(--console-line)" strokeDasharray="6 6" />
            <text x={x + 14} y={y + h - 12} fontFamily="var(--font-mono)" fontSize={11} fill="var(--console-muted)" letterSpacing={0.4}>
              {group.label}
            </text>
          </g>
        );
      })}

      {edges.map((edge) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        const { x1, y1, x2, y2 } = segment(from, to);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        return (
          <g key={`${edge.from}-${edge.to}`}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--console-line)"
              strokeWidth={1.5}
              strokeDasharray={edge.dashed ? "3 5" : undefined}
              markerEnd={`url(#${id}-arrow)`}
            />
            {!edge.dashed ? (
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--console-accent)" strokeOpacity={0.75} strokeWidth={1.5} className="flow-line" />
            ) : null}
            {edge.label ? (
              <g transform={`translate(${mx} ${my})`}>
                <rect x={-(edge.label.length * 3.7 + 8)} y={-10} width={edge.label.length * 7.4 + 16} height={20} rx={4} fill="var(--console-bg)" stroke="var(--console-line)" />
                <text textAnchor="middle" dominantBaseline="central" fontFamily="var(--font-mono)" fontSize={11} fill="var(--console-muted)">
                  {edge.label}
                </text>
              </g>
            ) : null}
          </g>
        );
      })}

      {nodes.map((node) => {
        const { x, y } = center(node);
        const style = tone[node.tone ?? "core"];
        return (
          <g key={node.id} transform={`translate(${x - NODE_W / 2} ${y - NODE_H / 2})`}>
            <rect width={NODE_W} height={NODE_H} rx={10} fill="var(--console-raised)" stroke="var(--console-line)" />
            <rect width={3} height={NODE_H - 24} x={0} y={12} rx={1.5} fill={style.stroke} />
            <circle cx={NODE_W - 14} cy={14} r={3} fill={style.dot} />
            <text x={16} y={27} fontFamily="var(--font-sans)" fontSize={15} fontWeight={500} fill="var(--console-fg)">
              {node.label}
            </text>
            {node.sub ? (
              <text x={16} y={47} fontFamily="var(--font-mono)" fontSize={11.5} fill="var(--console-muted)">
                {node.sub}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
