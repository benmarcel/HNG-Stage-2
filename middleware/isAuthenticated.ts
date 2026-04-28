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

  // Check for token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies && req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  } else {
    return next(new AppError("Unauthorized: No token provided", 401));
  }

  if (!token) {
    return next(new AppError("Unauthorized: No token provided", 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    // add the decoded user info to the request object so that it can be accessed in the next middleware or route handler
    req.user = decoded as {
      id: string;
      username: string;
      email: string;
      role: string;
    };
    next();
  } catch (error: any) {
    console.error("Error verifying token:", error);
    if (error.name === "TokenExpiredError") {
      return next(
        new AppError("Token expired. Please refresh your session.", 401),
      );
    }
    if (error.name === "JsonWebTokenError") {
      return next(new AppError("Invalid token. Please login again.", 401));
    }
    next(error);
  }
};

export default isAuthenticated;
