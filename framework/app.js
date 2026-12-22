const http = require('http');
const EventEmitter = require('events');
const Router = require('./router');
const bodyParser = require('./bodyParser');
const { prepareRequest } = require('./request');
const { prepareResponse } = require('./response');
const { HttpError, errorHandler } = require('./errors');

let processGuardsInstalled = false;

function installProcessGuards() {
  if (processGuardsInstalled) {
    return;
  }
  processGuardsInstalled = true;

  process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err);
  });
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection:', reason);
  });
}

class App extends EventEmitter {
  constructor() {
    super();
    this.router = new Router();
    this.server = null;
    this.router.use('/', bodyParser());
  }

  use(path, ...handlers) {
    if (typeof path === 'function') {
      handlers.unshift(path);
      path = '/';
    }
    if (typeof path !== 'string' || handlers.length === 0) {
      throw new TypeError('app.use(path?, ...handlers) expects a path string and functions');
    }

    for (const handler of handlers) {
      if (typeof handler !== 'function') {
        throw new TypeError('Middleware must be a function');
      }
      this.router.use(path, handler);
    }
    return this;
  }

  route(method, path, handlers) {
    if (typeof path !== 'string') {
      throw new TypeError('Route path must be a string');
    }
    if (handlers.length === 0) {
      throw new TypeError('Route requires at least one handler');
    }

    for (const handler of handlers) {
      if (typeof handler !== 'function') {
        throw new TypeError('Route handler must be a function');
      }
      this.router.add(method, path, handler);
    }
    return this;
  }

  get(path, ...handlers) {
    return this.route('GET', path, handlers);
  }

  post(path, ...handlers) {
    return this.route('POST', path, handlers);
  }

  put(path, ...handlers) {
    return this.route('PUT', path, handlers);
  }

  patch(path, ...handlers) {
    return this.route('PATCH', path, handlers);
  }

  delete(path, ...handlers) {
    return this.route('DELETE', path, handlers);
  }

  handle(req, res) {
    prepareResponse(res);
    prepareRequest(req);
    this.emit('request', req);

    this.router.handle(req, res, (err) => this.finish(err, req, res));
  }

  finish(err, req, res) {
    if (err) {
      this.emit('failure', err, req);
      errorHandler(err, req, res);
      return;
    }

    const allowed = this.router.allowedMethods(req.path);
    if (allowed.length > 0) {
      res.setHeader('Allow', allowed.join(', '));
      errorHandler(new HttpError(405, 'Method Not Allowed'), req, res);
      return;
    }

    errorHandler(new HttpError(404, `Cannot ${req.method} ${req.path}`), req, res);
  }

  listen(port, handler) {
    installProcessGuards();

    this.server = http.createServer((req, res) => {
      try {
        this.handle(req, res);
      } catch (err) {
        errorHandler(err, req, res);
      }
    });

    this.server.on('clientError', (err, socket) => {
      if (socket.writable) {
        socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
      }
    });

    return this.server.listen(port, handler);
  }

  close(callback) {
    if (this.server) {
      this.server.close(callback);
    }
  }
}

module.exports = App;
