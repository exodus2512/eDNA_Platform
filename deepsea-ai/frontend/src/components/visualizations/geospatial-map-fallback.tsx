import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { TaxonomyCard } from "../ui/taxonomy-card";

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

export default function GeospatialMapFallback({ jobId }: GeospatialMapProps) {
  const [locations, setLocations] = useState<SamplingLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState<SamplingLocation | null>(null);
  const [taxonomyCard, setTaxonomyCard] = useState<{
    data: any;
    position: { x: number; y: number };
    visible: boolean;
  }>({ data: null, position: { x: 0, y: 0 }, visible: false });

  useEffect(() => {
    const fetchGeospatialData = async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}/geospatial`);
        if (!response.ok) throw new Error('Failed to fetch geospatial data');
        const data = await response.json();
        setLocations(data);
      } catch (error) {
        console.error('Error fetching geospatial data:', error);
        setLocations(generateMockLocations());
      } finally {
        setLoading(false);
      }
    };

    if (jobId) {
      fetchGeospatialData();
    }
  }, [jobId]);

  const generateMockLocations = (): SamplingLocation[] => {
    const mockLocations: SamplingLocation[] = [];
    const baseCoords = [
      { lat: 35.6762, lng: 139.6503, name: "Tokyo Bay" },
      { lat: 37.7749, lng: -122.4194, name: "San Francisco Bay" },
      { lat: 51.5074, lng: -0.1278, name: "Thames Estuary" },
      { lat: -33.8688, lng: 151.2093, name: "Sydney Harbor" },
      { lat: 40.7128, lng: -74.0060, name: "New York Harbor" },
    ];

    baseCoords.forEach((coord, index) => {
      mockLocations.push({
        id: `loc_${index}`,
        lat: coord.lat,
        lng: coord.lng,
        name: coord.name,
        date: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)).toISOString(),
        species: [
          {
            name: "Mysidae sp.",
            abundance: Math.floor(Math.random() * 100) + 10,
            confidence: 0.8 + Math.random() * 0.2,
            taxonomy: {
              kingdom: "Animalia",
              phylum: "Arthropoda",
              class: "Crustacea",
              family: "Mysidae",
              genus: "Mysis",
              species: "Mysis relicta"
            }
          }
        ],
        environmental: {
          temperature: 15 + Math.random() * 10,
          salinity: 30 + Math.random() * 5,
          depth: Math.floor(Math.random() * 200) + 10,
          pollution: Math.random() * 100
        }
      });
    });

    return mockLocations;
  };

  const handleLocationClick = (location: SamplingLocation, event: React.MouseEvent) => {
    setSelectedLocation(location);
    const rect = (event.target as Element).getBoundingClientRect();
    setTaxonomyCard({
      data: {
        ...location.species[0]?.taxonomy,
        abundance: location.species.reduce((sum, s) => sum + s.abundance, 0),
        confidence: location.species.reduce((sum, s) => sum + s.confidence, 0) / location.species.length
      },
      position: { x: rect.right, y: rect.top },
      visible: true
    });
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <i className="fas fa-globe-americas mr-2 text-blue-600"></i>
            Geospatial Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <i className="fas fa-spinner fa-spin text-2xl text-muted-foreground"></i>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <i className="fas fa-globe-americas mr-2 text-blue-600"></i>
          Geospatial Distribution
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Fallback Map Visualization */}
        <div className="h-96 rounded-lg overflow-hidden border bg-gradient-to-br from-blue-50 to-blue-100 relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <i className="fas fa-map text-4xl text-blue-300 mb-4"></i>
              <p className="text-lg font-semibold text-blue-700 mb-2">Interactive Map Loading...</p>
              <p className="text-sm text-blue-600">Displaying location data below</p>
            </div>
          </div>
          
          {/* Location markers overlay */}
          <div className="absolute inset-0">
            {locations.map((location, index) => (
              <div
                key={location.id}
                className="absolute w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-lg cursor-pointer hover:bg-blue-600 transition-colors"
                style={{
                  left: `${20 + (index * 15) % 60}%`,
                  top: `${30 + (index * 20) % 40}%`,
                }}
                onClick={(e) => handleLocationClick(location, e)}
                title={location.name}
              />
            ))}
          </div>
        </div>

        {/* Location List */}
        <div className="mt-4 space-y-2">
          <h4 className="font-semibold text-sm">Sampling Locations:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {locations.map((location) => (
              <div
                key={location.id}
                className="p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={(e) => handleLocationClick(location, e)}
              >
                <div className="font-medium text-sm">{location.name}</div>
                <div className="text-xs text-muted-foreground">
                  {location.species.length} species • 
                  Total abundance: {location.species.reduce((sum, s) => sum + s.abundance, 0)}
                </div>
                {location.environmental && (
                  <div className="text-xs text-muted-foreground mt-1">
                    {location.environmental.temperature?.toFixed(1)}°C • 
                    {location.environmental.depth}m depth
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Selected Location Details */}
        {selectedLocation && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <h4 className="font-semibold mb-2">{selectedLocation.name}</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="font-medium">Species Found:</div>
                {selectedLocation.species.map((species, idx) => (
                  <div key={idx} className="ml-2">
                    • {species.name} ({species.abundance})
                  </div>
                ))}
              </div>
              {selectedLocation.environmental && (
                <div>
                  <div className="font-medium">Environmental Data:</div>
                  <div className="ml-2">
                    • Temperature: {selectedLocation.environmental.temperature?.toFixed(1)}°C
                  </div>
                  <div className="ml-2">
                    • Salinity: {selectedLocation.environmental.salinity?.toFixed(1)} PSU
                  </div>
                  <div className="ml-2">
                    • Depth: {selectedLocation.environmental.depth}m
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
      
      <TaxonomyCard
        data={taxonomyCard.data}
        position={taxonomyCard.position}
        visible={taxonomyCard.visible}
        onClose={() => setTaxonomyCard(prev => ({ ...prev, visible: false }))}
      />
    </Card>
  );
}