import dotenv from "dotenv";
import type { Server as HttpServer } from "http";
import { prisma } from "../Utils/prisma";
import seedAdmins from "../prisma/seeds/admin.seed";
dotenv.config();
export default async function startServer(httpServer: HttpServer) {
  try {
    await seedAdmins();
    httpServer.listen(process.env.PORT, () => {
      console.log(`server listening on port ${process.env.PORT}`);
    });
  } catch (err) {
    console.log("❌ Failed to start server:", err);
  }
}
export const stopServer = () => {
  process.on("SIGTERM", async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};
