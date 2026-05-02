import { Request, Response } from "express";
import { prisma } from "../Utils/prisma";
import { handleError, handleStatus } from "../Utils/utils";

export const getAllConstantsForRegistration = async (
  req: Request,
  res: Response
) => {
  try {
    const specializations = await prisma.constant.findMany({
      where: { key: "specialization" },
      select: { value: true },
      orderBy: { value: "asc" },
    });

    const diseases = await prisma.constant.findMany({
      where: { key: "disease" },
      select: { value: true },
      orderBy: { value: "asc" },
    });
    const responseData = {
      specializations: specializations.map((spec) => spec.value),
      diseases: diseases.map((disease) => disease.value),
    };
    return handleStatus({
      res,
      data: responseData,
      message: "sucess",
      status: 200,
    });
  } catch (err) {
    handleError({ err, res });
  }
};
