import { specializationToDiseasesMap } from "../../Utils/constant";
import { prisma } from "../../Utils/prisma";

export const seedConstant = async () => {
  try {
    const specializations = Object.keys(specializationToDiseasesMap);
    for (const specialization of specializations) {
      await prisma.constant.upsert({
        where: {
          key_value: {
            key: "specialization",
            value: specialization,
          },
        },
        update: {}, // لا تحديث إذا وجد
        create: {
          key: "specialization",
          value: specialization,
        },
      });
    }
    const allDiseases = new Set<string>();
    Object.values(specializationToDiseasesMap).forEach((diseases) => {
      diseases.forEach((disease) => allDiseases.add(disease.trim()));
    });
    for (const disease of allDiseases) {
      await prisma.constant.upsert({
        where: { key_value: { key: "disease", value: disease } },
        update: {},
        create: { key: "disease", value: disease },
      });
    }
    for (const [Specialization, disease] of Object.entries(
      specializationToDiseasesMap
    )) {
      await prisma.specializationDiseaseMap.upsert({
        where: { Specialization },
        update: { diseases: disease.map((d) => d.trim()) },
        create: {
          Specialization,
          diseases: disease.map((d) => d.trim()),
        },
      });
    }
  } catch (err) {
    console.log("❌ حدث خطأ أثناء زرع الأمراض المزمنة:", err);
  }
};
seedConstant();
export default seedConstant;
