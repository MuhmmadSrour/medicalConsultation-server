export type updateDoctorProfileType = {
  type?: "ADMIN" | "PATIENT" | "DOCTOR";
  userId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  bio?: string;
  oldPassword?: string;
  newPassword?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  profileImage?: File;
  specialization?: string;
  yearsOfExperience?: number;
  certificateImages?: File[];
};
