import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError, type FieldError } from "../utils/AppError.js";

type PgError = { code: string };

const isPgError = (err: unknown): err is PgError =>
  typeof err === "object" &&
  err !== null &&
  "code" in err &&
  typeof (err as { code: unknown }).code === "string" &&
  /^[0-9A-Z]{5}$/.test((err as { code: string }).code);

const isJsonParseError = (err: unknown): boolean =>
  typeof err === "object" &&
  err !== null &&
  "type" in err &&
  (err as { type: unknown }).type === "entity.parse.failed";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: FieldError[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (isJsonParseError(err)) {
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (isPgError(err)) {
    switch (err.code) {
      case "23505":
        statusCode = 409;
        message = "Resource already exists";
        break;
      case "23502":
      case "23503":
      case "23514":
      case "22P02":
      case "22003":
      case "22007":
      case "22008":
        statusCode = 400;
        message = "Invalid data provided";
        break;
      default:
        console.error(err);
    }
  } else {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};
