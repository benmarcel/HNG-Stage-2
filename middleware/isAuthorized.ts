import type { Response, NextFunction } from "express";
import { AppError } from "./AppError";
import type { AuthenticatedRequest } from "./isAuthenticated";
const isAuthorized = (...requiredRoles: string[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        const user = req.user;
        if (!user || !requiredRoles.includes(user.role)) {
            return next(new AppError("Forbidden: You do not have permission to access this resource", 403));
        }
        next();
    };
};

export default isAuthorized;
