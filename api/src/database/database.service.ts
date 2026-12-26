import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Pool, QueryResultRow, types } from 'pg';
import { loadConfig } from '../config';

const PG_DATE_OID = 1082;

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;

  constructor() {
    // pg turns DATE columns into JS Dates at local midnight, which can shift
    // the day depending on the server timezone. We only ever want YYYY-MM-DD.
    types.setTypeParser(PG_DATE_OID, (value) => value);

    this.pool = new Pool({ connectionString: loadConfig().databaseUrl });

    // Hosted databases close idle connections. Without a listener that error stops
    // the process; the pool opens a new connection on the next query.
    this.pool.on('error', (error) => this.logger.warn(`Idle connection lost: ${error.message}`));
  }

  async query<Row extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<Row[]> {
    const result = await this.pool.query<Row>(sql, params);
    return result.rows;
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
