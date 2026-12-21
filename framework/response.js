function status(code) {
  if (!Number.isInteger(code) || code < 100 || code > 599) {
    throw new TypeError('Invalid status code: ' + code);
  }
  this.statusCode = code;
  return this;
}

function send(body) {
  if (this.headersSent) {
    return this;
  }

  if (body === undefined || body === null) {
    body = '';
  }

  if (Buffer.isBuffer(body)) {
    if (!this.getHeader('Content-Type')) {
      this.setHeader('Content-Type', 'application/octet-stream');
    }
  } else if (typeof body === 'object') {
    return this.json(body);
  } else {
    body = String(body);
    if (!this.getHeader('Content-Type')) {
      this.setHeader('Content-Type', 'text/html; charset=utf-8');
    }
  }

  this.setHeader('Content-Length', Buffer.byteLength(body));
  this.end(body);
  return this;
}

function json(data) {
  if (this.headersSent) {
    return this;
  }

  const text = JSON.stringify(data);
  const payload = text === undefined ? 'null' : text;

  this.setHeader('Content-Type', 'application/json; charset=utf-8');
  this.setHeader('Content-Length', Buffer.byteLength(payload));
  this.end(payload);
  return this;
}

function prepareResponse(res) {
  res.status = status;
  res.send = send;
  res.json = json;
  return res;
}

module.exports = { prepareResponse };
