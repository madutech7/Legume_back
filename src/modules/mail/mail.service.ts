import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import { NewsletterSubscriber } from './subscriber.entity';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    private configService: ConfigService,
    @InjectRepository(NewsletterSubscriber)
    private subscriberRepo: Repository<NewsletterSubscriber>,
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: this.configService.get<number>('SMTP_PORT', 587),
      secure: this.configService.get<number>('SMTP_PORT') === 465,
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASS'),
      },
    });
  }

  async subscribeNewsletter(email: string, firstName?: string, lastName?: string) {
    const existing = await this.subscriberRepo.findOne({ where: { email } });
    if (existing) {
      if (!existing.isActive) {
        existing.isActive = true;
        return this.subscriberRepo.save(existing);
      }
      throw new Error('Member Exists');
    }

    const subscriber = this.subscriberRepo.create({ email, firstName, lastName });
    await this.subscriberRepo.save(subscriber);
    
    this.logger.log(`User ${email} subscribed to internal newsletter list`);
    
    // Optional: Send a welcome email
    await this.sendMail({
      to: email,
      subject: 'Bienvenue chez LégumFrais ! 🥦',
      text: `Bonjour ${firstName || ''}, merci de vous être inscrit à notre newsletter de saison !`,
      html: `<h1>Bienvenue !</h1><p>Bonjour ${firstName || ''}, merci de vous être inscrit à notre newsletter de saison !</p>`,
    });
  }

  async sendMail(options: { to: string; subject: string; text?: string; html?: string }) {
    try {
      const info = await this.transporter.sendMail({
        from: `"${this.configService.get('MAIL_SENDER_NAME')}" <${this.configService.get('MAIL_SENDER_EMAIL')}>`,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });
      this.logger.log(`Email sent: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error('Error sending email', error);
      throw error;
    }
  }

  /**
   * Compatibility method for transactional emails
   */
  async sendTransactionalEmail(to: string, templateName: string, subject: string, globalVars: any[] = []) {
    // For SMTP, we convert the template name into a call to sendMail with a specific body
    // In a real app, you'd have a local template engine (like EJS or Handlebars)
    
    let html = `<h2>${subject}</h2>`;
    if (templateName === 'order-confirmed') {
      const orderId = globalVars.find(v => v.name === 'ORDER_ID')?.content || '';
      const total = globalVars.find(v => v.name === 'TOTAL_AMOUNT')?.content || '';
      html = `
        <h1>Confirmation de Commande</h1>
        <p>Merci pour votre commande #${orderId} !</p>
        <p>Le montant total est de ${total} FCFA.</p>
        <p>Nous préparons vos légumes avec soin.</p>
      `;
    }

    return this.sendMail({ to, subject, html });
  }

  async sendCampaign(subject: string, html: string) {
    const subscribers = await this.subscriberRepo.find({ where: { isActive: true } });
    this.logger.log(`Starting campaign: "${subject}" to ${subscribers.length} subscribers`);
    
    // In a real production app, use a queue (BullMQ) to avoid blocking or hitting SMTP limits
    const promises = subscribers.map(sub => 
      this.sendMail({
        to: sub.email,
        subject,
        html
      }).catch(err => this.logger.error(`Failed to send campaign email to ${sub.email}`, err))
    );
    
    await Promise.all(promises);
    return { count: subscribers.length };
  }
}
