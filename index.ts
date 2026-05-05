// server.ts
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import csurf from "csurf";
import { rateLimit } from "express-rate-limit";
import v1Router from "./routes/v1";
import { globalErrorHandler } from "./middleware/globalErrorHandler";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-XSRF-TOKEN",
    ],
  }),
);

// exempt auth routes — GitHub callback can't send CSRF tokens
const csrfProtection = csurf({
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  },
});

// Apply CSRF only to non-auth routes
app.use((req, res, next) => {
  if (req.path.startsWith("/api/v1/auth")) {
    return next(); // skip csurf for the entire auth flow
  }
  csrfProtection(req, res, next);
});

// Inject XSRF-TOKEN cookie for the frontend to read
app.use((req, res, next) => {
  if (!req.path.startsWith("/api/v1/auth")) {
    res.cookie("XSRF-TOKEN", req.csrfToken(), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
  }
  next();
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "production" ? 10 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 429, message: "Too many login attempts" },
});

// app.use("/api/v1/auth", authRateLimit);
app.use("/api/v1", v1Router);
app.use(globalErrorHandler);

app.listen(process.env.PORT || 5000, () => {
  console.log(`Server running on port ${process.env.PORT || 5000}`);
});