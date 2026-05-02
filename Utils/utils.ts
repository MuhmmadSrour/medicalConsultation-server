import { config } from "dotenv";
import { Response } from "express";
import fs from "fs";
import path from "path";
type TypeError = {
  err: any;
  res: Response;
};
type TypeSuccess = {
  res: Response;
  status: number;
  data?: any;
  count?: number;
  message?: string;
  pagination?: {};
};
config();

export function handleStatus({
  res,
  data,
  count,
  pagination,
  status,
  message,
}: TypeSuccess) {
  if (status == 500) {
    return res.status(status).json({ message: message || "SERVER ERROR" });
  }
  if (status == 200 || status == 201) {
    return res.status(status).json({
      message: message || "success",
      materials: { data, count, pagination },
    });
  } else {
    return res.status(status).json({ message: message || "error" });
  }
}
export function handleError({ err, res }: TypeError) {
  res.status(500).json({ message: err.message || "SERVER ERROR" });
}
// دالة لإنشاء المجلدات إذا غير موجودة
export function ensureUploadDirs() {
  const directories = [
    path.join(__dirname, "../upload/profiles"),
    path.join(__dirname, "../upload/certificates"),
    path.join(__dirname, "../upload/documents"),
  ];
  directories.forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

export function getAssetsUrl() {
  return process.env.NODE_ENV == "DEV"
    ? process.env.DEV_ASSETS_URL
    : process.env.ASSETS_URL;
}
