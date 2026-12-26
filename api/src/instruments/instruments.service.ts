import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Instrument } from './instrument';

@Injectable()
export class InstrumentsService {
  constructor(private readonly db: DatabaseService) {}

  findAll(): Promise<Instrument[]> {
    return this.db.query<Instrument>('SELECT symbol, name, sector FROM instruments ORDER BY symbol');
  }

  async findOne(symbol: string): Promise<Instrument | undefined> {
    const [instrument] = await this.db.query<Instrument>(
      'SELECT symbol, name, sector FROM instruments WHERE symbol = $1',
      [symbol],
    );
    return instrument;
  }
}
