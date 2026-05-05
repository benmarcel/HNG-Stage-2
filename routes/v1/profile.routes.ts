import {
  getAllProfilesController,
  searchProfilesController,
  profileFilterCsv,
  exportSearchProfilesCsv,
  uploadCSV,
} from "../../controller/profile.controller";
import express from "express";
import isAuthenticated from "../../middleware/isAuthenticated";
import isAuthorized from "../../middleware/isAuthorized";

const profileRouter = express.Router();

profileRouter.get("/", isAuthenticated, getAllProfilesController);
profileRouter.get("/search", isAuthenticated, searchProfilesController);
profileRouter.get("/export", isAuthenticated, profileFilterCsv);
profileRouter.get("/search/export", isAuthenticated, exportSearchProfilesCsv);
profileRouter.post(
  "/upload",
  isAuthenticated,
  isAuthorized("admin"),
  uploadCSV,
);

export default profileRouter;
