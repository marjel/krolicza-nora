import { BadRequestException, Body, Controller, Delete, Get, Headers, Param, Post, Put, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';

import { uploadsPath } from '../uploads-path';
import { AdminAuthService } from './admin-auth.service';
import { CmsService } from './cms.service';
import { SearchConsoleService } from './search-console.service';

interface UploadedImageFile {
  filename: string;
  originalname: string;
}

@Controller('api/cms')
export class CmsController {
  constructor(
    private readonly cmsService: CmsService,
    private readonly adminAuth: AdminAuthService,
    private readonly searchConsole: SearchConsoleService,
  ) {}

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
  createArticleComment(@Param('slug') slug: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.cmsService.createArticleComment(slug, body, authorization);
  }

  @Put('blog/articles/:slug/rating')
  rateArticle(@Param('slug') slug: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.cmsService.rateArticle(slug, body, authorization);
  }

  @Put('blog/comments/:id/vote')
  voteArticleComment(@Param('id') id: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.cmsService.voteArticleComment(Number(id), body, authorization);
  }

  @Delete('blog/comments/:id')
  deleteOwnArticleComment(@Param('id') id: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.cmsService.deleteArticleCommentForUser(Number(id), body, authorization);
  }

  @Get('adoptions')
  getAdoptions(@Query('lang') language = 'pl') {
    return this.cmsService.getAdoptions(language);
  }

  @Get('adoptions/:slug')
  getAdoption(@Param('slug') slug: string, @Query('lang') language = 'pl') {
    return this.cmsService.getAdoption(slug, language);
  }

  @Get('organizations')
  getOrganizations() {
    return this.cmsService.getOrganizations();
  }

  @Post('contact')
  sendContact(@Body() body: unknown) {
    return this.cmsService.sendContactMessage(body);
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

  @Get('admin/search-console')
  getSearchConsoleStats(
    @Headers('authorization') authorization = '',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('dimensions') dimensions = 'query',
    @Query('rowLimit') rowLimit = '25',
  ) {
    this.adminAuth.requireAdmin(authorization);

    return this.searchConsole.getStats({
      startDate,
      endDate,
      dimensions: dimensions.split(',').map((dimension) => dimension.trim()).filter(Boolean),
      rowLimit: Number(rowLimit),
    });
  }

  @Post('admin/adoptions')
  createAdoptionListing(@Body() body: unknown) {
    return this.cmsService.createAdoptionListing(body);
  }

  @Put('admin/adoptions/:slug')
  updateAdoptionListing(@Param('slug') slug: string, @Body() body: unknown) {
    return this.cmsService.updateAdoptionListing(slug, body);
  }

  @Delete('admin/adoptions/:slug')
  deleteAdoptionListing(@Param('slug') slug: string) {
    return this.cmsService.deleteAdoptionListing(slug);
  }

  @Post('admin/organizations')
  createOrganization(@Body() body: unknown, @Headers('authorization') authorization = '') {
    this.adminAuth.requireAdmin(authorization);
    return this.cmsService.createOrganization(body);
  }

  @Put('admin/organizations/:slug')
  updateOrganization(@Param('slug') slug: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    this.adminAuth.requireAdmin(authorization);
    return this.cmsService.updateOrganization(slug, body);
  }

  @Delete('admin/organizations/:slug')
  deleteOrganization(@Param('slug') slug: string, @Headers('authorization') authorization = '') {
    this.adminAuth.requireAdmin(authorization);
    return this.cmsService.deleteOrganization(slug);
  }

  @Put('admin/menu-items/label')
  updateMenuItemLabel(@Body() body: unknown) {
    return this.cmsService.updateMenuItemLabel(body);
  }

  @Delete('admin/menu-items')
  deleteMenuItem(@Body() body: unknown) {
    return this.cmsService.deleteMenuItem(body);
  }

  @Put('admin/pages/:slug')
  updatePage(@Param('slug') slug: string, @Body() body: unknown) {
    return this.cmsService.updatePage(slug, body);
  }

  @Post('admin/pages')
  createPage(@Body() body: unknown) {
    return this.cmsService.createPage(body);
  }

  @Delete('admin/pages/:slug')
  deletePage(@Param('slug') slug: string) {
    return this.cmsService.deletePage(slug);
  }

  @Post('admin/articles')
  createArticle(@Body() body: unknown) {
    return this.cmsService.createPage({ ...(body as object), template: 'article' });
  }

  @Put('admin/article-comments/:id/status')
  moderateArticleComment(@Param('id') id: string, @Body() body: unknown) {
    return this.cmsService.moderateArticleComment(Number(id), body);
  }

  @Put('admin/article-comments/:id/visibility')
  setArticleCommentVisibility(@Param('id') id: string, @Body() body: unknown) {
    return this.cmsService.setArticleCommentVisibility(Number(id), body);
  }

  @Delete('admin/article-comments/:id')
  deleteArticleComment(@Param('id') id: string) {
    return this.cmsService.deleteArticleComment(Number(id));
  }

  @Put('admin/categories/:slug')
  updateCategory(@Param('slug') slug: string, @Body() body: unknown) {
    return this.cmsService.updateCategory(slug, body);
  }

  @Post('admin/categories')
  createCategory(@Body() body: unknown) {
    return this.cmsService.createCategory(body);
  }

  @Delete('admin/categories/:slug')
  deleteCategory(@Param('slug') slug: string) {
    return this.cmsService.deleteCategory(slug);
  }

  @Put('admin/products/:sku')
  updateProduct(@Param('sku') sku: string, @Body() body: unknown) {
    return this.cmsService.updateProduct(sku, body);
  }

  @Post('admin/products')
  createProduct(@Body() body: unknown) {
    return this.cmsService.createProduct(body);
  }

  @Delete('admin/products/:sku')
  deleteProduct(@Param('sku') sku: string) {
    return this.cmsService.deleteProduct(sku);
  }

  @Post('admin/assets')
  createAsset(@Body() body: unknown) {
    return this.cmsService.createAsset(body);
  }

  @Post('admin/assets/upload')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: uploadsPath,
      filename: (_request, file, callback) => {
        const extension = extname(file.originalname).toLowerCase();
        const baseName = file.originalname
          .slice(0, file.originalname.length - extension.length)
          .normalize('NFKD')
          .replace(/[^\w-]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .toLowerCase() || 'image';
        callback(null, `${Date.now()}-${baseName}${extension}`);
      },
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
      callback(file.mimetype.startsWith('image/') ? null : new BadRequestException('Dozwolone są wyłącznie pliki graficzne.'), file.mimetype.startsWith('image/'));
    },
  }))
  uploadAsset(@UploadedFile() file: UploadedImageFile | undefined, @Body() body: Record<string, string>) {
    if (!file) {
      throw new BadRequestException('Nie wybrano pliku graficznego.');
    }

    return this.cmsService.createAsset({
      name: body.name || file.originalname,
      src: `/api/uploads/${file.filename}`,
      alt: body.alt || body.name || file.originalname,
      kind: 'IMAGE',
      folderSlug: body.folderSlug || null,
    });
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
