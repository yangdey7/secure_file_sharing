// middlewares/uploadValidation.js
const multer = require('multer');
const { fromBuffer } = require('file-type'); // npm i file-type
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

// storage uses memory so we can scan bytes
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

const ALLOWED_MIMES = new Set([
  'image/png','image/jpeg','application/pdf','text/plain'
]);

async function validateFile(req, res, next) {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    // Check magic bytes - detect content
    const ft = await fromBuffer(file.buffer);
    if (!ft || !ALLOWED_MIMES.has(ft.mime)) {
      return res.status(400).json({ error: 'Unsupported file type' });
    }

    // Example: save to disk temporarily for AV scanning
    const tmpName = `/tmp/upload-${crypto.randomBytes(8).toString('hex')}.${ft.ext}`;
    await fs.writeFile(tmpName, file.buffer, { mode: 0o600 });

    // TODO: call AV scanner here (see below)
    // Example: if using clamdscan (spawn/exec clamscan/clamdscan)
    // if infected -> delete file and return 400

    // attach safe storage info for controller
    req.safeFile = {
      path: tmpName,
      ext: ft.ext,
      mime: ft.mime,
      size: file.size,
      originalname: file.originalname,
    };

    next();
  } catch (err) {
    console.error('upload validation error', err);
    return res.status(500).json({ error: 'Upload validation failed' });
  }
}

module.exports = {
  uploadMiddleware: upload.single('file'),
  validateFile,
};
