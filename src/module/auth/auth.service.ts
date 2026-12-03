import bcrypt from "bcrypt";
import Jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";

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

  const accessPayload = {
    id: user.id,
    role: user.role,
    type: "access",
  };

  const accessOptions: SignOptions =
    config.jwt_expires_in === undefined
      ? {}
      : { expiresIn: config.jwt_expires_in };
  const token = Jwt.sign(accessPayload, config.jwt_secret, accessOptions);

  const sessionId = randomUUID();
  const refreshPayload = {
    id: user.id,
    role: user.role,
    type: "refresh",
  };
  const refreshOptions: SignOptions =
    config.refreshToken_expires_in === undefined
      ? { jwtid: sessionId }
      : { expiresIn: config.refreshToken_expires_in, jwtid: sessionId };
  const refreshToken = Jwt.sign(
    refreshPayload,
    config.refreshToken_secret,
    refreshOptions,
  );
  const decodedRefreshToken = Jwt.decode(refreshToken) as JwtPayload;
  if (
    typeof decodedRefreshToken !== "object" ||
    typeof decodedRefreshToken.exp !== "number"
  ) {
    throw new AppError(500, "Failed to create refresh token");
  }

  const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
  await pool.query(
    `INSERT INTO refresh_sessions (user_id, token_hash, expires_at)
     VALUES ($1, $2, to_timestamp($3))`,
    [user.id, tokenHash, decodedRefreshToken.exp],
  );

  return {
    token,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const refreshTokenService = async (refreshToken: string) => {
  if (!refreshToken) {
    throw new AppError(401, "Refresh token is missing");
  }

  let decoded: JwtPayload;
  try {
    decoded = Jwt.verify(
      refreshToken,
      config.refreshToken_secret,
    ) as JwtPayload;
  } catch {
    throw new AppError(401, "Invalid or expired refresh token");
  }

  if (
    typeof decoded.id !== "number" ||
    (decoded.role !== "attendee" && decoded.role !== "organizer") ||
    decoded.type !== "refresh" ||
    typeof decoded.jti !== "string"
  ) {
    throw new AppError(401, "Invalid refresh token");
  }

  const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const sessionResult = await client.query(
      `SELECT id, user_id, expires_at, revoked_at
       FROM refresh_sessions
       WHERE token_hash = $1 AND user_id = $2
       FOR UPDATE`,
      [tokenHash, decoded.id],
    );
    const session = sessionResult.rows[0];

    if (
      !session ||
      session.revoked_at ||
      new Date(session.expires_at).getTime() <= Date.now()
    ) {
      throw new AppError(401, "Invalid or expired refresh token");
    }

    const userResult = await client.query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = $1`,
      [decoded.id],
    );
    const user = userResult.rows[0];

    if (!user || user.role !== decoded.role) {
      throw new AppError(401, "Invalid refresh token");
    }

    await client.query(
      `UPDATE refresh_sessions
       SET revoked_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [session.id],
    );

    const accessPayload = {
      id: user.id,
      role: user.role,
      type: "access",
    };
    const accessOptions: SignOptions =
      config.jwt_expires_in === undefined
        ? {}
        : { expiresIn: config.jwt_expires_in };
    const token = Jwt.sign(accessPayload, config.jwt_secret, accessOptions);

    const nextSessionId = randomUUID();
    const refreshPayload = {
      id: user.id,
      role: user.role,
      type: "refresh",
    };
    const refreshOptions: SignOptions =
      config.refreshToken_expires_in === undefined
        ? { jwtid: nextSessionId }
        : { expiresIn: config.refreshToken_expires_in, jwtid: nextSessionId };
    const nextRefreshToken = Jwt.sign(
      refreshPayload,
      config.refreshToken_secret,
      refreshOptions,
    );
    const nextDecoded = Jwt.decode(nextRefreshToken) as JwtPayload;
    if (
      typeof nextDecoded !== "object" ||
      typeof nextDecoded.exp !== "number"
    ) {
      throw new AppError(500, "Failed to create refresh token");
    }

    await client.query(
      `INSERT INTO refresh_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, to_timestamp($3))`,
      [
        user.id,
        createHash("sha256").update(nextRefreshToken).digest("hex"),
        nextDecoded.exp,
      ],
    );

    await client.query("COMMIT");

    return {
      token,
      refreshToken: nextRefreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const logoutService = async (refreshToken: string) => {
  if (!refreshToken) return;

  let decoded: JwtPayload;
  try {
    decoded = Jwt.verify(
      refreshToken,
      config.refreshToken_secret,
    ) as JwtPayload;
  } catch {
    return;
  }

  if (decoded.type !== "refresh" || typeof decoded.id !== "number") return;

  const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
  await pool.query(
    `UPDATE refresh_sessions
     SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP)
     WHERE token_hash = $1 AND user_id = $2`,
    [tokenHash, decoded.id],
  );
};
