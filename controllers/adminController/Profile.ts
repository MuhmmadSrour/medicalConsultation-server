import bcrypt from "bcrypt";
import { Request, Response } from "express";
import { prisma } from "../../Utils/prisma";
import { getAssetsUrl, handleError, handleStatus } from "../../Utils/utils";
import { updateProfileAdminType } from "../../validations/admin.Schema";

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const {
      firstName,
      lastName,
      email,
      oldPassword,
      newPassword,
      dateOfBirth,
      phoneNumber,
      userId,
      type,
    } = req.body as updateProfileAdminType;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const updateData: any = {};
    if (files?.profileImage?.[0]) {
      updateData.profileImage = `${getAssetsUrl()}/images/registeration/${files.profileImage?.[0].filename}`;
    }
    const admin = await prisma.user.findUnique({
      where: { id: userId, type },
    });
    if (!admin) {
      return handleStatus({ res, status: 400, message: "admin not found" });
    }
    if (req.body.firstName !== undefined) {
      updateData.firstName = firstName;
    }

    if (req.body.lastName !== undefined) {
      updateData.lastName = lastName;
    }

    if (req.body.email !== undefined) {
      updateData.email = email;
    }

    if (req.body.phoneNumber !== undefined) {
      updateData.phoneNumber = phoneNumber;
    }

    // التاريخ - تأكد من صحته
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
          admin.password,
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
    console.log("updateData", Object.keys(updateData));

    // تحقق إذا في بيانات للتحديث
    if (Object.keys(updateData).length === 0) {
      return handleStatus({
        res,
        status: 400,
        message: "No data to update",
      });
    }
    const updateAdminInfo = await prisma.user.update({
      where: { id: userId, type: "ADMIN" },
      data: updateData,
      select: {
        id: true,
        type: true,
        firstName: true,
        lastName: true,
        email: true,
        gender: true,
        phoneNumber: true,
        profileImage: true,
        dateOfBirth: true,
        emailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return handleStatus({
      res,
      status: 200,
      data: updateAdminInfo,
      message: "User updated successfully",
    });
  } catch (err) {
    handleError({ err, res });
  }
};
