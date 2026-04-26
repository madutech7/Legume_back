import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Recherche plein texte de produits' })
  async search(@Query('q') query: string) {
    const normalizedQuery = query?.trim();
    if (!normalizedQuery) return { success: true, data: [] };
    const data = await this.searchService.searchProducts(normalizedQuery);
    return { success: true, data };
  }
}
