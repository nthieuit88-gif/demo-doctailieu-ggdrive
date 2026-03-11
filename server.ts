import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import { google } from "googleapis";
import stream from "stream";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Configure multer for memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Google Drive API setup
const getDriveService = () => {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!clientEmail || !privateKey) {
    throw new Error("Chưa cấu hình GOOGLE_CLIENT_EMAIL hoặc GOOGLE_PRIVATE_KEY trong biến môi trường.");
  }

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey,
    },
    scopes: ["https://www.googleapis.com/auth/drive.file"],
  });

  return google.drive({ version: "v3", auth });
};

async function startServer() {
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // API Route for file upload - Đặt trước Vite middleware
  app.post("/api/upload", upload.single("file"), async (req, res) => {
    console.log("Received upload request");
    try {
      if (!req.file) {
        console.log("No file in request");
        return res.status(400).json({ error: "Không có file nào được tải lên." });
      }

      const folderId = req.body.folderId || process.env.GOOGLE_DRIVE_FOLDER_ID;
      if (!folderId) {
        console.log("No folder ID");
        return res.status(400).json({ error: "Không tìm thấy ID thư mục Google Drive." });
      }

      const drive = getDriveService();
      const bufferStream = new stream.PassThrough();
      bufferStream.end(req.file.buffer);

      // Upload to Google Drive
      const response = await drive.files.create({
        requestBody: {
          name: req.file.originalname,
          parents: [folderId],
        },
        media: {
          mimeType: req.file.mimetype,
          body: bufferStream,
        },
        fields: "id, name, webViewLink",
      });

      console.log("Upload successful");
      res.json({ success: true, file: response.data });
    } catch (error: any) {
      console.error("Lỗi tải lên Drive:", error);
      res.status(500).json({ error: error.message || "Lỗi không xác định khi tải lên Google Drive." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
