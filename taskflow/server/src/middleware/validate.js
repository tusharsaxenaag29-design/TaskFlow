export const validate = (schemas = {}) => {
  return (req, res, next) => {
    const errorDetails = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        result.error.errors.forEach(err => {
          errorDetails.push(`Parameter "${err.path.join('.')}": ${err.message}`);
        });
      } else {
        req.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        result.error.errors.forEach(err => {
          errorDetails.push(`Query "${err.path.join('.')}": ${err.message}`);
        });
      } else {
        req.query = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        result.error.errors.forEach(err => {
          errorDetails.push(err.message);
        });
      } else {
        req.body = result.data;
      }
    }

    if (errorDetails.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errorDetails
      });
    }

    next();
  };
};
