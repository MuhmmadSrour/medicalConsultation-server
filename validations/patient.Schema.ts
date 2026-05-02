import Joi from "joi";

export const getSpecialValidation = Joi.object({
  id: Joi.string().hex().length(24).required(),
});
export type getSpecializationType = {
  page: string;
  limit: string;
  specialization?: string;
  search?: string;
};
export type updateProfilePatientType = {
  type: "ADMIN" | "PATIENT" | "DOCTOR";
  userId: string;
  firstName?: string;
  lastName?: string;
  oldPassword?: string;
  newPassword?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  diseases?: string[];
};
