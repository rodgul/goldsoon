import { Router, type IRouter } from "express";
import { requireRole, requireApproved, requireAuth } from "../middlewares/auth";
import healthRouter from "./health";
import adminAccountsRouter from "./adminAccounts";
import doctorRegisterRouter from "./doctorRegister";
import doctorRouter from "./doctor";
import patientRegisterRouter from "./patientRegister";
import patientRouter from "./patient";
import dashboardRouter from "./dashboard";
import departmentsRouter from "./departments";
import vendorsRouter from "./vendors";
import employeesRouter from "./employees";
import patientsRouter from "./patients";
import vitalsRouter from "./vitals";
import medicinesRouter from "./medicines";
import prescriptionsRouter from "./prescriptions";
import labReportsRouter from "./labReports";
import surgeriesRouter from "./surgeries";
import inventoryRouter from "./inventory";
import assetsRouter from "./assets";
import accountingRouter from "./accounting";
import payrollRouter from "./payroll";
import notificationsRouter from "./notifications";
import settingsRouter from "./settings";
import reportsRouter from "./reports";
import eventsRouter from "./events";

const router: IRouter = Router();

// Public — no auth required.
router.use(healthRouter);

// Doctor registration + profile check: just need a valid Clerk session.
// POST /doctor/register — create employees row + set role=doctor
// GET  /doctor/me      — fetch own approval status (no requireApproved)
router.use(requireAuth, doctorRegisterRouter);

// Doctor portal: all /doctor/* data routes require role=doctor + approved.
router.use("/doctor", requireRole("doctor"), requireApproved, doctorRouter);

// Patient registration + profile check: just need a valid Clerk session.
// POST /patient/register — create patients row + set role=patient
// GET  /patient/me      — fetch own patient record
router.use(requireAuth, patientRegisterRouter);

// Patient portal: all /patient/* data routes require role=patient.
router.use("/patient", requireRole("patient"), patientRouter);

// SSE events — accessible to both doctors and patients (auth checked inside each handler).
router.use(requireAuth, eventsRouter);

// Admin-only: everything else in this app.
router.use(requireRole("admin"));

router.use(adminAccountsRouter);
router.use(dashboardRouter);
router.use(departmentsRouter);
router.use(vendorsRouter);
router.use(employeesRouter);
router.use(patientsRouter);
router.use(vitalsRouter);
router.use(medicinesRouter);
router.use(prescriptionsRouter);
router.use(labReportsRouter);
router.use(surgeriesRouter);
router.use(inventoryRouter);
router.use(assetsRouter);
router.use(accountingRouter);
router.use(payrollRouter);
router.use(notificationsRouter);
router.use(settingsRouter);
router.use(reportsRouter);

export default router;
