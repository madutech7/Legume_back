import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Product } from './product.entity';
import { Category } from './category.entity';
import { Review } from './review.entity';
import slugify from 'slugify';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private productRepo: Repository<Product>,
    @InjectRepository(Category) private categoryRepo: Repository<Category>,
    @InjectRepository(Review) private reviewRepo: Repository<Review>,
  ) {}

  async findReviewsByProduct(productId: string) {
    return this.reviewRepo.find({
      where: { productId },
      relations: ['user'],
      order: { createdAt: 'DESC' }
    });
  }

  async addReview(userId: string, productId: string, rating: number, comment: string) {
    // 1. Check if product exists
    const product = await this.findOne(productId);

    // 2. Security: Check if user already reviewed this product
    const existingReview = await this.reviewRepo.findOne({
      where: { userId, productId }
    });
    if (existingReview) {
      throw new ConflictException('Vous avez déjà laissé un avis sur ce produit');
    }

    // 3. Validation: Double check rating range (Layer 2 defense)
    if (rating < 1 || rating > 5) {
      throw new BadRequestException('La note doit être comprise entre 1 et 5');
    }
    
    // 4. Create review
    const review = this.reviewRepo.create({
      userId,
      productId,
      rating,
      comment: comment.trim()
    });
    await this.reviewRepo.save(review);

    // 5. Recalculate average rating
    const reviews = await this.reviewRepo.find({ where: { productId } });
    const count = reviews.length;
    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / count;

    // 6. Update product attributes
    if (!product.attributes) product.attributes = {};
    product.attributes.rating = parseFloat(avg.toFixed(1));
    product.attributes.reviewCount = count;

    await this.productRepo.save(product);

    return review;
  }

  async findAll(query: any = {}) {
    const { category, search, limit = 50, page = 1 } = query;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };
    if (category && category !== 'all') where.category = { id: category };
    if (search) where.name = Like(`%${search}%`);

    const [data, total] = await this.productRepo.findAndCount({
      where,
      relations: ['category', 'images'],
      take: limit,
      skip,
      order: { createdAt: 'DESC' },
    });

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const product = await this.productRepo.findOne({
      where: { id },
      relations: ['category', 'images'],
    });
    if (!product) throw new NotFoundException('Produit non trouvé');
    return product;
  }

  async create(dto: any) {
    const slug = slugify(dto.name || 'produit', { lower: true, strict: true });
    
    // 1. Prepare base fields
    const productData: any = {
      ...dto,
      slug,
      stockQuantity: dto.stock || 0,
      compareAtPrice: dto.originalPrice || null,
      attributes: {
        unit: dto.unit || 'kg',
        origin: dto.origin || 'Sénégal',
        rating: 5.0, // Initial rating
        reviewCount: 0,
        nutritionFacts: dto.nutritionFacts || null
      }
    };

    // 2. Handle images
    if (dto.image) {
      productData.images = [{ url: dto.image, position: 0 }];
    } else if (dto.images && dto.images.length > 0) {
      productData.images = dto.images.map((url: string, i: number) => ({ url, position: i }));
    }

    // 3. Connect to category (by ID or by Name)
    if (dto.categoryId) {
      const cat = await this.categoryRepo.findOne({ where: { id: dto.categoryId } });
      if (cat) productData.category = cat;
    } else if (dto.category) {
      const cat = await this.categoryRepo.findOne({ where: { name: dto.category } });
      if (cat) productData.category = cat;
    }

    // Clean up
    delete productData.image;
    delete productData.stock;
    delete productData.unit;
    delete productData.origin;
    delete productData.rating;
    delete productData.reviewCount;
    delete productData.originalPrice;
    delete productData.nutritionFacts;

    const product = this.productRepo.create(productData);
    return this.productRepo.save(product);
  }

  async update(id: string, dto: any) {
    const product = await this.findOne(id);
    if (dto.name) {
      dto.slug = slugify(dto.name, { lower: true, strict: true });
    }
    
    // 1. Map simple fields
    if (dto.stock !== undefined) product.stockQuantity = dto.stock;
    if (dto.originalPrice !== undefined) product.compareAtPrice = dto.originalPrice;

    // 2. Map attributes
    if (!product.attributes) product.attributes = {};
    if (dto.unit) product.attributes.unit = dto.unit;
    if (dto.origin) product.attributes.origin = dto.origin;
    if (dto.nutritionFacts) product.attributes.nutritionFacts = dto.nutritionFacts;

    // 3. Map images
    if (dto.image) {
      product.images = [{ url: dto.image, position: 0 } as any];
    }

    // 4. Update category
    if (dto.categoryId) {
      const cat = await this.categoryRepo.findOne({ where: { id: dto.categoryId } });
      if (cat) product.category = cat;
    } else if (dto.category) {
      const cat = await this.categoryRepo.findOne({ where: { name: dto.category } });
      if (cat) product.category = cat;
    }

    // Clean up dto for Object.assign
    const cleanDto = { ...dto };
    const toDelete = ['stock','unit','origin','rating', 'reviewCount','image','category','categoryId','originalPrice', 'nutritionFacts'];
    toDelete.forEach(k => delete cleanDto[k]);

    Object.assign(product, cleanDto);
    return this.productRepo.save(product);
  }

  async remove(id: string) {
    await this.productRepo.delete(id);
    return { id };
  }

  // --- Categories ---
  async findAllCategories() {
    return this.categoryRepo.find({ order: { name: 'ASC' } });
  }

  async createCategory(dto: Partial<Category>) {
    const slug = slugify(dto.name || 'categorie', { lower: true, strict: true });
    const cat = this.categoryRepo.create({ ...dto, slug });
    return this.categoryRepo.save(cat);
  }

  async removeCategory(id: string) {
    await this.categoryRepo.delete(id);
    return { id };
  }
}
