const globalErrorHandler = (err, req, res, next) => {
  const statusCode =
    err.statusCode ||
    err.status ||
    (res.statusCode >= 400 ? res.statusCode : 500);

  const message = err.message ? err.message : "Internal Server Error";

  res.status(statusCode).json({
    success: false,
    message: message,
    //stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
};

export default globalErrorHandler;
