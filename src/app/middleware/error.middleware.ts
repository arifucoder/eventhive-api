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

// Unknown routes -> 404
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// Centralized error handler (Express 5 forwards async errors here automatically)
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
      case "23505": // unique_violation
        statusCode = 409;
        message = "Resource already exists";
        break;
      case "23502": // not_null_violation
      case "23503": // foreign_key_violation
      case "23514": // check_violation
      case "22P02": // invalid_text_representation
      case "22003": // numeric_value_out_of_range
      case "22007": // invalid_datetime_format
      case "22008": // datetime_field_overflow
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
