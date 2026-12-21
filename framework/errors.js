class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

function resolveStatus(err) {
  const status = err && (err.status || err.statusCode);
  return Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
}

function errorHandler(err, req, res) {
  const status = resolveStatus(err);

  if (status >= 500) {
    console.error(err);
  }

  if (res.headersSent) {
    if (!res.writableEnded) {
      res.end();
    }
    return;
  }

  const exposeMessage = status < 500 || err instanceof HttpError;
  const body = {
    status,
    error: exposeMessage && err && err.message ? err.message : 'Internal Server Error'
  };

  if (exposeMessage && err && err.details !== undefined) {
    body.details = err.details;
  }

  res.status(status).json(body);
}

module.exports = { HttpError, errorHandler };
