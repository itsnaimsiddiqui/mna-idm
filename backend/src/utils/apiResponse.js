export const apiResponse = {
  success: (res, { message = 'Success', data = null, meta = null, statusCode = 200 } = {}) => {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      meta,
      timestamp: new Date().toISOString()
    });
  },

  error: (res, { message = 'Internal Server Error', error = null, statusCode = 500 } = {}) => {
    return res.status(statusCode).json({
      success: false,
      message,
      error: process.env.NODE_ENV === 'production' && statusCode === 500 ? null : error,
      timestamp: new Date().toISOString()
    });
  },

  pagination: (res, { message = 'Success', items = [], page = 1, limit = 20, total = 0, statusCode = 200 } = {}) => {
    const totalPages = Math.ceil(total / limit) || 1;
    return res.status(statusCode).json({
      success: true,
      message,
      data: items,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total: Number(total),
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      timestamp: new Date().toISOString()
    });
  }
};
