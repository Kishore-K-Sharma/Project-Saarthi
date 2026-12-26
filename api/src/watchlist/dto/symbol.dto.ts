import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';

export class SymbolDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @Matches(/^[A-Z0-9&-]+$/, {
    message: 'symbol is required and can only contain letters, numbers, & and -',
  })
  symbol!: string;
}
