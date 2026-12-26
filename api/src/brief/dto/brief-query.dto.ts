import { IsISO8601, IsOptional, Matches } from 'class-validator';

const DATE_MESSAGE = 'date must be a real calendar date in YYYY-MM-DD format';

export class BriefQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: DATE_MESSAGE })
  @IsISO8601({ strict: true }, { message: DATE_MESSAGE })
  date?: string;
}
