import type { Request, Response, NextFunction } from "express";
import { AppError } from "./AppError";

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = err.message ? err.message : "Internal server error !";

  // log error on console for development purpose

  console.error(`[ERROR]: ${message}`, err.cause, err.stack, err.message);

  //  Return error message and statuscode to client

  res.status(statusCode).json({
    status: "error",
    message,
  });
};