import { config } from "dotenv";
import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { handleStatus } from "../Utils/utils";
config();
const verifyJwt = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader?.split(" ")[1];
  if (!token) {
    handleStatus({ res, status: 401, message: "Unauthorized" });
    return;
  }
  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!, (err, decoded) => {
    if (err) {
      handleStatus({ res, status: 403, message: "forbidden" });
    }
    const payload = decoded as {
      id: string;
      email: string;
      type: "ADMIN" | "PATIENT" | "DOCTOR";
    };
    req.user = {
      id: payload.id,
      email: payload.email,
      type: payload.type,
    };
    next();
  });
};
export default verifyJwt;
