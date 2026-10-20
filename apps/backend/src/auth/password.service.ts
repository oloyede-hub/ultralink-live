import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import * as bcrypt from 'bcrypt';

type BcryptAsync = {
  hash(password: string, saltOrRounds: number): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
};

const bcryptAsync = bcrypt as unknown as BcryptAsync;

@Injectable()
export class PasswordService {
  private readonly saltRounds = 12;

  async hash(password: string): Promise<string> {
    return bcryptAsync.hash(password, this.saltRounds);
  }

  async compare(password: string, hash: string): Promise<boolean> {
    return bcryptAsync.compare(password, hash);
  }
  async hashRefreshToken(token: string): Promise<string> {
    return `sha256:${await this.hash(createHash('sha256').update(token).digest('hex'))}`;
  }

  async compareRefreshToken(token: string, hash: string): Promise<boolean> {
    if (hash.startsWith('sha256:')) {
      return this.compare(
        createHash('sha256').update(token).digest('hex'),
        hash.slice(7),
      );
    }
    // Existing sessions migrate to full-token hashes on their next renewal.
    return this.compare(token, hash);
  }
}
