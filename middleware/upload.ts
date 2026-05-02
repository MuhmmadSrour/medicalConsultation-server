import { existsSync, mkdirSync } from "fs";
import multer, { diskStorage } from "multer";
import { join, default as path } from "path";
import { DIRNAME } from "../server";

export function createMulter({
  folder,
  dirname = "images",
}: {
  dirname?: string;
  folder: string;
}) {
  const storage = diskStorage({
    destination(req, file, cb) {
      let dir = existsSync(join(DIRNAME, "uploads", dirname, folder));
      console.log(dir);
      if (!dir) {
        mkdirSync(join(DIRNAME, "uploads", dirname, folder), {
          recursive: true,
        });
      }
      cb(null, join(DIRNAME, "uploads", dirname, folder));
    },
    filename(req, file, cb) {
      // إنشاء اسم فريد للملف
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const fileExtension = path.extname(file.originalname);
      const fileName = file.fieldname + "-" + uniqueSuffix + fileExtension;
      cb(null, fileName);
    },
  });
  // فلترة الملفات
  const fileFilter = (req: any, file: any, cb: any) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("يسمح فقط بملفات الصور!"), false);
    }
  };

  const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB كحد أقصى
      files: 12, // 12 ملف كحد أقصى
    },
  });

  return upload;
}
