import { imagekit } from "../../config/imagekit.js";
import { env } from "../../config/env.js";
import { Errors } from "../../shared/errors/AppError.js";

export class MediaService {
  getProducerUploadAuth(producerId: string) {
    if (!imagekit) {
      return {
        configured: false,
        folder: `/producers/${producerId}`,
        publicKey: env.IMAGEKIT_PUBLIC_KEY ?? "",
        urlEndpoint: env.IMAGEKIT_URL_ENDPOINT ?? ""
      };
    }
    const auth = imagekit.getAuthenticationParameters();
    return {
      configured: true,
      ...auth,
      folder: `/producers/${producerId}`,
      publicKey: env.IMAGEKIT_PUBLIC_KEY,
      urlEndpoint: env.IMAGEKIT_URL_ENDPOINT,
      maxFileSizeBytes: 2 * 1024 * 1024
    };
  }

  getPublicScanUploadAuth() {
    if (!imagekit) {
      return {
        configured: false,
        folder: "/scans",
        maxFileSizeBytes: 1024 * 1024
      };
    }
    const auth = imagekit.getAuthenticationParameters();
    return {
      configured: true,
      ...auth,
      folder: "/scans",
      publicKey: env.IMAGEKIT_PUBLIC_KEY,
      urlEndpoint: env.IMAGEKIT_URL_ENDPOINT,
      maxFileSizeBytes: 1024 * 1024
    };
  }

  async deleteProducerFile(producerId: string, fileId: string): Promise<void> {
    if (!imagekit) return;
    const details = await imagekit.getFileDetails(fileId);
    if (!details.filePath?.startsWith(`/producers/${producerId}`)) {
      throw Errors.forbidden("errors.media_not_owned");
    }
    await imagekit.deleteFile(fileId);
  }

  async deleteScanFile(fileId: string): Promise<void> {
    if (!imagekit) return;
    await imagekit.deleteFile(fileId);
  }
}

export const mediaService = new MediaService();
