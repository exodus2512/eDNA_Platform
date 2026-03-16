import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";

// Frontend logging utility for Map
const LOG = {
  info: (label: string, data?: any) => {
    console.log(`%c📋 [Map] ${label}`, 'color: #0ea5e9; font-weight: bold;', data || '');
  },
  success: (label: string, data?: any) => {
    console.log(`%c✅ [Map] ${label}`, 'color: #10b981; font-weight: bold;', data || '');
  },
  warn: (label: string, data?: any) => {
    console.warn(`%c⚠️  [Map] ${label}`, 'color: #f59e0b;', data || '');
  },
  error: (label: string, data?: any) => {
    console.error(`%c❌ [Map] ${label}`, 'color: #ef4444;', data || '');
  },
};

interface SamplingLocation {
  id: string;
  lat: number;
  lng: number;
  name: string;
  date: string;
  species: Array<{
    name: string;
    abundance: number;
    confidence: number;
    taxonomy?: {
      kingdom?: string;
      phylum?: string;
      class?: string;
      family?: string;
      genus?: string;
      species?: string;
    };
  }>;
  environmental?: {
    temperature?: number;
    salinity?: number;
    depth?: number;
    pollution?: number;
  };
}

interface GeospatialMapProps {
  jobId: string;
}

// ESRI Ocean tile style for MapLibre GL
// No "glyphs" key — symbol/text layers require it and can block initialisation
// if the font CDN is unreachable. Labels are handled via HTML popups instead.
const OCEAN_STYLE: Record<string, unknown> = {
  version: 8,
  sources: {
    "ocean-base": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 13,
      attribution: "Tiles &copy; Esri — GEBCO, NOAA, CHS",
    },
    "ocean-ref": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 13,
    },
  },
  layers: [
    // Solid ocean-blue background — always visible even before tiles finish loading
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#1a3a5c" },
    },
    { id: "ocean-bg", type: "raster", source: "ocean-base" },
    {
      id: "ocean-ref-layer",
      type: "raster",
      source: "ocean-ref",
      paint: { "raster-opacity": 0.7 },
    },
  ],
};

function buildGeoJSON(locations: SamplingLocation[]) {
  return {
    type: "FeatureCollection" as const,
    features: locations.map((loc) => {
      const totalAbundance = loc.species.reduce(
        (s, sp) => s + sp.abundance,
        0
      );
      return {
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [loc.lng, loc.lat],
        },
        properties: {
          id: loc.id,
          name: loc.name,
          date: loc.date,
          abundance: totalAbundance,
          species_count: loc.species.length,
          pollution: loc.environmental?.pollution ?? 0,
          temperature: loc.environmental?.temperature ?? null,
          salinity: loc.environmental?.salinity ?? null,
          depth: loc.environmental?.depth ?? null,
          species_json: JSON.stringify(loc.species.slice(0, 8)),
        },
      };
    }),
  };
}

function buildPopupHTML(props: Record<string, unknown>): string {
  const species: Array<{ name: string; abundance: number }> = JSON.parse(
    (props.species_json as string) || "[]"
  );
  const dateStr = props.date
    ? new Date(props.date as string).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  const speciesRows = species
    .map(
      (sp) =>
        `<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0">
          <span style="font-style:italic;color:#4b5563;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${sp.name}">${sp.name}</span>
          <span style="font-family:monospace;color:#6b7280;white-space:nowrap">${sp.abundance}&times;</span>
        </div>`
    )
    .join("");

  const envRows = [
    props.temperature != null
      ? `<div style="display:flex;justify-content:space-between"><span>Temperature</span><b>${(props.temperature as number).toFixed(1)}&deg;C</b></div>`
      : "",
    props.salinity != null
      ? `<div style="display:flex;justify-content:space-between"><span>Salinity</span><b>${(props.salinity as number).toFixed(1)} PSU</b></div>`
      : "",
    props.depth != null
      ? `<div style="display:flex;justify-content:space-between"><span>Depth</span><b>${props.depth} m</b></div>`
      : "",
    `<div style="display:flex;justify-content:space-between"><span>Total reads</span><b>${(props.abundance as number).toLocaleString()}</b></div>`,
  ]
    .filter(Boolean)
    .join("");

  return `
    <div style="font-family:system-ui,sans-serif;min-width:200px;max-width:260px">
      <div style="font-weight:700;font-size:0.95rem;margin-bottom:2px">${props.name}</div>
      <div style="font-size:0.75rem;color:#6b7280;margin-bottom:8px">${dateStr}</div>
      <div style="font-size:0.75rem;font-weight:600;color:#374151;margin-bottom:4px">
        Detected taxa (${props.species_count}):
      </div>
      <div style="font-size:0.75rem;max-height:96px;overflow-y:auto;border-bottom:1px solid #e5e7eb;padding-bottom:6px;margin-bottom:6px">
        ${speciesRows || '<span style="color:#9ca3af">No taxa data</span>'}
      </div>
      <div style="font-size:0.75rem;color:#6b7280;display:grid;gap:2px">${envRows}</div>
    </div>`;
}

export default function GeospatialMap({ jobId }: GeospatialMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const popupRef = useRef<any>(null);
  const labelMarkersRef = useRef<any[]>([]);
  const [locations, setLocations] = useState<SamplingLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [viewMode, setViewMode] = useState<"abundance" | "environmental">(
    "abundance"
  );

  /* ── Initialise MapLibre GL map ── */
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    let cancelled = false;

    LOG.info('INITIALIZING_MAPLIBRE_GL');
    import("maplibre-gl").then((mod) => {
      if (cancelled || !mapContainerRef.current) return;
      LOG.success('MAPLIBRE_GL_LOADED');
      const maplibregl = (mod as any).default || mod;

      const map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: OCEAN_STYLE as any,
        center: [10, 20],
        zoom: 1.8,
        attributionControl: true,
        maxZoom: 14,
      });

      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right"
      );

      map.on("load", () => {
        if (cancelled) return;
        LOG.success('MAP_LOADED_AND_STYLED');

        // Empty GeoJSON source for sample points
        map.addSource("samples", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });

        // Outer glow ring
        map.addLayer({
          id: "samples-halo",
          type: "circle",
          source: "samples",
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["get", "abundance"],
              0, 16,
              300, 44,
            ],
            "circle-color": "#10b981",
            "circle-opacity": 0.12,
          },
        });

        // Main marker circles
        map.addLayer({
          id: "samples-points",
          type: "circle",
          source: "samples",
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["get", "abundance"],
              0, 8,
              300, 28,
            ],
            "circle-color": [
              "interpolate",
              ["linear"],
              ["get", "abundance"],
              0,   "#f59e0b",
              80,  "#10b981",
              160, "#0ea5e9",
              280, "#6366f1",
            ],
            "circle-stroke-width": 2,
            "circle-stroke-color": "rgba(255,255,255,0.9)",
            "circle-opacity": 0.92,
          },
        });

        // Pointer cursor on hover
        map.on("mouseenter", "samples-points", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "samples-points", () => {
          map.getCanvas().style.cursor = "";
        });

        // Click to open popup
        map.on("click", "samples-points", (e: any) => {
          const feature = e.features?.[0];
          if (!feature) return;
          popupRef.current?.remove();
          popupRef.current = new maplibregl.Popup({ maxWidth: "290px", offset: 14 })
            .setLngLat(feature.geometry.coordinates.slice())
            .setHTML(buildPopupHTML(feature.properties as Record<string, unknown>))
            .addTo(map);
        });

        mapRef.current = map;
        setMapReady(true);
      });
    });

    return () => {
      cancelled = true;
      labelMarkersRef.current.forEach((m) => m.remove());
      labelMarkersRef.current = [];
      popupRef.current?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  /* ── Fetch sample locations from the backend ── */
  useEffect(() => {
    if (!jobId) {
      LOG.warn('NO_JOB_ID_PROVIDED');
      return;
    }

    LOG.info('FETCHING_GEOSPATIAL_DATA', { jobId });
    setLoading(true);
    fetch(`/api/jobs/${jobId}/geospatial`)
      .then((r) => {
        if (!r.ok) throw new Error("fetch failed");
        return r.json();
      })
      .then((data: SamplingLocation[]) => {
        LOG.success('GEOSPATIAL_DATA_FETCHED', { locationCount: data.length });
        setLocations(data);
        setLoading(false);
      })
      .catch((err) => {
        LOG.error('FETCH_GEOSPATIAL_FAILED', err.message);
        setLoading(false);
      });
  }, [jobId]);

  /* ── Push updated GeoJSON into the map source ── */
  useEffect(() => {
    if (!mapReady || !mapRef.current || locations.length === 0) {
      if (mapReady && locations.length === 0) {
        LOG.warn('NO_LOCATIONS_TO_RENDER');
      }
      return;
    }

    const map = mapRef.current;

    const update = () => {
      const src = map.getSource("samples");
      if (!src) return;
      const geoJson = buildGeoJSON(locations);
      src.setData(geoJson);
      LOG.info('MAP_DATA_UPDATED', { markerCount: geoJson.features.length });

      // Auto-fit bounds to all markers
      const lngs = locations.map((l) => l.lng);
      const lats = locations.map((l) => l.lat);
      map.fitBounds(
        [
          [Math.min(...lngs) - 8, Math.min(...lats) - 8],
          [Math.max(...lngs) + 8, Math.max(...lats) + 8],
        ],
        { padding: 40, maxZoom: 6, duration: 1200 }
      );
    };

    if (map.isStyleLoaded()) {
      update();
    } else {
      map.once("load", update);
    }
  }, [locations, mapReady]);

  /* ── Switch paint properties when view mode changes ── */
  const applyViewMode = useCallback(
    (mode: "abundance" | "environmental") => {
      const map = mapRef.current;
      if (!map || !mapReady) {
        LOG.warn('MAP_NOT_READY_FOR_VIEW_MODE_CHANGE');
        return;
      }

      LOG.info('APPLYING_VIEW_MODE', { mode });
      if (mode === "abundance") {
        map.setPaintProperty("samples-points", "circle-color", [
          "interpolate",
          ["linear"],
          ["get", "abundance"],
          0,   "#f59e0b",
          80,  "#10b981",
          160, "#0ea5e9",
          280, "#6366f1",
        ]);
      } else {
        map.setPaintProperty("samples-points", "circle-color", [
          "interpolate",
          ["linear"],
          ["get", "pollution"],
          0,  "#10b981",
          40, "#f59e0b",
          70, "#ef4444",
        ]);
      }
      LOG.success('VIEW_MODE_APPLIED', { mode });
    },
    [mapReady]
  );

  const handleViewMode = (mode: "abundance" | "environmental") => {
    setViewMode(mode);
    applyViewMode(mode);
  };

  const totalSpecies = Array.from(
    new Set(locations.flatMap((l) => l.species.map((s) => s.name)))
  ).length;

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <i className="fas fa-globe-americas text-blue-400"></i>
            Sampling Locations
          </span>
          {!loading && locations.length > 0 && (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs font-normal">
                {locations.length} sites
              </Badge>
              <div className="flex gap-1">
                {(["abundance", "environmental"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => handleViewMode(m)}
                    className={`px-2 py-0.5 text-xs border rounded transition-colors ${
                      viewMode === m
                        ? "bg-primary text-primary-foreground border-primary"
                        : "hover:bg-muted"
                    }`}
                  >
                    {m === "abundance" ? "Abundance" : "Environment"}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 p-4">
        <div className="h-96 rounded-lg overflow-hidden border border-slate-700 relative">
          {/* Loading overlay */}
          {(loading || !mapReady) && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-10">
              <div className="text-center text-slate-400">
                <i className="fas fa-spinner fa-spin text-2xl mb-2 block"></i>
                <p className="text-sm">Loading map…</p>
              </div>
            </div>
          )}
          {/* MapLibre GL canvas */}
          <div
            ref={mapContainerRef}
            className="w-full h-full"
            style={{ background: "#0e1726" }}
          />
        </div>

        {/* Legend */}
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
          {viewMode === "abundance" ? (
            <div className="flex items-center gap-3">
              {[
                { color: "bg-amber-400", label: "Low" },
                { color: "bg-emerald-500", label: "Medium" },
                { color: "bg-sky-500", label: "High" },
                { color: "bg-indigo-500", label: "Very High" },
              ].map(({ color, label }) => (
                <span key={label} className="flex items-center gap-1.5">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${color}`} />
                  {label}
                </span>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              {[
                { color: "bg-emerald-500", label: "Clean" },
                { color: "bg-amber-400", label: "Moderate" },
                { color: "bg-red-500", label: "High impact" },
              ].map(({ color, label }) => (
                <span key={label} className="flex items-center gap-1.5">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${color}`} />
                  {label}
                </span>
              ))}
            </div>
          )}
          <span>
            {totalSpecies > 0
              ? `${totalSpecies} unique taxa · ${locations.length} sites`
              : "Click markers for details"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
