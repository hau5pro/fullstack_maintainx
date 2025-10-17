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

export interface QueryOptions {
  limit?: number;
  after?: Record<string, any>; // cursor key(s)
  orderBy?: string;
  direction?: SortOrder;
}

// Defining an ORM api because who wants to raw dog SQL
export const db = {
  async select<T = any>(table: string, where?: Where, options?: QueryOptions): Promise<T[]> {
    const dbo = await getConnection();
    const { clause, params } = buildWhere(where);

    const direction = options?.direction === SortOrder.Descending ? SortOrder.Descending : SortOrder.Ascending;

    const limit = Number(options?.limit);

    let sql = `SELECT * FROM ${table} ${clause}`;

    // Handle cursor filtering
    if (options?.after) {
      const fields = Object.keys(options.after);
      const values = Object.values(options.after);

      sql += clause ? " AND (" : " WHERE (";

      // Builds e.g. (a > ?) OR (a = ? AND b > ?)
      const parts: string[] = [];
      for (let i = 0; i < fields.length; i++) {
        const equalPrefix = fields
          .slice(0, i)
          .map((f) => `${f} = ?`)
          .join(" AND ");
        parts.push(`${equalPrefix ? `${equalPrefix} AND ` : ""}${fields[i]} > ?`);
      }
      sql += parts.join(" OR ") + ")";
      params.push(...values.flatMap((v) => new Array(fields.length).fill(v)));
    }

    if (options?.orderBy) {
      sql += ` ORDER BY ${options.orderBy} ${direction}`;
    }

    sql += ` LIMIT ?`;
    params.push(limit);

    //console.info(sql);
    return dbo.all<T[]>(sql, params);
  },

  async selectOne<T = any>(table: string, where?: Where, options?: QueryOptions): Promise<T | undefined> {
    const results = await this.select<T>(table, where, { ...options, limit: 1 });
    return results[0];
  },

  async insert(table: string, values: Values) {
    const dbo = await getConnection();
    const { cols, placeholders, params } = buildInsert(values);
    const sql = `INSERT INTO ${table} ${cols} VALUES ${placeholders}`;
    return dbo.run(sql, params);
  },

  async update(table: string, values: Values, where: Where) {
    const dbo = await getConnection();
    const set = buildUpdate(values);
    const cond = buildWhere(where);
    const sql = `UPDATE ${table} SET ${set.clause} ${cond.clause}`;
    return dbo.run(sql, [...set.params, ...cond.params]);
  },

  async delete(table: string, where: Where) {
    const dbo = await getConnection();
    const { clause, params } = buildWhere(where);
    const sql = `DELETE FROM ${table} ${clause}`;
    return dbo.run(sql, params);
  },

  async join<T = any>(opts: {
    base: string;
    join: {
      table: string;
      alias?: string;
      on: string;
      type?: JoinType;
    };
    columns?: string; // default: "*"
    where?: Where;
    orderBy?: string;
    direction?: SortOrder;
  }): Promise<T[]> {
    const dbo = await getConnection();
    const { clause, params } = buildWhere(opts.where);

    const joinType = opts.join.type ?? JoinType.Inner;
    const alias = opts.join.alias ? ` ${opts.join.alias}` : "";
    const columns = opts.columns ?? "*";

    let sql = `
    SELECT ${columns}
    FROM ${opts.base}
    ${joinType} JOIN ${opts.join.table}${alias}
      ON ${opts.join.on}
    ${clause}
  `;

    if (opts.orderBy) {
      const direction = opts.direction === SortOrder.Descending ? SortOrder.Descending : SortOrder.Ascending;
      sql += ` ORDER BY ${opts.orderBy} ${direction}`;
    }

    //console.info(sql);
    return dbo.all<T[]>(sql, params);
  },
};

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
