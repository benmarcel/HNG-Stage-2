import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser"; // Needed for the Web Portal cookies
import morgan from "morgan"; // For the "Request Logging" requirement
import v1Router from "./routes/v1";
import { globalErrorHandler } from "./middleware/globalErrorHandler";
import { rateLimit } from 'express-rate-limit';
import csurf from "csurf";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100, // Limit each IP to 100 requests per window
  message: 'Too many requests from this IP, please try again after 15 minutes',
  standardHeaders: 'draft-8', // Return rate limit info in the `RateLimit` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Middleware
app.use(limiter); // Apply rate limiting middleware
app.use(
  morgan(`${process.env.NODE_ENV === "development" ? "dev" : "combined"}`),
); // Request Logging
app.use(express.json());
app.use(cookieParser()); // for Web portal with cookies
app.use(csurf({ cookie: true }));


app.use(
  cors({
    origin: "*", // Allow all origins for development; in production, specify your frontend URL
    credentials: true, // to allow cookies to be sent back and forth
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
// Middleware to send the token to the frontend
app.use((req, res, next) => {
  res.cookie('XSRF-TOKEN', req.csrfToken());
  next();
});

// Home route to verify server is running
app.get("/", (req, res) => {
  res.send("Insighta Labs+ API is live!");
});

// API Routes
app.use("/api/v1", v1Router);

// Error Handling
app.use(globalErrorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
