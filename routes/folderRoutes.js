const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const folderController = require("../controllers/folderController");

router.post("/create", protect, folderController.createFolder);

router.get("/", protect, folderController.getRootFolders);
router.get("/:id", protect, folderController.getFolderContents);

router.put("/rename/:id", protect, folderController.renameFolder);

router.delete("/:id", protect, folderController.deleteFolder);


module.exports = router;
