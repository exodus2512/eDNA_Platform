import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@shared/schema";
import dotenv from "dotenv";
import path from "path";

// Load environment variables from .env.local (parent directory)
dotenv.config({ path: path.join(process.cwd(), "..", ".env.local") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
});

export const db = drizzle(pool, { schema });

// Test the connection
pool.query("SELECT NOW()").then(() => {
  console.log("✅ Database connection successful");
}).catch((err) => {
  console.error("❌ Database connection failed:", err.message);
});
