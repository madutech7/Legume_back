import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Only productId + quantity are accepted from the client.
 * Prices are ALWAYS recalculated server-side from the database
 * to prevent price manipulation attacks.
 */
class CreateOrderItemDto {
  @ApiProperty({ description: 'ID du produit (UUID)' })
  @IsUUID()
  productId: string;

  @ApiProperty({ description: 'Quantité commandée (min 1)' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(1)
  quantity: number;
}

class ShippingAddressDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  street: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  postalCode: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  country: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;
}

export class CreateOrderDto {
  @ApiProperty({ type: [CreateOrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  @ApiProperty({ type: ShippingAddressDto })
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress: ShippingAddressDto;
}
