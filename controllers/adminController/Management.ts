import { Request, Response } from "express";
import { prisma } from "../../Utils/prisma";
import { handleError, handleStatus } from "../../Utils/utils";
import {
  constantType,
  createConstantType,
  requsetStausType,
  updateConstantType,
  updateUserType,
} from "../../validations/admin.Schema";

export const userManagement = async (req: Request, res: Response) => {
  try {
    const { type, page, limit, isActive, verificationState } = req.query;
    let userState;
    if (isActive) {
      if (isActive === "true") {
        userState = true;
      } else {
        userState = false;
      }
    } else {
      userState = undefined;
    }

    if (type === "PATIENT") {
      const limitNumber = parseInt(limit as string) || 10;
      const pageNumber = parseInt(page as string) || 1;
      const patientsCount = await prisma.user.count({
        where: { type: "PATIENT", isActive: userState },
      });
      const totalPages = Math.ceil(patientsCount / limitNumber);
      const itemsPerPage = limitNumber;
      const skip = (pageNumber - 1) * limitNumber;

      const getAllPatients = await prisma.user.findMany({
        where: { type: "PATIENT", isActive: userState },
        include: {
          patientInfo: {
            include: {
              patientDiseases: {
                select: { diseases: { select: { value: true } } },
              },
            },
          },
        },
        skip: skip,
        take: limitNumber,
        orderBy: { createdAt: "desc" },
      });

      return handleStatus({
        res,
        status: 200,
        data: getAllPatients,
        count: patientsCount,
        pagination: {
          pageNumber: pageNumber,
          totalPages: totalPages,
          totalItems: patientsCount,
          itemsPerPage: itemsPerPage,
        },
      });
    }
    if (type === "DOCTOR") {
      let verifiState: "PENDING" | "VERIFIED" | "REJECTED" | undefined =
        undefined;
      if (verificationState) {
        if (verificationState === "PENDING") {
          verifiState = "PENDING";
        } else if (verificationState === "VERIFIED") {
          verifiState = "VERIFIED";
        } else if (verificationState === "REJECTED") {
          verifiState = "REJECTED";
        }
      }

      const doctorsCount = await prisma.user.count({
        where: {
          type: "DOCTOR",
          isActive: userState,
          doctorInfo: { verification: { status: verifiState } },
        },
      });
      const limitNumber = parseInt(limit as string) || 10;
      const pageNumber = parseInt(page as string) || 1;
      const totalPages = Math.ceil(doctorsCount / limitNumber);
      const skip = (pageNumber - 1) * limitNumber;
      const itemsPerPage = limitNumber;
      const getAlldOCTORS = await prisma.user.findMany({
        where: {
          type: "DOCTOR",
          isActive: userState,
          doctorInfo: { verification: { status: verifiState } },
        },
        include: {
          doctorInfo: {
            include: {
              verification: {
                select: { status: true, rejectionReason: true },
              },
            },
          },
        },
        skip: skip,
        take: limitNumber,
        orderBy: { createdAt: "desc" },
      });
      return handleStatus({
        res,
        status: 200,
        data: getAlldOCTORS,
        count: doctorsCount,
        pagination: {
          pageNumber: pageNumber,
          totalPages: totalPages,
          totalItems: doctorsCount,
          itemsPerPage: itemsPerPage,
        },
      });
    }
  } catch (err) {
    return handleError({ err, res });
  }
};
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({ where: { id: userId as any } });

    if (!user) {
      return handleStatus({ res, status: 400, message: "user not found" });
    }
    await prisma.oTP.deleteMany({
      where: { userId: user.id },
    });
    await prisma.user.delete({ where: { id: user.id } });
    return handleStatus({
      res,
      status: 200,
      message: "User deleted successfully",
    });
  } catch (err) {
    handleError({ err, res });
  }
};
export const updateUser = async (req: Request, res: Response) => {
  try {
    const {
      userId,
      state,
      verificationStatus,
      type,
      rejectionReason,
      emailVerified,
    } = req.body as updateUserType;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return handleStatus({ res, status: 400, message: "user not found" });
    }

    if (type === "DOCTOR") {
      const updateDoctor = await prisma.user.update({
        where: { id: userId },
        data: {
          isActive: state,
          emailVerified,
          doctorInfo: {
            update: {
              verification: {
                update: {
                  status: verificationStatus,
                  rejectionReason: rejectionReason,
                },
              },
            },
          },
        },
      });
      return handleStatus({
        res,
        status: 200,
        data: updateDoctor,
        message: "User updated successfully",
      });
    }
    if (type === "PATIENT") {
      const updatePatient = await prisma.user.update({
        where: { id: userId },
        data: {
          isActive: state,
          emailVerified,
        },
      });
      return handleStatus({
        res,
        status: 200,
        data: updatePatient,
        message: "User updated successfully",
      });
    }
  } catch (err) {
    handleError({ err, res });
  }
};
export const getVerificationRequests = async (req: Request, res: Response) => {
  try {
    const { page, limit } = req.query;
    const doctorsCount = await prisma.user.count({
      where: {
        type: "DOCTOR",
        doctorInfo: { verification: { status: "PENDING" } },
      },
    });
    if (doctorsCount === 0) {
      return handleStatus({
        res,
        status: 400,
        message: "there is no verification requests",
      });
    }
    const limitNumber = parseInt(limit as string) || 10;
    const pageNumber = parseInt(page as string) || 1;

    const totalPages = Math.ceil(doctorsCount / limitNumber);
    const skip = (pageNumber - 1) * limitNumber;
    const itemsPerPage = limitNumber;
    const verfiyRequest = await prisma.user.findMany({
      where: {
        type: "DOCTOR",
        doctorInfo: { verification: { status: "PENDING" } },
      },
      include: {
        password: false,
        patientInfoId: false,
        patientInfo: false,
        doctorInfoId: false,

        doctorInfo: {
          include: {
            verificationId: false,
            verification: {
              include: {
                identityDocumentId: false,
                identityDocument: {
                  select: {
                    id: true,
                    documentImage: true,
                    documentNumber: true,
                    documentType: true,
                  },
                },
              },
            },
          },
        },
      },
      skip: skip,
      take: limitNumber,
      orderBy: { createdAt: "desc" },
    });
    return handleStatus({
      res,
      status: 200,
      data: verfiyRequest,
      count: doctorsCount,
      pagination: {
        pageNumber: pageNumber,
        totalPages: totalPages,
        totalItems: doctorsCount,
        itemsPerPage: itemsPerPage,
      },
    });
  } catch (err) {
    handleError({ err, res });
  }
};
export const requestStaus = async (req: Request, res: Response) => {
  try {
    const { id, status, rejectionReason } = req.body as requsetStausType;

    const user = await prisma.user.findUnique({
      where: { id },
    });
    if (!user) {
      return handleStatus({ res, status: 400, message: "user not found" });
    }
    if (status === "VERIFIED") {
      const requsetApproved = await prisma.user.update({
        where: { id: user.id },

        data: {
          isActive: true,
          doctorInfo: { update: { verification: { update: { status } } } },
        },
      });
      return handleStatus({
        res,
        message: "status updated successfully",
        status: 200,
      });
    }
    if (status === "REJECTED") {
      const requestRejected = await prisma.user.update({
        where: { id: user.id },

        data: {
          doctorInfo: {
            update: { verification: { update: { status, rejectionReason } } },
          },
        },
      });
      return handleStatus({
        res,
        message: "status updated successfully",
        status: 200,
      });
    }
  } catch (err) {
    handleError({ err, res });
  }
};
export const createConstant = async (req: Request, res: Response) => {
  try {
    const { key, value } = req.body as createConstantType;
    if (key === "Specialization") {
      const createSpecial = await prisma.constant.create({
        data: { key, value },
        select: { id: true, key: true, value: true },
      });
      return handleStatus({
        res,
        data: createSpecial,
        status: 200,
        message: "created Specialization successfully",
      });
    }
    if (key === "disease") {
      const createDisease = await prisma.constant.create({
        data: { key, value },
        select: { id: true, key: true, value: true },
      });
      return handleStatus({
        res,
        data: createDisease,
        status: 200,
        message: "created disease successfully",
      });
    }
  } catch (err) {
    handleError({ err, res });
  }
};
export const getAllConstants = async (req: Request, res: Response) => {
  try {
    const { constantType, page, limit } = req.query as constantType;

    if (constantType === "specialization") {
      const limitNumber = parseInt(limit as string) || 10;
      const pageNumber = parseInt(page as string) || 1;
      const NumberofSpecialties = await prisma.constant.count({
        where: { key: "specialization" },
      });
      console.log("numberofspes", NumberofSpecialties);

      const totalPages = Math.ceil(NumberofSpecialties / limitNumber);
      console.log(totalPages);

      const itemsPerPage = limitNumber;
      const skip = (pageNumber - 1) * limitNumber;
      const specializations = await prisma.constant.findMany({
        where: { key: "specialization" },
        select: { id: true, value: true },
        skip: skip,
        take: limitNumber,
        orderBy: { createdAt: "desc" },
      });

      return handleStatus({
        res,
        data: { specializations },
        count: NumberofSpecialties,
        pagination: {
          pageNumber: pageNumber,
          totalPages: totalPages,
          totalItems: NumberofSpecialties,
          itemsPerPage: itemsPerPage,
        },
        message: "sucess",
        status: 200,
      });
    } else {
      const limitNumber = parseInt(limit as string) || 10;
      const pageNumber = parseInt(page as string) || 1;
      const NumberofDiseases = await prisma.constant.count({
        where: { key: "disease" },
      });
      const totalPages = Math.ceil(NumberofDiseases / limitNumber);
      const itemsPerPage = limitNumber;
      const skip = (pageNumber - 1) * limitNumber;
      const diseases = await prisma.constant.findMany({
        where: { key: "disease" },
        select: { id: true, value: true },
        skip: skip,
        take: limitNumber,
        orderBy: { value: "asc" },
      });

      return handleStatus({
        res,
        data: { diseases },
        count: NumberofDiseases,
        pagination: {
          pageNumber: pageNumber,
          totalPages: totalPages,
          totalItems: NumberofDiseases,
          itemsPerPage: itemsPerPage,
        },
        message: "sucess",
        status: 200,
      });
    }
  } catch (err) {
    handleError({ err, res });
  }
};
export const updateConstant = async (req: Request, res: Response) => {
  try {
    const { id, value, key } = req.body as updateConstantType;
    const constant = await prisma.constant.findUnique({ where: { id } });
    if (!constant) {
      return handleStatus({ res, status: 400, message: `${key} not found` });
    }
    const updateConstant = await prisma.constant.update({
      where: { id: constant.id },
      data: { value },
    });
    handleStatus({
      res,
      status: 200,
      message: "The data has been updated successfully",
    });
  } catch (err) {
    handleError({ res, err });
  }
};
export const deleteConstant = async (req: Request, res: Response) => {
  try {
    const { id } = req.query;

    const constant = await prisma.constant.findUnique({
      where: { id: id?.toLocaleString() },
    });
    if (!constant) {
      return handleStatus({ res, status: 400, message: `not found` });
    }
    // ✅ 1. احذف جميع العلاقات في PatientDiseases أولاً
    await prisma.patientDiseases.deleteMany({
      where: { diseaseId: constant.id },
    });

    // ✅ 2. ثم احذف الـ constant نفسه
    const deleteConstant = await prisma.constant.delete({
      where: { id: constant.id },
    });

    handleStatus({ res, status: 200, message: "deleted successfully" });
  } catch (err) {
    handleError({ res, err });
  }
};
