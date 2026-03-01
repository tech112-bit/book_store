declare module "bcryptjs" {
  export function hash(password: string, rounds: number): Promise<string>;
  export function compare(password: string, hash: string): Promise<boolean>;
}

declare module "pg" {
  export type QueryResult<Row = unknown> = {
    rows: Row[];
    rowCount: number;
  };

  export type QueryResultRow = Record<string, unknown>;

  export interface PoolClient {
    query<Row = unknown>(text: string, params?: unknown[]): Promise<QueryResult<Row>>;
    release(): void;
  }

  export class Pool {
    constructor(config?: { connectionString?: string });
    query<Row = unknown>(text: string, params?: unknown[]): Promise<QueryResult<Row>>;
    connect(): Promise<PoolClient>;
  }
}
