import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { copyFile, mkdir, open, rm } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import {
  type ClinicalCase,
  type ClinicalCaseAttachment,
  Modality,
  ClinicalCasePriority,
  Prisma,
} from '../generated/prisma/client';
import { CreateClinicalCaseDto } from './create-clinical-case.dto';
import {
  caseStorageDirectory,
  type UploadedCaseFile,
} from './clinical-case-upload';

const modalities: Record<string, Modality> = {
  ultrasound: 'ULTRASOUND',
  'x-ray': 'XRAY',
  ct: 'CT',
  mri: 'MRI',
  other: 'OTHER',
};
const priorities: Record<string, ClinicalCasePriority> = {
  routine: 'NORMAL',
  urgent: 'HIGH',
  critical: 'EMERGENCY',
};
const mimeTypes: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.dcm': 'application/dicom',
  '.dicom': 'application/dicom',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

type CaseWithAttachments = ClinicalCase & {
  attachments: ClinicalCaseAttachment[];
  createdBy?: { firstName: string; lastName: string };
};

@Injectable()
export class ClinicalCaseService {
  constructor(private readonly prisma: PrismaService) {}

  private get storageDirectory() {
    return caseStorageDirectory();
  }

  private present(record: CaseWithAttachments) {
    return {
      id: record.id,
      reference: record.reference ?? record.id,
      workspaceId: record.workspaceId,
      title: record.title,
      modality:
        Object.keys(modalities).find(
          (key) => modalities[key] === record.modality,
        ) ?? 'other',
      priority:
        Object.keys(priorities).find(
          (key) => priorities[key] === record.priority,
        ) ?? 'routine',
      status: record.status,
      patientReference: record.patientReference ?? '',
      study: record.study ?? '',
      bodyRegion: record.bodyRegion ?? '',
      laterality: record.laterality ?? 'not-applicable',
      reason: record.reason ?? 'expert-guidance',
      clinicalHistory: record.description ?? '',
      clinicalQuestion: record.clinicalQuestion ?? '',
      relevantFindings: record.relevantFindings ?? '',
      attachmentNote: record.attachmentNote ?? '',
      createdAt: record.createdAt,
      createdByName: record.createdBy
        ? `${record.createdBy.firstName} ${record.createdBy.lastName}`
        : undefined,
      attachments: record.attachments.map((file) => ({
        id: file.id,
        fileName: file.fileName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        liveSessionId: file.liveSessionId,
        captureMetadata: file.captureMetadata,
      })),
    };
  }

  async get(workspaceId: string, id: string) {
    const record = await this.prisma.clinicalCase.findFirst({
      where: { id, workspaceId },
      include: {
        attachments: true,
        createdBy: { select: { firstName: true, lastName: true } },
      },
    });
    if (!record) throw new NotFoundException('Case not found.');
    return this.present(record);
  }

  async create(
    workspaceId: string,
    userId: string,
    dto: CreateClinicalCaseDto,
    files: UploadedCaseFile[],
  ) {
    const requestWhere = {
      workspaceId,
      createdById: userId,
      creationRequestId: dto.requestId,
    };
    const existing = await this.prisma.clinicalCase.findFirst({
      where: requestWhere,
      include: { attachments: true },
    });
    if (existing) return this.present(existing);

    const copiedPaths: string[] = [];
    try {
      await mkdir(this.storageDirectory, { recursive: true });
      const attachments: Prisma.ClinicalCaseAttachmentUncheckedCreateWithoutClinicalCaseInput[] =
        [];
      for (const file of files) {
        const extension = extname(file.originalname).toLowerCase();
        const mimeType = mimeTypes[extension];
        if (!mimeType || file.size === 0 || file.size > 50 * 1024 * 1024) {
          throw new BadRequestException(
            'Each attachment must be a supported, nonempty file of at most 50 MB.',
          );
        }
        const storageName = randomUUID() + extension;
        const target = join(this.storageDirectory, storageName);
        copiedPaths.push(target);
        await copyFile(file.path, target);
        attachments.push({
          uploadedById: userId,
          fileName: basename(file.originalname.replaceAll('\\', '/')),
          fileUrl: storageName,
          mimeType,
          sizeBytes: file.size,
        });
      }
      const record = await this.prisma.clinicalCase.create({
        data: {
          workspaceId,
          createdById: userId,
          reference: 'UL-' + randomBytes(5).toString('hex').toUpperCase(),
          creationRequestId: dto.requestId,
          title: dto.title,
          modality: modalities[dto.modality],
          priority: priorities[dto.priority],
          status: 'OPEN',
          patientReference: dto.patientReference,
          description: dto.clinicalHistory,
          study: dto.study,
          bodyRegion: dto.bodyRegion,
          laterality: dto.laterality,
          reason: dto.reason,
          clinicalQuestion: dto.clinicalQuestion,
          relevantFindings: dto.relevantFindings,
          attachmentNote: dto.attachmentNote,
          attachments: { create: attachments },
        },
        include: { attachments: true },
      });
      return this.present(record);
    } catch (error) {
      await Promise.allSettled(
        copiedPaths.map((path) => rm(path, { force: true })),
      );
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.clinicalCase.findFirst({
          where: requestWhere,
          include: { attachments: true },
        });
        if (existing) return this.present(existing);
      }
      throw error;
    }
  }

  async download(workspaceId: string, caseId: string, attachmentId: string) {
    const file = await this.prisma.clinicalCaseAttachment.findFirst({
      where: {
        id: attachmentId,
        clinicalCaseId: caseId,
        clinicalCase: { workspaceId },
      },
    });
    if (!file || basename(file.fileUrl) !== file.fileUrl)
      throw new NotFoundException('Attachment not found.');
    const path = join(this.storageDirectory, file.fileUrl);
    try {
      const handle = await open(path, 'r');
      return new StreamableFile(handle.createReadStream(), {
        type: file.mimeType,
        disposition:
          "attachment; filename*=UTF-8''" + encodeURIComponent(file.fileName),
        length: file.sizeBytes,
      });
    } catch {
      throw new NotFoundException('Attachment file not found.');
    }
  }
}
