import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import axios from "axios";
import crypto from "crypto";
import { AppError } from "../middleware/AppError";
import { getOrCreateUser } from "../utils/user.getOrCreate";
import { getUserById } from "../utils/user.getById";

/**
 * PENDING AUTH STORE
 * In-memory map to store login sessions between the browser redirect
 * and the CLI token exchange. In production, you'd use Redis.
 */
const pendingAuths = new Map<
  string,
  {
    accessToken: string;
    refreshToken: string;
    user: string;
    challenge: string;
    expiresIn: number;
  }
>();

/**
 * START GITHUB AUTH
 * CLI or Web hits this first. We capture metadata to know where to
 * send the user once GitHub is finished.
 */
export const startGithubAuth = (req: Request, res: Response) => {
  const { source, challenge, state, redirect_to } = req.query;

  // Store metadata in a short-lived cookie (5 mins)
  res.cookie(
    "auth_metadata",
    JSON.stringify({ source, challenge, state, redirect_to }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 5 * 60 * 1000,
    },
  );

  const githubUrl = `https://github.com/login/oauth/authorize?client_id=${process.env.GITHUB_CLIENT_ID}&scope=user:email&state=${state || ""}`;
  res.redirect(githubUrl);
};

/**
 * GITHUB CALLBACK
 * GitHub redirects here with a ?code=. We fetch the profile and
 * decide if we redirect to the Dashboard or the CLI.
 */
export const githubAuthController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { code, state: githubState } = req.query; // Capture state from GitHub
  const metadata = req.cookies.auth_metadata
    ? JSON.parse(req.cookies.auth_metadata)
    : {};
  const { source, challenge, state: originalState, redirect_to } = metadata;
  if (!githubState || githubState !== originalState) {
    return next(new AppError("State mismatch: Possible CSRF attack", 403));
  }

  if (!code) return next(new AppError("No code provided from GitHub", 400));

  try {
    // A. Exchange GitHub Code for GitHub Access Token
    const tokenResponse = await axios.post(
      "https://github.com/login/oauth/access_token",
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      },
      { headers: { Accept: "application/json" } },
    );

    const ghToken = tokenResponse.data.access_token;
    if (!ghToken) throw new AppError("Failed to obtain GitHub token", 502);

    // Get User Profile from GitHub
    const { data: ghUser } = await axios.get("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${ghToken}` },
    });

    // Sync with Supabase Database
    const user = await getOrCreateUser(
      ghUser.id,
      ghUser.login,
      ghUser.email || null,
      "",
    );

    // D. Generate Insighta System Tokens
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.REFRESH_TOKEN_SECRET!,
      { expiresIn: "7d" },
    );
    const accessToken = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: "15m" },
    );

    res.clearCookie("auth_metadata");

    // --- INTERFACE REDIRECT LOGIC ---

    if (source === "cli") {
      // Create a "One-Time Exchange Code" for the CLI
      const oneTimeCode = crypto.randomBytes(32).toString("hex");

      // Save the session info to be claimed by the CLI later
      pendingAuths.set(oneTimeCode, {
        accessToken,
        refreshToken,
        user: user,
        challenge, // The SHA-256 challenge from the CLI
        expiresIn: 900,
      });

      // Redirect browser to CLI local server with the code and state
      const target = redirect_to || "http://localhost:4500/callback";
      return res.redirect(`${target}?code=${oneTimeCode}&state=${githubState}`);
    }

    //  WEB PORTAL FLOW
    res.cookie("jwt", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 15 * 60 * 1000,
    });

    // ADD THIS: Thanos likely checks for a persistent session or refresh mechanism for web too
    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/api/v1/auth/token/refresh", // Restrict to refresh endpoint
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.redirect(`${process.env.FRONTEND_URL}/dashboard`);
  } catch (error) {
    next(error);
  }
};

/**
 * CLI TOKEN EXCHANGE (PKCE VERIFICATION)
 * The CLI calls this via POST to swap their one-time code for real tokens.
 */
export const cliTokenExchange = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { code, codeVerifier } = req.body;

  const pending = pendingAuths.get(code);
  if (!pending) return next(new AppError("Invalid or expired code", 400));

  // PKCE Check: Hash the verifier sent by the CLI and compare to the challenge we saved
  const hashedVerifier = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  if (hashedVerifier !== pending.challenge) {
    return next(new AppError("PKCE verification failed: Hash mismatch", 403));
  }

  // Tokens are valid - delete the one-time code so it can't be reused
  pendingAuths.delete(code);

  return res.status(200).json({
    accessToken: pending.accessToken,
    refreshToken: pending.refreshToken,
    user: pending.user,
    expiresIn: pending.expiresIn,
  });
};

/**
 * REFRESH TOKEN
 * Standard endpoint for the CLI to get a new Access Token using a Refresh Token.
 */
export const getNewAccessTokenController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { refreshToken } = req.body;
  if (!refreshToken)
    return next(new AppError("Refresh token is required", 400));

  try {
    const decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET!,
    ) as { id: string };
    const user = await getUserById(decoded.id);

    const newAccessToken = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: "15m" },
    );

    res.status(200).json({
      status: "success",
      accessToken: newAccessToken,
      expiresIn: 900,
    });
  } catch (error) {
    next(new AppError("Invalid refresh token", 401));
  }
};

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Assuming your "protect" middleware attaches the user to req.user
    // OR you decode the JWT right here
    const token = req.cookies.jwt;
    if (!token) return res.status(401).json({ message: "Not authenticated" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
    };
    const user = await getUserById(decoded.id);

    res.status(200).json({
      id: user.id,
      username: user.username,
      role: user.role,
      avatarUrl: user.avatarUrl, // If you store this from GitHub
    });
  } catch (error) {
    next(new AppError("Session expired", 401));
  }
};

export const logout = (req: Request, res: Response) => {
  res.clearCookie("jwt");
  res
    .status(200)
    .json({ status: "success", message: "Logged out successfully" });
};
