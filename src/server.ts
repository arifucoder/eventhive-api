import app from "./app.js";
import { pool } from "./app/config/db.js";
import { env } from "./app/config/env.js";

const startServer = async (): Promise<void> => {
  try {
    await pool.query("SELECT 1");
    console.log("Database connected successfully");

    app.listen(env.port, () => {
      console.log(`EventHive API running on port ${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
