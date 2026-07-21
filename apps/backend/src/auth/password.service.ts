import { Injectable } from '@nestjs/common';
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
    return this.hash(token);
  }

  async compareRefreshToken(token: string, hash: string): Promise<boolean> {
    return this.compare(token, hash);
  }
}
