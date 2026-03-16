

export interface CreateJobData {
  name: string;
  minSequenceLength: number;
  maxSequenceLength: number;
  clusteringMethod: string;
  qualityFiltering: boolean;
  files: File[];
}

export async function createPipelineJob(data: CreateJobData) {
  const formData = new FormData();
  formData.append('name', data.name);
  formData.append('minSequenceLength', data.minSequenceLength.toString());
  formData.append('maxSequenceLength', data.maxSequenceLength.toString());
  formData.append('clusteringMethod', data.clusteringMethod);
  formData.append('qualityFiltering', data.qualityFiltering.toString());
  
  data.files.forEach((file) => {
    formData.append('files', file);
  });

  const response = await fetch('/api/jobs', {
    method: 'POST',
    body: formData,
    credentials: 'include',
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status}: ${text}`);
  }

  return response.json();
}

export async function downloadJobResults(jobId: string, type: 'abundance' | 'taxonomy' | 'report') {
  const response = await fetch(`/api/jobs/${jobId}/download/${type}`, {
    credentials: 'include',
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status}: ${text}`);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  const extension = type === 'report' ? 'txt' : 'csv';
  a.download = `${type}_results.${extension}`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

export async function deleteJob(jobId: string) {
  const response = await fetch(`/api/jobs/${jobId}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status}: ${text}`);
  }

  return response.json();
}
