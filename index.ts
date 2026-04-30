import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import csurf from "csurf";
import { rateLimit } from 'express-rate-limit';
import v1Router from "./routes/v1";
import { globalErrorHandler } from "./middleware/globalErrorHandler";

const app = express();

// 1. FIXED: Strict Rate Limiting (Requirement: 429 after 10 requests)
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 10, 
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 429, message: "Too many login attempts" },
});

app.use(express.json());
app.use(cookieParser());

// 2. FIXED: Secure CSRF Cookie (Requirement: HttpOnly flag)
app.use(csurf({ 
  cookie: {
    httpOnly: true, // Thanos requirement
    secure: process.env.NODE_ENV === "production",
    sameSite: 'lax'
  } 
}));

app.use(cors({
  origin: "*", // Adjust as needed for production
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization", "X-XSRF-TOKEN"],
}));

// 3. FIXED: Token Injection
app.use((req, res, next) => {
  res.cookie('XSRF-TOKEN', req.csrfToken(), {
    httpOnly: false, // Frontend must read this to send it back in headers
    secure: process.env.NODE_ENV === "production",
    sameSite: 'lax'
  });
  next();
});

app.use("/api/v1/auth/github", authRateLimit);
app.use("/api/v1", v1Router);
app.use(globalErrorHandler);

app.listen(process.env.PORT || 3000);