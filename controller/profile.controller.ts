import type { Request, Response, NextFunction } from "express";
import { supabase } from "../supabase/seed";
import { AppError } from "../middleware/AppError";
import { filterProfiles } from "../utils/profile.filter";
import { searchProfiles } from "../utils/profile.search";


export const getAllProfilesController = async (req: Request, res: Response, next: NextFunction) => {
    const query = req.query;
    try {
        if (Object.keys(query).length === 0) {
        const page = 1;
        const limit = 10;
        const offset = (page - 1) * limit;
        const { data, error, count } = await supabase
            .from("profiles")
            .select("*", { count: "exact" })
            .range(offset, offset + limit - 1); // supabase uses 0-based indexing for range
        if (error) throw new AppError("Server Failure", 500);
        if (!data) throw new AppError("Profile not found", 404);
        res.status(200).json({
            status: "success",
            page: page,
            limit: limit,
            total: count,
            data: data,
        });
        } else {
            const result = await filterProfiles(query);
            res.status(200).json(result);
    }
    } catch (error) {
        next(error);
    }
};

export const searchProfilesController = async (req: Request, res: Response, next: NextFunction) => {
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