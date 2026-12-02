import { pool } from "../config/db.js";
import { schemaSQL } from "./schema.js";

const migrate = async (): Promise<void> => {
  try {
    await pool.query(schemaSQL);
    console.log("Database migration completed successfully");
  } catch (error) {
    console.error("Database migration failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

migrate();
