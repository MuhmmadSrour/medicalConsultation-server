import Joi from "joi";

export const updateuserValidation = Joi.object({
  userId: Joi.string().required(),
  state: Joi.boolean().optional(),
  type: Joi.valid("PATIENT", "DOCTOR").required(),
  emailVerified: Joi.boolean().optional(),
  verificationStatus: Joi.when("type", {
    is: "DOCTOR",
    then: Joi.valid("PENDING", "VERIFIED", "REJECTED").required(),
    otherwise: Joi.forbidden(),
  }),
  rejectionReason: Joi.when("verificationStatus", {
    is: "REJECTED",
    then: Joi.string().min(5).max(500).required(),
    otherwise: Joi.forbidden(),
  }),
});
export type updateUserType = {
  userId: string;
  type: "PATIENT" | "DOCTOR";
  state?: boolean;
  verificationStatus?: "PENDING" | "VERIFIED" | "REJECTED";
  rejectionReason?: string;
  emailVerified?: boolean;
};
export type updateProfileAdminType = {
  type: "ADMIN" | "PATIENT" | "DOCTOR";
  userId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  oldPassword?: string;
  newPassword?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
};
export type requsetStausType = {
  id: string;
  status: "VERIFIED" | "REJECTED";
  rejectionReason?: string;
};
export type constantType = {
  constantType: "specialization" | "disease";
  page: string;
  limit: string;
};
export type updateConstantType = {
  key: "Specialization" | "disease";
  value: string;
  id: string;
};
export type createConstantType = {
  key: "Specialization" | "disease";
  value: string;
};
