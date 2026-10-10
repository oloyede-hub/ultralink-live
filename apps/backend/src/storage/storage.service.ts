import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

export interface StorageFile {
  buffer: Buffer;
  mimeType?: string;
}

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private client: SupabaseClient | null = null;
  private readonly bucketName: string;
  private readonly workspaceLogoBucket: string;
  private readonly memoryStore = new Map<string, StorageFile>();

  constructor(private readonly config: ConfigService) {
    this.bucketName =
      this.config.get<string>('SUPABASE_STORAGE_BUCKET') || 'clinical-cases';
    this.workspaceLogoBucket =
      this.config.get<string>('SUPABASE_WORKSPACE_LOGO_BUCKET') ||
      'workspace-logos';

    const supabaseUrl =
      this.config.get<string>('SUPABASE_URL') || process.env.SUPABASE_URL;
    const supabaseKey =
      this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY') ||
      this.config.get<string>('SUPABASE_KEY') ||
      this.config.get<string>('SUPABASE_ANON_KEY') ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_KEY ||
      process.env.SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseKey) {
      this.client = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false },
      });
    }
  }

  async checkIntegration() {
    if (!this.client) return 'Memory fallback';
    const { data, error } = await this.client.storage.getBucket(
      this.bucketName,
    );
    if (error || !data) throw new Error('Storage check failed');
    return 'Reachable';
  }

  async onModuleInit() {
    if (this.client) {
      this.logger.log(
        `Initializing Supabase Storage client with bucket: "${this.bucketName}"`,
      );
      await this.ensureBucket();
      await this.ensureWorkspaceLogoBucket();
    } else {
      this.logger.warn(
        `SUPABASE_URL or key not provided. StorageService is using in-memory storage fallback. No local disk files will be created.`,
      );
    }
  }

  /**
   * Ensure bucket exists; if not, attempt to create it.
   */
  async ensureBucket(): Promise<void> {
    if (!this.client) return;
    try {
      const { data: bucket, error: getError } =
        await this.client.storage.getBucket(this.bucketName);

      if (getError || !bucket) {
        this.logger.log(
          `Bucket "${this.bucketName}" not found. Creating private bucket...`,
        );
        const { error: createError } = await this.client.storage.createBucket(
          this.bucketName,
          {
            public: false,
          },
        );
        if (createError) {
          this.logger.warn(
            `Could not auto-create bucket "${this.bucketName}": ${createError.message}. Ensure it is created in Supabase Dashboard.`,
          );
        } else {
          this.logger.log(`Bucket "${this.bucketName}" created successfully.`);
        }
      }
    } catch (err) {
      this.logger.warn(
        `Bucket existence check failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private async ensureWorkspaceLogoBucket(): Promise<void> {
    if (!this.client) return;

    const { data: bucket, error } = await this.client.storage.getBucket(
      this.workspaceLogoBucket,
    );
    if (!error && bucket) return;

    const { error: createError } = await this.client.storage.createBucket(
      this.workspaceLogoBucket,
      { public: true, fileSizeLimit: 5 * 1024 * 1024 },
    );
    if (createError) {
      this.logger.warn(
        `Could not create public workspace logo bucket "${this.workspaceLogoBucket}": ${createError.message}`,
      );
    }
  }

  async uploadWorkspaceLogo(buffer: Buffer, mimeType: string): Promise<string> {
    if (!this.client) {
      throw new Error(
        'Supabase storage is required to upload workspace logos.',
      );
    }

    const extensionByMimeType: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    const extension = extensionByMimeType[mimeType];
    if (!extension) throw new Error('Unsupported workspace logo image type.');

    const fileKey = `${randomUUID()}.${extension}`;
    const { error } = await this.client.storage
      .from(this.workspaceLogoBucket)
      .upload(fileKey, buffer, { contentType: mimeType, upsert: false });
    if (error)
      throw new Error(`Failed to upload workspace logo: ${error.message}`);

    return this.client.storage
      .from(this.workspaceLogoBucket)
      .getPublicUrl(fileKey).data.publicUrl;
  }

  async uploadAvatar(
    userId: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    if (!this.client)
      throw new Error('Profile photo storage is not configured.');
    const extension = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    }[mimeType];
    if (!extension) throw new Error('Unsupported profile image type.');
    const key = `avatars/${userId}/${randomUUID()}.${extension}`;
    const bucket = this.client.storage.from(this.workspaceLogoBucket);
    const { error } = await bucket.upload(key, buffer, {
      contentType: mimeType,
      upsert: false,
    });
    if (error) throw new Error('Profile photo upload failed.');
    return bucket.getPublicUrl(key).data.publicUrl;
  }

  async removeAvatar(userId: string, url: string | null): Promise<void> {
    if (!this.client || !url) return;
    const bucket = this.client.storage.from(this.workspaceLogoBucket);
    const prefix = bucket.getPublicUrl(`avatars/${userId}/`).data.publicUrl;
    if (!url.startsWith(prefix)) return;
    const filename = url.slice(prefix.length);
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) return;
    const { error } = await bucket.remove([`avatars/${userId}/${filename}`]);
    if (error) this.logger.warn('Unable to remove a replaced profile photo.');
  }

  /**
   * Uploads a file buffer directly to Supabase Storage (or memory fallback).
   */
  async upload(
    fileKey: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    if (this.client) {
      const { error } = await this.client.storage
        .from(this.bucketName)
        .upload(fileKey, buffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (error) {
        this.logger.error(
          `Supabase upload error for key "${fileKey}": ${error.message}`,
        );
        throw new Error(`Failed to upload to storage: ${error.message}`);
      }
    } else {
      this.memoryStore.set(fileKey, { buffer, mimeType });
    }

    return fileKey;
  }

  /**
   * Downloads a file from Supabase Storage (or memory fallback).
   */
  async download(fileKey: string): Promise<StorageFile> {
    if (this.client) {
      const { data, error } = await this.client.storage
        .from(this.bucketName)
        .download(fileKey);

      if (error || !data) {
        // Check memory store in case of mixed testing
        if (this.memoryStore.has(fileKey)) {
          return this.memoryStore.get(fileKey)!;
        }
        return await this.fallbackLegacyFile(fileKey);
      }

      const arrayBuffer = await data.arrayBuffer();
      return {
        buffer: Buffer.from(arrayBuffer),
        mimeType: data.type || undefined,
      };
    }

    const stored = this.memoryStore.get(fileKey);
    if (!stored) {
      return await this.fallbackLegacyFile(fileKey);
    }
    return stored;
  }

  private async fallbackLegacyFile(fileKey: string): Promise<StorageFile> {
    try {
      const { readFile } = await import('node:fs/promises');
      const path = await import('node:path');
      const legacyPath = path.join(
        process.cwd(),
        'storage',
        'clinical-cases',
        fileKey,
      );
      const buffer = await readFile(legacyPath);
      return { buffer };
    } catch {
      throw new NotFoundException('Attachment file not found in storage.');
    }
  }

  /**
   * Deletes a single file from Supabase Storage (or memory fallback).
   */
  async delete(fileKey: string): Promise<void> {
    if (this.client) {
      const { error } = await this.client.storage
        .from(this.bucketName)
        .remove([fileKey]);
      if (error) {
        this.logger.warn(
          `Failed to delete "${fileKey}" from Supabase: ${error.message}`,
        );
      }
    }
    this.memoryStore.delete(fileKey);
  }

  /**
   * Deletes multiple files from Supabase Storage (or memory fallback).
   */
  async deleteMany(fileKeys: string[]): Promise<void> {
    if (fileKeys.length === 0) return;

    if (this.client) {
      const { error } = await this.client.storage
        .from(this.bucketName)
        .remove(fileKeys);
      if (error) {
        this.logger.warn(
          `Failed to delete files from Supabase: ${error.message}`,
        );
      }
    }

    for (const key of fileKeys) {
      this.memoryStore.delete(key);
    }
  }

  /**
   * Checks whether a file exists in Supabase Storage or memory fallback.
   */
  async exists(fileKey: string): Promise<boolean> {
    if (this.client) {
      const { data, error } = await this.client.storage
        .from(this.bucketName)
        .list('', { search: fileKey });
      if (!error && data && data.some((item) => item.name === fileKey)) {
        return true;
      }
    }
    return this.memoryStore.has(fileKey);
  }
}
