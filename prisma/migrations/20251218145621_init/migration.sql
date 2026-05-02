-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'PATIENT', 'DOCTOR');

-- CreateEnum
CREATE TYPE "constantType" AS ENUM ('cardiovascular', 'respiratory', 'endocrine', 'neurological', 'autoimmune', 'other');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('male', 'female');

-- CreateEnum
CREATE TYPE "IdentityDocumentType" AS ENUM ('passport', 'national_id');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "BloodType" AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('EMAIL', 'SMS', 'PUSH', 'IN_APP');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('UNREAD', 'READ', 'ARCHIVED', 'DELETED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "type" "UserRole" NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "profileImage" TEXT,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "doctorInfoId" TEXT NOT NULL,
    "patientInfoId" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_notification" (
    "id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'IN_APP',
    "title" TEXT,
    "message" TEXT,
    "data" JSONB,
    "status" "NotificationStatus" NOT NULL DEFAULT 'UNREAD',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "userId" TEXT NOT NULL,

    CONSTRAINT "user_notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_info" (
    "id" TEXT NOT NULL,
    "bloodType" "BloodType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Doctor_info" (
    "id" TEXT NOT NULL,
    "specialization" TEXT NOT NULL,
    "consultationFee" DOUBLE PRECISION NOT NULL,
    "yearsOfExperience" INTEGER NOT NULL,
    "bio" TEXT NOT NULL,
    "verificationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Doctor_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Doctor_Verification" (
    "id" TEXT NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "identityDocumentId" TEXT NOT NULL,
    "doctorInfoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "certificateImages" TEXT[],

    CONSTRAINT "Doctor_Verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity_documents" (
    "id" TEXT NOT NULL,
    "documentType" "IdentityDocumentType" NOT NULL,
    "documentImage" TEXT NOT NULL,
    "documentNumber" TEXT NOT NULL,
    "verificationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identity_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PatientDiseases" (
    "id" TEXT NOT NULL,
    "patientInfoId" TEXT NOT NULL,
    "diseaseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PatientDiseases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "constants" (
    "id" TEXT NOT NULL,
    "constant_type" "constantType" NOT NULL,
    "name_constant" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "constants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_doctorInfoId_key" ON "users"("doctorInfoId");

-- CreateIndex
CREATE UNIQUE INDEX "users_patientInfoId_key" ON "users"("patientInfoId");

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_info_verificationId_key" ON "Doctor_info"("verificationId");

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_Verification_identityDocumentId_key" ON "Doctor_Verification"("identityDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_Verification_doctorInfoId_key" ON "Doctor_Verification"("doctorInfoId");

-- CreateIndex
CREATE UNIQUE INDEX "PatientDiseases_diseaseId_patientInfoId_key" ON "PatientDiseases"("diseaseId", "patientInfoId");

-- CreateIndex
CREATE UNIQUE INDEX "constants_constant_type_name_constant_key" ON "constants"("constant_type", "name_constant");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_doctorInfoId_fkey" FOREIGN KEY ("doctorInfoId") REFERENCES "Doctor_info"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_patientInfoId_fkey" FOREIGN KEY ("patientInfoId") REFERENCES "patient_info"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_notification" ADD CONSTRAINT "user_notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doctor_info" ADD CONSTRAINT "Doctor_info_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "Doctor_Verification"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doctor_Verification" ADD CONSTRAINT "Doctor_Verification_identityDocumentId_fkey" FOREIGN KEY ("identityDocumentId") REFERENCES "identity_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatientDiseases" ADD CONSTRAINT "PatientDiseases_diseaseId_fkey" FOREIGN KEY ("diseaseId") REFERENCES "constants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatientDiseases" ADD CONSTRAINT "PatientDiseases_patientInfoId_fkey" FOREIGN KEY ("patientInfoId") REFERENCES "patient_info"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
