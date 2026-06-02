import express from "express";
import {
  deleteToken,
  getUserTokens,
  registerToken,
} from "../controllers/notificationController";
import { validate } from "../middleware/validation";
import { registerTokenValidation } from "../validations/notification.Schema";
export const notificationRoute = express.Router();
notificationRoute.post(
  "/register",
  validate(registerTokenValidation),
  registerToken,
);
notificationRoute.get("/Tokens/:userId", getUserTokens);
notificationRoute.delete("/Tokens/:token", deleteToken);
