import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Product } from '../products/product.entity';

@Injectable()
export class SearchService {
  constructor(
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
  ) {}

  async searchProducts(query: string) {
    // Simple ILIKE search (for full-text, we'd use pg_trgm or tsvector)
    return this.productRepo
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.images', 'images')
      .where('product.isActive = :isActive', { isActive: true })
      .andWhere(
        new Brackets((qb) => {
          qb.where('product.name ILIKE :query', { query: `%${query}%` })
            .orWhere('product.description ILIKE :query', { query: `%${query}%` })
            .orWhere('category.name ILIKE :query', { query: `%${query}%` });
        }),
      )
      .getMany();
  }
}
