import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import type { UserRole } from "../modules/auth/auth.interface.js";

export type JwtUserPayload = {
  id: number;
  role: UserRole;
};

export const generateToken = (payload: JwtUserPayload): string =>
  jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  });

export const verifyToken = (token: string): JwtUserPayload => {
  const decoded = jwt.verify(token, env.jwtSecret);

  if (
    typeof decoded === "string" ||
    typeof decoded.id !== "number" ||
    (decoded.role !== "attendee" && decoded.role !== "organizer")
  ) {
    throw new Error("Invalid token payload");
  }

  return { id: decoded.id, role: decoded.role };
};
