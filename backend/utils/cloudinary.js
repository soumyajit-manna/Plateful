import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const requireCloudinaryCredentials = () => {
  const missingCredentials = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ].filter((name) => !process.env[name]);

  if (missingCredentials.length > 0) {
    throw new Error(
      `Missing Cloudinary configuration: ${missingCredentials.join(", ")}`,
    );
  }
};

export const uploadFoodImage = (buffer) =>
  new Promise((resolve, reject) => {
    try {
      requireCloudinaryCredentials();
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: "plateful/foods", resource_type: "image" },
        (error, result) => {
          if (error) {
            reject(error);
          } else if (!result) {
            reject(new Error("Cloudinary returned no upload result"));
          } else {
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
            });
          }
        },
      );
      uploadStream.end(buffer);
    } catch (error) {
      reject(error);
    }
  });

export const deleteFoodImage = async (publicId) => {
  requireCloudinaryCredentials();
  const result = await cloudinary.uploader.destroy(publicId);
  if (result.result === "error") {
    throw new Error(`Cloudinary could not delete image ${publicId}`);
  }
};
