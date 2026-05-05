import axios from "axios";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { AppError } from "../middleware/AppError";
import { getOrCreateUser, getUserById } from "./user.service";
import authCache from "../lib/cache";

export interface GithubAuthUrlResult {
  githubUrl: string;
  state: string;
}

export interface GithubCallbackResult {
  accessToken: string;
  refreshToken: string;
  user: object;
  source: string;
  challenge?: string;
  redirect_to?: string;
  oneTimeCode?: string; // only present when source === "cli"
}

export interface CliTokenExchangeResult {
  accessToken: string;
  refreshToken: string;
  user: object;
  expiresIn: number;
}

export interface RefreshAccessTokenResult {
  newAccessToken: string;
}

/**
 * Generates the GitHub OAuth URL and stores state metadata server-side.
 * Called by startGithubAuth controller.
 */
export const createGithubAuthUrl = (
  source: string,
  challenge?: string,
  redirect_to?: string,
): GithubAuthUrlResult => {
  // Generate a cryptographically random state value
  const state = crypto.randomBytes(16).toString("hex");

  // Store metadata keyed by state
  // time to live is 300 seconds (5 mins) - it deletes itself!
  authCache.set(
    `state:${state}`,
    {
      source: source ?? "web",
      challenge,
      redirect_to,
    },
    300,
  );

  const githubUrl = `https://github.com/login/oauth/authorize?client_id=${process.env.GITHUB_CLIENT_ID}&scope=user:email&state=${state}`;

  return { githubUrl, state };
};

/**
 * Handles the GitHub OAuth callback.
 * Exchanges the code for a GitHub token, fetches the user profile,
 * syncs with the database, generates system tokens, and returns
 * everything the controller needs to decide what to do next.
 */
export const handleGithubCallback = async (
  code: string,
  githubState: string,
): Promise<GithubCallbackResult> => {
  if (!githubState) throw new AppError("Missing state parameter", 400);

  // Look up the state. If it's expired, node-cache returns undefined automatically.
  const pending = authCache.get<{
    source: string;
    challenge?: string;
    redirect_to?: string;
  }>(`state:${githubState}`);

  if (!pending) throw new AppError("Invalid or expired state", 403);

  // Clean it up immediately (one-time use)
  authCache.del(`state:${githubState}`);

  const { source, challenge, redirect_to } = pending;

  if (!code) throw new AppError("No code provided from GitHub", 400);

  // Exchange GitHub Code for GitHub Access Token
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

  // Generate Insighta System Tokens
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

  // CLI flow: generate a one-time exchange code
  if (source === "cli") {
    const oneTimeCode = crypto.randomBytes(32).toString("hex");

    // Store auth data for 5 minutes
    authCache.set(
      `cli:${oneTimeCode}`,
      {
        accessToken,
        refreshToken,
        user,
        challenge,
        expiresIn: 900,
      },
      300,
    );

    return {
      accessToken,
      refreshToken,
      user,
      source,
      challenge,
      redirect_to,
      oneTimeCode,
    };
  }

  // Web flow: return tokens directly for the controller to set as cookies
  return {
    accessToken,
    refreshToken,
    user,
    source,
    challenge,
    redirect_to,
  };
};

/**
 * Verifies the PKCE challenge and exchanges the one-time code for tokens.
 * Called by cliTokenExchange controller.
 */
export const exchangeCliToken = async (
  code: string,
  codeVerifier: string,
): Promise<CliTokenExchangeResult> => {
  // Get data from cache
  const pending = authCache.get<any>(`cli:${code}`);
  if (!pending) throw new AppError("Invalid or expired code", 400);

  // PKCE Check: Hash the verifier sent by the CLI and compare to the challenge saved
  const hashedVerifier = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  if (hashedVerifier !== pending.challenge) {
    throw new AppError("PKCE verification failed: Hash mismatch", 403);
  }

  // Tokens are valid, delete the one-time code so it can't be reused
  authCache.del(`cli:${code}`);

  return {
    accessToken: pending.accessToken,
    refreshToken: pending.refreshToken,
    user: pending.user,
    expiresIn: pending.expiresIn,
  };
};

/**
 * Verifies the refresh token and generates a new access token.
 * Called by getNewAccessTokenController.
 */
export const refreshAccessToken = async (
  refreshToken: string,
): Promise<RefreshAccessTokenResult> => {
  if (!refreshToken) throw new AppError("Refresh token is required", 400);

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

    return { newAccessToken };
  } catch (error) {
    console.error("Error verifying refresh token:", error);
    throw new AppError("Invalid refresh token", 401);
  }
};
