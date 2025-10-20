import { getConnection } from "./db";

export type Where = Record<string, any>;
export type Values = Record<string, any>;

export enum SortOrder {
  Ascending = "ASC",
  Descending = "DESC",
}

export enum JoinType {
  Left = "LEFT",
  Inner = "INNER",
  Right = "RIGHT",
}

/* Query Interfaces */
interface BaseQuery {
  table: string;
  where?: Where;
  whereRaw?: string;
  params?: any[];
}

interface SelectQuery extends BaseQuery {
  columns?: string;
  orderBy?: string;
  orderByRaw?: string;
  direction?: SortOrder;
  limit?: number;
  after?: Record<string, any>;
}

interface InsertQuery extends BaseQuery {
  values: Values;
}

interface UpdateQuery extends BaseQuery {
  values: Values;
}

interface DeleteQuery extends BaseQuery {}

interface JoinQuery {
  base: string;
  joins: {
    table: string;
    alias?: string;
    on: string;
    type?: JoinType;
  }[];
  columns?: string;
  where?: Where;
  whereRaw?: string;
  params?: any[];
  orderBy?: string;
  orderByRaw?: string;
  direction?: SortOrder;
  limit?: number;
  after?: Record<string, any>;
}

/* ORM API */
export const db = {
  async select<T = any>(opts: SelectQuery): Promise<T[]> {
    const dbo = await getConnection();
    const { clause, params } = buildWhere(opts.where);

    const direction = opts.direction === SortOrder.Descending ? SortOrder.Descending : SortOrder.Ascending;

    const sqlParams: any[] = [...params, ...(opts.params ?? [])];
    const limit = Number(opts.limit) || 0;

    let sql = `SELECT ${opts.columns ?? "*"} FROM ${opts.table} ${clause}`;

    if (opts.whereRaw) {
      sql += clause ? ` AND (${opts.whereRaw})` : ` WHERE (${opts.whereRaw})`;
    }

    // Cursor pagination
    if (opts.after) {
      const fields = Object.keys(opts.after);
      const values = Object.values(opts.after);
      sql += clause || opts.whereRaw ? " AND (" : " WHERE (";

      const parts: string[] = [];
      for (let i = 0; i < fields.length; i++) {
        const equalPrefix = fields
          .slice(0, i)
          .map((f) => `${f} = ?`)
          .join(" AND ");
        parts.push(`${equalPrefix ? `${equalPrefix} AND ` : ""}${fields[i]} > ?`);
      }

      sql += parts.join(" OR ") + ")";
      sqlParams.push(...values.flatMap((v) => new Array(fields.length).fill(v)));
    }

    if (opts.orderByRaw) {
      sql += ` ORDER BY ${opts.orderByRaw}`;
    } else if (opts.orderBy) {
      sql += ` ORDER BY ${opts.orderBy} ${direction}`;
    }

    if (limit > 0) {
      sql += ` LIMIT ?`;
      sqlParams.push(limit);
    }

    // console.info(sql);
    return dbo.all<T[]>(sql, sqlParams);
  },

  async selectOne<T = any>(opts: SelectQuery): Promise<T | undefined> {
    const results = await this.select<T>({ ...opts, limit: 1 });
    return results[0];
  },

  async insert(opts: InsertQuery) {
    const dbo = await getConnection();
    const { cols, placeholders, params } = buildInsert(opts.values);
    const sql = `INSERT INTO ${opts.table} ${cols} VALUES ${placeholders}`;
    return dbo.run(sql, params);
  },

  async update(opts: UpdateQuery) {
    const dbo = await getConnection();
    const set = buildUpdate(opts.values);
    const cond = buildWhere(opts.where);
    const sql = `UPDATE ${opts.table} SET ${set.clause} ${cond.clause}`;
    return dbo.run(sql, [...set.params, ...cond.params]);
  },

  async delete(opts: DeleteQuery) {
    const dbo = await getConnection();
    const { clause, params } = buildWhere(opts.where);
    const sql = `DELETE FROM ${opts.table} ${clause}`;
    return dbo.run(sql, params);
  },

  async join<T = any>(opts: JoinQuery): Promise<T[]> {
    const dbo = await getConnection();
    const { clause, params } = buildWhere(opts.where);
    const sqlParams: any[] = [...params, ...(opts.params ?? [])];

    const columns = opts.columns ?? "*";

    // Build all JOIN clauses
    const joinClauses = opts.joins
      .map((j) => {
        const type = j.type ?? JoinType.Inner;
        const alias = j.alias ? ` ${j.alias}` : "";
        return `${type} JOIN ${j.table}${alias} ON ${j.on}`;
      })
      .join("\n");

    let sql = `
    SELECT ${columns}
    FROM ${opts.base}
    ${joinClauses}
    ${clause}
  `;

    if (opts.whereRaw) {
      sql += clause ? ` AND (${opts.whereRaw})` : ` WHERE (${opts.whereRaw})`;
    }

    // Handle cursor pagination
    if (opts.after) {
      const fields = Object.keys(opts.after);
      const values = Object.values(opts.after);
      sql += opts.whereRaw || clause ? " AND (" : " WHERE (";

      const parts: string[] = [];
      for (let i = 0; i < fields.length; i++) {
        const equalPrefix = fields
          .slice(0, i)
          .map((f) => `${f} = ?`)
          .join(" AND ");
        parts.push(`${equalPrefix ? `${equalPrefix} AND ` : ""}${fields[i]} > ?`);
      }

      sql += parts.join(" OR ") + ")";
      sqlParams.push(...values.flatMap((v) => new Array(fields.length).fill(v)));
    }

    if (opts.orderByRaw) {
      sql += ` ORDER BY ${opts.orderByRaw}`;
    } else if (opts.orderBy) {
      const direction = opts.direction === SortOrder.Descending ? SortOrder.Descending : SortOrder.Ascending;
      sql += ` ORDER BY ${opts.orderBy} ${direction}`;
    }

    if (opts.limit) {
      sql += ` LIMIT ?`;
      sqlParams.push(opts.limit);
    }

    // console.info(sql);
    return dbo.all<T[]>(sql, sqlParams);
  },

    async begin() {
    const dbo = await getConnection();
    await dbo.run("BEGIN TRANSACTION;");
  },

  async commit() {
    const dbo = await getConnection();
    await dbo.run("COMMIT;");
  },

  async rollback() {
    const dbo = await getConnection();
    await dbo.run("ROLLBACK;");
  },
};

/* Helpers */

function buildWhere(where?: Where) {
  if (!where || Object.keys(where).length === 0) return { clause: "", params: [] };
  const entries = Object.entries(where);
  const clause = "WHERE " + entries.map(([k]) => `${k} = ?`).join(" AND ");
  const params = entries.map(([, v]) => v);
  return { clause, params };
}

function buildInsert(values: Values) {
  const cols = Object.keys(values);
  const placeholders = cols.map(() => "?").join(",");
  const params = Object.values(values);
  return {
    cols: `(${cols.join(",")})`,
    placeholders: `(${placeholders})`,
    params,
  };
}

function buildUpdate(values: Values) {
  const entries = Object.entries(values);
  const clause = entries.map(([k]) => `${k} = ?`).join(", ");
  const params = entries.map(([, v]) => v);
  return { clause, params };
}
