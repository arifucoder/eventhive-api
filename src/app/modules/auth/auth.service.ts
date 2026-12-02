import bcrypt from "bcrypt";
import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { generateToken } from "../../utils/jwt.js";
import type { LoginResult, PublicUser, UserWithPassword } from "./auth.interface.js";
import type { LoginPayload, SignupPayload } from "./auth.validation.js";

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

const loginUser = async (payload: LoginPayload): Promise<LoginResult> => {
  const { email, password } = payload;

  const result = await pool.query<UserWithPassword>(
    "SELECT id, name, email, role, password FROM users WHERE email = $1",
    [email],
  );
  const user = result.rows[0];

  // same message for wrong email and wrong password
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = generateToken({ id: user.id, role: user.role });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signupUser,
  loginUser,
};
