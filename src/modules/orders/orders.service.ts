import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from './order.entity';
import { CreateOrderDto } from './dto/create-order.dto';

import { ProductsService } from '../products/products.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order) private orderRepo: Repository<Order>,
    private productsService: ProductsService,
    private mailService: MailService,
  ) {}

  async create(userId: string, dto: CreateOrderDto) {
    // ── Security: recalculate prices from DB, never trust client prices ─────
    const verifiedItems: Array<{ productId: string; productName: string; productImage?: string; unitPrice: number; quantity: number; lineTotal: number }> = [];
    let subtotal = 0;

    for (const item of dto.items) {
      const product = await this.productsService.findOne(item.productId);
      if (!product) {
        throw new BadRequestException(`Produit introuvable: ${item.productId}`);
      }
      if (product.stockQuantity !== undefined && product.stockQuantity < item.quantity) {
        throw new BadRequestException(`Stock insuffisant pour "${product.name}"`);
      }

      const unitPrice = Number(product.price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      // Get the first image URL from the images array
      const firstImageUrl: string | undefined = Array.isArray(product.images) && product.images.length > 0
        ? product.images[0].url
        : undefined;

      verifiedItems.push({
        productId: item.productId,
        productName: product.name,
        productImage: firstImageUrl,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
      });
    }

    const shippingCost = subtotal >= 25000 ? 0 : 3000;

    const order = this.orderRepo.create({
      userId,
      items: verifiedItems,
      shippingAddress: dto.shippingAddress,
      subtotal,
      shippingCost,
      totalAmount: subtotal + shippingCost,
      status: OrderStatus.PENDING,
    });

    this.logger.log(`Order created for user ${userId} — total: ${order.totalAmount} XOF`);
    return this.orderRepo.save(order);
  }

  async findByUser(userId: string) {
    return this.orderRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    return this.orderRepo.findOne({ 
      where: { id },
      relations: ['items', 'user']
    });
  }

  async findAll() {
    return this.orderRepo.find({
      order: { createdAt: 'DESC' },
      relations: ['user']
    });
  }

  async updateStatus(id: string, status: OrderStatus, options?: { markAsPaid?: boolean }) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['items', 'user']
    });
    if (!order) throw new NotFoundException('Commande introuvable');

    if (status === OrderStatus.CONFIRMED && order.status !== OrderStatus.CONFIRMED) {
      for (const item of order.items) {
        try {
          const product = await this.productsService.findOne(item.productId);
          if (product) {
            await this.productsService.update(item.productId, {
              stock: Math.max(0, product.stockQuantity - item.quantity)
            });
          }
        } catch (e) {
          console.error(`Erreur mise a jour stock pour produit ${item.productId}`, e);
        }
      }

      if (order.user?.email) {
        try {
          await this.mailService.sendTransactionalEmail(
            order.user.email,
            'order-confirmed',
            `Commande #${order.id.slice(0, 8)} confirmee !`,
            [
              { name: 'ORDER_ID', content: order.id.slice(0, 8) },
              { name: 'USER_NAME', content: order.user.firstName },
              { name: 'TOTAL_AMOUNT', content: order.totalAmount.toString() }
            ]
          );
        } catch (e) {
          console.error('Erreur envoi email confirmation', e);
        }
      }
    }

    order.status = status;

    if (options?.markAsPaid) {
      order.isPaid = true;
      order.paidAt = order.paidAt ?? new Date();
    }

    if (status === OrderStatus.DELIVERED && !order.deliveredAt) {
      order.deliveredAt = new Date();
    }

    return this.orderRepo.save(order);
  }
}
