import Joi from "joi";

export const registerValidation = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  phoneNumber: Joi.string().required(),
  type: Joi.valid("ADMIN", "PATIENT", "DOCTOR").required(),
  gender: Joi.valid("male", "female").required(),
  dateOfBirth: Joi.date().required(),
  isActive: Joi.boolean().optional(),
  profileImage: Joi.string().optional(),
  specialization: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.string().required(),
    otherwise: Joi.forbidden(),
  }),
  consultationFee: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.string().optional(),
    otherwise: Joi.forbidden(),
  }),
  yearsOfExperience: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.string().required(),
    otherwise: Joi.forbidden(),
  }),
  bio: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.string().optional(),
    otherwise: Joi.forbidden(),
  }),
  status: Joi.valid("PENDING", "VERIFIED", "REJECTED").optional(),
  certificateImages: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.array().items(Joi.string()).optional(),
    otherwise: Joi.forbidden(),
  }),
  documentType: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.string().valid("passport", "national_id").required(),
    otherwise: Joi.forbidden(),
  }),
  documentImage: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.string().optional(),
    otherwise: Joi.forbidden,
  }),
  documentNumber: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.string().required(),
    otherwise: Joi.forbidden,
  }),
  diseases: Joi.when("type", {
    is: "PATIENT",
    then: Joi.array().items(Joi.string()).required(),
    otherwise: Joi.forbidden,
  }),
  bloodType: Joi.when("type", {
    is: "PATIENT",
    then: Joi.valid(
      "A_POSITIVE",
      "A_NEGATIVE",
      "B_POSITIVE",
      "B_NEGATIVE",
      "AB_POSITIVE",
      "AB_NEGATIVE",
      "O_POSITIVE",
      "O_NEGATIVE",
    ).required(),
    otherwise: Joi.forbidden(),
  }),
  rejectionReason: Joi.string().optional(),
});
export const loginValidation = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});
export const verifyEmailValidation = Joi.object({
  userId: Joi.string().required(),
  code: Joi.string()
    .required()
    .length(6)
    .pattern(/^[0-9]+$/),
});
export const resendCodeValidation = Joi.object({
  userId: Joi.string().required(),
});
export type RegisterDto = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber: string;
  type: "ADMIN" | "PATIENT" | "DOCTOR";
  gender: "male" | "female";
  dateOfBirth: Date;
  isActive?: boolean;
  //if type = DOCTOR
  specialization?: string;
  consultationFee?: string;
  yearsOfExperience?: string;
  bio?: string;
  status?: "PENDING" | "VERIFIED" | "REJECTED";
  documentType?: "passport" | "national_id";
  documentNumber?: string;
  rejectionReason?: string;
  //if type = patient
  bloodType?: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  diseases?: string[];
};
export type loginDto = {
  email: string;
  password: string;
};
export type verifyEmailType = {
  userId: string;
  code: string;
};
