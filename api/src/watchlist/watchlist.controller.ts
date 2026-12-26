import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { SymbolDto } from './dto/symbol.dto';
import { WatchlistItem, WatchlistService } from './watchlist.service';

@Controller('watchlist')
export class WatchlistController {
  constructor(private readonly watchlist: WatchlistService) {}

  @Get()
  list(): Promise<WatchlistItem[]> {
    return this.watchlist.findAll();
  }

  @Post()
  add(@Body() body: SymbolDto): Promise<WatchlistItem> {
    return this.watchlist.add(body.symbol);
  }

  @Delete(':symbol')
  @HttpCode(204)
  remove(@Param() params: SymbolDto): Promise<void> {
    return this.watchlist.remove(params.symbol);
  }
}
