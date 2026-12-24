import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchIntelligenceMeta } from '../lib/api';
import { SectionHeading } from './ui/MotionPrimitives';
import type { CareerGraphEdge, CareerGraphNode, FullRoleCatalogItem } from '../types';

interface CareerPathViewProps {
  targetRole: string;
  catalog: FullRoleCatalogItem[];
  onSelectTargetRole: (role: string) => void;
}

const TRACK_COLORS: Record<string, string> = {
  'Software Engineering': '#F4F2EC',
  'Data & Analytics': '#A3A6AD',
  'AI & ML': '#FF4F17',
  'Cloud & Security': '#10B981',
};

/** BFS shortest directed path finder across the 15-role graph */
function findShortestPath(
  edges: CareerGraphEdge[],
  start: string,
  goal: string
): CareerGraphEdge[] {
  if (!start || !goal || start === goal) return [];
  const adj = new Map<string, CareerGraphEdge[]>();
  for (const e of edges) {
    const list = adj.get(e.from) ?? [];
    list.push(e);
    adj.set(e.from, list);
  }
  const visited = new Set<string>([start]);
  const queue: Array<{ node: string; path: CareerGraphEdge[] }> = [{ node: start, path: [] }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const edge of adj.get(cur.node) ?? []) {
      if (visited.has(edge.to)) continue;
      const nextPath = [...cur.path, edge];
      if (edge.to === goal) return nextPath;
      visited.add(edge.to);
      queue.push({ node: edge.to, path: nextPath });
    }
  }
  return [];
}

export function CareerPathView({ targetRole, catalog, onSelectTargetRole }: CareerPathViewProps) {
  const [nodes, setNodes] = useState<CareerGraphNode[]>([]);
  const [edges, setEdges] = useState<CareerGraphEdge[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>(targetRole);
  const [trackFilter, setTrackFilter] = useState<string>('All');
  const [routeStart, setRouteStart] = useState<string>('Python Developer');
  const [routeGoal, setRouteGoal] = useState<string>(targetRole);

  useEffect(() => {
    let active = true;
    fetchIntelligenceMeta(targetRole)
      .then((res) => {
        if (!active) return;
        setNodes(res.graph.nodes);
        setEdges(res.graph.edges);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const routeEdges = useMemo(
    () => findShortestPath(edges, routeStart, routeGoal),
    [edges, routeStart, routeGoal]
  );

  const routeEdgeKeys = useMemo(
    () => new Set(routeEdges.map((e) => `${e.from}->${e.to}`)),
    [routeEdges]
  );

  const routeNodes = useMemo(() => {
    const set = new Set<string>();
    if (routeEdges.length > 0) {
      set.add(routeStart);
      routeEdges.forEach((e) => set.add(e.to));
    }
    return set;
  }, [routeEdges, routeStart]);

  const outgoing = edges.filter((e) => e.from === selectedRole);
  const incoming = edges.filter((e) => e.to === selectedRole);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const profile = catalog.find((c) => c.role === selectedRole);
  const tracks = ['All', ...Object.keys(TRACK_COLORS)];

  return (
    <div className="space-y-10">
      <SectionHeading
        index="Career & Intelligence"
        title="Interactive Career Path Explorer"
        subtitle="Filter by track, click any role node, or compute the shortest multi-hop transition route between any two roles."
        action={
          <div className="flex flex-wrap border border-black/15 dark:border-white/15">
            {tracks.map((t) => (
              <button
                key={t}
                onClick={() => setTrackFilter(t)}
                className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                  trackFilter === t
                    ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                    : 'text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        }
      />

      {/* Multi-Hop Transition Route Finder */}
      <div className="border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="path-from" className="block font-mono text-[10px] text-[#585A60] dark:text-[#92959C]">
                Starting role
              </label>
              <select
                id="path-from"
                value={routeStart}
                onChange={(e) => setRouteStart(e.target.value)}
                className="mt-1.5 w-full border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs font-medium dark:border-white/15 dark:bg-[#070708]"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="path-to" className="block font-mono text-[10px] text-[#585A60] dark:text-[#92959C]">
                Destination role
              </label>
              <select
                id="path-to"
                value={routeGoal}
                onChange={(e) => setRouteGoal(e.target.value)}
                className="mt-1.5 w-full border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs font-medium dark:border-white/15 dark:bg-[#070708]"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="shrink-0 font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">
            {routeStart === routeGoal
              ? 'Select two different roles'
              : routeEdges.length > 0
                ? `${routeEdges.length}-hop route found`
                : 'No directed route found (try reverse direction)'}
          </div>
        </div>

        {routeEdges.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-black/10 pt-5 dark:border-white/10">
            <span className="border border-black/15 px-3 py-1.5 text-xs font-semibold dark:border-white/15">
              {routeStart}
            </span>
            {routeEdges.map((edge) => (
              <div key={`${edge.from}-${edge.to}`} className="flex items-center gap-3">
                <div className="flex flex-col items-center">
                  <ArrowRight className="h-3.5 w-3.5 text-[#D93800] dark:text-[#FF4F17]" />
                  {edge.bridgeSkills.length > 0 && (
                    <span className="font-mono text-[9px] text-[#585A60] dark:text-[#92959C]">
                      +{edge.bridgeSkills.slice(0, 2).join(', ')}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedRole(edge.to)}
                  className="border border-[#D93800]/60 bg-[#D93800]/[0.08] px-3 py-1.5 text-xs font-semibold text-[#D93800] dark:border-[#FF4F17]/60 dark:bg-[#FF4F17]/[0.12] dark:text-[#FF4F17]"
                >
                  {edge.to}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Directed Network Graph */}
      <div className="border border-black/10 bg-[#0A0B0D] p-5 sm:p-6 dark:border-white/10">
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] text-[#92959C]">
          {Object.entries(TRACK_COLORS).map(([track, color]) => (
            <span key={track} className="inline-flex items-center gap-2">
              <span className="h-2 w-2" style={{ backgroundColor: color }} />
              {track}
            </span>
          ))}
        </div>

        <div className="overflow-x-auto border border-white/10 bg-[#070708]">
          <svg viewBox="0 0 940 520" className="h-[420px] w-full min-w-[780px]">
            <defs>
              <marker id="arrow-signal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#FF4F17" />
              </marker>
            </defs>

            {edges.map((e) => {
              const a = nodeMap.get(e.from);
              const b = nodeMap.get(e.to);
              if (!a || !b) return null;
              const onRoute = routeEdgeKeys.has(`${e.from}->${e.to}`);
              const isRelated = e.from === selectedRole || e.to === selectedRole;
              const hot = onRoute || (routeEdges.length === 0 && isRelated);
              return (
                <line
                  key={`${e.from}-${e.to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={hot ? '#FF4F17' : 'rgba(244,242,236,0.12)'}
                  strokeWidth={onRoute ? 2.8 : hot ? 2 : 1}
                  strokeDasharray={hot ? '6 4' : undefined}
                  className={hot ? 'animate-edge-flow' : undefined}
                  markerEnd={hot ? 'url(#arrow-signal)' : undefined}
                />
              );
            })}

            {nodes.map((n) => {
              const active = n.id === selectedRole;
              const onRoute = routeNodes.has(n.id);
              const neighbor = outgoing.some((e) => e.to === n.id) || incoming.some((e) => e.from === n.id);
              const matchesTrack = trackFilter === 'All' || n.track === trackFilter;
              const color = TRACK_COLORS[n.track] ?? '#F4F2EC';
              return (
                <g
                  key={n.id}
                  onClick={() => setSelectedRole(n.id)}
                  className="cursor-pointer transition-opacity"
                  opacity={!matchesTrack ? 0.2 : active || onRoute || neighbor ? 1 : 0.65}
                >
                  <rect
                    x={n.x - 68}
                    y={n.y - 20}
                    width={136}
                    height={40}
                    fill={active || onRoute ? '#FF4F17' : '#111215'}
                    stroke={active || onRoute ? '#FF4F17' : neighbor ? '#F4F2EC' : color}
                    strokeWidth={active || onRoute ? 2 : 1}
                  />
                  <text
                    x={n.x}
                    y={n.y + 4}
                    textAnchor="middle"
                    fill={active || onRoute ? '#070708' : '#F4F2EC'}
                    fontSize="10.5"
                    fontWeight={active || onRoute ? '700' : '500'}
                    fontFamily="Manrope, sans-serif"
                  >
                    {n.role.length > 20 ? n.role.replace(' Engineer', ' Eng.').replace(' Developer', ' Dev.') : n.role}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Role Details */}
      <div className="grid grid-cols-1 gap-0 border border-black/10 dark:border-white/10 lg:grid-cols-12">
        <div className="border-b border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11] sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">
            {profile?.meta.track ?? 'Career Profile'}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold">{selectedRole}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#585A60] dark:text-[#92959C]">
            {profile?.description}
          </p>
          {profile && (
            <div className="mt-5 space-y-3 border-t border-black/10 pt-5 text-xs dark:border-white/10">
              <p>
                <span className="font-semibold">Prerequisites: </span>
                <span className="text-[#585A60] dark:text-[#92959C]">
                  {profile.meta.prerequisites.join(', ')}
                </span>
              </p>
              <p>
                <span className="font-semibold">Core skills: </span>
                <span className="text-[#585A60] dark:text-[#92959C]">
                  {profile.core_skills.join(' · ')}
                </span>
              </p>
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              onClick={() => onSelectTargetRole(selectedRole)}
              className="bg-[#D93800] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
            >
              Set as Active Target Role
            </button>
            <button
              onClick={() => setRouteStart(selectedRole)}
              className="border border-black/15 px-4 py-2.5 text-xs font-medium hover:border-[#0C0C0D] dark:border-white/20 dark:hover:border-[#F4F2EC]"
            >
              Route from here
            </button>
          </div>
        </div>

        <div className="bg-[#FAF9F6] p-6 dark:bg-[#0B0C0E] sm:p-8 lg:col-span-7">
          <h2 className="font-display text-base font-semibold">
            Direct transitions from {selectedRole}
          </h2>
          {outgoing.length === 0 ? (
            <p className="mt-4 text-sm text-[#585A60] dark:text-[#92959C]">
              {selectedRole} is a specialization node — explore incoming routes or use the multi-hop finder above.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-black/10 border-t border-black/10 dark:divide-white/10 dark:border-white/10">
              {outgoing.map((edge) => (
                <button
                  key={edge.to}
                  onClick={() => setSelectedRole(edge.to)}
                  className="group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:opacity-80"
                >
                  <div>
                    <p className="font-display text-base font-semibold">{edge.to}</p>
                    <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">
                      Bridge skills: {edge.bridgeSkills.join(', ') || 'Strong skill overlap'}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#D93800] transition-transform group-hover:translate-x-1 dark:text-[#FF4F17]" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
