import { NextFunction, Request, Response } from "express";
import { Schema } from "joi";

export function validate(schema: Schema): any {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false, // include all errors
    });

    if (error) {
      // 2. عدل الرسالة لتكون أكثر وضوحاً
      const errorMessages = error.details.map((detail) => {
        return `${detail.path.join(".")}: ${detail.message}`;
      });

      return res.status(422).json({
        status: "error",
        message: "Validation failed",
        errors: errorMessages,
      });
    }

    // 3. خزّن القيم المحولة
    console.log("✅ [VALIDATE] نجح - القيم بعد التحقق:", value);
    req.body = value;
    return next();
  };
}
