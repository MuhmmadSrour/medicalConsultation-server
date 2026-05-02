import express from "express";
import { getAllConstantsForRegistration } from "../controllers/constantContoller";
export const constantRoute = express.Router();
constantRoute.get("", getAllConstantsForRegistration);
