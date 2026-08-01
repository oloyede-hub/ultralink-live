/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import Handlebars from 'handlebars';

import { SendMailOptions } from './mail.types';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend;

  private readonly templatesPath = path.join(
    process.cwd(),
    'src',
    'mail',
    'templates',
  );

  constructor(private readonly configService: ConfigService) {
    this.resend = new Resend(
      this.configService.getOrThrow<string>('RESEND_API_KEY'),
    );
  }

  async onModuleInit() {
    await this.registerPartials();
  }

  /**
   * Public API
   */
  async send<T>({ to, subject, template, context }: SendMailOptions<T>) {
    const html = await this.renderTemplate(template, {
      ...context,
      subject,
    });

    const { data, error } = await this.resend.emails.send({
      from: this.configService.getOrThrow('MAIL_FROM'),

      to: Array.isArray(to) ? to.map((user) => user.email) : to.email,

      subject,

      html,
    });

    if (error) {
      this.logger.error(error);

      throw new Error(error.message);
    }

    this.logger.log(`Email sent: ${data?.id}`);

    this.logger.log(`Email sent using template "${template}"`);
  }
  /**
   * Render Handlebars template
   */
  private async renderTemplate<T>(
    template: string,
    context: T,
  ): Promise<string> {
    const layout = await this.loadTemplate('layouts/base.hbs');

    const body = await this.loadTemplate(`${template}.hbs`);

    const compiledBody = Handlebars.compile(body)(context) as string;

    return Handlebars.compile(layout)({
      ...context,
      body: compiledBody,
    }) as string;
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
    Handlebars.registerHelper('year', () => new Date().getFullYear());
  }

  async sendVerifyEmail(
    email: string,
    firstName: string,
    verificationUrl: string,
  ) {
    return this.send({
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
