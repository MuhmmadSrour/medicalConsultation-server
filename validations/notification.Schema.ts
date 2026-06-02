import Joi from "joi";

export const registerTokenValidation = Joi.object({
  userId: Joi.string().required(),
  token: Joi.string().required(),
  deviceType: Joi.valid("WEB", "IOS", "ANDROID").required(),
});
