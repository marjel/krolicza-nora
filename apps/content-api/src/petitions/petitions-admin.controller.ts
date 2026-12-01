import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';

import { PetitionAdminAccessService } from './petition-admin-access.service';
import { MAX_PDF_BYTES } from './petition-files';
import { PetitionsAdminService } from './petitions-admin.service';
import { PetitionsEnabledGuard } from './petitions-enabled.guard';

/** Every handler checks the session on the server; adminGuard in the browser is not enough. */
@Controller('api/cms/admin/petitions')
@UseGuards(PetitionsEnabledGuard)
export class PetitionsAdminController {
  constructor(
    private readonly admin: PetitionsAdminService,
    private readonly access: PetitionAdminAccessService,
  ) {}

  @Get()
  list(@Headers('authorization') authorization = '') {
    this.access.requireAdmin(authorization);
    return this.admin.list();
  }

  @Post()
  create(@Body() body: unknown, @Headers('authorization') authorization = '') {
    return this.admin.create(body, this.access.requireAdmin(authorization));
  }

  @Get(':id')
  get(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization = '',
  ) {
    this.access.requireAdmin(authorization);
    return this.admin.get(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
    @Headers('authorization') authorization = '',
  ) {
    return this.admin.update(id, body, this.access.requireAdmin(authorization));
  }

  @Post(':id/versions')
  createVersion(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization = '',
  ) {
    return this.admin.createVersion(
      id,
      this.access.requireAdmin(authorization),
    );
  }

  @Patch(':id/versions/:versionId')
  updateVersion(
    @Param('id', ParseIntPipe) id: number,
    @Param('versionId', ParseIntPipe) versionId: number,
    @Body() body: unknown,
    @Headers('authorization') authorization = '',
  ) {
    return this.admin.updateVersion(
      id,
      versionId,
      body,
      this.access.requireAdmin(authorization),
    );
  }

  @Post(':id/versions/:versionId/pdf')
  @UseInterceptors(
    FileInterceptor('file', {
      // No storage option: Multer keeps the upload in memory; storePdf() writes it after checks.
      limits: { fileSize: MAX_PDF_BYTES, files: 1 },
    }),
  )
  uploadPdf(
    @Param('id', ParseIntPipe) id: number,
    @Param('versionId', ParseIntPipe) versionId: number,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Headers('authorization') authorization = '',
  ) {
    return this.admin.uploadPdf(
      id,
      versionId,
      file,
      this.access.requireAdmin(authorization),
    );
  }

  @Post(':id/publish')
  publish(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
    @Headers('authorization') authorization = '',
  ) {
    return this.admin.publish(
      id,
      body,
      this.access.requireAdmin(authorization),
    );
  }

  @Post(':id/close')
  close(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization = '',
  ) {
    return this.admin.close(id, this.access.requireAdmin(authorization));
  }

  @Post(':id/archive')
  archive(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization = '',
  ) {
    return this.admin.archive(id, this.access.requireAdmin(authorization));
  }

  @Get(':id/stats')
  stats(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization = '',
  ) {
    this.access.requireAdmin(authorization);
    return this.admin.stats(id);
  }

  @Get(':id/signatures')
  signatures(
    @Param('id', ParseIntPipe) id: number,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '50',
    @Query('status') status: string | undefined,
    @Query('versionId') versionId: string | undefined,
    @Headers('authorization') authorization = '',
  ) {
    const session = this.access.requirePersonalDataAccess(authorization);
    return this.admin.signatures(
      id,
      Number(page),
      Number(pageSize),
      status,
      versionId ? Number(versionId) : undefined,
      session,
    );
  }

  @Get(':id/export')
  async export(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization = '',
    @Res() response: Response,
  ) {
    const { filename, csv } = await this.admin.exportCsv(
      id,
      this.access.requireAdmin(authorization),
    );
    response
      .status(200)
      .set({
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      })
      .send(csv);
  }
}
