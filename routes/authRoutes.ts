import express from "express";
import {
  loginUser,
  newUser,
  resendCode,
  verifyEmail,
} from "../controllers/authController";
import { createMulter } from "../middleware/upload";
import { validate } from "../middleware/validation";
import { validationWithFile } from "../middleware/validationWithFile";
import {
  loginValidation,
  registerValidation,
  resendCodeValidation,
  verifyEmailValidation,
} from "../validations/auth.Schema";
export const authRoute = express.Router();

const profileUpload = createMulter({ folder: "registeration" });

authRoute.post(
  "/register",
  profileUpload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "certificateImages", maxCount: 5 },
    { name: "documentImage", maxCount: 1 },
  ]),

  validationWithFile(registerValidation),

  newUser,
);
authRoute.post("/login", validate(loginValidation), loginUser);
authRoute.post("/verifyEmail", validate(verifyEmailValidation), verifyEmail);
authRoute.post(
  "/resend-verification",
  validate(resendCodeValidation),
  resendCode,
);
