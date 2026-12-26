import { Module } from '@nestjs/common';
import { PricesService } from '../prices/prices.service';
import { WatchlistModule } from '../watchlist/watchlist.module';
import { BriefController } from './brief.controller';
import { BriefService } from './brief.service';

@Module({
  imports: [WatchlistModule],
  controllers: [BriefController],
  providers: [BriefService, PricesService],
})
export class BriefModule {}
