import { Controller, Get, Query, UseGuards } from '@nestjs/common';

import { PetitionsEnabledGuard } from './petitions-enabled.guard';
import { PetitionsService } from './petitions.service';

@Controller('api/cms/petitions')
@UseGuards(PetitionsEnabledGuard)
export class PetitionsController {
  constructor(private readonly petitions: PetitionsService) {}

  @Get()
  list(@Query('page') page = '1', @Query('pageSize') pageSize = '20') {
    return this.petitions.listPublic(Number(page), Number(pageSize));
  }
}
