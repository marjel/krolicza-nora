import { Controller, Get, Param, Query } from '@nestjs/common';

import { CmsService } from './cms.service';

@Controller('api/cms')
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Get('navigation')
  getNavigation(@Query('lang') language = 'pl') {
    return this.cmsService.getNavigation(language);
  }

  @Get('pages/home')
  getHomePage(@Query('lang') language = 'pl') {
    return this.cmsService.getHomePage(language);
  }

  @Get('shop')
  getShop(@Query('lang') language = 'pl') {
    return this.cmsService.getShop(language);
  }

  @Get('shop/categories/:slug')
  getCategory(@Param('slug') slug: string, @Query('lang') language = 'pl') {
    return this.cmsService.getCategory(slug, language);
  }

  @Get('shop/products/:id')
  getProduct(@Param('id') id: string, @Query('lang') language = 'pl') {
    return this.cmsService.getProduct(id, language);
  }

  @Get('checkout')
  getCheckout(@Query('lang') language = 'pl') {
    return this.cmsService.getCheckout(language);
  }
}
