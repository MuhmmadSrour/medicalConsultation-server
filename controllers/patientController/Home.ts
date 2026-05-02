import bcrypt from "bcrypt";
import { Request, Response } from "express";
import { prisma } from "../../Utils/prisma";
import { getAssetsUrl, handleError, handleStatus } from "../../Utils/utils";
import {
  getSpecializationType,
  updateProfilePatientType,
} from "../../validations/patient.Schema";

export const getDoctorsByDisease = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    const { page, limit, specialization, search } =
      req.query as getSpecializationType;

    const patient = await prisma.user.findUnique({
      where: { id: patientId },
      include: {
        patientInfo: {
          include: { patientDiseases: { include: { diseases: true } } },
        },
      },
    });
    if (!patient) {
      return handleStatus({ res, status: 404, message: "Patient not found" });
    }
    let whereCondition: any = {
      type: "DOCTOR",
      isActive: true,
    };
    if (search && search.trim()) {
      whereCondition.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
      ];
    }
    if (specialization && specialization !== "All") {
      whereCondition.doctorInfo = {
        specialization: specialization as string,
      };
    } else {
      const patientDiseases =
        patient.patientInfo?.patientDiseases.map((pd) => pd.diseases.value) ||
        [];

      if (patientDiseases.length === 0) {
        return handleStatus({
          res,
          status: 200,
          data: [],
          message: "No diseases found for this patient",
        });
      }

      const getSpecial = await prisma.specializationDiseaseMap.findMany({
        where: { diseases: { hasSome: patientDiseases } },
        select: { Specialization: true },
      });

      // نجيب أسماء التخصصات فقط
      const relevantSpecializations = getSpecial.map(
        (map) => map.Specialization,
      );
      whereCondition.doctorInfo = {
        specialization: { in: relevantSpecializations },
      };
    }

    const doctorsCount = await prisma.user.count({
      where: whereCondition,
    });

    const limitNumber = parseInt(limit as string) || 10;
    const pageNumber = parseInt(page as string) || 1;
    const totalPages = Math.ceil(doctorsCount / limitNumber);
    const skip = (pageNumber - 1) * limitNumber;
    const itemsPerPage = limitNumber;
    const docBySpecial = await prisma.user.findMany({
      where: whereCondition,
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
        doctorInfo: {
          select: {
            id: true,
            specialization: true,
            consultationFee: true,
            yearsOfExperience: true,
          },
        },
      },
      orderBy: [
        { createdAt: "desc" },
        { doctorInfo: { yearsOfExperience: "desc" } },
      ],
      skip,
      take: limitNumber,
    });

    return handleStatus({
      res,
      status: 200,
      data: docBySpecial,
      pagination: {
        pageNumber,
        totalPages,
        totalItems: doctorsCount,
        itemsPerPage: limitNumber,
      },
    });
  } catch (err) {
    handleError({ err, res });
  }
};
export const getSpecializations = async (req: Request, res: Response) => {
  try {
    const specializations = await prisma.constant.findMany({
      where: { key: "specialization" },
      select: { id: true, key: true, value: true },
      orderBy: { createdAt: "desc" },
    });

    return handleStatus({
      res,
      data: { specializations },
      status: 200,
    });
  } catch (err) {
    handleError({ err, res });
  }
};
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
      diseases,
      type,
    } = req.body as updateProfilePatientType;

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    const updateData: any = {};
    if (files?.profileImage?.[0]) {
      updateData.profileImage = `${getAssetsUrl()}/images/registeration/${files.profileImage?.[0].filename}`;
    }
    const patient = await prisma.user.findUnique({
      where: { id: userId, type },
      include: {
        patientInfo: {
          include: { patientDiseases: { include: { diseases: true } } },
        },
      },
    });

    if (!patient) {
      return handleStatus({ res, status: 400, message: "patient not found" });
    }
    if (req.body.firstName !== undefined) {
      updateData.firstName = firstName;
    }
    let diseasesIds: string[] = [];
    if (
      diseases !== undefined &&
      Array.isArray(diseases) &&
      patient.patientInfo
    ) {
      // جلب الأمراض الحالية للمقارنة
      const currentDiseases = await prisma.patientDiseases.findMany({
        where: { patientInfoId: patient.patientInfo.id },
        include: { diseases: true },
      });
      console.log(currentDiseases, "currenrDis");

      const currentDiseaseValues = currentDiseases.map(
        (pd) => pd.diseases.value,
      );
      console.log(currentDiseaseValues);

      const hasChanges =
        JSON.stringify(currentDiseaseValues.sort()) !==
        JSON.stringify([...diseases].sort());
      console.log(hasChanges, "ischanged");

      if (hasChanges) {
        if (diseases && diseases.length > 0) {
          const diseaseRecords = await prisma.constant.findMany({
            where: {
              value: {
                in: diseases,
              },
              key: "disease",
            },
            select: { id: true },
          });
          diseasesIds = diseaseRecords.map((record) => record.id);
          // حذف الأمراض القديمة
          await prisma.patientDiseases.deleteMany({
            where: { patientInfoId: patient.patientInfo?.id },
          });

          // إضافة الأمراض الجديدة
          await prisma.patientDiseases.createMany({
            data: diseasesIds.map((diseaseId) => ({
              diseaseId: diseaseId,
              patientInfoId: patient.patientInfo!.id,
            })),
          });
          console.log(updateData, "updateData");
        } else {
          // إذا كانت المصفوفة فارغة، حذف جميع الأمراض
          await prisma.patientDiseases.deleteMany({
            where: { patientInfoId: patient.patientInfo.id },
          });
        }
      }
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
          patient.password,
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

    // تحقق إذا في بيانات للتحديث
    if (Object.keys(updateData).length === 0 && !diseases) {
      return handleStatus({
        res,
        status: 400,
        message: "No data to update",
      });
    }
    const updatePatientInfo = await prisma.user.update({
      where: { id: userId, type: "PATIENT" },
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
        patientInfo: {
          select: {
            id: true,
            bloodType: true,
            createdAt: true,
            updatedAt: true,
            patientDiseases: {
              select: {
                diseases: {
                  select: {
                    id: true,
                    key: true,
                    value: true,
                    createdAt: true,
                    updatedAt: true,
                  },
                },
              },
            },
          },
        },
        emailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const lastResult = updatePatientInfo
      ? {
          ...updatePatientInfo,
          patientInfo: updatePatientInfo.patientInfo
            ? {
                id: updatePatientInfo.patientInfo.id,
                bloodType: updatePatientInfo.patientInfo.bloodType,
                createdAt: updatePatientInfo.patientInfo.createdAt,
                updatedAt: updatePatientInfo.patientInfo.updatedAt,
                diseases: updatePatientInfo.patientInfo.patientDiseases.map(
                  (pd) => pd.diseases,
                ),
              }
            : null,
        }
      : null;
    return handleStatus({
      res,
      status: 200,
      data: lastResult,
      message: "User updated successfully",
    });
  } catch (err) {
    handleError({ res, err });
  }
};
