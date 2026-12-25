import express from "express";
import {
  getDashboardSummary,
  getIncident,
  getIncidents,
} from "../controller/incidentController.js";
import authenticated from "../middleware/authentication.js";

const incidentRouter = express.Router();

incidentRouter.use(authenticated);

incidentRouter.get("/incidents", getIncidents); // tested
incidentRouter.get("/incidents/:id", getIncident); // tested
incidentRouter.get("/dashboard/summary", getDashboardSummary); // tested

export default incidentRouter;
