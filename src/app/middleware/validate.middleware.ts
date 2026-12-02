import type { NextFunction, Request, Response } from "express";
import type { ZodError, ZodType } from "zod";
import { AppError, type FieldError } from "../utils/AppError.js";

type RequestSchemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

const toFieldErrors = (
  issues: ZodError["issues"],
  fallbackField: string,
): FieldError[] =>
  issues.map((issue) => ({
    field: issue.path.length ? issue.path.map(String).join(".") : fallbackField,
    message: issue.message,
  }));

export const validate =
  (schemas: RequestSchemas) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const errors: FieldError[] = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) errors.push(...toFieldErrors(result.error.issues, "params"));
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) errors.push(...toFieldErrors(result.error.issues, "query"));
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body ?? {});
      if (!result.success) {
        errors.push(...toFieldErrors(result.error.issues, "body"));
      } else {
        // replace body with the parsed (trimmed / coerced) data
        req.body = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError(400, "Validation Error", errors));
    }

    next();
  };
