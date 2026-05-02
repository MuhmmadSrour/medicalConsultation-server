import { Request, Response } from "express";
import { prisma } from "../../Utils/prisma";
import { handleError, handleStatus } from "../../Utils/utils";

export const Home = async ({ req, res }: { req: Request; res: Response }) => {
  try {
    const usersCount = await prisma.user.count({
      where: { type: { not: "ADMIN" } },
    });
    const doctorsCount = await prisma.user.count({
      where: { type: "DOCTOR" },
    });
    const patientsCount = await prisma.user.count({
      where: { type: "PATIENT" },
    });
    const now = new Date();
    // آخر شهر (30 يوم)
    const lastMonthStart = new Date(now);
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

    const lastMonthUsers = await prisma.user.count({
      where: {
        type: { not: "ADMIN" },
        createdAt: { gte: lastMonthStart },
      },
    });

    const lastMonthDoctors = await prisma.user.count({
      where: {
        type: "DOCTOR",
        createdAt: { gte: lastMonthStart },
      },
    });

    const lastMonthPatients = await prisma.user.count({
      where: {
        type: "PATIENT",
        createdAt: { gte: lastMonthStart },
      },
    });

    // 🔴 آخر ربع (3 أشهر)
    const lastQuarterStart = new Date(now);
    lastQuarterStart.setMonth(lastQuarterStart.getMonth() - 3);

    const lastQuarterUsers = await prisma.user.count({
      where: {
        type: { not: "ADMIN" },
        createdAt: { gte: lastQuarterStart },
      },
    });
    const lastQuarterDoctors = await prisma.user.count({
      where: {
        type: "DOCTOR",
        createdAt: { gte: lastQuarterStart },
      },
    });
    const lastQuarterPatients = await prisma.user.count({
      where: {
        type: "PATIENT",
        createdAt: { gte: lastQuarterStart },
      },
    });

    // 🔴 آخر سنة
    const lastYearStart = new Date(now);
    lastYearStart.setFullYear(lastYearStart.getFullYear() - 1);

    const lastYearUsers = await prisma.user.count({
      where: {
        type: { not: "ADMIN" },
        createdAt: { gte: lastYearStart },
      },
    });
    const lastYearDoctors = await prisma.user.count({
      where: {
        type: "DOCTOR",
        createdAt: { gte: lastYearStart },
      },
    });
    const lastYearPatients = await prisma.user.count({
      where: {
        type: "PATIENT",
        createdAt: { gte: lastYearStart },
      },
    });
    // 🔴 الخيار الأفضل: معالجة البيانات لتعطي النتيجة المطلوبة
    const getMonthlyStats = async () => {
      const months = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      const result = [];

      for (let i = 5; i >= 0; i--) {
        const targetDate = new Date();
        targetDate.setMonth(targetDate.getMonth() - i);

        const monthName = months[targetDate.getMonth()];
        const year = targetDate.getFullYear();

        // تاريخ بداية ونهاية الشهر
        const startOfMonth = new Date(year, targetDate.getMonth(), 1);
        const endOfMonth = new Date(year, targetDate.getMonth() + 1, 0);

        // عد المرضى لهذا الشهر
        const patients = await prisma.user.count({
          where: {
            type: "PATIENT",
            createdAt: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
        });

        // عد الأطباء لهذا الشهر
        const doctors = await prisma.user.count({
          where: {
            type: "DOCTOR",
            createdAt: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
        });

        result.push({
          month: monthName,
          Patients: patients,
          Doctors: doctors,
        });
      }

      return result;
    };

    const monthlyStats = await getMonthlyStats();

    const lastRegisteration = await prisma.user.findMany({
      take: 4,
      orderBy: { createdAt: "desc" },
      where: { type: { not: "ADMIN" }, isActive: true },
      select: {
        firstName: true,
        lastName: true,
        email: true,
        type: true,
        profileImage: true,
        createdAt: true,
      },
    });
    const pendingRequest = await prisma.user.findMany({
      where: { type: "DOCTOR" },
      select: {
        firstName: true,
        lastName: true,
        profileImage: true,
        type: true,
        gender: true,
        createdAt: true,
        doctorInfo: {
          select: {
            specialization: true,
            yearsOfExperience: true,
            verification: {
              where: { status: "PENDING" },
              select: {
                status: true,
                rejectionReason: true,
              },
            },
          },
        },
      },
      take: 4,
      orderBy: { createdAt: "desc" },
    });
    const pendingRequestCount = await prisma.user.count({
      where: { type: "DOCTOR" },
    });
    return handleStatus({
      res,
      status: 200,
      data: {
        usersCount,
        doctorsCount,
        patientsCount,
        lastRegisteration,
        pendingRequest,
        pendingRequestCount,
        lastMonth: {
          users: lastMonthUsers,
          doctors: lastMonthDoctors,
          patients: lastMonthPatients,
        },
        lastQuarter: {
          users: lastQuarterUsers,
          doctors: lastQuarterDoctors,
          patients: lastQuarterPatients,
        },
        lastYear: {
          users: lastYearUsers,
          doctors: lastYearDoctors,
          patients: lastYearPatients,
        },
        last6Months: monthlyStats,
      },
    });
  } catch (err) {
    return handleError({ err, res });
  }
};
