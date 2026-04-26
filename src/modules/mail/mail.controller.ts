import { Controller, Post, Body, HttpException, HttpStatus } from '@nestjs/common';
import { MailService } from './mail.service';
import { Public } from '../../common/decorators/public.decorator';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Public()
  @Post('subscribe')
  async subscribe(@Body() body: { email: string; firstName?: string; lastName?: string }) {
    if (!body.email) {
      throw new HttpException('Email requis', HttpStatus.BAD_REQUEST);
    }

    try {
      await this.mailService.subscribeNewsletter(body.email, body.firstName, body.lastName);
      return { success: true, message: 'Inscription réussie' };
    } catch (error: any) {
      const msg = error.message === 'Member Exists' 
        ? 'Vous êtes déjà inscrit !' 
        : 'Une erreur est survenue';
      return { success: false, message: msg };
    }
  }
}
