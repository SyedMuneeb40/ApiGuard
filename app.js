import express from "express";
import expressSession from "express-session";
import cors from "cors";
import helmet from "helmet";
import mongooseStore from "connect-mongo";
import globalErrorHandler from "./server/middleware/globalErrorHanlder.js";
import authRouter from "./server/routes/authRoute.js";
import projectRouter from "./server/routes/projectRoute.js";
import monitorRouter from "./server/routes/monitorRoute.js";
import documentRouter from "./server/routes/documentRoute.js";
import incidentRouter from "./server/routes/incidentRoute.js";
import { apiRateLimiter } from "./server/middleware/rateLimiters.js";

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(helmet());

app.get("/api/health", (req, res) => {
  res.send(
    "Welcome to the API Guard server! status: 200 - health check passed",
  );
});

app.use("/api", apiRateLimiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

app.use("/api/auth", authRouter); // Use the authRouter for authentication routes
app.use("/api/projects", projectRouter); // Use the projectRouter for project routes
app.use("/api", monitorRouter); // Use the monitorRouter for monitor routes
app.use("/api/documents", documentRouter);
app.use("/api", incidentRouter);

app.use(globalErrorHandler);

export default app;
