const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Parses optional pagination query parameters.
 * Preserves backward-compatible array responses when neither page nor limit is provided.
 */
const parsePagination = (query = {}) => {
    const hasPage = query.page !== undefined && query.page !== '';
    const hasLimit = query.limit !== undefined && query.limit !== '';

    if (!hasPage && !hasLimit) {
        return { isPaginated: false, page: 1, limit: 0, skip: 0 };
    }

    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const rawLimit = Number.parseInt(query.limit, 10) || DEFAULT_LIMIT;
    const limit = Math.min(MAX_LIMIT, Math.max(1, rawLimit));
    const skip = (page - 1) * limit;

    return { isPaginated: true, page, limit, skip };
};

/**
 * Formats standardized paginated response metadata.
 */
const formatPaginatedResponse = ({ data, total, page, limit }) => {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
        },
    };
};

module.exports = {
    parsePagination,
    formatPaginatedResponse,
    MAX_LIMIT,
    DEFAULT_LIMIT,
};
