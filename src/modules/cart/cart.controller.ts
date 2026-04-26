import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('cart')
@ApiBearerAuth('access-token')
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Obtenir mon panier' })
  async getCart(@CurrentUser('id') userId: string) {
    return this.cartService.getCart(userId);
  }

  @Post('items')
  @ApiOperation({ summary: 'Ajouter un article au panier' })
  async addItem(@CurrentUser('id') userId: string, @Body() dto: any) {
    return this.cartService.addItem(userId, dto);
  }

  @Put('items/:productId')
  @ApiOperation({ summary: 'Mettre à jour la quantité' })
  async updateItemQuantity(
    @CurrentUser('id') userId: string, 
    @Param('productId') productId: string, 
    @Body('quantity') quantity: number
  ) {
    return this.cartService.updateQuantity(userId, productId, quantity);
  }

  @Delete('items/:productId')
  @ApiOperation({ summary: 'Supprimer un article' })
  async removeItem(@CurrentUser('id') userId: string, @Param('productId') productId: string) {
    return this.cartService.removeItem(userId, productId);
  }

  @Delete()
  @ApiOperation({ summary: 'Vider le panier' })
  async clearCart(@CurrentUser('id') userId: string) {
    return this.cartService.clearCart(userId);
  }
}
