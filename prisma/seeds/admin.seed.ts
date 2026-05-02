import bcrypt from "bcrypt";
import { prisma } from "../../Utils/prisma";

export default async function seedAdmins() {
  try {
    const existingAdmin = await prisma.user.findFirst({
      where: {
        type: "ADMIN",
      },
    });
    if (existingAdmin) {
      console.log("superAdmin User already exists ");
      return;
    }

    const hashedPwd = await bcrypt.hash("admin123", 12);
    const createAdmin = await prisma.user.create({
      data: {
        type: "ADMIN",
        firstName: "muhmmad",
        lastName: "srour",
        email: "superAdmin@medical.com",
        password: hashedPwd,
        gender: "male",
        phoneNumber: "0967226041",
        dateOfBirth: new Date("1998-10-06"),
        emailVerified: true,
        notifications: {
          create: {
            type: "IN_APP",
            title: "notes",
            message: "you can create many admin ",
            status: "READ",
            isRead: true,
          },
        },
      },
      include: { notifications: true },
    });

    return createAdmin;
  } catch (error) {
    console.log("Error seeding admin:", error);
  }
}
