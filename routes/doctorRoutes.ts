import express from "express";
import {
  getDoctorChats,
  getDoctorMessages,
  markMessagesAsRead,
} from "../controllers/doctorController/Chat";
import { updateProfile } from "../controllers/doctorController/profile";
import { createMulter } from "../middleware/upload";
export const doctorRoute = express.Router();
const profileUpload = createMulter({ folder: "registeration" });

doctorRoute.get("/getChats/:doctorId", getDoctorChats);
doctorRoute.get("/getMessages/:chatId", getDoctorMessages);
doctorRoute.put("/mark-read/:chatRoomId", markMessagesAsRead);
doctorRoute.put(
  "/profile/update",
  profileUpload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "certificateImages", maxCount: 5 },
  ]),
  updateProfile,
);
