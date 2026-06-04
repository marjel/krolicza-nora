import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';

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

  @Get('pages/:slug')
  getPage(@Param('slug') slug: string, @Query('lang') language = 'pl') {
    return this.cmsService.getPublicPage(slug, language);
  }

  @Get('blog')
  getBlog(@Query('lang') language = 'pl') {
    return this.cmsService.getBlog(language);
  }

  @Get('blog/articles/:slug')
  getArticle(@Param('slug') slug: string, @Query('lang') language = 'pl', @Query('username') username = '') {
    return this.cmsService.getArticle(slug, language, username);
  }

  @Post('blog/articles/:slug/comments')
  createArticleComment(@Param('slug') slug: string, @Body() body: unknown) {
    return this.cmsService.createArticleComment(slug, body);
  }

  @Put('blog/articles/:slug/rating')
  rateArticle(@Param('slug') slug: string, @Body() body: unknown) {
    return this.cmsService.rateArticle(slug, body);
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

  @Get('admin/snapshot')
  getAdminSnapshot() {
    return this.cmsService.getAdminSnapshot();
  }

  @Put('admin/pages/:slug')
  updatePage(@Param('slug') slug: string, @Body() body: unknown) {
    return this.cmsService.updatePage(slug, body);
  }

  @Post('admin/pages')
  createPage(@Body() body: unknown) {
    return this.cmsService.createPage(body);
  }

  @Post('admin/articles')
  createArticle(@Body() body: unknown) {
    return this.cmsService.createPage({ ...(body as object), template: 'article' });
  }

  @Put('admin/article-comments/:id/status')
  moderateArticleComment(@Param('id') id: string, @Body() body: unknown) {
    return this.cmsService.moderateArticleComment(Number(id), body);
  }

  @Put('admin/categories/:slug')
  updateCategory(@Param('slug') slug: string, @Body() body: unknown) {
    return this.cmsService.updateCategory(slug, body);
  }

  @Post('admin/categories')
  createCategory(@Body() body: unknown) {
    return this.cmsService.createCategory(body);
  }

  @Put('admin/products/:sku')
  updateProduct(@Param('sku') sku: string, @Body() body: unknown) {
    return this.cmsService.updateProduct(sku, body);
  }

  @Post('admin/products')
  createProduct(@Body() body: unknown) {
    return this.cmsService.createProduct(body);
  }

  @Post('admin/assets')
  createAsset(@Body() body: unknown) {
    return this.cmsService.createAsset(body);
  }

  @Put('admin/assets/:id')
  updateAsset(@Param('id') id: string, @Body() body: unknown) {
    return this.cmsService.updateAsset(Number(id), body);
  }

  @Post('admin/asset-folders')
  createAssetFolder(@Body() body: unknown) {
    return this.cmsService.createAssetFolder(body);
  }
}
