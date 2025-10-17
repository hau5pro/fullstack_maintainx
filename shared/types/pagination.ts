export interface PaginatedResult<T, C = any> {
  data: T[];
  limit: number;
  hasMore: boolean;
  nextCursor?: C;
}
