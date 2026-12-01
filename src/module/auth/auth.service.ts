import bcrypt from "bcrypt";
import Jwt, { type SignOptions } from "jsonwebtoken";

import config from "../../config";
import { pool } from "../../database/db";
import { AppError } from "../../utils/AppError";
import type { userLogin, userRigester } from "./auth.interface";

export const signUpService = async (payload: userRigester) => {
  // Step 1: Validate required fields
  if (
    !payload ||
    typeof payload.name !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.password !== "string" ||
    !payload.name.trim() ||
    !payload.email.trim() ||
    !payload.password
  ) {
    throw new AppError(400, "All fields are required");
  }

  // Step 2: Extract user data
  const name = payload.name.trim();

  const email = payload.email.trim().toLowerCase();

  const password = payload.password;

  // Step 3: Default role
  const role = payload.role ?? "attendee";

  // Step 4: Validate role
  if (role !== "attendee" && role !== "organizer") {
    throw new AppError(400, "Invalid user role");
  }

  // Step 5: Check existing email
  const existingUser = await pool.query(
    `
      SELECT id
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  if (existingUser.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }

  // Step 6: Password Hashing
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    // Step 7: Insert user into database
    const result = await pool.query(
      `
        INSERT INTO users (
          name,
          email,
          password,
          role
        )
        VALUES ($1, $2, $3, $4)

        RETURNING
          id,
          name,
          email,
          role,
          created_at,
          updated_at
      `,
      [name, email, hashedPassword, role],
    );

    // Step 8: Return created user
    return result.rows[0];
  } catch (error) {
    // PostgreSQL Unique Constraint Error
    const databaseError = error as { code?: string };

    if (databaseError.code === "23505") {
      throw new AppError(409, "Email already registered");
    }

    throw error;
  }
};

export const loginService = async (payload: userLogin) => {
  if (
    !payload ||
    typeof payload.email !== "string" ||
    typeof payload.password !== "string" ||
    !payload.email.trim() ||
    !payload.password
  ) {
    throw new AppError(400, "Email and password are required");
  }

  const email = payload.email.trim().toLowerCase();
  const password = payload.password;

  // Step 3: Find User
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        email,
        password,
        role
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordMatched = await bcrypt.compare(password, user.password);

  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  const jwtOptions: SignOptions = config.jwt_expires_in === undefined
    ? {}
    : { expiresIn: config.jwt_expires_in };
  const token = Jwt.sign(jwtPayload, config.jwt_secret, jwtOptions);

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
