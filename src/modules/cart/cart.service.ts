import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from './cart.entity';
import { CartItem } from './cart-item.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart) private cartRepo: Repository<Cart>,
    @InjectRepository(CartItem) private cartItemRepo: Repository<CartItem>,
  ) {}

  async getCart(userId: string) {
    let cart = await this.cartRepo.findOne({ where: { userId } });
    if (!cart) {
      cart = this.cartRepo.create({ userId });
      await this.cartRepo.save(cart);
    }
    return cart;
  }

  async addItem(userId: string, dto: any) {
    const cart = await this.getCart(userId);
    let item = cart.items?.find((i) => i.productId === dto.productId);

    if (item) {
      item.quantity += dto.quantity;
      await this.cartItemRepo.save(item);
    } else {
      item = this.cartItemRepo.create({
        cartId: cart.id,
        productId: dto.productId,
        productName: dto.productName,
        price: dto.price,
        imageUrl: dto.imageUrl,
        quantity: dto.quantity,
      });
      await this.cartItemRepo.save(item);
    }
    return this.getCart(userId);
  }

  async updateQuantity(userId: string, productId: string, quantity: number) {
    const cart = await this.getCart(userId);
    const item = cart.items?.find((i) => i.productId === productId);
    
    if (item) {
      item.quantity = quantity;
      await this.cartItemRepo.save(item);
    }

    return this.getCart(userId);
  }

  async removeItem(userId: string, productId: string) {
    const cart = await this.getCart(userId);
    const item = cart.items?.find((i) => i.productId === productId);
    
    if (item) {
      await this.cartItemRepo.remove(item);
    }

    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cart = await this.getCart(userId);
    if (cart.items?.length) {
      await this.cartItemRepo.remove(cart.items);
    }
    return this.getCart(userId);
  }
}
