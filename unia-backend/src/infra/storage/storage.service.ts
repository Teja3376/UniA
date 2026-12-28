import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getAppConfig } from '@/config/configuration';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

// Neon object storage. Endpoint, region and keys come from the AWS_* env vars.
@Injectable()
export class StorageService {
  private readonly s3 = new S3Client({ forcePathStyle: true });
  private readonly bucket: string;

  constructor(config: ConfigService) {
    this.bucket = getAppConfig(config).storage.bucket;
  }

  // Uploads every file under localDir to <prefix>/<relative path>.
  async uploadDir(localDir: string, prefix: string): Promise<number> {
    const entries = await readdir(localDir, { recursive: true, withFileTypes: true });
    const files = entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
    for (const file of files) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: `${prefix}/${relative(localDir, file).split('\\').join('/')}`,
          Body: await readFile(file),
          ContentType: CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
        }),
      );
    }
    return files.length;
  }

  async exists(key: string): Promise<boolean> {
    return this.s3
      .send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }))
      .then(() => true)
      .catch((error: { $metadata?: { httpStatusCode?: number } }) => {
        if (error.$metadata?.httpStatusCode === 404) return false;
        throw error; // storage being down is not the same as a missing file
      });
  }

  // A short-lived link the browser can open directly.
  signedUrl(key: string, downloadName?: string): Promise<string> {
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: downloadName ? `attachment; filename="${downloadName}"` : undefined,
      }),
      { expiresIn: 300 },
    );
  }
}
