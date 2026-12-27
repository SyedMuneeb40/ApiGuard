import express from "express";
import {
  getDashboardSummary,
  getIncident,
  getIncidents,
  updateIncident,
  deleteIncident,
} from "../controller/incidentController.js";
import authenticated from "../middleware/authentication.js";

const incidentRouter = express.Router();

incidentRouter.use(authenticated);

incidentRouter.get("/incidents", getIncidents); // tested
incidentRouter.patch("/incidents/:id", updateIncident);
incidentRouter.delete("/incidents/:id", deleteIncident);
incidentRouter.get("/incidents/:id", getIncident); // tested
incidentRouter.get("/dashboard/summary", getDashboardSummary); // tested

export default incidentRouter;
