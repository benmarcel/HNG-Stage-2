import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { AppError } from "./AppError";

export type AuthenticatedRequest = Request & {
  user?: { id: string; username: string; email: string; role: string };
};

const isAuthenticated = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  let token: string | undefined;

  // 1. Check Authorization Header (Primary for CLI)
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } 
  // 2. FIXED: Match the cookie name used in your controller ("jwt")
  else if (req.cookies && req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  // 3. Ensure we return a 401 if no token is found to satisfy Thanos "api_protection"
  if (!token) {
    return next(new AppError("Unauthorized: No access token provided", 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    
    req.user = decoded as {
      id: string;
      username: string;
      email: string;
      role: string;
    };
    
    next();
  } catch (error: any) {
    // 4. CRITICAL: Always return 401/403 for Auth errors to trigger the frontend interceptor
    if (error.name === "TokenExpiredError") {
      return next(new AppError("Token expired", 401));
    }
    
    return next(new AppError("Invalid token", 401));
  }
};

export default isAuthenticated;