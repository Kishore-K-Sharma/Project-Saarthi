import { Controller, Get } from '@nestjs/common';
import { Instrument } from './instrument';
import { InstrumentsService } from './instruments.service';

@Controller('instruments')
export class InstrumentsController {
  constructor(private readonly instruments: InstrumentsService) {}

  @Get()
  list(): Promise<Instrument[]> {
    return this.instruments.findAll();
  }
}
