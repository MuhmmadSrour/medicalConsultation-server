import { Request, Response } from "express";
import { prisma } from "../../Utils/prisma";
import { handleError, handleStatus } from "../../Utils/utils";

export const getPatientChats = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;

    const chats = await prisma.chat.findMany({
      where: { patientId },
      select: {
        id: true,
        chatRoomId: true,
        patientId: true,
        status: true,
        lastMessageAt: true,
        startedAt: true,
        endedAt: true,
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
            doctorInfo: { select: { specialization: true } },
            lastSeen: true,
            status: true,
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            id: true,
            message: true,
            createdAt: true,
            isRead: true,
            senderType: true,
          },
        },
      },
      orderBy: { lastMessageAt: "desc" },
    });

    if (!chats || chats.length == 0) {
      return handleStatus({
        res,
        status: 404,
        message: "There are no conversations for this patient.",
        data: [],
      });
    }
    // ✅ تنسيق البيانات: تحويل messages من مصفوفة إلى كائن lastMessage
    const formattedChats = chats.map((chat) => {
      // ✅ حساب عدد الرسائل غير المقروءة (التي أرسلها الدكتور)
      const unreadCount = chat.messages.filter(
        (msg) => !msg.isRead && msg.senderType === "DOCTOR",
      ).length;
      return {
        id: chat.id,
        chatRoomId: chat.chatRoomId,
        patientId: chat.patientId,
        status: chat.status,
        startedAt: chat.startedAt,
        endedAt: chat.endedAt,
        lastMessageAt: chat.lastMessageAt,
        doctor: {
          id: chat.doctor.id,
          firstName: chat.doctor.firstName,
          lastName: chat.doctor.lastName,
          profileImage: chat.doctor.profileImage,
          specialization: chat.doctor.doctorInfo?.specialization || "General",
          lastSeen: chat.doctor.lastSeen,
          status: chat.doctor.status,
        },
        // ✅ lastMessage ككائن مباشر (وليس مصفوفة)
        lastMessage: chat.messages[0]
          ? {
              id: chat.messages[0].id,
              message: chat.messages[0].message,
              createdAt: chat.messages[0].createdAt,
              isRead: chat.messages[0].isRead,
              senderType: chat.messages[0].senderType,
            }
          : null,
        unreadCount,
      };
    });
    handleStatus({
      res,
      data: formattedChats,
      status: 200,
      message: "Conversations were fetched successfully",
    });
  } catch (err) {
    handleError({ err, res });
  }
};
export const getPatientMessages = async (req: Request, res: Response) => {
  try {
    const { chatId } = req.params;
    const messages = await prisma.message.findMany({ where: { chatId } });
    if (!messages) {
      return handleStatus({
        res,
        status: 404,
        message: "There are no messages in this conversation.",
      });
    }
    return handleStatus({
      res,
      data: messages,
      status: 200,
      message: "All messages were sent successfully.",
    });
  } catch (err) {
    handleError({ res, err });
  }
};
export const markMessagesAsRead = async (req: Request, res: Response) => {
  try {
    const { chatRoomId } = req.params;
    const { userId, userType } = req.body;
    const chat = await prisma.chat.findUnique({
      where: { chatRoomId },
    });
    if (!chat) {
      return handleStatus({ res, status: 404, message: "Chat not found" });
    }
    await prisma.message.updateMany({
      where: {
        chatId: chat.id,
        isRead: false,
        senderId: { not: userId }, // رسائل من الطرف الآخر فقط
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
    handleStatus({ res, status: 200, message: "Messages marked as read" });
  } catch (err) {
    handleError({ err, res });
  }
};
