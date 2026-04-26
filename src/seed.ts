import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ProductsService } from './modules/products/products.service';
import { Category } from './modules/products/category.entity';
import { Injectable, Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Seeder');
  const app = await NestFactory.createApplicationContext(AppModule);
  
  const productsService = app.get(ProductsService);

  logger.log('Starting seeder...');

  // 1. Create Categories
  const categoriesToCreate = [
    { name: 'Légumes', emoji: '🥦', description: 'Légumes frais et de saison', imageUrl: 'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60' },
    { name: 'Fruits', emoji: '🍎', description: 'Fruits bio locaux', imageUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60' },
    { name: 'Herbes', emoji: '🌿', description: 'Herbes aromatiques', imageUrl: 'https://images.unsplash.com/photo-1596417721591-ecabcb0bc36e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60' },
  ];

  const categories: Category[] = [];
  for (const catDto of categoriesToCreate) {
    const existing = await productsService.findAllCategories().then(list => list.find(l => l.name === catDto.name));
    if (!existing) {
        categories.push(await productsService.createCategory(catDto));
        logger.log(`Created category: ${catDto.name}`);
    } else {
        categories.push(existing);
    }
  }

  // 2. Create Products
  const productsToCreate = [
    {
      name: 'Tomates Grappes',
      description: 'Belles tomates grappes juteuses, parfaites pour les salades.',
      price: 1500,
      stockQuantity: 100,
      isBio: true,
      isLocal: true,
      isSeasonal: true,
      categoryId: categories.find(c => c.name === 'Légumes')?.id,
      attributes: { unit: 'kg', origin: 'Mboro', rating: 4.8, reviewCount: 12 },
      images: [{ url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Carottes Fanes',
      description: 'Carottes fraîches avec leurs fanes, récoltées le jour même.',
      price: 1200,
      stockQuantity: 250,
      isBio: true,
      isLocal: true,
      categoryId: categories.find(c => c.name === 'Légumes')?.id,
      attributes: { unit: 'botte', origin: 'Niayes', rating: 4.5, reviewCount: 8 },
      images: [{ url: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Pommes de Terre',
      description: 'Pommes de terre idéales pour les frites ou la purée.',
      price: 800,
      stockQuantity: 500,
      isLocal: true,
      isPromo: true,
      compareAtPrice: 1000,
      categoryId: categories.find(c => c.name === 'Légumes')?.id,
      attributes: { unit: 'kg', origin: 'Kayar', rating: 4.2, reviewCount: 30 },
      images: [{ url: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Oignons',
      description: 'Oignons locaux savoureux, base de la cuisine sénégalaise.',
      price: 900,
      stockQuantity: 400,
      isLocal: true,
      categoryId: categories.find(c => c.name === 'Légumes')?.id,
      attributes: { unit: 'kg', origin: 'Podor', rating: 4.7, reviewCount: 50 },
      images: [{ url: 'https://images.unsplash.com/photo-1620580971203-7bf1c36bc001?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Mangues Kent',
      description: 'Mangues sucrées et sans fibres, un délice !',
      price: 2500,
      stockQuantity: 50,
      isLocal: true,
      isSeasonal: true,
      isFeatured: true,
      categoryId: categories.find(c => c.name === 'Fruits')?.id,
      attributes: { unit: 'kg', origin: 'Casamance', rating: 5.0, reviewCount: 154 },
      images: [{ url: 'https://images.unsplash.com/photo-1553279768-865429fd0079?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Bananes Douces',
      description: 'Bouquet de bananes bien mûres pour faire le plein dénergie.',
      price: 1500,
      stockQuantity: 120,
      isLocal: true,
      categoryId: categories.find(c => c.name === 'Fruits')?.id,
      attributes: { unit: 'régime', origin: 'Tambacounda', rating: 4.6, reviewCount: 23 },
      images: [{ url: 'https://images.unsplash.com/photo-1571501679680-de32f1e7aad4?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Citrons Verts',
      description: 'Citrons verts juteux pour assaisonner vos plats.',
      price: 1000,
      stockQuantity: 80,
      isBio: true,
      categoryId: categories.find(c => c.name === 'Fruits')?.id,
      attributes: { unit: 'kg', origin: 'Pout', rating: 4.4, reviewCount: 11 },
      images: [{ url: 'https://images.unsplash.com/photo-1590502593747-42a996111158?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Menthe Fraîche',
      description: 'Botel de menthe très parfumée pour le thé.',
      price: 200,
      stockQuantity: 50,
      isBio: true,
      isLocal: true,
      categoryId: categories.find(c => c.name === 'Herbes')?.id,
      attributes: { unit: 'botte', origin: 'Dakar', rating: 4.9, reviewCount: 88 },
      images: [{ url: 'https://images.unsplash.com/photo-1596417721591-ecabcb0bc36e?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Persil',
      description: 'Persil vert extra frais pour toutes vos marinades.',
      price: 250,
      stockQuantity: 40,
      isLocal: true,
      categoryId: categories.find(c => c.name === 'Herbes')?.id,
      attributes: { unit: 'botte', origin: 'Dakar', rating: 4.1, reviewCount: 5 },
      images: [{ url: 'https://images.unsplash.com/photo-1606859346045-8f65d6bdced9?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    },
    {
      name: 'Aubergines Diakhatou',
      description: 'Aubergines amères incontournables du thiéboudienne.',
      price: 700,
      stockQuantity: 60,
      isLocal: true,
      isFeatured: true,
      categoryId: categories.find(c => c.name === 'Légumes')?.id,
      attributes: { unit: 'kg', origin: 'Niayes', rating: 4.8, reviewCount: 33 },
      images: [{ url: 'https://images.unsplash.com/photo-1614735235881-79bce4162957?auto=format&fit=crop&w=500&q=60', position: 1 }] as any
    }
  ];

  for (const prodDto of productsToCreate) {
    const existing = await productsService.findAll({ search: prodDto.name }).then(res => res.data.find(p => p.name === prodDto.name));
    if (!existing) {
        await productsService.create(prodDto);
        logger.log(`Created product: ${prodDto.name}`);
    } else {
        logger.log(`Product already exists: ${prodDto.name}`);
    }
  }

  logger.log('Seeder completed successfully.');
  await app.close();
}

bootstrap();
