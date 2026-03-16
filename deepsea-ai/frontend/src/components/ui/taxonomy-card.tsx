import { Card, CardContent, CardHeader, CardTitle } from "./card";

interface TaxonomyData {
  kingdom?: string;
  phylum?: string;
  class?: string;
  family?: string;
  genus?: string;
  species?: string;
  abundance?: number;
  confidence?: number;
}

interface TaxonomyCardProps {
  data: TaxonomyData | null;
  position: { x: number; y: number };
  visible: boolean;
  onClose: () => void;
}

export function TaxonomyCard({ data, position, visible, onClose }: TaxonomyCardProps) {
  if (!visible || !data) return null;

  return (
    <div 
      className="fixed z-50 pointer-events-auto"
      style={{ 
        left: position.x + 10, 
        top: position.y - 10,
        maxWidth: '300px'
      }}
    >
      <Card className="shadow-lg border-2 bg-white">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex justify-between items-center">
            <span>Taxonomy Details</span>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-lg leading-none"
            >
              ×
            </button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-1 text-xs">
          {data.kingdom && (
            <div className="flex justify-between">
              <span className="font-medium text-gray-600">Kingdom:</span>
              <span>{data.kingdom}</span>
            </div>
          )}
          {data.phylum && (
            <div className="flex justify-between">
              <span className="font-medium text-gray-600">Phylum:</span>
              <span>{data.phylum}</span>
            </div>
          )}
          {data.class && (
            <div className="flex justify-between">
              <span className="font-medium text-gray-600">Class:</span>
              <span>{data.class}</span>
            </div>
          )}
          {data.family && (
            <div className="flex justify-between">
              <span className="font-medium text-gray-600">Family:</span>
              <span>{data.family}</span>
            </div>
          )}
          {data.genus && (
            <div className="flex justify-between">
              <span className="font-medium text-gray-600">Genus:</span>
              <span>{data.genus}</span>
            </div>
          )}
          {data.species && (
            <div className="flex justify-between">
              <span className="font-medium text-gray-600">Species:</span>
              <span>{data.species}</span>
            </div>
          )}
          {data.abundance !== undefined && (
            <div className="flex justify-between border-t pt-1 mt-2">
              <span className="font-medium text-blue-600">Abundance:</span>
              <span className="font-medium">{data.abundance}</span>
            </div>
          )}
          {data.confidence !== undefined && (
            <div className="flex justify-between">
              <span className="font-medium text-green-600">Confidence:</span>
              <span className="font-medium">{(data.confidence * 100).toFixed(1)}%</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}