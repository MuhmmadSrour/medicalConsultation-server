import express from "express";
import { Home } from "../controllers/adminController/Home";
import { updateProfile } from "../controllers/adminController/Profile";
import { createMulter } from "../middleware/upload";
import { validate } from "../middleware/validation";
import { updateuserValidation } from "../validations/admin.Schema";
import {
  createConstant,
  deleteConstant,
  deleteUser,
  getAllConstants,
  getVerificationRequests,
  requestStaus,
  updateConstant,
  updateUser,
  userManagement,
} from "./../controllers/adminController/Management";

export const adminRoute = express.Router();
const profileUpload = createMulter({ folder: "registeration" });
adminRoute.get("/dashboard", Home);
adminRoute.get("/userManagement", userManagement);
adminRoute.delete("/userManagement/delete/:userId", deleteUser);
adminRoute.put(
  "/userManagement/update",
  validate(updateuserValidation),
  updateUser,
);
adminRoute.get("/userManagement/verificationRequests", getVerificationRequests);
adminRoute.put("/userManagement/requestStatus", requestStaus);
adminRoute.post("/userManagement/constant/create", createConstant);
adminRoute.get("/userManagement/constant", getAllConstants);
adminRoute.put("/userManagement/constant/update", updateConstant);
adminRoute.delete("/userManagement/constant/delete", deleteConstant);
adminRoute.put(
  "/profile/update",
  profileUpload.fields([{ name: "profileImage", maxCount: 1 }]),
  updateProfile,
);
