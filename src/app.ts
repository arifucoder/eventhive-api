import express, { type Application, type Request, type Response } from "express";
import { errorHandler, notFoundHandler } from "./app/middleware/error.middleware.js";
import router from "./app/routes/index.js";
import { sendResponse } from "./app/utils/sendResponse.js";

const app: Application = express();

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  sendResponse(res, 200, "EventHive API is running", null);
});

app.use("/api/v1", router);

// 404 + centralized error handler must be registered last
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
