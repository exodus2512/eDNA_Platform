import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "./backend/db";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigrations() {
  console.log("🔄 Running database migrations...");
  try {
    const migrationsFolder = path.join(__dirname, "drizzle");
    console.log("📁 Migrations folder:", migrationsFolder);
    await migrate(db, { migrationsFolder });
    console.log("✅ Migrations completed successfully");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    throw error;
  }
}

runMigrations().then(() => {
  console.log("🎉 Database setup complete!");
  process.exit(0);
}).catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});

