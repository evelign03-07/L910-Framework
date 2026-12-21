const { HttpError } = require('./errors');
const { parseQuery } = require('./request');

const METHODS_WITH_BODY = ['POST', 'PUT', 'PATCH', 'DELETE'];
const DEFAULT_LIMIT = 1024 * 1024;

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length']);
    const chunks = [];
    let size = 0;
    let tooLarge = declared > limit;

    req.on('data', (chunk) => {
      if (tooLarge) {
        return;
      }
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (tooLarge) {
        reject(new HttpError(413, 'Payload Too Large'));
        return;
      }
      resolve(Buffer.concat(chunks).toString('utf8'));
    });

    req.on('error', () => {
      reject(new HttpError(400, 'Failed to read request body'));
    });

    req.on('close', () => {
      if (!req.complete) {
        reject(new HttpError(400, 'Request aborted'));
      }
    });
  });
}

function parseBody(req, raw) {
  if (!raw.trim()) {
    return {};
  }

  const type = String(req.headers['content-type'] || 'application/json')
    .split(';')[0]
    .trim()
    .toLowerCase();

  if (type === 'application/json') {
    try {
      return JSON.parse(raw);
    } catch (err) {
      throw new HttpError(400, 'Invalid JSON in request body');
    }
  }

  if (type === 'application/x-www-form-urlencoded') {
    return parseQuery(raw);
  }

  if (type.startsWith('text/')) {
    return raw;
  }

  throw new HttpError(415, 'Unsupported Media Type');
}

function bodyParser(options = {}) {
  const limit = options.limit || DEFAULT_LIMIT;

  return function bodyParserMiddleware(req, res, next) {
    req.body = {};

    if (!METHODS_WITH_BODY.includes(req.method)) {
      next();
      return;
    }

    readBody(req, limit)
      .then((raw) => {
        req.body = parseBody(req, raw);
      })
      .then(
        () => next(),
        (err) => next(err)
      );
  };
}

module.exports = bodyParser;
