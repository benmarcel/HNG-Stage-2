import type { Request, Response, NextFunction } from "express";
import { AppError } from "../middleware/AppError";
import { filterProfiles } from "../utils/profile.filter";
import { searchProfiles } from "../utils/profile.search";
import { exportProfileFilterCsv } from "../utils/profile.exportcsv";

export const getAllProfilesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const query = req.query;

  try {
    // filterProfiles utility function handles all input validation and sanitization, so we can directly pass the query object to it. This design choice centralizes the logic for processing query parameters, making the controller cleaner and more focused on handling HTTP requests and responses. By delegating the responsibility of input validation and sanitization to the utility function, we ensure that all profile filtering logic is encapsulated in one place, which enhances maintainability and reduces the risk of security vulnerabilities.
    const result = await filterProfiles(query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const searchProfilesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const query = req.query.q as string;
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  try {
    if (!query) throw new AppError("Missing or empty parameter", 400);
    const result = await searchProfiles(query, page, limit);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const profileFilterCsv = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const query = req.query;
  try {
    const result = await filterProfiles(query);
    const csv = await exportProfileFilterCsv(result.data);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=insighta_profiles.csv",
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};

export const exportSearchProfilesCsv = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const query = req.query.q as string;
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  try {
    if (!query) throw new AppError("Missing or empty parameter", 400);
    const result = await searchProfiles(query, page, limit);
    const csv = await exportProfileFilterCsv(result.data);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=insighta_profiles_search.csv",
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};
