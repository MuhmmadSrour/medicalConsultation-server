import { NextFunction, Request, Response } from "express";
import { prisma } from "../Utils/prisma";

export const reqPrisma = ({
  req,
  res,
  next,
}: {
  req: Request;
  res: Response;
  next: NextFunction;
}) => {
  req.prisma = prisma;
  next();
};
