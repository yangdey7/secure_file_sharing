const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { createScanner } = require('clamdjs');

// ============================
// 1. Initialize ClamAV Scanner
// ============================

// Use Unix socket from clamd.conf
const CLAMAV_SOCKET = '/var/run/clamav/clamd.ctl';

let clam;

try {
    clam = createScanner(CLAMAV_SOCKET); // connect via Unix socket
    console.log("✅ ClamAV scanner initialized (Unix socket).");
} catch (e) {
    console.log("⚠️ Warning: ClamAV not running. Virus scanning disabled.");
    clam = null;
}

// =======================================
// 2. Multer Storage: User-specific folder
// =======================================
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        let targetFolder = req.user._id.toString(); // default user folder

        if (req.body.folder) {
            targetFolder = path.join(req.user._id.toString(), req.body.folder);
        }

        const finalPath = path.join(__dirname, '../uploads', targetFolder);

        if (!fs.existsSync(finalPath)) {
            fs.mkdirSync(finalPath, { recursive: true });
        }

        cb(null, finalPath);
    },
    filename: function (req, file, cb) {
        const safeName = file.originalname
            .replace(/\s+/g, '_')
            .replace(/[^a-zA-Z0-9._-]/g, '');

        cb(null, Date.now() + '_' + safeName);
    }
});

// ====================================
// 3. File Type Validation (Strict)
// ====================================
const fileFilter = (req, file, cb) => {
    // Allowed extensions: images, PDFs, TXT, and MS Office files
    const allowed = /jpeg|jpg|png|pdf|txt|docx|pptx|xlsx/;
    const extname = allowed.test(path.extname(file.originalname).toLowerCase());

    // Map MIME types for additional file types
    const allowedMimes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "application/pdf",
        "text/plain",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // docx
        "application/vnd.openxmlformats-officedocument.presentationml.presentation", // pptx
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" // xlsx
    ];

    const mimetype = allowedMimes.includes(file.mimetype);

    if (mimetype && extname) return cb(null, true);
    cb(new Error("Only JPEG, PNG, PDF, TXT, DOCX, PPTX, and XLSX files are allowed"));
};


// =============================
// 4. Multer Upload Configuration
// =============================
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter
});

// ========================================
// 5. Virus Scan Middleware (Unix Socket)
// ========================================
const scanFile = async (req, res, next) => {
    // Skip if no file uploaded
    if (!req.file) return next();

    // Skip if ClamAV is not running
    if (!clam) {
        // console.log("⚠️ ClamAV offline → Skipping virus scan.");
        return next();
    }

    try {
        const result = await clam.scanFile(req.file.path);

        // Infected
        if (result.includes("FOUND")) {
            fs.unlinkSync(req.file.path); // delete infected file
            return res.status(400).json({
                error: "❌ File infected — upload rejected"
            });
        }

        // Clean
        return next();

    } catch (err) {
        console.error("ClamAV Scan Error:", err);

        return res.status(500).json({
            error: "Virus scan failed — ClamAV not responding"
        });
    }
};

module.exports = { upload, scanFile };
