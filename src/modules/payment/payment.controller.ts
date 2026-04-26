import { Controller, Post, Body, Param, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('request/:orderId')
  @UseGuards(JwtAuthGuard)
  async createPayment(
    @Param('orderId') orderId: string,
    @CurrentUser() user: { id: string; role?: string },
  ) {
    return this.paymentService.createPayment(orderId, user);
  }

  @Public()
  @Post('ipn')
  @HttpCode(HttpStatus.OK)
  async handleIPN(@Body() ipnData: any) {
    return this.paymentService.handleIPN(ipnData);
  }
}
