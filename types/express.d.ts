import { Request } from "express";
import { PrismaClient } from "../generated/prisma/client";
export interface AuthenticatedRequest extends Request {
  user?: any;
}

declare global {
  namespace Express {
    interface Request {
      prisma: PrismaClient;
      user?: {
        id: string;
        email: string;
        type: "ADMIN" | "PATIENT" | "DOCTOR";
      }; // Matches your JWT payload
    }
  }
}
