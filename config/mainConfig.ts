import cors from "cors";
import { config } from "dotenv";
import express, { Express, json, urlencoded } from "express";
import { createWriteStream, existsSync, mkdirSync } from "fs";
import helmet from "helmet";
import morgan from "morgan";
import { join } from "path";
import { DIRNAME } from "../server";
export function mainConfig(server: Express) {
  config();
  server.use(json());
  server.use(urlencoded({ extended: true })); //لتحليل form data
  server.use(cors());
  server.use("/assets", express.static(join(DIRNAME, "uploads")));
  // ==================== Helmet للأمان ====================
  server.use(
    helmet({
      // تكوين Helmet لحل مشاكل CSP مع بعض المكتبات
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
      crossOriginEmbedderPolicy: false, // مهم لبعض APIs
    })
  );

  // ==================== Morgan للـ Logging ====================
  // إنشاء مجلد للـ logs إذا لم يكن موجوداً
  const logsDir = join(DIRNAME, "logs");
  if (!existsSync(logsDir)) {
    mkdirSync(logsDir, { recursive: true });
  }

  // إنشاء stream للكتابة في ملف
  const accessLogStream = createWriteStream(
    join(DIRNAME, "logs", "access.log"),
    { flags: "a" } // 'a' يعني append (إضافة)
  );

  server.use(morgan("dev"));

  server.use(
    morgan(":method :url :status :res[content-length] - :response-time ms", {
      stream: accessLogStream,
    })
  );
}
