import { Router } from "express";
import authRoutes from "./auth.routes";
import profileRoutes from "./profile.routes";

const v1Router = Router();

v1Router.use("/auth", authRoutes);
v1Router.use("/profiles", profileRoutes);

export default v1Router;