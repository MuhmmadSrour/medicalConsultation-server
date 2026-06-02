import { Express } from "express";
import { adminRoute } from "./adminRoutes";
import { authRoute } from "./authRoutes";
import { constantRoute } from "./constantRoutes";
import { doctorRoute } from "./doctorRoutes";
import { notificationRoute } from "./notificationRoutes";
import { patientRoute } from "./patientRoutes";
export function routes(server: Express) {
  server.use("/auth", authRoute);
  server.use("/constant", constantRoute);
  server.use("/admin", adminRoute);
  server.use("/patient", patientRoute);
  server.use("/doctor", doctorRoute);
  server.use("/notifications", notificationRoute);
}
