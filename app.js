import express from "express";
import expressSession from "express-session";
import cors from "cors";
import helmet from "helmet";
import mongooseStore from "connect-mongo";
import { dbConnect } from "../ApiGuard/server/config/dbConfig.js";
import globalErrorHandler from "../ApiGuard/server/middleware/globalErrorHanlder.js";
import authRouter from "../ApiGuard/server/routes/authRoute.js";
import projectRouter from "../ApiGuard/server/routes/projectRoute.js";
import monitorRouter from "../ApiGuard/server/routes/monitorRoute.js";
import documentRouter from "../ApiGuard/server/routes/documentRoute.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(helmet());

dbConnect(); // Connect to the database

app.use(
  expressSession({
    name: "sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: mongooseStore.create({
      mongoUrl: process.env.MONGOURI,
      collectionName: "sessions",
    }),
    cookie: {
      maxAge: 5 * 60 * 60 * 1000, // 5 hours in milliseconds
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      path: "/",
    },
  }),
);

app.get("/api/health", (req, res) => {
  res.send(
    "Welcome to the API Guard server! status: 200 - health check passed",
  );
});

app.use("/api/auth", authRouter); // Use the authRouter for authentication routes
app.use("/api/projects", projectRouter); // Use the projectRouter for project routes
app.use("/api", monitorRouter); // Use the monitorRouter for monitor routes
app.use("/api/documents", documentRouter); // Use the documentRouter for document routeso;

app.use(globalErrorHandler); // Global error handler middleware and place it before the All routes to catch errors from all routes

export default app;
