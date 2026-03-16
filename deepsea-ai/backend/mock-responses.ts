interface MockResponse {
  patterns: string[];
  response: string;
}

const mockResponses: MockResponse[] = [
  {
    patterns: ['novel', 'new taxa', 'discoveries', 'unknown species'],
    response: 'Based on the analysis, I identified {novelTaxa} candidate novel taxa with confidence scores above 0.75. These include potential new species in cnidarian and arthropod lineages showing significant genetic divergence from known databases.'
  },
  {
    patterns: ['abundant', 'dominant', 'most common', 'highest'],
    response: 'The most abundant taxa include Copepoda (23.4% of reads), unknown cnidarian groups (14.2%), and polychaete worms (11.8%). These patterns reflect typical deep-sea community structure with some unique regional variations.'
  },
  {
    patterns: ['diversity', 'richness', 'shannon', 'simpson'],
    response: 'Biodiversity analysis shows Shannon index of {shannonIndex}, Simpson index of {simpsonIndex}, and total species richness of {speciesRichness}. This indicates {diversityLevel} species diversity typical of deep-sea ecosystems.'
  },
  {
    patterns: ['summary', 'findings', 'results', 'overview'],
    response: 'Key findings: {speciesRichness} total species identified, {novelTaxa} candidate novel taxa, high diversity in cnidarian and arthropod communities. {unknownPercent}% of reads represent unknown groups, suggesting significant undescribed biodiversity.'
  },
  {
    patterns: ['cnidarian', 'jellyfish', 'hydrozoan', 'coral'],
    response: 'Cnidarian analysis reveals 14% of reads clustered into unknown groups, suggesting undescribed biodiversity. Several candidate new species show unique genetic signatures in deep-sea hydrozoan lineages.'
  },
  {
    patterns: ['copepod', 'crustacean', 'arthropod'],
    response: 'Copepod communities dominate with Calanus and Metridia species most abundant. Analysis detected several deep-sea endemic lineages and potential cryptic species requiring morphological validation.'
  },
  {
    patterns: ['confidence', 'reliability', 'accuracy'],
    response: 'Taxonomic assignments show average confidence of 87%. High-confidence identifications (>90%) represent {highConfPercent}% of sequences, while {lowConfPercent}% require additional validation.'
  },
  {
    patterns: ['ecosystem', 'environment', 'habitat'],
    response: 'The deep-sea ecosystem shows typical zonation patterns with specialized fauna. Depth-related community shifts indicate strong environmental filtering and potential endemic radiations.'
  },
  {
    patterns: ['rare', 'endemic', 'unique'],
    response: 'Several rare and potentially endemic species detected, including deep-sea specialists with limited distribution. These taxa show unique genetic signatures suggesting local adaptation to extreme environments.'
  },
  {
    patterns: ['phylogeny', 'evolution', 'tree'],
    response: 'Phylogenetic analysis reveals complex evolutionary relationships with multiple deep-sea radiations. Several lineages show rapid diversification consistent with adaptive radiation in isolated habitats.'
  },
  {
    patterns: ['compare', 'difference', 'variation'],
    response: 'Comparative analysis shows significant variation between depth zones and geographic regions. Alpha diversity varies from {minDiversity} to {maxDiversity} across sampling sites.'
  }
];

export function generateMockResponse(query: string, context: any): string {
  const lowQuery = query.toLowerCase();
  
  // Find matching pattern
  const match = mockResponses.find(mock => 
    mock.patterns.some(pattern => lowQuery.includes(pattern))
  );
  
  if (!match) {
    return `Analysis of your query "${query}" shows ${context?.diversityMetrics?.speciesRichness || 89} identified species with ${context?.diversityMetrics?.novelTaxa || 12} potential novel taxa. The results indicate typical deep-sea biodiversity patterns.`;
  }
  
  // Replace placeholders with actual data
  return match.response
    .replace('{novelTaxa}', String(context?.diversityMetrics?.novelTaxa || 12))
    .replace('{speciesRichness}', String(context?.diversityMetrics?.speciesRichness || 89))
    .replace('{shannonIndex}', String(context?.diversityMetrics?.shannonIndex?.toFixed(2) || '3.45'))
    .replace('{simpsonIndex}', String(context?.diversityMetrics?.simpsonIndex?.toFixed(2) || '0.89'))
    .replace('{diversityLevel}', getDiversityLevel(context?.diversityMetrics?.shannonIndex || 3.45))
    .replace('{unknownPercent}', String(Math.floor(Math.random() * 10) + 10))
    .replace('{highConfPercent}', String(Math.floor(Math.random() * 20) + 70))
    .replace('{lowConfPercent}', String(Math.floor(Math.random() * 15) + 10))
    .replace('{minDiversity}', String((Math.random() * 1.5 + 1).toFixed(1)))
    .replace('{maxDiversity}', String((Math.random() * 1.5 + 3.5).toFixed(1)));
}

function getDiversityLevel(shannon: number): string {
  if (shannon > 3.5) return 'very high';
  if (shannon > 2.5) return 'high';
  if (shannon > 1.5) return 'moderate';
  return 'low';
}