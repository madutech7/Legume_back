import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import { firstValueFrom } from 'rxjs';
import { OrdersService } from '../orders/orders.service';
import { OrderStatus } from '../orders/order.entity';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly ordersService: OrdersService,
  ) {}

  async createPayment(orderId: string, user: { id: string; role?: string }) {
    const order = await this.ordersService.findOne(orderId);
    if (!order) {
      throw new BadRequestException('Commande introuvable');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Le paiement n\'est plus disponible pour cette commande');
    }

    if (user.role !== 'admin' && order.userId !== user.id) {
      throw new ForbiddenException('Cette commande ne vous appartient pas');
    }

    const paytechUrl = this.configService.get<string>('PAYTECH_URL');
    const apiKey = this.configService.get<string>('PAYTECH_API_KEY');
    const apiSecret = this.configService.get<string>('PAYTECH_API_SECRET');

    if (!paytechUrl || !apiKey || !apiSecret) {
      this.logger.error('Missing PayTech configuration');
      throw new InternalServerErrorException('Configuration de paiement incomplète');
    }

    const payload = {
      item_name: `Commande #${order.id.substring(0, 8)}`,
      item_price: Math.round(Number(order.totalAmount)).toString(),
      currency: 'XOF',
      ref_command: order.id,
      command_name: `Paiement LegumeFrai pour ${order.id}`,
      env: this.configService.get('PAYTECH_ENV', 'test'),
      success_url: `${this.getFrontendBaseUrl()}/compte?tab=orders&status=success`,
      cancel_url: `${this.getFrontendBaseUrl()}/checkout?status=cancel`,
      custom_field: JSON.stringify({ userId: order.userId }),
    } as Record<string, string>;

    const apiUrl = this.configService.get<string>('API_URL', '').replace(/\/+$/, '');
    if (apiUrl.startsWith('https')) {
      const apiBase = apiUrl.endsWith('/api') ? apiUrl : `${apiUrl}/api`;
      payload.ipn_url = `${apiBase}/payment/ipn`;
    } else {
      // PayTech requires HTTPS for the callback URL; local development needs a tunnel.
      payload.ipn_url = 'https://paytech.sn/ipn-dummy-for-localhost';
    }

    const headers = {
      API_KEY: apiKey,
      API_SECRET: apiSecret,
    };

    this.logger.debug(`Sending PayTech Request: ${JSON.stringify(payload)}`);

    try {
      const response = await firstValueFrom(this.httpService.post(paytechUrl, payload, { headers }));

      if (response.data.success === 1) {
        return {
          success: true,
          data: {
            redirect_url: response.data.redirect_url,
            token: response.data.token,
          },
        };
      }

      this.logger.error(`PayTech API Error Response: ${JSON.stringify(response.data)}`);
      return { success: false, error: response.data.errors || 'Erreur PayTech' };
    } catch (error: any) {
      if (error.response) {
        this.logger.error(`PayTech HTTP Error ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      } else {
        this.logger.error(`PayTech Request failed: ${error.message}`);
      }
      return { success: false, error: 'Echec de la communication avec le service de paiement' };
    }
  }

  async handleIPN(ipnData: any) {
    this.logger.log(`Received IPN: ${JSON.stringify(ipnData)}`);

    this.assertValidIpn(ipnData);

    const orderId = ipnData.ref_command;
    const typeEvent = ipnData.type_event;

    if (typeEvent === 'sale_complete') {
      await this.ordersService.updateStatus(orderId, OrderStatus.CONFIRMED, { markAsPaid: true });
      this.logger.log(`Order ${orderId} confirmed via IPN`);
    }

    return { success: true };
  }

  private getFrontendBaseUrl(): string {
    return this.configService.get<string>('FRONTEND_URL', 'http://localhost:4200').replace(/\/+$/, '');
  }

  private assertValidIpn(ipnData: any) {
    if (!ipnData?.ref_command || !ipnData?.type_event) {
      throw new BadRequestException('Payload IPN incomplet');
    }

    const apiKey = this.configService.get<string>('PAYTECH_API_KEY');
    const apiSecret = this.configService.get<string>('PAYTECH_API_SECRET');

    if (!apiKey || !apiSecret) {
      this.logger.error('PayTech secrets are missing; IPN cannot be verified safely');
      throw new UnauthorizedException('IPN non verifiable');
    }

    const receivedKeyHash = String(ipnData.api_key_sha256 || '');
    const receivedSecretHash = String(ipnData.api_secret_sha256 || '');

    if (!receivedKeyHash || !receivedSecretHash) {
      throw new UnauthorizedException('Signature IPN manquante');
    }

    if (!this.matchesSha256(apiKey, receivedKeyHash) || !this.matchesSha256(apiSecret, receivedSecretHash)) {
      throw new UnauthorizedException('Signature IPN invalide');
    }
  }

  private matchesSha256(value: string, expectedHash: string): boolean {
    if (!/^[a-f0-9]{64}$/i.test(expectedHash)) {
      return false;
    }

    const actual = createHash('sha256').update(value).digest('hex');
    const actualBuffer = Buffer.from(actual, 'hex');
    const expectedBuffer = Buffer.from(expectedHash.toLowerCase(), 'hex');

    return timingSafeEqual(actualBuffer, expectedBuffer);
  }
}
