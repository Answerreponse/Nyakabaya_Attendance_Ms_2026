const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

export function parsePagination(queryParams = {}) {
  const page = Math.max(Number.parseInt(queryParams.page, 10) || 1, 1);
  const requestedLimit = Number.parseInt(queryParams.limit, 10) || DEFAULT_LIMIT;
  const limit = Math.min(Math.max(requestedLimit, 1), MAX_LIMIT);
  return { page, limit, offset: (page - 1) * limit };
}

export function buildPaginationMeta(total, page, limit) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
