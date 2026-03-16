import {
  type PipelineJob,
  type InsertPipelineJob,
  type UploadedFile,
  type InsertUploadedFile,
  type PipelineStage,
  type InsertPipelineStage,
  pipelineJobs,
  uploadedFiles,
  pipelineStages,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Pipeline Jobs
  createPipelineJob(job: InsertPipelineJob): Promise<PipelineJob>;
  getPipelineJob(id: string): Promise<PipelineJob | undefined>;
  getAllPipelineJobs(): Promise<PipelineJob[]>;
  updatePipelineJob(id: string, updates: Partial<PipelineJob>): Promise<PipelineJob | undefined>;
  deletePipelineJob(id: string): Promise<boolean>;

  // Uploaded Files
  createUploadedFile(file: InsertUploadedFile): Promise<UploadedFile>;
  getUploadedFile(id: string): Promise<UploadedFile | undefined>;
  getFilesByJobId(jobId: string): Promise<UploadedFile[]>;

  // Pipeline Stages
  createPipelineStage(stage: InsertPipelineStage): Promise<PipelineStage>;
  getPipelineStagesByJobId(jobId: string): Promise<PipelineStage[]>;
  updatePipelineStage(id: string, updates: Partial<PipelineStage>): Promise<PipelineStage | undefined>;
}

export class DrizzleStorage implements IStorage {
  // Pipeline Jobs
  async createPipelineJob(insertJob: InsertPipelineJob): Promise<PipelineJob> {
    const result = await db.insert(pipelineJobs).values(insertJob).returning();
    return result[0];
  }

  async getPipelineJob(id: string): Promise<PipelineJob | undefined> {
    const result = await db.select().from(pipelineJobs).where(eq(pipelineJobs.id, id));
    return result[0];
  }

  async getAllPipelineJobs(): Promise<PipelineJob[]> {
    return db.select().from(pipelineJobs).orderBy(desc(pipelineJobs.createdAt));
  }

  async updatePipelineJob(id: string, updates: Partial<PipelineJob>): Promise<PipelineJob | undefined> {
    const result = await db
      .update(pipelineJobs)
      .set(updates)
      .where(eq(pipelineJobs.id, id))
      .returning();
    return result[0];
  }

  async deletePipelineJob(id: string): Promise<boolean> {
    // Delete related stages first (cascading delete)
    await db.delete(pipelineStages).where(eq(pipelineStages.jobId, id));
    // Delete related files
    await db.delete(uploadedFiles).where(eq(uploadedFiles.jobId, id));
    // Delete the job itself
    const result = await db.delete(pipelineJobs).where(eq(pipelineJobs.id, id)).returning();
    return result.length > 0;
  }

  // Uploaded Files
  async createUploadedFile(insertFile: InsertUploadedFile): Promise<UploadedFile> {
    const result = await db.insert(uploadedFiles).values(insertFile).returning();
    return result[0];
  }

  async getUploadedFile(id: string): Promise<UploadedFile | undefined> {
    const result = await db.select().from(uploadedFiles).where(eq(uploadedFiles.id, id));
    return result[0];
  }

  async getFilesByJobId(jobId: string): Promise<UploadedFile[]> {
    return db.select().from(uploadedFiles).where(eq(uploadedFiles.jobId, jobId));
  }

  // Pipeline Stages
  async createPipelineStage(insertStage: InsertPipelineStage): Promise<PipelineStage> {
    const result = await db.insert(pipelineStages).values(insertStage).returning();
    return result[0];
  }

  async getPipelineStagesByJobId(jobId: string): Promise<PipelineStage[]> {
    return db
      .select()
      .from(pipelineStages)
      .where(eq(pipelineStages.jobId, jobId))
      .orderBy(pipelineStages.stageNumber);
  }

  async updatePipelineStage(id: string, updates: Partial<PipelineStage>): Promise<PipelineStage | undefined> {
    const result = await db
      .update(pipelineStages)
      .set(updates)
      .where(eq(pipelineStages.id, id))
      .returning();
    return result[0];
  }
}

export const storage = new DrizzleStorage();
