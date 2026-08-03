import { Body, Controller, Delete, Get, Headers, Param, Post, Put, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('api/commerce')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('health')
  health() {
    return { service: 'commerce-api', status: 'ok' };
  }

  @Get('categories')
  categories(@Query('lang') language = 'pl') {
    return this.catalog.getCategories(language);
  }

  @Get('categories/:slug')
  category(@Param('slug') slug: string, @Query('lang') language = 'pl') {
    return this.catalog.getCategory(slug, language);
  }

  @Get('products/:id')
  product(@Param('id') id: string, @Query('lang') language = 'pl', @Query('userId') userId = '') {
    return this.catalog.getProduct(id, language, userId);
  }

  @Post('products/:id/comments')
  createProductComment(@Param('id') id: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.catalog.createProductComment(id, body, authorization);
  }

  @Put('products/:id/rating')
  rateProduct(@Param('id') id: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.catalog.rateProduct(id, body, authorization);
  }

  @Put('comments/:id/vote')
  voteProductComment(@Param('id') id: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.catalog.voteProductComment(Number(id), body, authorization);
  }

  @Delete('comments/:id')
  deleteProductComment(@Param('id') id: string, @Headers('authorization') authorization = '') {
    return this.catalog.deleteProductComment(Number(id), authorization);
  }

  @Get('search/products')
  searchProducts(@Query('q') query = '', @Query('lang') language = 'pl') {
    return this.catalog.searchProducts(query, language);
  }

  @Get('checkout')
  checkout(@Query('lang') language = 'pl') {
    return this.catalog.getCheckout(language);
  }

  @Post('orders')
  createOrder(@Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.catalog.createOrder(body, authorization);
  }

  @Get('admin/snapshot')
  adminSnapshot() {
    return this.catalog.getAdminSnapshot();
  }

  @Put('admin/categories/:slug')
  updateCategory(@Param('slug') slug: string, @Body() body: unknown) {
    return this.catalog.updateCategory(slug, body);
  }

  @Post('admin/categories')
  createCategory(@Body() body: unknown) {
    return this.catalog.createCategory(body);
  }

  @Delete('admin/categories/:slug')
  deleteCategory(@Param('slug') slug: string) {
    return this.catalog.deleteCategory(slug);
  }

  @Put('admin/products/:sku')
  updateProduct(@Param('sku') sku: string, @Body() body: unknown) {
    return this.catalog.updateProduct(sku, body);
  }

  @Post('admin/products')
  createProduct(@Body() body: unknown) {
    return this.catalog.createProduct(body);
  }

  @Delete('admin/products/:sku')
  deleteProduct(@Param('sku') sku: string) {
    return this.catalog.deleteProduct(sku);
  }
}
