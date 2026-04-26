import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { NewsletterSubscriber } from './subscriber.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([NewsletterSubscriber])],
  providers: [MailService],
  controllers: [MailController],
  exports: [MailService],
})
export class MailModule {}
