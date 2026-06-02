import bcrypt from "bcrypt";
import { config } from "dotenv";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { sendPushNotification } from "../services/firebaseService";
import { generateOtp, sendEmail } from "../Utils/email";
import { prisma } from "../Utils/prisma";
import { getAssetsUrl, handleError, handleStatus } from "../Utils/utils";
import {
  loginDto,
  RegisterDto,
  verifyEmailType,
} from "../validations/auth.Schema";
config();
export const newUser = async (req: Request, res: Response) => {
  try {
    const {
      type,
      firstName,
      lastName,
      email,
      password,
      gender,
      phoneNumber,
      dateOfBirth,
      bloodType,
      diseases,
      specialization,
      yearsOfExperience,
      documentType,
      documentNumber,
    } = req.body as RegisterDto;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const otpCode = generateOtp();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 دقائق
    const dublicate = await prisma.user.findFirst({
      where: { email },
    });
    if (dublicate) {
      return handleStatus({
        res,
        message: "Email is already registered",
        status: 409,
      });
    }
    const hashedPwd = await bcrypt.hash(password, 12);
    let profileImageUrl = "";
    profileImageUrl = files.profileImage?.[0]
      ? `${getAssetsUrl()}/images/registeration/${files.profileImage?.[0].filename}`
      : "";
    if (type === "DOCTOR") {
      let identityDocumentData = null;

      const documentImageUrl = files.documentImage?.[0]
        ? `${getAssetsUrl()}/images/registeration/${files.documentImage?.[0].filename}`
        : "";
      identityDocumentData = {
        documentType,
        documentNumber,
        documentImage: documentImageUrl,
      };
      const certificateImagesUrls: string[] = [];
      if (files.certificateImages) {
        for (let i = 0; i < files.certificateImages.length; i++) {
          const certificateFiles = files.certificateImages[i];
          const certificateImageUrl = `${getAssetsUrl()}/images/registeration/${certificateFiles.filename}`;
          certificateImagesUrls.push(certificateImageUrl);
        }
      }

      const createdDoctor = await prisma.user.create({
        data: {
          firstName,
          lastName,
          email,
          password: hashedPwd,
          dateOfBirth: new Date(dateOfBirth),
          gender,
          type: "DOCTOR",
          phoneNumber,
          isActive: false,
          profileImage: profileImageUrl,
          doctorInfo: {
            create: {
              specialization: specialization!,
              yearsOfExperience: parseInt(yearsOfExperience!), //conver string to Int
              verification: {
                create: {
                  certificateImages: certificateImagesUrls,
                  identityDocument: {
                    create: {
                      documentNumber: identityDocumentData?.documentNumber!,
                      documentType: identityDocumentData?.documentType!,
                      documentImage: identityDocumentData?.documentImage!,
                    },
                  },
                },
              },
            },
          },
        },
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
      const admin = await prisma.user.findFirst({ where: { type: "ADMIN" } });
      if (admin) {
        await sendPushNotification(
          admin?.id!,
          "New doctor needs review",
          `${firstName} ${lastName} He registered and needs to verify his documents.
`,
          { clickAction: "/admin/verification" },
        );
        await prisma.userNotification.create({
          data: {
            title: "New doctor needs review",
            message: `${firstName} ${lastName} He registered and needs to verify his documents.

`,
            userId: admin.id,
          },
        });
      }

      await prisma.oTP.create({
        data: {
          userId: createdDoctor.id,
          code: otpCode,
          type: "VERIFY_EMAIL",
          expiresAt: otpExpires,
        },
      });
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color:#4FBDB8;">Welcome Doctor ${firstName} ${lastName}</h2>
          <p>Thank you for registering on our medical platform. Your account has been successfully .</p>
          <p>Your documents will be reviewed within 24-48 hours..</p>
          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; margin: 30px 0; border-radius: 8px;">
            <p style="margin: 0; color: #6b7280;">Your verification code:</p>
            <h1 style="font-size: 36px; color:#4FBDB8; margin: 10px 0;">${otpCode}</h1>
            <p style="margin: 0; color: #6b7280;">Valid for 10 minutes
</p>
          </div>
          
          <p>Enter this code on the verification page to confirm your email address..</p>
        </div>
      `;
      const emailResult = await sendEmail({
        to: email,
        subject: `Confirm your email address - Medical Platform `,
        html: emailHtml,
      });
      if (!emailResult.success) {
        console.log("send email is errror", emailResult.error);
      }
      return handleStatus({
        res,
        status: 201,
        data: createdDoctor,
        message:
          "The doctor has been successfully registered Please check your email to complete the registration.",
      });
    }
    if (type === "PATIENT") {
      let diseasesIds: string[] = [];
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
      }

      const createdPaitent = await prisma.user.create({
        data: {
          firstName,
          lastName,
          email,
          password: hashedPwd,
          dateOfBirth: new Date(dateOfBirth),
          gender,
          type,
          phoneNumber,
          isActive: true,
          profileImage: profileImageUrl,
          patientInfo: {
            create: {
              bloodType: bloodType!,
              patientDiseases: {
                create: diseasesIds.map((diseasesId) => ({
                  diseases: {
                    connect: { id: diseasesId },
                  },
                })),
              },
            },
          },
        },
      });
      const patientResponse = await prisma.user.findUnique({
        where: { id: createdPaitent.id },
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
          isActive: true,
          createdAt: true,
          updatedAt: true,
          patientInfo: {
            include: {
              patientDiseases: {
                select: {
                  id: true,
                  diseases: true,
                  createdAt: true,
                  updatedAt: true,
                },
              },
            },
          },
        },
      });
      const createOtp = await prisma.oTP.create({
        data: {
          userId: createdPaitent.id,
          code: otpCode,
          type: "VERIFY_EMAIL",
          expiresAt: otpExpires,
        },
      });
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color:#4FBDB8;">Welcome ${firstName} ${lastName}</h2>
          <p>Thank you for registering on our medical platform. Your account has been successfully .</p>          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; margin: 30px 0; border-radius: 8px;">
            <p style="margin: 0; color: #6b7280;">Your verification code:</p>
            <h1 style="font-size: 36px; color:#4FBDB8; margin: 10px 0;">${createOtp.code}</h1>
            <p style="margin: 0; color: #6b7280;">Valid for 10 minutes
</p>
          </div>
          
          <p>Enter this code on the verification page to confirm your email address..</p>
        </div>
      `;
      const emailResult = await sendEmail({
        to: email,
        subject: `Confirm your email address - Medical Platform `,
        html: emailHtml,
      });
      if (!emailResult.success) {
        console.log("send email is errror", emailResult.error);
      }
      return handleStatus({
        res,
        status: 200,
        data: patientResponse,
        message:
          "User registration has been successful Please check your email to complete the registration.",
      });
    }
  } catch (err) {
    return handleError({ err, res });
  }
};
export const verifyEmail = async (req: Request, res: Response) => {
  try {
    const { code, userId } = req.body as verifyEmailType;
    if (!code || !userId) {
      return handleStatus({
        res,
        status: 400,
        message: "code and userId is required",
      });
    }
    const otp = await prisma.oTP.findFirst({
      where: {
        code,
        userId,
        expiresAt: { gt: new Date() },
        type: "VERIFY_EMAIL",
        isUsed: false,
      },
    });
    if (!otp) {
      return handleStatus({
        res,
        status: 400,
        message: "The verification code is invalid or expired.",
      });
    }
    const updateOtp = await prisma.oTP.update({
      where: { id: otp.id },
      data: {
        isUsed: true,
      },
    });
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        emailVerified: true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        type: true,
        profileImage: true,
        phoneNumber: true,
        dateOfBirth: true,
        gender: true,
        emailVerified: true,
      },
    });
    const successEmailVerified = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color:#4FBDB8;">welcome ${updatedUser.firstName} ${updatedUser.lastName}</h2>
          <p>Congratulations! Your email address has been successfully confirmed.</p>
          <p>You can now log in to your account and start using our services.</p>
          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; margin: 30px 0; border-radius: 8px;">
                 <p>Thank you for joining us<br> The Medical Platform Team</p>
        </div>
      `;
    const emailResult = await sendEmail({
      to: updatedUser.email,
      subject: "Your email address has been successfully confirmed!",
      html: successEmailVerified,
    });
    return handleStatus({
      res,
      data: updatedUser,
      status: 200,
      message: "Email confirmed successfully",
    });
  } catch (err) {
    return handleError({ err, res });
  }
};
export const resendCode = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return handleStatus({
        res,
        status: 400,
        message: "userId is required",
      });
    }
    const lastHour = new Date(Date.now() - 60 * 60 * 1000);
    const attempts = await prisma.oTP.count({
      where: {
        userId,
        type: "VERIFY_EMAIL",
        createdAt: { gt: lastHour },
        isUsed: false,
      },
    });

    if (attempts >= 3) {
      return handleStatus({
        res,
        status: 429,
        message:
          "I have requested several verification codes recently. Please try again later.",
      });
    }
    const user = await prisma.user.findFirst({
      where: { id: userId, emailVerified: false },
    });
    if (!user) {
      return handleStatus({
        res,
        status: 400,
        message:
          "The user is not found or their email address has already been confirmed.",
      });
    }
    const OtpCode = generateOtp();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 دقائق
    const existingOtp = await prisma.oTP.findFirst({
      where: {
        userId,
        type: "VERIFY_EMAIL",
        isUsed: false,
      },
    });
    let updateOtp;
    if (existingOtp) {
      updateOtp = await prisma.oTP.update({
        where: { id: existingOtp.id },
        data: {
          code: OtpCode,
          expiresAt: otpExpires,
          isUsed: false,
          createdAt: new Date(), // إعادة تعيين وقت الإنشاء
        },
      });
    } else {
      updateOtp = await prisma.oTP.create({
        data: {
          code: OtpCode,
          type: "VERIFY_EMAIL",
          userId,
          expiresAt: otpExpires,
        },
      });
    }
    const resendEmail = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color:#4FBDB8;">Welcome ${user.firstName} ${user.lastName}</h2>
          <div style="background: #f3f4f6; padding: 20px; text-align: center; margin: 30px 0; border-radius: 8px;">
            <p style="margin: 0; color: #6b7280;"> New verification code</p>
            <h1 style="font-size: 36px; color:#4FBDB8; margin: 10px 0;">${updateOtp.code}</h1>
            <p style="margin: 0; color: #6b7280;">Valid for 10 minutes
</p>
          </div>
          
          <p>Enter this code on the verification page to confirm your email address..</p>
        </div>
      `;
    const emailResult = await sendEmail({
      to: user.email,
      subject: `Confirm your email address - Medical Platform `,
      html: resendEmail,
    });
    return handleStatus({
      res,
      status: 200,
      message: "A new verification code has been sent to your email.",
      data: {
        expiresIn: 600, // 10 دقائق بالثواني
        canResendAfter: 60, // يمكن الإعادة بعد 60 ثانية
        nextResendAvailable: Date.now() + 60000, // وقت الإعادة التالي
      },
    });
  } catch (err) {
    return handleError({ err, res });
  }
};
export const loginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as loginDto;
    const User = await prisma.user.findUnique({ where: { email } });

    if (!User) {
      return handleStatus({ res, status: 400, message: "email not found" });
    }

    const match = await bcrypt.compare(password, User.password);
    if (!match)
      return handleStatus({ res, status: 401, message: "invalid password" });
    if (User.emailVerified !== true) {
      return handleStatus({
        res,
        status: 400,
        message: "Email not verified. Please verify your email first.",
      });
    }
    const token = jwt.sign(
      { id: User.id, email: User.email, type: User.type },
      process.env.ACCESS_TOKEN_SECRET!,
    );

    if (User.type == "DOCTOR") {
      const doctorWithStatus = await prisma.user.findUnique({
        where: { email },
        include: {
          doctorInfo: {
            include: {
              verification: {
                select: {
                  status: true, // ⬅️ هذا مهم!
                  rejectionReason: true,
                },
              },
            },
          },
        },
      });
      const verificationStatus =
        doctorWithStatus?.doctorInfo?.verification?.status;
      if (verificationStatus === "PENDING" || !User.isActive) {
        return handleStatus({
          res,
          status: 403,
          message:
            "Your account is under review. Please wait until your documents are verified.",
        });
      }
      if (verificationStatus === "REJECTED") {
        const reason =
          doctorWithStatus?.doctorInfo?.verification?.rejectionReason;
        return handleStatus({
          res,
          status: 403,
          message: `Your account has been declined. Reason: ${reason ? reason : "Unspecified"}. Please contact support.`,
        });
      }
      const user = await prisma.user.findUnique({
        where: { email },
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
          createdAt: true,
          updatedAt: true,
          doctorInfo: {
            select: {
              id: true,
              specialization: true,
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
        message: "User logged in successfully",
        data: { user, token },
      });
    }
    if (User.type === "PATIENT") {
      const getUser = await prisma.user.findUnique({
        where: { email },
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
          isActive: true,
          createdAt: true,
          updatedAt: true,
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
        },
      });
      const user = getUser
        ? {
            ...getUser,
            patientInfo: getUser.patientInfo
              ? {
                  id: getUser.patientInfo.id,
                  bloodType: getUser.patientInfo.bloodType,
                  createdAt: getUser.patientInfo.createdAt,
                  updatedAt: getUser.patientInfo.updatedAt,
                  diseases: getUser.patientInfo.patientDiseases.map(
                    (pd) => pd.diseases,
                  ),
                }
              : null,
          }
        : null;
      return handleStatus({
        res,
        status: 200,
        message: "User logged in successfully",
        data: { user, token },
      });
    }
    if (User.type === "ADMIN") {
      const adminUser = await prisma.user.findUnique({
        where: { email },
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
          // يمكنك إضافة معلومات إضافية للأدمن إذا لزم
        },
      });
      return handleStatus({
        res,
        status: 200,
        message: "Admin logged in successfully",
        data: { user: adminUser, token },
      });
    }
  } catch (err) {
    return handleError({ err, res });
  }
};
