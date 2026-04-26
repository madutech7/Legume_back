import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from '../orders/order.entity';
import { MailService } from '../mail/mail.service';
import { Product } from '../products/product.entity';
import { User } from '../users/user.entity';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Order) private orderRepo: Repository<Order>,
    @InjectRepository(Product) private productRepo: Repository<Product>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private mailService: MailService,
    private ordersService: OrdersService,
  ) {}

  async getDashboardStats() {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      pendingOrders,
    ] = await Promise.all([
      this.userRepo.count(),
      this.productRepo.count(),
      this.orderRepo.count(),
      this.orderRepo.count({ where: { status: OrderStatus.PENDING } }),
    ]);

    const orders = await this.orderRepo.find({
      select: ['totalAmount'],
      where: { status: OrderStatus.DELIVERED }
    });
    const revenue = orders.reduce((sum, order) => sum + Number(order.totalAmount), 0);

    return {
      totalUsers,
      totalProducts,
      totalOrders,
      pendingOrders,
      revenue,
    };
  }

  async findAllOrders() {
    return this.orderRepo.find({
      relations: ['user', 'items'],
      order: { createdAt: 'DESC' }
    });
  }

  async updateOrderStatus(id: string, status: OrderStatus) {
    const order = await this.ordersService.updateStatus(id, status);

    if (order?.user && status !== OrderStatus.CONFIRMED) {
      await this.sendStatusNotification(order);
    }

    return order;
  }

  private async sendStatusNotification(order: Order) {
    let subject = '';
    let message = '';

    switch (order.status) {
      case OrderStatus.CONFIRMED:
        subject = 'Commande confirmee';
        message = `Bonne nouvelle ! Votre commande #${order.id.substring(0, 8)} est confirmee et en cours de preparation.`;
        break;
      case OrderStatus.DELIVERING:
        subject = 'Votre commande est en route';
        message = `Vos legumes frais arrivent ! Votre commande #${order.id.substring(0, 8)} a ete remise a notre livreur.`;
        break;
      case OrderStatus.DELIVERED:
        subject = 'Commande livree';
        message = `Bonne degustation ! Votre commande #${order.id.substring(0, 8)} a ete marquee comme livree.`;
        break;
    }

    if (subject && order.user && order.user.email) {
      await this.mailService.sendMail({
        to: order.user.email,
        subject,
        html: `<h1>${subject}</h1><p>Bonjour ${order.user.firstName || 'Client'},</p><p>${message}</p>`
      });
    }
  }

  async sendNewsletter(subject: string, html: string) {
    return this.mailService.sendCampaign(subject, html);
  }
}
