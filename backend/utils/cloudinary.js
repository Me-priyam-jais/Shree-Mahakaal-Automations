const { v2: cloudinary } = require("cloudinary");
const { AppError } = require("../middlewares/error");

let isConfigured = false;

const ensureCloudinaryConfigured = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      "Cloudinary is not configured. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your backend config.",
      500,
    );
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });
    isConfigured = true;
  }

  return cloudinary;
};

const uploadSingleImage = (file, folder) =>
  new Promise((resolve, reject) => {
    if (!file?.buffer) {
      return reject(new AppError("Image upload payload is invalid", 400));
    }

    const client = ensureCloudinaryConfigured();
    const stream = client.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          return reject(error || new AppError("Cloudinary upload failed", 500));
        }

        return resolve({
          public_id: result.public_id,
          url: result.secure_url,
        });
      },
    );

    stream.end(file.buffer);
  });

const uploadImages = async (files, folder) => {
  const safeFiles = Array.isArray(files) ? files.filter(Boolean) : [];

  if (!safeFiles.length) {
    return [];
  }

  return Promise.all(safeFiles.map((file) => uploadSingleImage(file, folder)));
};

const uploadImage = async (file, folder) => {
  if (!file) {
    return null;
  }

  return uploadSingleImage(file, folder);
};

module.exports = {
  uploadImage,
  uploadImages,
};
