import { IsNumber, IsString, Min, Max, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ example: 5, description: 'Note entre 1 et 5' })
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiProperty({ example: 'Produit incroyable !', description: 'Le contenu de l\'avis' })
  @IsString()
  @Length(3, 500)
  comment: string;
}
