import type { Request, Response, NextFunction } from "express";
import { AppError } from "../middleware/AppError";
import { filterProfiles } from "../services/profileFilter.service";
import { searchProfiles } from "../services/profileSearch.service";
import { toCsv } from "../utils/toCsv";
import multer from "multer";
import { ingestCSV } from "../services/ingestion.service";
import type { ProfileData } from "../utils/toCsv";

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
    const result = (await filterProfiles(query)) as {
      status: string;
      metaData: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
      data: ProfileData[];
    };
    const csv = await toCsv(result.data);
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
    const result = (await searchProfiles(query, page, limit)) as {
      status: string;
      metaData: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
      data: ProfileData[];
    };
    //
    const csv = await toCsv(result.data);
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

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "text/csv" || file.originalname.endsWith(".csv")) {
      cb(null, true);
    } else {
      cb(new AppError("Only CSV files are allowed", 400) as any, false);
    }
  },
});

export const uploadCSV = [
  // Multer middleware must come first
  upload.single("file"), 
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return next(new AppError("Please upload a CSV file", 400));
      }

      // Pass the buffer to the ingestion service
      const summary = await ingestCSV(req.file.buffer);

      res.status(200).json({
        status: "success",
        message: "File processed successfully",
        summary, // This contains the total_rows, inserted, skipped, etc.
      });
    } catch (error) {
      console.error("Error processing CSV upload:", error);
      next(error);
    }
  },
];
