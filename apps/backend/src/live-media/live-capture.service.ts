import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { LiveMediaAccessService } from './live-media-access.service';
import { annotations } from './live-annotations';
import { UploadedCaseFile } from '../clinical-case/clinical-case-upload';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class LiveCaptureService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: LiveMediaAccessService,
    private readonly storage: StorageService,
  ) {}
  async save(
    w: string,
    s: string,
    u: string,
    requestId: string,
    metadata: string,
    files: UploadedCaseFile[],
  ) {
    const participant = await this.access.authorize(w, s, u);
    if (!['EXPERT', 'HOST', 'OPERATOR'].includes(participant.role))
      throw new ForbiddenException('You cannot save clinical captures.');
    const duplicate = await this.prisma.clinicalCaseAttachment.findUnique({
      where: { captureRequestId: requestId },
    });
    if (duplicate) {
      if (duplicate.liveSessionId !== s || duplicate.uploadedById !== u)
        throw new ForbiddenException('Capture belongs to another participant.');
      return { id: duplicate.id };
    }
    let meta: {
      capturedAt: string;
      probeCapturedAt?: string;
      label?: string;
      note?: string;
      annotations: unknown;
    };
    try {
      meta = JSON.parse(metadata) as typeof meta;
    } catch {
      throw new BadRequestException('Invalid capture metadata.');
    }
    if (
      !meta ||
      !Number.isFinite(Date.parse(meta.capturedAt)) ||
      Date.parse(meta.capturedAt) > Date.now() + 60000 ||
      Date.parse(meta.capturedAt) < Date.now() - 24 * 3600000 ||
      (meta.probeCapturedAt !== undefined &&
        (!Number.isFinite(Date.parse(meta.probeCapturedAt)) ||
          Math.abs(
            Date.parse(meta.probeCapturedAt) - Date.parse(meta.capturedAt),
          ) > 5000)) ||
      (meta.note && typeof meta.note !== 'string') ||
      (meta.note?.length || 0) > 500 ||
      (meta.label && typeof meta.label !== 'string') ||
      (meta.label?.length || 0) > 80
    )
      throw new BadRequestException(
        'Invalid capture timestamp, label, or note.',
      );
    const shapes = annotations(meta.annotations);
    if (files.length < 1 || files.length > 2)
      throw new BadRequestException(
        'Provide an ultrasound PNG and an optional probe PNG.',
      );
    const savedKeys: string[] = [];
    try {
      const attachments = [] as {
        id: string;
        fileUrl: string;
        fileName: string;
        sizeBytes: number;
        captureMetadata: Prisma.InputJsonValue;
      }[];
      for (const [index, file] of files.entries()) {
        if (file.size > 8 * 1024 * 1024)
          throw new BadRequestException('Capture images must be at most 8 MB.');
        const data = file.path
          ? await readFile(file.path)
          : (file as { buffer?: Buffer }).buffer;
        if (!data)
          throw new BadRequestException('Could not read capture image.');
        if (
          data.length < 24 ||
          data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
          data.readUInt32BE(16) < 1 ||
          data.readUInt32BE(20) < 1 ||
          data.readUInt32BE(16) > 8192 ||
          data.readUInt32BE(20) > 8192
        )
          throw new BadRequestException('Use a valid captured PNG image.');
        const id = randomUUID(),
          fileUrl = id + '.png';
        await this.storage.upload(fileUrl, data, 'image/png');
        savedKeys.push(fileUrl);
        attachments.push({
          id,
          fileUrl,
          fileName:
            (index ? 'probe' : 'ultrasound') + '-capture-' + id + '.png',
          sizeBytes: data.length,
          captureMetadata: {
            source: 'browser-video-frame',
            capturedAt: index
              ? meta.probeCapturedAt || meta.capturedAt
              : meta.capturedAt,
            label: meta.label || '',
            note: meta.note || '',
            annotations: JSON.parse(
              JSON.stringify(index ? [] : shapes),
            ) as Prisma.InputJsonValue,
            calibration: 'uncalibrated',
            width: data.readUInt32BE(16),
            height: data.readUInt32BE(20),
          },
        });
      }
      const result = await this.prisma.$transaction(async (tx) => {
        const active = await tx.liveSession.updateMany({
          where: { id: s, status: 'ACTIVE' },
          data: { updatedAt: new Date() },
        });
        if (!active.count)
          throw new BadRequestException('This live session has ended.');
        for (const [index, file] of attachments.entries())
          await tx.clinicalCaseAttachment.create({
            data: {
              ...file,
              clinicalCaseId: participant.liveSession.clinicalCaseId,
              liveSessionId: s,
              uploadedById: u,
              mimeType: 'image/png',
              captureRequestId: index ? null : requestId,
              captureMetadata: {
                ...(file.captureMetadata as Prisma.InputJsonObject),
                pairedAttachmentId:
                  attachments.length === 2 ? attachments[1 - index].id : null,
              },
            },
          });
        await tx.auditLog.create({
          data: {
            action: 'LIVE_SESSION_EVENT',
            userId: u,
            metadata: {
              event: 'CAPTURE_SAVED',
              sessionId: s,
              workspaceId: w,
              caseId: participant.liveSession.clinicalCaseId,
              attachmentId: attachments[0].id,
            },
          },
        });
        return { id: attachments[0].id };
      });
      return result;
    } catch (error) {
      await this.storage.deleteMany(savedKeys);
      throw error;
    }
  }
  async list(w: string, s: string, u: string) {
    await this.access.authorize(w, s, u, false, true);
    return this.prisma.clinicalCaseAttachment.findMany({
      where: { liveSessionId: s, clinicalCase: { workspaceId: w } },
      select: {
        id: true,
        fileName: true,
        createdAt: true,
        captureMetadata: true,
        uploadedById: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
  async image(w: string, s: string, u: string, id: string) {
    await this.access.authorize(w, s, u, false, true);
    const record = await this.prisma.clinicalCaseAttachment.findFirst({
      where: { id, liveSessionId: s, clinicalCase: { workspaceId: w } },
    });
    if (!record || !/^[-a-f0-9]+\.png$/.test(record.fileUrl))
      throw new NotFoundException('Capture not found.');
    try {
      const stored = await this.storage.download(record.fileUrl);
      return new StreamableFile(stored.buffer, {
        type: 'image/png',
        disposition: 'inline',
      });
    } catch {
      throw new NotFoundException('Capture not found.');
    }
  }
}
