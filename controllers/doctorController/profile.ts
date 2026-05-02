import bcrypt from "bcrypt";
import { Request, Response } from "express";
import { prisma } from "../../Utils/prisma";
import { getAssetsUrl, handleError, handleStatus } from "../../Utils/utils";
import { updateDoctorProfileType } from "../../validations/doctor.Schema";

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const {
      firstName,
      lastName,
      oldPassword,
      newPassword,
      dateOfBirth,
      phoneNumber,
      userId,
      specialization,
      yearsOfExperience,
      bio,
      type,
    } = req.body as updateDoctorProfileType;
    console.log(req.body);

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    const updateData: any = {};
    const doctorInfoUpdate: any = {};
    const doctor = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        type: true,
        firstName: true,
        lastName: true,
        email: true,
        password: true,
        gender: true,
        phoneNumber: true,
        profileImage: true,
        dateOfBirth: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        doctorInfo: {
          select: {
            id: true,
            specialization: true,
            yearsOfExperience: true,
            bio: true,
            createdAt: true,
            updatedAt: true,
            verification: {
              select: {
                id: true,
                certificateImages: true,
                createdAt: true,
                updatedAt: true,
                status: true,
                rejectionReason: true,
                identityDocument: {
                  select: {
                    id: true,
                    documentType: true,
                    documentImage: true,
                    documentNumber: true,
                    createdAt: true,
                    updatedAt: true,
                  },
                },
              },
            },
          },
        },
        notifications: true,
      },
    });

    if (!doctor) {
      return handleStatus({ res, status: 400, message: "doctor not found" });
    }
    if (files.certificateImages) {
      const certificateImagesUrls: string[] = [];

      for (let i = 0; i < files.certificateImages.length; i++) {
        const certificateFiles = files.certificateImages[i];
        const certificateImageUrl = `${getAssetsUrl()}/images/registeration/${certificateFiles.filename}`;
        certificateImagesUrls.push(certificateImageUrl);
      }

      // الحصول على الشهادات الحالية
      const currentCertificates =
        doctor.doctorInfo?.verification?.certificateImages || [];
      const allCertificates = [
        ...currentCertificates,
        ...certificateImagesUrls,
      ];
      const updateCertificate = await prisma.doctorVerification.update({
        where: { id: doctor.doctorInfo?.verification?.id },
        data: { certificateImages: allCertificates },
      });
    }

    // 4. ✅ تحديث حقول doctorInfo (bio, specialization, yearsOfExperience)
    if (bio !== undefined) {
      doctorInfoUpdate.bio = bio;
    }
    if (specialization !== undefined) {
      doctorInfoUpdate.specialization = specialization;
    }
    if (yearsOfExperience !== undefined) {
      doctorInfoUpdate.yearsOfExperience = yearsOfExperience;
    }
    if (Object.keys(doctorInfoUpdate).length > 0) {
      const updateDoctor = await prisma.doctorInfo.update({
        where: { id: doctor.doctorInfo?.id },
        data: doctorInfoUpdate,
      });
    }
    if (files?.profileImage?.[0]) {
      updateData.profileImage = `${getAssetsUrl()}/images/registeration/${files.profileImage?.[0].filename}`;
    }
    if (req.body.firstName !== undefined) {
      updateData.firstName = firstName;
    }
    if (req.body.lastName !== undefined) {
      updateData.lastName = lastName;
    }
    if (req.body.phoneNumber !== undefined) {
      updateData.phoneNumber = phoneNumber;
    }
    if (req.body.dateOfBirth !== undefined && dateOfBirth) {
      const parsedDate = new Date(dateOfBirth);
      if (!isNaN(parsedDate.getTime())) {
        updateData.dateOfBirth = parsedDate;
      }
    }
    if (oldPassword && !newPassword) {
      return handleStatus({
        res,
        status: 400,
        message: "New password required",
      });
    }
    if (
      req.body.oldPassword !== undefined &&
      req.body.newPassword !== undefined
    ) {
      if (oldPassword && newPassword) {
        if (oldPassword === newPassword) {
          return handleStatus({
            res,
            status: 400,
            message: "New password must be different from old password",
          });
        }

        const isPasswordValid = await bcrypt.compare(
          oldPassword!,
          doctor.password,
        );
        if (!isPasswordValid) {
          return handleStatus({
            res,
            status: 400,
            message: "Old password is incorrect",
          });
        }
        const saltRounds = 10; // عدد مرات التشفير (كلما زاد الرقم كلما كان أقوى)
        const hashedNewPassword = await bcrypt.hash(newPassword!, saltRounds);
        updateData.password = hashedNewPassword;
      }
    }

    const updateDoctorInfo = await prisma.user.update({
      where: { id: userId, type },
      data: updateData,
      select: {
        id: true,
        type: true,
        firstName: true,
        lastName: true,
        email: true,
        password: true,
        gender: true,
        phoneNumber: true,
        profileImage: true,
        dateOfBirth: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        doctorInfo: {
          select: {
            id: true,
            specialization: true,
            bio: true,
            yearsOfExperience: true,
            createdAt: true,
            updatedAt: true,
            verification: {
              select: {
                id: true,
                certificateImages: true,
                createdAt: true,
                updatedAt: true,
                status: true,
                rejectionReason: true,
                identityDocument: {
                  select: {
                    id: true,
                    documentType: true,
                    documentImage: true,
                    documentNumber: true,
                    createdAt: true,
                    updatedAt: true,
                  },
                },
              },
            },
          },
        },
        notifications: true,
      },
    });

    return handleStatus({
      res,
      status: 200,
      data: updateDoctorInfo,
      message: "User updated successfully",
    });
  } catch (err) {
    handleError({ res, err });
  }
};
