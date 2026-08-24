import fs from 'fs';
import path from 'path';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export type AssetCategory = 'logo' | 'measurements' | 'orders';

const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'];
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit

export class AssetService {
  private getCategoryDir(category: AssetCategory): string {
    const dir = path.resolve(process.cwd(), 'assets', category);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  }

  /**
   * Validates file size, extension, and mime-type.
   */
  validateAsset(filename: string, mimeType: string, sizeBytes: number): void {
    const ext = path.extname(filename).toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new AppError(
        `Unsupported file extension (${ext}). Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`,
        ErrorCode.ASSET_ERROR,
        400
      );
    }

    if (mimeType && !ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase())) {
      throw new AppError(
        `Unsupported MIME type (${mimeType}). Only image files are permitted.`,
        ErrorCode.ASSET_ERROR,
        400
      );
    }

    if (sizeBytes > MAX_FILE_SIZE_BYTES) {
      throw new AppError(
        `File size (${(sizeBytes / (1024 * 1024)).toFixed(1)}MB) exceeds maximum 10MB limit.`,
        ErrorCode.ASSET_ERROR,
        400
      );
    }
  }

  /**
   * Saves a base64 encoded image string or buffer to local filesystem storage.
   */
  async saveBase64Asset(
    category: AssetCategory,
    base64Data: string,
    filenamePrefix: string
  ): Promise<string> {
    try {
      // Parse base64 header if present (e.g. data:image/png;base64,...)
      const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let mimeType = 'image/png';
      let buffer: Buffer;
      let ext = '.png';

      if (matches && matches.length === 3) {
        mimeType = matches[1];
        buffer = Buffer.from(matches[2], 'base64');
        if (mimeType.includes('jpeg') || mimeType.includes('jpg')) ext = '.jpg';
        if (mimeType.includes('svg')) ext = '.svg';
        if (mimeType.includes('webp')) ext = '.webp';
      } else {
        buffer = Buffer.from(base64Data, 'base64');
      }

      this.validateAsset(`${filenamePrefix}${ext}`, mimeType, buffer.length);

      const targetDir = this.getCategoryDir(category);
      const filename = `${filenamePrefix}_${Date.now()}${ext}`;
      const fullPath = path.join(targetDir, filename);

      await fs.promises.writeFile(fullPath, buffer);

      const relativePath = path.join('assets', category, filename).replace(/\\/g, '/');
      logger.info(`Asset saved: ${relativePath}`);
      return relativePath;
    } catch (err: any) {
      if (err instanceof AppError) throw err;
      logger.error('Failed to save asset:', err);
      throw new AppError(`Failed to save image asset: ${err.message}`, ErrorCode.ASSET_ERROR, 500);
    }
  }

  /**
   * Deletes an asset file safely from local disk.
   */
  async deleteAsset(relativePath: string): Promise<void> {
    if (!relativePath) return;

    try {
      const fullPath = path.resolve(process.cwd(), relativePath);
      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
        logger.info(`Asset deleted: ${relativePath}`);
      }
    } catch (err) {
      logger.error(`Failed to delete asset at ${relativePath}:`, err);
    }
  }
}

export const assetService = new AssetService();
