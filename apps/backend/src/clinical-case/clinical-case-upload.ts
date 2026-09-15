import {
  BadRequestException,
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { rm } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { defer, lastValueFrom } from 'rxjs';

export interface UploadedCaseFile {
  originalname: string;
  path: string;
  size: number;
}

export const caseUploadOptions = {
  dest: join(tmpdir(), 'ultralink-case-uploads'),
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 10,
    fields: 14,
    fieldSize: 16000,
    parts: 24,
  },
  fileFilter: (
    _request: unknown,
    file: { originalname: string },
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    const allowed = [
      '.jpg',
      '.jpeg',
      '.png',
      '.pdf',
      '.dcm',
      '.dicom',
      '.docx',
    ];
    const valid = allowed.includes(extname(file.originalname).toLowerCase());
    callback(
      valid
        ? null
        : new BadRequestException(
            'Use JPG, PNG, PDF, DICOM or DOCX attachments.',
          ),
      valid,
    );
  },
};

@Injectable()
export class CaseUploadCleanupInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler<unknown>) {
    const request = context
      .switchToHttp()
      .getRequest<{ files?: UploadedCaseFile[] }>();
    return defer(async () => {
      try {
        return await lastValueFrom(next.handle());
      } finally {
        await Promise.allSettled(
          (request.files ?? []).map((file) => rm(file.path, { force: true })),
        );
      }
    });
  }
}

export const caseStorageDirectory = () =>
  resolve(
    process.env.CASE_UPLOAD_DIRECTORY ||
      join(process.cwd(), 'storage', 'clinical-cases'),
  );
