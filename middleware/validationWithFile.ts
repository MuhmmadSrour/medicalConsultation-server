import { NextFunction, Request, Response } from "express";
import { Schema } from "joi";
import { handleStatus } from "../Utils/utils";

export function validationWithFile(schema: Schema): any {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      const errorMessages = error.details.map((detail) => {
        return `${detail.path.join(".")}: ${detail.message}`;
      });

      return res.status(422).json({
        status: "error",
        message: "Validation failed",
        errors: errorMessages,
      });
    }
    if (req.body.type == "DOCTOR") {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      if (!files.documentImage || files.documentImage.length === 0) {
        return handleStatus({
          res,
          status: 422,
          message: "documentImage is required",
        });
      }
      if (!files.certificateImages || files.certificateImages.length === 0) {
        return handleStatus({
          res,
          status: 422,
          message: "certificateImages is required",
        });
      }
      if (files.certificateImages && files.certificateImages.length > 5) {
        return handleStatus({
          res,
          status: 422,
          message: "No more than 5 certificates are allowed. ",
        });
      }
    }
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    if (files?.profileImage && files.profileImage.length > 1) {
      return res.status(422).json({
        status: "error",
        message: "Only one personal photo is allowed.",
      });
    }
    return next();
  };
}
