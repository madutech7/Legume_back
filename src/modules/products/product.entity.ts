import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, OneToMany, JoinColumn,
} from 'typeorm';
import { Category } from './category.entity';
import { ProductImage } from './product-image.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ unique: true, length: 255 })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  compareAtPrice?: number;

  @Column({ default: 0 })
  stockQuantity: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isBio: boolean;

  @Column({ default: false })
  isLocal: boolean;

  @Column({ default: false })
  isSeasonal: boolean;

  @Column({ default: false })
  isNew: boolean;

  @Column({ default: false })
  isPromo: boolean;

  @Column({ default: false })
  isFeatured: boolean;

  // Flexible attributes stored as JSONB (origin, unit, nutritionFacts, rating…)
  @Column({ type: 'jsonb', nullable: true, default: () => "'{}'::jsonb" })
  attributes: {
    unit?: string;
    origin?: string;
    rating?: number;
    reviewCount?: number;
    nutritionFacts?: {
      calories: number;
      proteins: number;
      carbs: number;
      fat: number;
      fiber: number;
      vitamins: string[];
    };
  };

  @ManyToOne(() => Category, (cat) => cat.products, { nullable: true, eager: false })
  @JoinColumn({ name: 'categoryId' })
  category?: Category;

  @Column({ nullable: true })
  categoryId?: string;

  @OneToMany(() => ProductImage, (img) => img.product, { cascade: true, eager: true })
  images: ProductImage[];

  // Full-text search vector (auto-updated via trigger in production)
  @Column({ type: 'tsvector', nullable: true, select: false })
  searchVector?: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
