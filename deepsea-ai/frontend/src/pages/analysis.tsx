import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { useState, useEffect } from "react";
import TaxonomyChart from "../components/visualizations/taxonomy-chart";
import BiodiversityMetrics from "../components/visualizations/biodiversity-metrics";
import PhylogeneticTree from "../components/visualizations/phylogenetic-tree";
import GeospatialMap from "../components/visualizations/geospatial-map";
import ConversationalInterface from "../components/ai/conversational-interface";
import type { PipelineJob } from "@/types";

// Logging utility for frontend
const CONSOLE_LOG = {
  info: (label: string, data?: any) => {
    console.log(`%c📋 ${label}`, 'color: #0ea5e9; font-weight: bold;', data || '');
  },
  success: (label: string, data?: any) => {
    console.log(`%c✅ ${label}`, 'color: #10b981; font-weight: bold;', data || '');
  },
  warn: (label: string, data?: any) => {
    console.warn(`%c⚠️  ${label}`, 'color: #f59e0b; font-weight: bold;', data || '');
  },
  error: (label: string, data?: any) => {
    console.error(`%c❌ ${label}`, 'color: #ef4444; font-weight: bold;', data || '');
  },
  data: (label: string, data?: any) => {
    console.log(`%c📊 ${label}`, 'color: #8b5cf6; font-weight: bold;', data || '');
  },
};

export default function Analysis() {
  const [selectedJobId, setSelectedJobId] = useState<string>("");

  useEffect(() => {
    CONSOLE_LOG.info('[Analysis] Component mounted');
    return () => {
      CONSOLE_LOG.info('[Analysis] Component unmounted');
    };
  }, []);

  const { data: jobs, isLoading, isError } = useQuery<PipelineJob[]>({
    queryKey: ['/api/jobs'],
    onSuccess: (data) => {
      CONSOLE_LOG.success('FETCH_JOBS_SUCCESS', { count: data?.length || 0, statuses: data?.map(j => j.status) });
    },
    onError: (error) => {
      CONSOLE_LOG.error('FETCH_JOBS_FAILED', error);
    },
  });

  const completedJobs = jobs?.filter(job => job.status === 'completed' && job.results) || [];
  const selectedJob = completedJobs.find(job => job.id === selectedJobId) || completedJobs[0];

  useEffect(() => {
    if (selectedJob) {
      CONSOLE_LOG.info('JOB_SELECTED', {
        jobId: selectedJob.id,
        name: selectedJob.name,
        status: selectedJob.status,
        speciesCount: selectedJob.results?.diversityMetrics?.speciesRichness,
      });
    }
  }, [selectedJobId, selectedJob]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-4">
          Advanced Analysis
        </h1>
        <p className="text-lg text-muted-foreground">
          Explore detailed biodiversity insights and scientific visualizations from your eDNA analyses.
        </p>
      </div>

      {completedJobs.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <i className="fas fa-chart-bar text-6xl text-muted-foreground mb-4"></i>
            <h3 className="text-xl font-semibold mb-2">No Completed Analyses</h3>
            <p className="text-muted-foreground mb-6">
              Upload and analyze your eDNA sequences to unlock detailed biodiversity insights and visualizations.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* Analysis Selector */}
          <Card>
            <CardHeader>
              <CardTitle>Select Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedJobId || completedJobs[0]?.id} onValueChange={setSelectedJobId}>
                <SelectTrigger className="w-full" data-testid="select-analysis">
                  <SelectValue placeholder="Choose an analysis to explore" />
                </SelectTrigger>
                <SelectContent>
                  {completedJobs.map((job) => (
                    <SelectItem key={job.id} value={job.id}>
                      {job.name} • {job.results?.diversityMetrics?.speciesRichness || 0} species
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {selectedJob && (
            <>
              {/* Analysis Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                        <i className="fas fa-dna text-primary text-xl"></i>
                      </div>
                      <p className="text-2xl font-bold text-foreground">
                        {selectedJob.results?.diversityMetrics?.speciesRichness || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Total Species</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                        <i className="fas fa-star text-accent text-xl"></i>
                      </div>
                      <p className="text-2xl font-bold text-accent">
                        {selectedJob.results?.diversityMetrics?.novelTaxa || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Novel Taxa</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                        <i className="fas fa-chart-line text-secondary text-xl"></i>
                      </div>
                      <p className="text-2xl font-bold text-foreground font-mono">
                        {selectedJob.results?.diversityMetrics?.shannonIndex.toFixed(2) || "0.00"}
                      </p>
                      <p className="text-sm text-muted-foreground">Shannon Index</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                        <i className="fas fa-balance-scale text-green-600 text-xl"></i>
                      </div>
                      <p className="text-2xl font-bold text-foreground font-mono">
                        {selectedJob.results?.diversityMetrics?.simpsonIndex.toFixed(2) || "0.00"}
                      </p>
                      <p className="text-sm text-muted-foreground">Simpson Index</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Visualizations */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Taxonomic Distribution */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <i className="fas fa-chart-pie mr-2 text-chart-1"></i>
                      Taxonomic Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <TaxonomyChart 
                      data={selectedJob.results?.taxonomicDistribution || []} 
                    />
                  </CardContent>
                </Card>

                {/* Biodiversity Metrics */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <i className="fas fa-chart-bar mr-2 text-chart-2"></i>
                      Biodiversity Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <BiodiversityMetrics 
                      metrics={selectedJob.results?.diversityMetrics}
                    />
                  </CardContent>
                </Card>
              </div>


              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <PhylogeneticTree jobId={selectedJob.id} />
                <GeospatialMap jobId={selectedJob.id} />
              </div>

              {/* Species Breakdown Table */}
              {selectedJob.results?.speciesBreakdown && selectedJob.results.speciesBreakdown.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center">
                        <i className="fas fa-list-ul mr-2 text-primary"></i>
                        Detected Species
                      </span>
                      <span className="text-sm font-normal text-muted-foreground">
                        {selectedJob.results.speciesBreakdown.length} taxa identified
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border text-left">
                            <th className="pb-3 pr-4 font-semibold text-muted-foreground w-8">#</th>
                            <th className="pb-3 pr-4 font-semibold text-muted-foreground">Genus</th>
                            <th className="pb-3 pr-4 font-semibold text-muted-foreground hidden md:table-cell">Closest Match (BLAST)</th>
                            <th className="pb-3 pr-4 font-semibold text-muted-foreground text-right">Sequences</th>
                            <th className="pb-3 pr-4 font-semibold text-muted-foreground text-right">Abundance</th>
                            <th className="pb-3 font-semibold text-muted-foreground text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedJob.results.speciesBreakdown.map((sp, idx) => (
                            <tr key={idx} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                              <td className="py-3 pr-4 text-muted-foreground">{idx + 1}</td>
                              <td className="py-3 pr-4 font-medium italic">{sp.genus}</td>
                              <td className="py-3 pr-4 text-muted-foreground hidden md:table-cell max-w-xs truncate" title={sp.fullName}>
                                {sp.fullName.length > 55 ? sp.fullName.slice(0, 55) + '…' : sp.fullName}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono">{sp.count.toLocaleString()}</td>
                              <td className="py-3 pr-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <div className="w-20 bg-muted rounded-full h-1.5 hidden sm:block">
                                    <div
                                      className="bg-primary h-1.5 rounded-full"
                                      style={{ width: `${Math.min(sp.percentage, 100)}%` }}
                                    />
                                  </div>
                                  <span className="font-mono text-xs w-12 text-right">{sp.percentage}%</span>
                                </div>
                              </td>
                              <td className="py-3 text-center">
                                {sp.status === 'novel' ? (
                                  <Badge variant="outline" className="text-amber-600 border-amber-400 bg-amber-50 dark:bg-amber-950 text-xs">
                                    Novel
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-green-600 border-green-400 bg-green-50 dark:bg-green-950 text-xs">
                                    Confirmed
                                  </Badge>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 pt-4 border-t border-border flex items-center gap-6 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-500"></span>
                        Confirmed — high identity ≥97% and coverage ≥90% to reference
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                        Novel — partial match, possible new taxon
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* AI Conversational Interface */}
              <div className="mt-8">
                <ConversationalInterface selectedJob={selectedJob} />
              </div>
            </>
          )}
        </div>
      )}

      {/* AI Conversational Interface - Always Available at Bottom */}
      {completedJobs.length === 0 && (
        <div className="mt-8">
          <ConversationalInterface selectedJob={selectedJob} />
        </div>
      )}
    </div>
  );
}
