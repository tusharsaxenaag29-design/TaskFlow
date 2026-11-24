export const errorHandler = (err, req, res, next) => {
  console.error('[Error]', err);

  const statusCode = err.status || err.statusCode || 500;
  const errorTitle = err.name || 'InternalServerError';
  let details = [];

  if (Array.isArray(err.details)) {
    details = err.details;
  } else if (err.message) {
    details = [err.message];
  } else {
    details = ['An unexpected error occurred'];
  }

  res.status(statusCode).json({
    error: err.error || err.message || errorTitle,
    details
  });
};
