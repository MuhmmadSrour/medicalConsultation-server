import express from "express";
import {
  getPatientChats,
  getPatientMessages,
  markMessagesAsRead,
} from "../controllers/patientController/Chat";
import {
  getDoctorsByDisease,
  getSpecializations,
  updateProfile,
} from "../controllers/patientController/Home";
import { createMulter } from "../middleware/upload";
import { validate } from "../middleware/validation";
import { getSpecialValidation } from "../validations/patient.Schema";
export const patientRoute = express.Router();
const profileUpload = createMulter({ folder: "registeration" });

patientRoute.get(
  "/getDoctorsByDisease/:patientId",
  validate(getSpecialValidation),
  getDoctorsByDisease,
);
patientRoute.get("/getSpecialization", getSpecializations);
patientRoute.get("/getChats/:patientId", getPatientChats);
patientRoute.get("/getMessages/:chatId", getPatientMessages);
patientRoute.put("/mark-read/:chatRoomId", markMessagesAsRead);
patientRoute.put(
  "/profile/update",
  profileUpload.fields([{ name: "profileImage", maxCount: 1 }]),
  updateProfile,
);
