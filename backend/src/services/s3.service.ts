import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/env';
import { logger } from '../config/logger';

const supabase = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_KEY
);

export class S3Service {
  private readonly bucket = config.SUPABASE_BUCKET;

  async uploadPdf(
    buffer: Buffer,
    originalName: string,
    userId: string
  ): Promise<{ s3Key: string; s3Url: string }> {
    const ext = originalName.split('.').pop()?.toLowerCase() ?? 'pdf';
    const s3Key = `uploads/${userId}/${uuidv4()}.${ext}`;

    const { error } = await supabase.storage
      .from(this.bucket)
      .upload(s3Key, buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (error) {
      logger.error('[Supabase] Upload failed', { error });
      throw new Error(`Upload failed: ${error.message}`);
    }

    const { data } = supabase.storage
      .from(this.bucket)
      .getPublicUrl(s3Key);

    const s3Url = data.publicUrl;

    logger.info(`[Supabase] Uploaded ${s3Key}`);
    return { s3Key, s3Url };
  }

  async deletePdf(s3Key: string): Promise<void> {
    const { error } = await supabase.storage
      .from(this.bucket)
      .remove([s3Key]);

    if (error) {
      logger.warn('[Supabase] Delete failed', { error });
    }

    logger.info(`[Supabase] Deleted ${s3Key}`);
  }

  async getPresignedUrl(s3Key: string, expiresInSeconds = 3600): Promise<string> {
    const { data, error } = await supabase.storage
      .from(this.bucket)
      .createSignedUrl(s3Key, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(`Failed to generate signed URL: ${error?.message}`);
    }

    return data.signedUrl;
  }
}

export const s3Service = new S3Service();