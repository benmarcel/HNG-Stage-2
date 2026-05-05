import type { Request, Response, NextFunction } from "express";
import { COOKIE_DEFAULTS } from "../utils/cookies";
import * as AuthService from "../services/auth.service";
import { AppError } from "../middleware/AppError";
import jwt from "jsonwebtoken";

export const startGithubAuth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { source, challenge, redirect_to } = req.query as Record<string, string>;
  if (!source || (source === "cli" && !challenge)) {
    return next(new AppError("Missing required query parameters", 400));
  }
  const { githubUrl } = AuthService.createGithubAuthUrl(source, challenge, redirect_to);
  res.clearCookie("auth_metadata");
  res.redirect(githubUrl);
  } catch (error) {
    next(error);
  }
};

export const githubAuthController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, state } = req.query as Record<string, string>;
    if (!code || !state) {
      return next(new AppError("Missing required query parameters", 400));
    }
    const result = await AuthService.handleGithubCallback(code, state);

    if (result.source === "cli") {
      const target = result.redirect_to || "http://localhost:4500/callback";
      return res.redirect(`${target}?code=${result.oneTimeCode}&state=${state}`);
    }

    res.cookie("jwt", result.accessToken, { ...COOKIE_DEFAULTS, maxAge: 15 * 60 * 1000 });
    res.cookie("refresh_token", result.refreshToken, { ...COOKIE_DEFAULTS, maxAge: 7 * 24 * 60 * 60 * 1000 });
    return res.redirect(`${process.env.FRONTEND_URL}/dashboard`);
  } catch (error) {
    next(error);
  }
};

export const cliTokenExchange = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, codeVerifier } = req.body;
    const result = await AuthService.exchangeCliToken(code, codeVerifier);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getNewAccessTokenController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const refreshToken = req.cookies.refresh_token || req.body.refreshToken;
    const { newAccessToken } = await AuthService.refreshAccessToken(refreshToken);
    res.cookie("jwt", newAccessToken, { ...COOKIE_DEFAULTS, maxAge: 15 * 60 * 1000 });
    res.status(200).json({ status: "success", accessToken: newAccessToken, expiresIn: 900 });
  } catch (error) {
    next(error);
  }
};



export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies?.jwt;
    if (!token) return res.status(401).json({ message: "Not authenticated" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
      username: string;
      role: string;
    };

    // No DB call needed — JWT already has the data
    res.status(200).json({
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    });
  } catch {
    res.status(401).json({ message: "Session expired" });
  }
};

export const logout = (req: Request, res: Response) => {
  res.clearCookie("jwt");
  res.clearCookie("refresh_token");
  res
    .status(200)
    .json({ status: "success", message: "Logged out successfully" });
};
