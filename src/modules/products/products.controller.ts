import { Controller, Get, Post, Body, Param, Put, Delete, Query, UseGuards } from '@nestjs/common';
import { CreateReviewDto } from './dto/create-review.dto';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { Public } from '../../common/decorators/public.decorator';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get(':id/reviews')
  @ApiOperation({ summary: 'Obtenir les avis d\'un produit' })
  async getReviews(@Param('id') id: string) {
    const data = await this.productsService.findReviewsByProduct(id);
    return { success: true, data };
  }

  @ApiBearerAuth('access-token')
  @Post(':id/reviews')
  @ApiOperation({ summary: 'Laisser un avis sur un produit' })
  async addReview(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReviewDto
  ) {
    const data = await this.productsService.addReview(userId, id, dto.rating, dto.comment);
    return { success: true, data };
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Obtenir tous les produits' })
  async findAll(@Query() query: any) {
    const data = await this.productsService.findAll(query);
    return { success: true, data };
  }

  @Public()
  @Get('categories/all')
  @ApiOperation({ summary: 'Obtenir toutes les catégories' })
  async findAllCategories() {
    const data = await this.productsService.findAllCategories();
    return { success: true, data };
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Obtenir un produit par ID' })
  async findOne(@Param('id') id: string) {
    const data = await this.productsService.findOne(id);
    return { success: true, data };
  }

  // --- Admin Routes ---
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Créer un produit (Admin)' })
  async create(@Body() dto: any) {
    const data = await this.productsService.create(dto);
    return { success: true, data };
  }

  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Put(':id')
  @ApiOperation({ summary: 'Modifier un produit (Admin)' })
  async update(@Param('id') id: string, @Body() dto: any) {
    const data = await this.productsService.update(id, dto);
    return { success: true, data };
  }

  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer un produit (Admin)' })
  async remove(@Param('id') id: string) {
    const data = await this.productsService.remove(id);
    return { success: true, data };
  }

  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Post('categories')
  @ApiOperation({ summary: 'Créer une catégorie (Admin)' })
  async createCategory(@Body() dto: any) {
    const data = await this.productsService.createCategory(dto);
    return { success: true, data };
  }

  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Delete('categories/:id')
  @ApiOperation({ summary: 'Supprimer une catégorie (Admin)' })
  async removeCategory(@Param('id') id: string) {
    const data = await this.productsService.removeCategory(id);
    return { success: true, data };
  }
}
