import { Server as HttpServer } from "http"; // 👈 استيراد HttpServer
import { Socket, Server as SocketServer } from "socket.io";
import { prisma } from "./Utils/prisma";
const onlineDoctors = new Map<string, OnlineDoctorType>();
//1//
export function setupSocket(httpServer: HttpServer) {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: "http://localhost:5173",
      credentials: true,
      methods: ["GET", "POST"],
    },
  });
  //فتح الاتصال
  io.on("connection", (socket: Socket) => {
    console.log("client connected", socket.id);
    socket.on("patient:register", async (data: { patientId: string }) => {
      (socket as any).userId = data.patientId;
      (socket as any).userType = "PATIENT";
      await prisma.user.update({
        where: { id: data.patientId },
        data: { lastSeen: new Date(), status: "ONLINE" },
      });
    });

    //دكتور دخل واصبح متاح
    socket.on("doctor:online", async (data: socketDoctorType) => {
      // ✅ تخزين userId و userType هنا أيضاً
      (socket as any).userId = data.doctorId;
      (socket as any).userType = "DOCTOR";
      await prisma.user.update({
        where: { id: data.doctorId },
        data: { lastSeen: new Date(), status: "ONLINE" },
      });
      onlineDoctors.set(data.doctorId, {
        socketId: socket.id,
        doctorId: data.doctorId,
        name: data.name,
        specialization: data.specialization,
        status: "ONLINE",
        patients: [],
        maxPatients: data.maxPatients || 3,
      });
      console.log(`👨‍⚕️ Doctor online: ${data.name} (${data.specialization})`);
      io.emit("doctor-update", getDoctorsList());
    });
    //دكتور اطفئ واصبح غير متاح
    socket.on("doctor:offline", async (data: { doctorId: string }) => {
      const doctor = onlineDoctors.get(data.doctorId);
      if (doctor) {
        await prisma.user.update({
          where: { id: doctor.doctorId },
          data: { lastSeen: new Date(), status: "OFFLINE" },
        });
        onlineDoctors.delete(data.doctorId);

        console.log(`👨‍⚕️ Doctor ${doctor.name} is now offline`);

        // تحديث جميع المرضى
        io.emit("doctor-update", getDoctorsList());
      }
    });
    //مريض اطفئ واصبح غير متاح (سجل خروج)
    socket.on("patient:offline", async (data: { patientId: string }) => {
      if (data?.patientId) {
        await prisma.user.update({
          where: { id: data.patientId },
          data: { lastSeen: new Date(), status: "OFFLINE" },
        });
        console.log(`📝 Patient offline: ${data.patientId}`);
      }
    });
    // 2. مريض يطلب الدكاترة المتاحين
    socket.on("patient:get-doctors", (specializations: string[]) => {
      let availableDoctors;

      // ✅ إذا كانت المصفوفة فارغة، نرجع جميع الدكاترة المتاحين
      if (!specializations || specializations.length === 0) {
        console.log("🟢 Returning all available doctors");
        availableDoctors = getAllAvailableDoctors(); // دالة جديدة
      } else {
        console.log("🟢 Filtering by specializations:", specializations);
        availableDoctors = getDoctorsBySpecialties(specializations);
      }
      socket.emit("doctor:list", availableDoctors);
    });
    // 3. مريض يطلب محادثة مع دكتور
    socket.on("patient:request-chat", (data: RequestChatType) => {
      const doctor = onlineDoctors.get(data.doctorId);
      if (!doctor || doctor.status !== "ONLINE") {
        socket.emit("request:rejected", {
          reason: "doctor_not_available",
          message: "The doctor is currently unavailable",
        });
        return;
      }
      // ✅ منع التكرار: التحقق من وجود طلب معلق لنفس المريض لنفس الدكتور
      const existingRequest = doctor.pendingRequests?.find(
        (req) => req.patientId === data.patientId,
      );
      if (existingRequest) {
        console.log(
          `⚠️ Duplicate request rejected for patient ${data.patientId}`,
        );
        socket.emit("request:rejected", {
          reason: "duplicate_request",
          message: "You already have a pending request with this doctor",
        });
        return;
      }
      // إنشاء معرف طلب فريد
      const requestId = `${data.doctorId}-${data.patientId}-${Date.now()}`;
      if (!doctor.pendingRequests) {
        doctor.pendingRequests = [];
      }
      doctor.pendingRequests.push({
        requestId,
        patientId: data.patientId,
        patientName: data.patientName,
        diseases: data.diseases,
        symptoms: data.symptoms,
        createdAt: data.createdAt,
        patientSocketId: socket.id,
      });

      onlineDoctors.set(data.doctorId, doctor);

      io.to(doctor.socketId).emit("request:new", {
        requestId: requestId,
        patientId: data.patientId,
        patientName: data.patientName,
        diseases: data.diseases,
        symptoms: data.symptoms,
        createdAt: data.createdAt,
      });
      //ابلاغ المريض ان الطلب قيد المراجعة
      socket.emit("request:pending", requestId);
    });
    // 4. دكتور يقبل الطلب
    socket.on("doctor:accept-request", async (data: requestAcceptType) => {
      const doctor = onlineDoctors.get(data.doctorId);
      if (doctor && doctor.pendingRequests) {
        const request = doctor.pendingRequests.find(
          (req) => req.requestId === data.requestId,
        );
        if (!doctor) {
          console.log("doctor not found");
        }
        if (request) {
          // إنشاء غرفة محادثة فريدة
          const chatRoomId = `chat-${data.patientId}-${data.doctorId}`;
          // إزالة الطلب من قائمة الانتظار
          doctor.pendingRequests = doctor.pendingRequests.filter(
            (req) => req.requestId !== data.requestId,
          );
          doctor.patients.push(data.patientId);
          if (doctor.patients.length >= doctor.maxPatients) {
            doctor.status = "BUSY";
            console.log("status:busy");
          }
          onlineDoctors.set(data.doctorId, doctor);
          try {
            const patient = await prisma.user.findFirst({
              where: { id: data.patientId },
            });
            const docotor = await prisma.user.findFirst({
              where: { id: data.doctorId },
            });

            const newChat = await prisma.chat.create({
              data: {
                chatRoomId,
                doctorId: data.doctorId,
                patientId: data.patientId,
                status: "ACTIVE",
                startedAt: new Date(),
              },
            });

            console.log(`✅ Chat created in DB: ${newChat.id}`);
          } catch (err) {
            console.log(err);
          }
          // إعلام المريض بالقبول
          io.to(request.patientSocketId).emit("request:accepted", {
            doctorId: data.doctorId,
            doctorName: doctor.name,
            chatRoomId,
          });
          // إعلام الدكتور
          socket.emit("chat:started", {
            chatRoomId,
            patientId: data.patientId,
            patientName: request.patientName,
          });

          // تحديث قائمة الدكاترة للكل
          io.emit("doctors:updated", getDoctorsList());
        }
        if (!request) {
          console.log("request not found");
        }
      }
    });
    // 5. دكتور يرفض الطلب
    socket.on("doctor:rejected-request", (data: requestRejectedType) => {
      const doctor = onlineDoctors.get(data.doctorId);
      if (doctor && doctor.pendingRequests) {
        const request = doctor.pendingRequests.find(
          (req) => req.requestId === data.requestId,
        );
        if (request) {
          doctor.pendingRequests = doctor.pendingRequests.filter(
            (req) => req.requestId !== data.requestId,
          );
          onlineDoctors.set(data.doctorId, doctor);
          io.to(request.patientSocketId).emit("request:rejected", {
            reason: "doctor_rejected",
            message: "الدكتور رفض الطلب",
          });
        }
      }
    });
    // 6. دخول غرفة المحادثة
    socket.on("chat:join", (chatRoomId: string) => {
      socket.join(chatRoomId);
      console.log(`User ${socket.id} joined room: ${chatRoomId}`);
    });
    // 7. إرسال رسالة
    socket.on("chat:message", async (data: messageInfo) => {
      console.log(data);
      await prisma.user.update({
        where: { id: data.senderId },
        data: { lastSeen: new Date(), status: "ONLINE" },
      });
      socket.to(data.chatRoomId).emit("chat:message", {
        message: data.message,
        senderId: data.senderId,
        senderName: data.senderName,
        senderType: data.senderType,
        createdAt: new Date().toISOString(),
      });
      try {
        const chat = await prisma.chat.findUnique({
          where: { chatRoomId: data.chatRoomId },
        });
        if (chat) {
          await prisma.message.create({
            data: {
              chatId: chat.id,
              senderId: data.senderId,
              senderType: data.senderType,
              message: data.message,
              createdAt: new Date(),
            },
          });
          // تحديث وقت آخر رسالة في المحادثة
          await prisma.chat.update({
            where: { id: chat.id },
            data: { lastMessageAt: new Date() },
          });
          const unreadCount = await prisma.message.count({
            where: {
              chat: { chatRoomId: data.chatRoomId },
              isRead: false,
              senderId: { not: data.senderId },
            },
          });

          // إرسال تحديث للمتلقي فقط
          // ✅ إرسال إشعار للمتلقي (وليس للمرسل)
          socket.to(data.chatRoomId).emit("unread-update", {
            unreadCount,
            chatRoomId: data.chatRoomId,
            senderName: data.senderName,
            message: data.message,
          });
        }
      } catch (err) {
        console.log(err);
      }
    });
    // 8. إنهاء المحادثة
    socket.on("chat:end", async (data: chatEndType) => {
      // ✅ تحديث حالة المحادثة في قاعدة البيانات
      try {
        await prisma.chat.update({
          where: { chatRoomId: data.chatRoomId },
          data: {
            status: "ENDED",
            endedAt: new Date(),
          },
        });
      } catch (error) {
        console.error("❌ Error ending chat:", error);
      }

      const doctor = onlineDoctors.get(data.doctorId);
      if (doctor) {
        // إزالة المريض من القائمة
        doctor.patients = doctor.patients.filter((id) => id !== data.patientId);

        // إذا صار في مكان، يرجع متاح
        if (doctor.patients.length < doctor.maxPatients) {
          doctor.status = "ONLINE";
        }

        onlineDoctors.set(data.doctorId, doctor);

        // إعلام الجميع بانتهاء المحادثة
        io.to(data.chatRoomId).emit("chat:ended", {
          message: "انتهت المحادثة",
        });

        // تحديث قائمة الدكاترة
        io.emit("doctors:updated", getDoctorsList());
      }
    });
    // 9. قطع الاتصال
    // =============================================
    socket.on("disconnect", async () => {
      const userId = (socket as any).userId;
      const userType = (socket as any).userType;
      if (userId) {
        await prisma.user.update({
          where: { id: userId },
          data: { lastSeen: new Date(), status: "OFFLINE" },
        });
        if (userType === "DOCTOR") {
          if (userId && onlineDoctors.has(userId)) {
            onlineDoctors.delete(userId);
            io.emit("doctor-update", getDoctorsList());
            console.log(`🔴 Doctor disconnected: ${userId}`);
          }
        }
      }

      console.log("🔴 Client disconnected:", socket.id);
    });
  });
  return io;
}

export function getDoctorsBySpecialties(specializations: string[]) {
  const doctors = [];
  for (const [id, doctor] of onlineDoctors.entries()) {
    if (
      specializations.includes(doctor.specialization) &&
      doctor.status === "ONLINE" &&
      doctor.patients.length < doctor.maxPatients
    ) {
      doctors.push({
        doctorId: id,
        name: doctor.name,
        specialization: doctor.specialization,
        status: doctor.status,
        currentPatients: doctor.patients.length,
        maxPatients: doctor.maxPatients,
      });
    }
  }
  return doctors;
}
export function getDoctorsList() {
  const doctors = [];
  for (const [id, doctor] of onlineDoctors.entries()) {
    doctors.push({
      doctorId: id,
      name: doctor.name,
      specialization: doctor.specialization,
      status: doctor.status,
      currentPatients: doctor.patients.length,
      maxPatients: doctor.maxPatients,
      lastSeen: doctor.lastSeen,
    });
  }
  return doctors;
}
function getAllAvailableDoctors() {
  const doctors = [];
  for (const [id, doctor] of onlineDoctors.entries()) {
    if (
      doctor.status === "ONLINE" &&
      doctor.patients.length < doctor.maxPatients
    ) {
      doctors.push({
        doctorId: id,
        name: doctor.name,
        specialization: doctor.specialization,
        status: doctor.status,
        currentPatients: doctor.patients.length,
        maxPatients: doctor.maxPatients,
      });
    }
  }
  return doctors;
}
export type OnlineDoctorType = {
  socketId: string;
  doctorId: string;
  name: string;
  specialization: string;
  status: "ONLINE" | "OFFLINE" | "BUSY";
  patients: string[];
  maxPatients: number;
  pendingRequests?: pendingRequestType[];
  lastSeen?: Date;
};
export type pendingRequestType = {
  requestId: string;
  patientId: string;
  patientName: string;
  diseases: string[];
  symptoms: string;
  patientSocketId: string;
  createdAt: number;
};
export type socketDoctorType = {
  doctorId: string;
  name: string;
  specialization: string;
  maxPatients?: number;
};
export type RequestChatType = {
  doctorId: string;
  patientId: string;
  patientName: string;
  diseases: string[];
  symptoms: string;
  createdAt: number;
};
export type requestAcceptType = {
  doctorId: string;
  patientId: string;
  requestId: string;
};
export type requestRejectedType = {
  doctorId: string;
  requestId: string;
};
export type messageInfo = {
  chatRoomId: string;
  message: string;
  senderId: string;
  senderName: string;
  senderType: "PATIENT" | "DOCTOR";
  timestamp: Date;
};
export type chatEndType = {
  chatRoomId: string;
  patientId: string;
  doctorId: string;
};
export type disconnectType = {
  userId: string;
  userType: "PATIENT" | "DOCTOR";
};
