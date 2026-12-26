import { Controller, Get, Query } from '@nestjs/common';
import { BriefResponse, BriefService } from './brief.service';
import { BriefQueryDto } from './dto/brief-query.dto';

@Controller('brief')
export class BriefController {
  constructor(private readonly brief: BriefService) {}

  @Get()
  get(@Query() query: BriefQueryDto): Promise<BriefResponse> {
    return this.brief.getBrief(query.date);
  }
}
