import { Controller, Get, Param } from '@nestjs/common';

import { CmsService } from './cms.service';

@Controller('api/cms')
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Get('navigation')
  getNavigation() {
    return this.cmsService.getNavigation();
  }

  @Get('pages/home')
  getHomePage() {
    return this.cmsService.getHomePage();
  }

  @Get('shop')
  getShop() {
    return this.cmsService.getShop();
  }

  @Get('shop/categories/:slug')
  getCategory(@Param('slug') slug: string) {
    return this.cmsService.getCategory(slug);
  }

  @Get('checkout')
  getCheckout() {
    return this.cmsService.getCheckout();
  }
}
