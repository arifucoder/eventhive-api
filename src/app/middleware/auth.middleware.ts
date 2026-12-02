import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../modules/auth/auth.interface.js";
import { AppError } from "../utils/AppError.js";
import { verifyToken } from "../utils/jwt.js";

/**
 * auth()                      -> any logged-in user
 * auth("organizer")           -> only organizers
 * auth("attendee", "organizer") -> either role
 *
 * Accepts both "Authorization: Bearer <token>" and "Authorization: <token>".
 */
export const auth =
  (...allowedRoles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;

    if (!header || !header.trim()) {
      throw new AppError(401, "Unauthorized: token is missing");
    }

    const token = header.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      throw new AppError(401, "Unauthorized: token is missing");
    }

    let user;
    try {
      user = verifyToken(token);
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    req.user = user;

    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      throw new AppError(403, "Forbidden: you do not have permission to perform this action");
    }

    next();
  };
