import { Request, Response } from "express";
import { sendPushNotification } from "../services/firebaseService";
import { prisma } from "../Utils/prisma";
import { handleError, handleStatus } from "../Utils/utils";

// ✅ تسجيل Token جهاز المستخدم
export const registerToken = async (req: Request, res: Response) => {
  try {
    const { userId, token, deviceType } = req.body;

    if (!userId || !token) {
      return handleStatus({
        res,
        status: 400,
        message: "userId and token are required",
      });
    }
    //upsert = UPDATE + INSERT (تحديث أو إدراج)
    //upsert =
    // إذا الـ Token موجود → حدثه (update)
    // إذا الـ Token غير موجود → أنشئه جديد (insert)
    await prisma.notificationToken.upsert({
      where: { token },
      update: { userId, deviceType, lastUsed: new Date() },
      create: { token, userId, deviceType },
    });

    return handleStatus({
      res,
      status: 200,
      message: "Token registered successfully",
    });
  } catch (err) {
    return handleError({ err, res });
  }
};

// ✅ جلب جميع Tokens المستخدم
export const getUserTokens = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return handleStatus({
        res,
        status: 400,
        message: "userId is required",
      });
    }

    const tokens = await prisma.notificationToken.findMany({
      where: { userId },
      select: {
        token: true,
        deviceType: true,
        lastUsed: true,
        createdAt: true,
      },
    });

    return handleStatus({
      res,
      status: 200,
      data: tokens,
      message: "Tokens retrieved successfully",
    });
  } catch (err) {
    return handleError({ err, res });
  }
};

// ✅ حذف Token (عند تسجيل الخروج)
export const deleteToken = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    console.log(token);

    if (!token) {
      return handleStatus({
        res,
        status: 400,
        message: "token is required",
      });
    }

    await prisma.notificationToken.delete({
      where: { token },
    });

    return handleStatus({
      res,
      status: 200,
      message: "Token deleted successfully",
    });
  } catch (err) {
    return handleError({ err, res });
  }
};

// ✅ إرسال إشعار قبول الحجز (مثال)
export const sendBookingAcceptedNotification = async (
  patientId: string,
  doctorName: string,
  bookingId: string,
) => {
  try {
    await sendPushNotification(
      patientId,
      "✅ تم قبول حجزك",
      `د. ${doctorName} قبل طلب الاستشارة الخاص بك`,
      { clickAction: `/patient/consultation/${bookingId}` },
    );
  } catch (err) {
    console.error("❌ Failed to send booking notification:", err);
  }
};

// ✅ إرسال إشعار تذكير قبل الموعد
export const sendAppointmentReminder = async (
  patientId: string,
  doctorName: string,
  appointmentTime: string,
) => {
  try {
    await sendPushNotification(
      patientId,
      "⏰ تذكير بموعدك",
      `لديك موعد مع د. ${doctorName} بعد ساعة`,
      { clickAction: "/patient/appointments" },
    );
  } catch (err) {
    console.error("❌ Failed to send reminder:", err);
  }
};
