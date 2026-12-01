import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { PetitionDocumentsService } from './petition-documents.service';
import { PetitionOriginGuard } from './petition-origin.guard';
import { PetitionSignaturesService } from './petition-signatures.service';
import { PetitionsEnabledGuard } from './petitions-enabled.guard';
import { PetitionsService } from './petitions.service';

@Controller('api/cms/petitions')
@UseGuards(PetitionsEnabledGuard)
export class PetitionsController {
  constructor(
    private readonly petitions: PetitionsService,
    private readonly signatures: PetitionSignaturesService,
    private readonly documents: PetitionDocumentsService,
  ) {}

  @Get()
  list(@Query('page') page = '1', @Query('pageSize') pageSize = '20') {
    return this.petitions.listPublic(Number(page), Number(pageSize));
  }

  @Post('signatures/confirm')
  @HttpCode(200)
  @UseGuards(PetitionOriginGuard)
  confirm(@Body() body: unknown, @Req() request: Request) {
    return this.signatures.confirm(body, clientIp(request));
  }

  @Post('signatures/resend')
  @HttpCode(202)
  @UseGuards(PetitionOriginGuard)
  resend(@Body() body: unknown, @Req() request: Request) {
    return this.signatures.resend(body, clientIp(request));
  }

  @Post('signatures/withdraw/request')
  @HttpCode(202)
  @UseGuards(PetitionOriginGuard)
  requestWithdrawal(@Body() body: unknown, @Req() request: Request) {
    return this.signatures.requestWithdrawal(body, clientIp(request));
  }

  @Post('signatures/withdraw')
  @HttpCode(200)
  @UseGuards(PetitionOriginGuard)
  withdraw(@Body() body: unknown, @Req() request: Request) {
    return this.signatures.withdraw(body, clientIp(request));
  }

  @Post('signatures/unsubscribe')
  @HttpCode(200)
  @UseGuards(PetitionOriginGuard)
  unsubscribe(@Body() body: unknown, @Req() request: Request) {
    return this.signatures.unsubscribe(body, clientIp(request));
  }

  @Get(':slug')
  detail(@Param('slug') slug: string) {
    return this.petitions.detail(slug);
  }

  @Get(':slug/stats')
  @Header('Cache-Control', 'no-store')
  stats(@Param('slug') slug: string) {
    return this.petitions.stats(slug);
  }

  @Get(':slug/documents/:document')
  document(@Param('slug') slug: string, @Param('document') document: string) {
    return this.documents.publicDetail(slug, document);
  }

  @Get(':slug/documents/:document/pdf')
  async documentPdf(
    @Param('slug') slug: string,
    @Param('document') document: string,
    @Res() response: Response,
  ) {
    sendPdf(response, await this.documents.publicPdf(slug, document));
  }

  @Get(':slug/documents/:document/versions/:version/pdf')
  async documentVersionPdf(
    @Param('slug') slug: string,
    @Param('document') document: string,
    @Param('version', ParseIntPipe) version: number,
    @Res() response: Response,
  ) {
    sendPdf(response, await this.documents.publicPdf(slug, document, version));
  }

  @Get(':slug/pdf')
  async pdf(@Param('slug') slug: string, @Res() response: Response) {
    sendPdf(response, await this.petitions.pdf(slug));
  }

  @Get(':slug/versions/:version/pdf')
  async versionPdf(
    @Param('slug') slug: string,
    @Param('version', ParseIntPipe) version: number,
    @Res() response: Response,
  ) {
    sendPdf(response, await this.petitions.pdf(slug, version));
  }

  @Post(':slug/signatures')
  @HttpCode(202)
  @UseGuards(PetitionOriginGuard)
  sign(
    @Param('slug') slug: string,
    @Body() body: unknown,
    @Req() request: Request,
  ) {
    return this.signatures.sign(slug, body, clientIp(request));
  }
}

function clientIp(request: Request): string {
  return request.ip ?? request.socket.remoteAddress ?? 'unknown';
}

function sendPdf(
  response: Response,
  file: { buffer: Buffer; filename: string },
) {
  response
    .status(200)
    .set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${file.filename}"`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    })
    .send(file.buffer);
}
