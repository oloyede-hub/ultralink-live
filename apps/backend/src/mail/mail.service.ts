import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  sendVerificationEmail(email: string, firstName: string, token: string): void {
    const verificationUrl = `http://localhost:3001/auth/verify-email?token=${token}`;

    this.logger.log(`
==========================================
To: ${email}

Hi ${firstName},

Verify your email by clicking the link below:

${verificationUrl}

==========================================
`);
  }
}
