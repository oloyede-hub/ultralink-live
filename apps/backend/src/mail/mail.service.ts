/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import * as nodemailer from 'nodemailer';

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import Handlebars from 'handlebars';

import { SendMailOptions, VerifyEmailContext } from './mail.types';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private readonly resend?: Resend;
  private readonly transporter?: nodemailer.Transporter;
  private readonly useMailtrap: boolean;

  private readonly templatesPath = path.join(
    process.cwd(),
    'src',
    'mail',
    'templates',
  );

  constructor(private readonly configService: ConfigService) {
    this.useMailtrap =
      this.configService.get<string>('NODE_ENV') === 'development' ||
      this.configService.get<string>('MAIL_PROVIDER') === 'mailtrap';

    if (this.useMailtrap) {
      const host = this.configService.get<string>(
        'MAILTRAP_HOST',
        'sandbox.smtp.mailtrap.io',
      );
      const port = Number(
        this.configService.get<string>('MAILTRAP_PORT', '2525'),
      );
      const user = this.configService.get<string>('MAILTRAP_USER');
      const pass = this.configService.get<string>('MAILTRAP_PASSWORD');

      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      this.transporter = nodemailer.createTransport({
        host,
        port,
        auth: {
          user,
          pass,
        },
      });
    } else {
      this.resend = new Resend(
        this.configService.getOrThrow<string>('RESEND_API_KEY'),
      );
    }
  }

  async onModuleInit(): Promise<void> {
    await this.registerPartials();
  }

  /**
   * Public API
   */
  async send<T extends object>({
    to,
    subject,
    template,
    context,
  }: SendMailOptions<T>): Promise<void> {
    const html = await this.renderTemplate<T & { subject: string }>(template, {
      ...context,
      subject,
    });

    const from = this.configService.getOrThrow<string>('MAIL_FROM');
    const toAddress = Array.isArray(to)
      ? to.map((recipient) => recipient.email).join(', ')
      : to.email;

    if (this.useMailtrap) {
      if (!this.transporter) {
        throw new Error('Mailtrap transporter is not configured.');
      }

      const info = await this.transporter.sendMail({
        from,
        to: toAddress,
        subject,
        html,
      });

      this.logger.log(`Email sent via Mailtrap: ${info.messageId}`);
    } else {
      if (!this.resend) {
        throw new Error('Resend client is not configured.');
      }

      const { data, error } = await this.resend.emails.send({
        from,
        to: toAddress,
        subject,
        html,
      });

      if (error) {
        this.logger.error(error);
        throw new Error(error.message);
      }

      this.logger.log(`Email sent: ${data?.id}`);
    }

    this.logger.log(`Email sent using template "${template}"`);
  }

  /**
   * Render Handlebars template
   */
  private async renderTemplate<T extends object>(
    template: string,
    context: T,
  ): Promise<string> {
    const layout = await this.loadTemplate('layouts/base.hbs');
    const body = await this.loadTemplate(`${template}.hbs`);

    const compiledBody: string = Handlebars.compile<T>(body)(context);

    return Handlebars.compile<T & { body: string }>(layout)({
      ...context,
      body: compiledBody,
    });
  }

  /**
   * Load template from disk
   */
  private async loadTemplate(file: string): Promise<string> {
    return fs.readFile(path.join(this.templatesPath, file), 'utf8');
  }

  private async registerPartials(): Promise<void> {
    const partials = ['header', 'footer', 'button'];

    for (const partial of partials) {
      const content = await this.loadTemplate(`partials/${partial}.hbs`);
      Handlebars.registerPartial(partial, content);
    }

    Handlebars.registerHelper('year', (): number => new Date().getFullYear());
  }

  async sendVerifyEmail(
    email: string,
    firstName: string,
    verificationUrl: string,
  ): Promise<void> {
    return this.send<VerifyEmailContext>({
      to: {
        email,
        name: firstName,
      },
      subject: 'Verify your UltraLink account',
      template: 'verify-email',
      context: {
        firstName,
        verificationUrl,
      },
    });
  }
}
