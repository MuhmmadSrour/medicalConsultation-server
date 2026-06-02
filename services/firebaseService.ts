import admin from "firebase-admin";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { prisma } from "../Utils/prisma";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serviceAccountPath = path.join(
  __dirname,
  "../../../Medical-consultation-platform/server/serviceAccount.json",
);
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf-8"));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
  });
}

// ✅ إرسال إشعار لمستخدم معين
export async function sendPushNotification(
  userId: string,
  title: string,
  body: string,
  data: Record<string, string> = {},
): Promise<SendNotificationResult> {
  try {
    // 1. جلب Tokens المستخدم
    const tokens = await prisma.notificationToken.findMany({
      where: { userId },
      select: { token: true },
    });

    if (tokens.length === 0) {
      console.log(`❌ No tokens found for user ${userId}`);
      return { success: false, message: "No tokens found" };
    }

    const tokenList = tokens.map((t) => t.token);

    // 2. تحضير الإشعار
    const message: admin.messaging.MulticastMessage = {
      notification: { title, body },
      data: { clickAction: data.clickAction || "/", ...data },
      tokens: tokenList,
    };

    // 3. إرسال عبر Firebase
    const response = await admin.messaging().sendEachForMulticast(message);

    console.log(`✅ Sent ${response.successCount} notifications`);

    // 4. حذف الـ Tokens الفاشلة
    if (response.failureCount > 0) {
      const failedTokens: string[] = [];
      response.responses.forEach(
        (resp: admin.messaging.SendResponse, idx: number) => {
          if (!resp.success) {
            failedTokens.push(tokenList[idx]);
          }
        },
      );

      if (failedTokens.length > 0) {
        await prisma.notificationToken.deleteMany({
          where: { token: { in: failedTokens } },
        });
        console.log(`🗑️ Deleted ${failedTokens.length} failed tokens`);
      }
    }

    return { success: true, response };
  } catch (error) {
    console.error("❌ Failed to send notification:", error);
    return { success: false, error: String(error) };
  }
}

// ✅ إرسال إشعار لمستخدمين متعددين (Broadcast)
export async function sendBroadcastNotification(
  userIds: string[],
  title: string,
  body: string,
  data: Record<string, string> = {},
): Promise<SendNotificationResult> {
  try {
    const tokens = await prisma.notificationToken.findMany({
      where: { userId: { in: userIds } },
      select: { token: true },
    });

    if (tokens.length === 0) {
      return { success: false, message: "No tokens found" };
    }

    const message: admin.messaging.MulticastMessage = {
      notification: { title, body },
      data: { clickAction: data.clickAction || "/", ...data },
      tokens: tokens.map((t) => t.token),
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`✅ Broadcast: ${response.successCount}/${tokens.length}`);

    return { success: true, response };
  } catch (error) {
    console.error("❌ Broadcast failed:", error);
    return { success: false, error: String(error) };
  }
}
// ✅ تعريف النوع هنا مباشرة (أو استورده من ملف types)
export type SendNotificationResult = {
  success: boolean;
  message?: string;
  response?: admin.messaging.BatchResponse;
  error?: string;
};
