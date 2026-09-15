import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LiveMediaAccessService } from './live-media-access.service';
const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');
@Injectable()
export class LiveCameraService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: LiveMediaAccessService,
  ) {}
  async create(workspaceId: string, sessionId: string, userId: string) {
    const member = await this.access.authorize(
      workspaceId,
      sessionId,
      userId,
      false,
    );
    if (!['HOST', 'OPERATOR'].includes(member.role))
      throw new ForbiddenException(
        'Only the operator can pair a probe camera.',
      );
    const token = randomBytes(32).toString('base64url');
    const pairing = await this.prisma.$transaction(async (tx) => {
      await tx.liveCameraPairing.updateMany({
        where: { liveSessionId: sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return tx.liveCameraPairing.create({
        data: {
          liveSessionId: sessionId,
          createdById: userId,
          tokenHash: hash(token),
          expiresAt: new Date(Date.now() + 300000),
        },
      });
    });
    return { id: pairing.id, token, expiresAt: pairing.expiresAt };
  }
  async redeem(token: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token))
      throw new ForbiddenException('Invalid camera pairing token.');
    const pairing = await this.prisma.liveCameraPairing.findUnique({
      where: { tokenHash: hash(token) },
      include: {
        liveSession: {
          select: { clinicalCase: { select: { workspaceId: true } } },
        },
      },
    });
    if (
      !pairing ||
      pairing.revokedAt ||
      pairing.redeemedAt ||
      pairing.expiresAt <= new Date()
    )
      throw new ForbiddenException(
        'Camera pairing has expired or was already used.',
      );
    await this.access.authorize(
      pairing.liveSession.clinicalCase.workspaceId,
      pairing.liveSessionId,
      pairing.createdById,
      false,
    );
    const credential = randomBytes(32).toString('base64url'),
      credentialExpiresAt = new Date(Date.now() + 2 * 3600000);
    const changed = await this.prisma.liveCameraPairing.updateMany({
      where: {
        id: pairing.id,
        redeemedAt: null,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        redeemedAt: new Date(),
        credentialHash: hash(credential),
        credentialExpiresAt,
      },
    });
    if (!changed.count)
      throw new ConflictException('This pairing was already used.');
    return {
      credential,
      expiresAt: credentialExpiresAt,
      sessionId: pairing.liveSessionId,
      workspaceId: pairing.liveSession.clinicalCase.workspaceId,
    };
  }
  async credential(value: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(value))
      throw new ForbiddenException('Invalid camera credential.');
    const pairing = await this.prisma.liveCameraPairing.findUnique({
      where: { credentialHash: hash(value) },
      select: { id: true },
    });
    if (!pairing) throw new ForbiddenException('Invalid camera credential.');
    return this.authorize(pairing.id);
  }
  async authorize(id: string) {
    const pairing = await this.prisma.liveCameraPairing.findUnique({
      where: { id },
      include: {
        liveSession: {
          select: { clinicalCase: { select: { workspaceId: true } } },
        },
      },
    });
    if (
      !pairing ||
      pairing.revokedAt ||
      !pairing.credentialExpiresAt ||
      pairing.credentialExpiresAt <= new Date()
    )
      throw new ForbiddenException('Phone camera access expired.');
    const workspaceId = pairing.liveSession.clinicalCase.workspaceId;
    await this.access.authorize(
      workspaceId,
      pairing.liveSessionId,
      pairing.createdById,
      false,
    );
    return {
      pairingId: id,
      workspaceId,
      sessionId: pairing.liveSessionId,
      userId: 'camera:' + id,
      role: 'AUXILIARY',
      name: 'Phone probe camera',
    };
  }
  async status(w: string, s: string, u: string) {
    const participant = await this.access.authorize(w, s, u, false);
    if (!['HOST', 'OPERATOR'].includes(participant.role))
      throw new ForbiddenException('Only the operator can inspect pairing.');
    const pairing = await this.prisma.liveCameraPairing.findFirst({
      where: {
        liveSessionId: s,
        revokedAt: null,
        credentialExpiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    return { paired: Boolean(pairing) };
  }
  async revoke(workspaceId: string, sessionId: string, userId: string) {
    const member = await this.access.authorize(
      workspaceId,
      sessionId,
      userId,
      false,
    );
    if (!['HOST', 'OPERATOR'].includes(member.role))
      throw new ForbiddenException(
        'Only the operator can disconnect the phone.',
      );
    await this.prisma.liveCameraPairing.updateMany({
      where: { liveSessionId: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { revoked: true };
  }
}
