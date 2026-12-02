import bcrypt from "bcrypt";
import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import type { PublicUser } from "./auth.interface.js";
import type { SignupPayload } from "./auth.validation.js";

const SALT_ROUNDS = 10;

const signupUser = async (payload: SignupPayload): Promise<PublicUser> => {
  const { name, email, password, role } = payload;

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rowCount && existing.rowCount > 0) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0]!;
};

export const authService = {
  signupUser,
};
