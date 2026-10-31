const multer = require("multer");
const { AppError } = require("./error");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 6,
  },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype?.startsWith("image/")) {
      return callback(new AppError("Only image files are allowed", 400));
    }

    return callback(null, true);
  },
});

const productImageUpload = upload.array("imageFiles", 6);
const categoryImageUpload = upload.single("imageFile");

module.exports = {
  categoryImageUpload,
  productImageUpload,
};
