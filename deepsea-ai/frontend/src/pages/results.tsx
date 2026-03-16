import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { useWebSocket } from "../hooks/use-websocket";
import { downloadJobResults, deleteJob } from "../lib/api";
import { useToast } from "../hooks/use-toast";
import type { PipelineJob } from "@/types";

export default function Results() {
  const { toast } = useToast();
  const [deleteJobId, setDeleteJobId] = useState<string | null>(null);
  const [deleteJobName, setDeleteJobName] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: jobs, refetch } = useQuery<PipelineJob[]>({
    queryKey: ['/api/jobs'],
    queryFn: async () => {
      const response = await fetch('/api/jobs');
      if (!response.ok) {
        throw new Error('Failed to fetch jobs');
      }
      return response.json();
    },
  });

  // WebSocket for real-time updates
  useWebSocket((message) => {
    if (message.type === 'JOB_UPDATE') {
      refetch();
    }
  });

  const handleDownload = async (jobId: string, type: 'abundance' | 'taxonomy' | 'report') => {
    try {
      await downloadJobResults(jobId, type);
      toast({
        title: "Download Started",
        description: `${type} results are being downloaded.`,
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteJobId) return;

    setIsDeleting(true);
    try {
      await deleteJob(deleteJobId);
      toast({
        title: "Job Deleted",
        description: `"${deleteJobName}" and all associated data have been removed.`,
      });
      setDeleteJobId(null);
      setDeleteJobName('');
      refetch();
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const openDeleteDialog = (jobId: string, jobName: string) => {
    setDeleteJobId(jobId);
    setDeleteJobName(jobName);
  };

  const isFileReady = (job: PipelineJob) => {
    return job.status === 'completed';
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "outline",
      running: "secondary",
      completed: "default",
      failed: "destructive",
    };
    
    return (
      <Badge variant={variants[status] || "outline"} data-testid={`badge-status-${status}`}>
        {status === 'running' && <i className="fas fa-spinner fa-spin mr-1"></i>}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatDuration = (startedAt?: string, completedAt?: string) => {
    if (!startedAt || !completedAt) return "—";
    
    const start = new Date(startedAt);
    const end = new Date(completedAt);
    const durationMs = end.getTime() - start.getTime();
    const minutes = Math.floor(durationMs / 60000);
    const seconds = Math.floor((durationMs % 60000) / 1000);
    
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  };

  if (!jobs) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <i className="fas fa-spinner fa-spin text-2xl text-muted-foreground"></i>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-4">
          Analysis Results
        </h1>
        <p className="text-lg text-muted-foreground">
          View and download results from your eDNA sequence analyses.
        </p>
      </div>

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <i className="fas fa-flask text-6xl text-muted-foreground mb-4"></i>
            <h3 className="text-xl font-semibold mb-2">No Analyses Yet</h3>
            <p className="text-muted-foreground mb-6">
              Upload your first FASTA file to start analyzing eDNA sequences.
            </p>
            <Button>
              <i className="fas fa-upload mr-2"></i>
              Start Analysis
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {jobs.map((job) => (
            <Card key={job.id} className="hover:shadow-md transition-shadow" data-testid={`job-card-${job.id}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{job.name}</CardTitle>
                  {getStatusBadge(job.status)}
                </div>
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <span>Created: {formatDate(job.createdAt)}</span>
                  {job.completedAt && (
                    <span>Duration: {formatDuration(job.startedAt || undefined, job.completedAt)}</span>
                  )}
                  <span>{job.uploadedFiles.length} files</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Job Info */}
                  <div>
                    <h4 className="font-medium text-sm mb-3">Pipeline Settings</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Sequence Length:</span>
                        <span className="font-mono">
                          {job.parameters.minSequenceLength}-{job.parameters.maxSequenceLength} bp
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Clustering:</span>
                        <span>{job.parameters.clusteringMethod}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Quality Filter:</span>
                        <span>{job.parameters.qualityFiltering ? "Enabled" : "Disabled"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Progress/Status */}
                  <div>
                    <h4 className="font-medium text-sm mb-3">
                      {job.status === 'running' ? 'Current Progress' : 'Status'}
                    </h4>
                    {job.status === 'running' ? (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Stage:</span>
                          <span className="text-xs">{job.currentStage}</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="progress-bar h-2 rounded-full transition-all duration-500"
                            style={{ width: `${job.progress}%` }}
                          ></div>
                        </div>
                        <div className="text-center text-sm text-muted-foreground">
                          {job.progress}% complete
                        </div>
                      </div>
                    ) : job.status === 'completed' && job.results?.diversityMetrics ? (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Species Found:</span>
                          <span className="font-semibold">{job.results.diversityMetrics.speciesRichness}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Novel Taxa:</span>
                          <span className="font-semibold text-accent">{job.results.diversityMetrics.novelTaxa}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Shannon Index:</span>
                          <span className="font-mono">{job.results.diversityMetrics.shannonIndex.toFixed(2)}</span>
                        </div>
                      </div>
                    ) : job.status === 'failed' ? (
                      <div className="text-sm text-red-600">
                        <i className="fas fa-exclamation-triangle mr-2"></i>
                        {job.errorMessage || "Analysis failed"}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        <i className="fas fa-clock mr-2"></i>
                        Waiting to start...
                      </div>
                    )}
                  </div>

                  {/* Download Actions */}
                  <div>
                    <h4 className="font-medium text-sm mb-3">Download Results</h4>
                    {job.status === 'completed' ? (
                      <div className="space-y-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full hover:bg-blue-600 hover:text-white hover:border-blue-600 active:bg-blue-700 disabled:hover:bg-transparent disabled:hover:text-muted-foreground disabled:hover:border-border transition-all duration-200"
                          onClick={() => handleDownload(job.id, 'abundance')}
                          disabled={!isFileReady(job)}
                          data-testid={`button-download-abundance-${job.id}`}
                        >
                          <i className="fas fa-download mr-2"></i>
                          Abundance CSV
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full hover:bg-blue-600 hover:text-white hover:border-blue-600 active:bg-blue-700 disabled:hover:bg-transparent disabled:hover:text-muted-foreground disabled:hover:border-border transition-all duration-200"
                          onClick={() => handleDownload(job.id, 'taxonomy')}
                          disabled={!isFileReady(job)}
                          data-testid={`button-download-taxonomy-${job.id}`}
                        >
                          <i className="fas fa-download mr-2"></i>
                          Taxonomy CSV
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full hover:bg-blue-600 hover:text-white hover:border-blue-600 active:bg-blue-700 disabled:hover:bg-transparent disabled:hover:text-muted-foreground disabled:hover:border-border transition-all duration-200"
                          onClick={() => handleDownload(job.id, 'report')}
                          disabled={!isFileReady(job)}
                          data-testid={`button-generate-report-${job.id}`}
                        >
                          <i className="fas fa-file-alt mr-2"></i>
                          Full Report
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="w-full mt-2"
                          onClick={() => openDeleteDialog(job.id, job.name)}
                          data-testid={`button-delete-job-${job.id}`}
                        >
                          <i className="fas fa-trash mr-2"></i>
                          Delete Job
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                          Results available after completion
                        </p>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="w-full"
                          onClick={() => openDeleteDialog(job.id, job.name)}
                          data-testid={`button-delete-job-${job.id}`}
                        >
                          <i className="fas fa-trash mr-2"></i>
                          Delete Job
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={deleteJobId !== null} onOpenChange={(open) => {
        if (!open) {
          setDeleteJobId(null);
          setDeleteJobName('');
        }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Analysis Job?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteJobName}"? This will remove the job and all associated data (sequences, results, taxonomic classifications) from the database. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-2">
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Deleting...
                </>
              ) : (
                <>
                  <i className="fas fa-trash mr-2"></i>
                  Delete
                </>
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
