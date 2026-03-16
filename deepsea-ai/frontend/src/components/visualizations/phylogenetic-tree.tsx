import { useEffect, useRef, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";

// Frontend logging utility for PhyloTree
const LOG = {
  info: (label: string, data?: any) => {
    console.log(`%c📋 [PhyloTree] ${label}`, 'color: #0ea5e9; font-weight: bold;', data || '');
  },
  success: (label: string, data?: any) => {
    console.log(`%c✅ [PhyloTree] ${label}`, 'color: #10b981; font-weight: bold;', data || '');
  },
  warn: (label: string, data?: any) => {
    console.warn(`%c⚠️  [PhyloTree] ${label}`, 'color: #f59e0b;', data || '');
  },
  error: (label: string, data?: any) => {
    console.error(`%c❌ [PhyloTree] ${label}`, 'color: #ef4444;', data || '');
  },
};

interface RawNodeDatum {
  name: string;
  abundance?: number;
  confidence?: number;
  children?: RawNodeDatum[];
  taxonomy?: {
    kingdom?: string;
    phylum?: string;
    class?: string;
    family?: string;
    genus?: string;
    species?: string;
  };
}

interface PhylogeneticTreeProps {
  jobId: string;
}

/** Strip carriage-returns, newlines and extra whitespace from node names */
function cleanName(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, " ").trim();
}

/** Recursively clean all node names in a tree */
function cleanTree(node: RawNodeDatum): RawNodeDatum {
  return {
    ...node,
    name: cleanName(node.name),
    children: node.children?.map(cleanTree),
  };
}

/** Compute max depth of the tree */
function treeDepth(node: RawNodeDatum, depth = 0): number {
  if (!node.children || node.children.length === 0) return depth;
  return Math.max(...node.children.map((c) => treeDepth(c, depth + 1)));
}

export default function PhylogeneticTree({ jobId }: PhylogeneticTreeProps) {
  const [TreeComponent, setTreeComponent] = useState<any>(null);
  const [treeData, setTreeData] = useState<RawNodeDatum | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [translate, setTranslate] = useState({ x: 100, y: 200 });
  const [zoom, setZoom] = useState(0.75);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load react-d3-tree once on mount
  useEffect(() => {
    LOG.info('LOADING_D3_TREE_LIBRARY');
    import("react-d3-tree")
      .then((module) => {
        LOG.success('D3_TREE_LIBRARY_LOADED');
        setTreeComponent(() => module.default || (module as any).Tree);
      })
      .catch((err) => {
        LOG.error('D3_TREE_LIBRARY_LOAD_FAILED', err.message);
        setError("Failed to load tree library");
      });
  }, []);

  // Fetch tree data when jobId changes
  useEffect(() => {
    if (!jobId) {
      LOG.warn('NO_JOB_ID_PROVIDED');
      return;
    }

    LOG.info('FETCHING_PHYLOGENETIC_DATA', { jobId });
    setLoading(true);
    setError(null);
    setSelectedNode(null);

    fetch(`/api/jobs/${jobId}/phylogeny`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: RawNodeDatum) => {
        LOG.success('PHYLOGENETIC_DATA_FETCHED', {
          rootName: data.name,
          childrenCount: data.children?.length || 0,
        });
        setTreeData(cleanTree(data));
        setLoading(false);
      })
      .catch((err) => {
        LOG.error('FETCH_PHYLOGENETIC_DATA_FAILED', err.message);
        setError(err.message);
        setLoading(false);
      });
  }, [jobId]);

  // Re-centre translate whenever tree data or container size changes
  useEffect(() => {
    if (!treeData || !containerRef.current) return;
    const { height } = containerRef.current.getBoundingClientRect();
    const depth = treeDepth(treeData);
    // Horizontal layout: x offset is a fraction of width, y is vertical centre
    const xOffset = depth > 1 ? 80 : 60;
    setTranslate({ x: xOffset, y: Math.max(80, height / 2) });
  }, [treeData]);

  const handleNodeClick = useCallback(({ data }: { data: any }) => {
    setSelectedNode((prev: any) =>
      prev?.name === data.name ? null : data
    );
  }, []);

  const resetView = useCallback(() => {
    setZoom(0.75);
    if (containerRef.current) {
      const { height } = containerRef.current.getBoundingClientRect();
      const depth = treeData ? treeDepth(treeData) : 1;
      setTranslate({ x: depth > 1 ? 80 : 60, y: Math.max(80, height / 2) });
    }
  }, [treeData]);

  const totalClades = treeData?.children?.length ?? 0;
  const totalLeaves = treeData?.children?.reduce(
    (acc, c) => acc + (c.children?.length || 1),
    0
  ) ?? 0;

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <i className="fas fa-project-diagram text-green-500"></i>
            Phylogenetic Tree
          </span>

          {!loading && !error && treeData && (
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="text-xs font-normal">
                {totalClades} genera
              </Badge>
              <Badge variant="outline" className="text-xs font-normal">
                {totalLeaves} taxa
              </Badge>
              <div className="flex gap-1">
                <button
                  onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(2)))}
                  className="px-2 py-0.5 text-xs border rounded hover:bg-muted transition-colors"
                  title="Zoom in"
                >
                  +
                </button>
                <button
                  onClick={() => setZoom((z) => Math.max(0.15, +(z - 0.2).toFixed(2)))}
                  className="px-2 py-0.5 text-xs border rounded hover:bg-muted transition-colors"
                  title="Zoom out"
                >
                  −
                </button>
                <button
                  onClick={resetView}
                  className="px-2 py-0.5 text-xs border rounded hover:bg-muted transition-colors"
                  title="Reset view"
                >
                  ⟳
                </button>
              </div>
            </div>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 p-4">
        <div
          ref={containerRef}
          className="h-96 w-full rounded-lg bg-slate-950 overflow-hidden relative border border-slate-800"
        >
          {/* Loading */}
          {(loading || !TreeComponent) && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className="text-center text-slate-400">
                <i className="fas fa-spinner fa-spin text-2xl mb-2 block"></i>
                <p className="text-sm">Building phylogenetic tree…</p>
              </div>
            </div>
          )}

          {/* Error / no data */}
          {!loading && error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-slate-400">
                <i className="fas fa-sitemap text-4xl mb-3 opacity-30 block"></i>
                <p className="text-sm">No phylogenetic data available</p>
                <p className="text-xs mt-1 opacity-60">{error}</p>
              </div>
            </div>
          )}

          {!loading && !error && treeData && TreeComponent && (
            <TreeComponent
              data={treeData}
              orientation="horizontal"
              translate={translate}
              zoom={zoom}
              scaleExtent={{ min: 0.1, max: 5 }}
              nodeSize={{ x: 200, y: 30 }}
              separation={{ siblings: 1.3, nonSiblings: 2.0 }}
              enableLegacyTransitions={false}
              onNodeClick={handleNodeClick}
              renderCustomNodeElement={({
                nodeDatum,
                toggleNode,
              }: {
                nodeDatum: any;
                toggleNode: () => void;
              }) => {
                const isLeaf =
                  !nodeDatum.children || nodeDatum.children.length === 0;
                const isRoot = (nodeDatum.__rd3t?.depth ?? 0) === 0;
                const depth = nodeDatum.__rd3t?.depth ?? 0;
                const isSelected = selectedNode?.name === nodeDatum.name;

                // Color by phylogenetic depth
                const fillColor =
                  isRoot
                    ? "#818cf8" // indigo-400 – root
                    : depth === 1
                    ? "#38bdf8" // sky-400    – genus / clade
                    : isLeaf
                    ? "#34d399" // emerald-400 – species leaf
                    : "#fbbf24"; // amber-400  – deep internal

                const borderColor = isSelected ? "#fff" : "#0f172a";
                const r = isRoot ? 9 : depth === 1 ? 6 : 4;

                return (
                  <g
                    style={{ cursor: "pointer" }}
                    onClick={
                      isLeaf
                        ? undefined
                        : // Non-leaf: toggle collapse AND update selection
                          () => {
                            handleNodeClick({ data: nodeDatum });
                            toggleNode();
                          }
                    }
                  >
                    {/* Pulse ring for selected node */}
                    {isSelected && (
                      <circle
                        r={r + 7}
                        fill="none"
                        stroke={fillColor}
                        strokeWidth={1.5}
                        opacity={0.35}
                      />
                    )}

                    {/* Main dot */}
                    <circle
                      r={r}
                      fill={fillColor}
                      stroke={borderColor}
                      strokeWidth={1.5}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNodeClick({ data: nodeDatum });
                        if (!isLeaf) toggleNode();
                      }}
                    />

                    {/* Abundance ring – visible on leaf nodes with abundance */}
                    {isLeaf &&
                      nodeDatum.abundance != null &&
                      nodeDatum.abundance > 0 && (
                        <circle
                          r={Math.max(r + 2, Math.min(r + 10, r + nodeDatum.abundance / 20))}
                          fill="none"
                          stroke={fillColor}
                          strokeWidth={0.8}
                          opacity={0.25}
                        />
                      )}

                    {/* Primary label */}
                    <text
                      fill={isLeaf ? "#94a3b8" : isRoot ? "#f1f5f9" : "#e2e8f0"}
                      fontSize={isRoot ? 12 : depth === 1 ? 10 : 9}
                      fontWeight={isRoot ? "700" : depth === 1 ? "500" : "400"}
                      fontStyle={isLeaf ? "italic" : "normal"}
                      x={r + 7}
                      y={3}
                      style={{ pointerEvents: "none", userSelect: "none" }}
                    >
                      {nodeDatum.name.length > 30
                        ? nodeDatum.name.slice(0, 30) + "…"
                        : nodeDatum.name}
                    </text>

                    {/* Sub-label: abundance count for leaves */}
                    {isLeaf && nodeDatum.abundance != null && (
                      <text
                        fill="#475569"
                        fontSize={8}
                        x={r + 7}
                        y={14}
                        style={{ pointerEvents: "none" }}
                      >
                        n={nodeDatum.abundance.toLocaleString()}
                      </text>
                    )}

                    {/* Expand / collapse indicator on parent nodes */}
                    {!isLeaf && !isRoot && nodeDatum.__rd3t?.collapsed && (
                      <text
                        fill="#64748b"
                        fontSize={8}
                        x={r + 7}
                        y={14}
                        style={{ pointerEvents: "none" }}
                      >
                        [{nodeDatum.children?.length ?? "…"} taxa]
                      </text>
                    )}
                  </g>
                );
              }}
            />
          )}
        </div>

        {/* Selected node details panel */}
        {selectedNode && (
          <div className="mt-3 p-3 rounded-lg bg-muted/50 border text-sm animate-in fade-in duration-150">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium italic">{selectedNode.name}</span>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-muted-foreground hover:text-foreground text-xs"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {selectedNode.taxonomy?.phylum && (
                <>
                  <span>Phylum</span>
                  <span className="text-foreground">{selectedNode.taxonomy.phylum}</span>
                </>
              )}
              {selectedNode.taxonomy?.class && (
                <>
                  <span>Class</span>
                  <span className="text-foreground">{selectedNode.taxonomy.class}</span>
                </>
              )}
              {selectedNode.taxonomy?.family && (
                <>
                  <span>Family</span>
                  <span className="text-foreground">{selectedNode.taxonomy.family}</span>
                </>
              )}
              {selectedNode.taxonomy?.genus && (
                <>
                  <span>Genus</span>
                  <span className="text-foreground italic">{selectedNode.taxonomy.genus}</span>
                </>
              )}
              {selectedNode.abundance != null && (
                <>
                  <span>Abundance</span>
                  <span className="text-foreground font-mono">
                    {selectedNode.abundance.toLocaleString()} reads
                  </span>
                </>
              )}
              {selectedNode.confidence != null && (
                <>
                  <span>BLAST confidence</span>
                  <span className="text-foreground font-mono">
                    {(selectedNode.confidence * 100).toFixed(1)}%
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
          {[
            { color: "bg-indigo-400", label: "Root" },
            { color: "bg-sky-400", label: "Genus" },
            { color: "bg-emerald-400", label: "Species" },
          ].map(({ color, label }) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className={`inline-block w-2.5 h-2.5 rounded-full ${color}`} />
              {label}
            </span>
          ))}
          <span className="ml-auto opacity-60">Drag to pan · click nodes to collapse</span>
        </div>
      </CardContent>
    </Card>
  );
}
