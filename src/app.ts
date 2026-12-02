import express, { type Application, type Request, type Response } from "express";
import { errorHandler, notFoundHandler } from "./app/middleware/error.middleware.js";
import { sendResponse } from "./app/utils/sendResponse.js";

const app: Application = express();

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  sendResponse(res, 200, "EventHive API is running", null);
});

// 404 + centralized error handler must be registered last
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
