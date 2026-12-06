import { BadRequestException, Body, Controller, Delete, Get, Headers, Param, Post, Put, Query, UnauthorizedException, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { unlink } from 'node:fs/promises';
import { extname, join } from 'node:path';

import { uploadsPath } from '../uploads-path';
import { AdminAuthService } from './admin-auth.service';
import { CmsAuditService } from './cms-audit.service';
import { CmsService } from './cms.service';
import { FacebookSyncService } from './facebook-sync.service';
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
    private readonly audit: CmsAuditService,
    private readonly searchConsole: SearchConsoleService,
    private readonly facebookSync: FacebookSyncService,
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
  async getBlog(
    @Query('lang') language = 'pl',
    @Query('includeDrafts') includeDrafts = '',
    @Headers('authorization') authorization = '',
  ) {
    let canSeeDrafts = false;
    if ((includeDrafts === 'true' || includeDrafts === '1') && authorization) {
      const session = await this.adminAuth.tryVerifyLiveSession(authorization);
      const scopes = Array.isArray(session?.scopes) ? session.scopes : [];
      canSeeDrafts = Boolean(
        session?.role === 'ADMIN' || scopes.includes('blog:manage') || scopes.includes('cms:admin'),
      );
    }
    return this.cmsService.getBlog(language, canSeeDrafts);
  }

  @Get('blog/articles/:slug')
  async getArticle(
    @Param('slug') slug: string,
    @Query('lang') language = 'pl',
    @Query('username') username = '',
    @Headers('authorization') authorization = '',
  ) {
    let canSeeDrafts = false;
    if (authorization) {
      const session = await this.adminAuth.tryVerifyLiveSession(authorization);
      const scopes = Array.isArray(session?.scopes) ? session.scopes : [];
      canSeeDrafts = Boolean(
        session?.role === 'ADMIN' || scopes.includes('blog:manage') || scopes.includes('cms:admin'),
      );
    }
    return this.cmsService.getArticle(slug, language, username, authorization, canSeeDrafts);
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

  @Get('admin/snapshot')
  async getAdminSnapshot(@Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'adoptions:manage', 'cms:admin']);
    return this.cmsService.getAdminSnapshot();
  }

  @Get('admin/search-console')
  async getSearchConsoleStats(
    @Headers('authorization') authorization = '',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('dimensions') dimensions = 'query',
    @Query('rowLimit') rowLimit = '25',
  ) {
    await this.adminAuth.requireLiveAnyScope(authorization, ['analytics:read', 'cms:admin']);

    return this.searchConsole.getStats({
      startDate,
      endDate,
      dimensions: dimensions.split(',').map((dimension) => dimension.trim()).filter(Boolean),
      rowLimit: Number(rowLimit),
    });
  }

  @Get('admin/system-health')
  async getSystemHealth(@Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAdmin(authorization);
    const [contentHealth, facebookSync] = await Promise.all([
      this.cmsService.getSystemHealthSummary(),
      this.facebookSync.getStatus(),
    ]);
    return {
      ...contentHealth,
      facebookSync,
    };
  }

  @Get('admin/audit-logs')
  async getAuditLogs(
    @Headers('authorization') authorization = '',
    @Query('limit') limit = '50',
    @Query('entityType') entityType?: string,
  ) {
    await this.adminAuth.requireLiveAdmin(authorization);
    return this.audit.list(Number(limit), entityType);
  }

  /** Server-to-server only (HMAC-signed with domain prefix + timestamp, blocked at Caddy). */
  @Post('internal/audit-logs')
  async createInternalAuditLog(
    @Headers('x-internal-audit-signature') signature = '',
    @Headers('x-internal-audit-timestamp') timestamp = '',
    @Body() body: { actorUserId?: string | null; actorName?: string; action?: string; entityType?: string; entityId?: string | null; summary?: string },
  ) {
    const payloadJson = JSON.stringify(body ?? {});
    if (!this.adminAuth.verifyInternalAuditSignature(signature, timestamp, payloadJson)) {
      throw new UnauthorizedException('Nieprawidłowy podpis wewnętrznego zdarzenia audytu.');
    }
    await this.audit.record({
      actorUserId: body.actorUserId ?? null,
      actorName: body.actorName || 'system',
      action: body.action || 'UPDATE',
      entityType: body.entityType || 'user',
      entityId: body.entityId ?? null,
      summary: body.summary || 'Zmiana w panelu administratora',
    });
    return { ok: true };
  }

  @Get('admin/facebook/status')
  async getFacebookSyncStatus(@Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'cms:admin']);
    return this.facebookSync.getStatus();
  }

  @Put('admin/facebook/settings')
  async updateFacebookSyncSettings(
    @Headers('authorization') authorization = '',
    @Body() body: { autoPublish?: boolean; syncSince?: string | null },
  ) {
    const actor = await this.adminAuth.requireLiveAdmin(authorization);
    const status = await this.facebookSync.updateSettings(body ?? {});
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'UPDATE_SETTINGS',
      entityType: 'blog',
      entityId: 'facebook-sync',
      summary: `Zmieniono ustawienia synchronizacji FB (auto-publikacja: ${status.autoPublish ? 'TAK' : 'NIE'}, od daty: ${status.syncSince || 'domyślne 7 dni'})`,
    });
    return status;
  }

  @Post('admin/facebook/sync')
  async syncFacebookPosts(@Headers('authorization') authorization = '') {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'cms:admin']);
    const result = await this.facebookSync.syncNow();
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'FACEBOOK_SYNC',
      entityType: 'blog',
      entityId: null,
      summary: result.error
        ? `Synchronizacja Facebooka zakończona błędem: ${result.error}`
        : `Synchronizacja Facebooka: zaimportowano ${result.imported}, pominięto ${result.skipped}`,
    });
    return result;
  }

  @Post('admin/adoptions')
  async createAdoptionListing(@Body() body: unknown, @Headers('authorization') authorization = '') {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['adoptions:manage', 'cms:admin']);
    const result = await this.cmsService.createAdoptionListing(body);
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'CREATE',
      entityType: 'adoption',
      entityId: (result as { slug?: string })?.slug ?? null,
      summary: `Dodano ogłoszenie adopcyjne: ${(result as { title?: string; slug?: string })?.title || (result as { slug?: string })?.slug || ''}`,
    });
    return result;
  }

  @Put('admin/adoptions/:slug')
  async updateAdoptionListing(@Param('slug') slug: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['adoptions:manage', 'cms:admin']);
    const result = await this.cmsService.updateAdoptionListing(slug, body);
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'UPDATE',
      entityType: 'adoption',
      entityId: slug,
      summary: `Zaktualizowano ogłoszenie adopcyjne: ${slug}`,
    });
    return result;
  }

  @Delete('admin/adoptions/:slug')
  async deleteAdoptionListing(@Param('slug') slug: string, @Headers('authorization') authorization = '') {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['adoptions:manage', 'cms:admin']);
    const result = await this.cmsService.deleteAdoptionListing(slug);
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'DELETE',
      entityType: 'adoption',
      entityId: slug,
      summary: `Usunięto ogłoszenie adopcyjne: ${slug}`,
    });
    return result;
  }

  @Post('admin/organizations')
  async createOrganization(@Body() body: unknown, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['adoptions:manage', 'cms:admin']);
    return this.cmsService.createOrganization(body);
  }

  @Put('admin/organizations/:slug')
  async updateOrganization(@Param('slug') slug: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['adoptions:manage', 'cms:admin']);
    return this.cmsService.updateOrganization(slug, body);
  }

  @Delete('admin/organizations/:slug')
  async deleteOrganization(@Param('slug') slug: string, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['adoptions:manage', 'cms:admin']);
    return this.cmsService.deleteOrganization(slug);
  }

  @Put('admin/menu-items/label')
  async updateMenuItemLabel(@Body() body: unknown, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['cms:admin']);
    return this.cmsService.updateMenuItemLabel(body);
  }

  @Delete('admin/menu-items')
  async deleteMenuItem(@Body() body: unknown, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['cms:admin']);
    return this.cmsService.deleteMenuItem(body);
  }

  @Put('admin/pages/:slug')
  async updatePage(@Param('slug') slug: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    const isArticle = (body as { template?: string })?.template === 'article';
    const actor = await this.adminAuth.requireLiveAnyScope(
      authorization,
      isArticle ? ['blog:manage', 'cms:admin'] : ['cms:admin'],
    );
    const result = await this.cmsService.updatePage(slug, body);
    const isPublished = (body as { isPublished?: boolean })?.isPublished;
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'UPDATE',
      entityType: isArticle ? 'blog' : 'page',
      entityId: slug,
      summary: `Zaktualizowano wpis/stronę „${slug}”${isPublished === false ? ' (szkic)' : isPublished === true ? ' (opublikowano)' : ''}`,
    });
    return result;
  }

  @Post('admin/pages')
  async createPage(@Body() body: unknown, @Headers('authorization') authorization = '') {
    const isArticle = (body as { template?: string })?.template === 'article';
    const actor = await this.adminAuth.requireLiveAnyScope(
      authorization,
      isArticle ? ['blog:manage', 'cms:admin'] : ['cms:admin'],
    );
    const result = await this.cmsService.createPage(body);
    const slug = (result as { slug?: string })?.slug ?? (body as { slug?: string })?.slug ?? '';
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'CREATE',
      entityType: isArticle ? 'blog' : 'page',
      entityId: slug,
      summary: `Utworzono wpis/stronę „${slug}”`,
    });
    return result;
  }

  @Delete('admin/pages/:slug')
  async deletePage(@Param('slug') slug: string, @Headers('authorization') authorization = '') {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['cms:admin']);
    const result = await this.cmsService.deletePage(slug);
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'DELETE',
      entityType: 'page',
      entityId: slug,
      summary: `Usunięto wpis/stronę „${slug}”`,
    });
    return result;
  }

  @Post('admin/articles')
  async createArticle(@Body() body: unknown, @Headers('authorization') authorization = '') {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'cms:admin']);
    const result = await this.cmsService.createPage({ ...(body as object), template: 'article' });
    const slug = (result as { slug?: string })?.slug ?? (body as { slug?: string })?.slug ?? '';
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'CREATE',
      entityType: 'blog',
      entityId: slug,
      summary: `Dodano artykuł na blogu „${slug}”`,
    });
    return result;
  }

  @Put('admin/article-comments/:id/status')
  async moderateArticleComment(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('authorization') authorization = '',
  ) {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'cms:admin']);
    const result = await this.cmsService.moderateArticleComment(Number(id), body);
    const status = (body as { status?: string })?.status ?? '';
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'MODERATE',
      entityType: 'comment',
      entityId: id,
      summary: `Zmieniono status komentarza #${id} na ${status}`,
    });
    return result;
  }

  @Put('admin/article-comments/:id/visibility')
  async setArticleCommentVisibility(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('authorization') authorization = '',
  ) {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'cms:admin']);
    const result = await this.cmsService.setArticleCommentVisibility(Number(id), body);
    const isHidden = Boolean((body as { isHidden?: boolean })?.isHidden);
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: isHidden ? 'HIDE' : 'SHOW',
      entityType: 'comment',
      entityId: id,
      summary: isHidden ? `Ukryto komentarz #${id}` : `Przywrócono widoczność komentarza #${id}`,
    });
    return result;
  }

  @Delete('admin/article-comments/:id')
  async deleteArticleComment(
    @Param('id') id: string,
    @Headers('authorization') authorization = '',
  ) {
    const actor = await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'cms:admin']);
    const result = await this.cmsService.deleteArticleComment(Number(id));
    await this.audit.record({
      actorUserId: actor.sub ?? null,
      actorName: actor.username || actor.email || 'anonymous',
      action: 'DELETE',
      entityType: 'comment',
      entityId: id,
      summary: `Usunięto komentarz #${id}`,
    });
    return result;
  }

  @Post('admin/assets')
  async createAsset(@Body() body: unknown, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'adoptions:manage', 'cms:admin']);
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
  async uploadAsset(
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body() body: Record<string, string>,
    @Headers('authorization') authorization = '',
  ) {
    try {
      await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'adoptions:manage', 'cms:admin']);
    } catch (err) {
      if (file?.filename) {
        await unlink(join(uploadsPath, file.filename)).catch(() => undefined);
      }
      throw err;
    }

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
  async updateAsset(@Param('id') id: string, @Body() body: unknown, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'adoptions:manage', 'cms:admin']);
    return this.cmsService.updateAsset(Number(id), body);
  }

  @Delete('admin/assets/:id')
  async deleteAsset(@Param('id') id: string, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'adoptions:manage', 'cms:admin']);
    return this.cmsService.deleteAsset(Number(id));
  }

  @Post('admin/asset-folders')
  async createAssetFolder(@Body() body: unknown, @Headers('authorization') authorization = '') {
    await this.adminAuth.requireLiveAnyScope(authorization, ['blog:manage', 'adoptions:manage', 'cms:admin']);
    return this.cmsService.createAssetFolder(body);
  }
}
