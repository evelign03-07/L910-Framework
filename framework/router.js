const { HttpError } = require('./errors');

function compile(path, exact) {
  const keys = [];
  const source = path
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '/([^/]+)';
      }
      return '/' + segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('');

  const regex = new RegExp('^' + source + (exact ? '/?$' : '(?=/|$)'));
  return { regex, keys };
}

class Layer {
  constructor(method, path, handler, exact) {
    const { regex, keys } = compile(path, exact);
    this.method = method;
    this.handler = handler;
    this.regex = regex;
    this.keys = keys;
  }

  match(method, pathname) {
    if (this.method && this.method !== method) {
      return null;
    }

    const found = this.regex.exec(pathname);
    if (!found) {
      return null;
    }

    const params = {};
    for (let i = 0; i < this.keys.length; i++) {
      try {
        params[this.keys[i]] = decodeURIComponent(found[i + 1]);
      } catch (err) {
        throw new HttpError(400, 'Malformed URL parameter');
      }
    }
    return params;
  }
}

class Router {
  constructor() {
    this.layers = [];
  }

  use(path, handler) {
    this.layers.push(new Layer(null, path, handler, false));
  }

  add(method, path, handler) {
    this.layers.push(new Layer(method, path, handler, true));
  }

  allowedMethods(pathname) {
    const methods = [];

    for (const layer of this.layers) {
      if (layer.method && layer.regex.test(pathname) && !methods.includes(layer.method)) {
        methods.push(layer.method);
      }
    }
    return methods;
  }

  handle(req, res, done) {
    let index = 0;

    const next = (err) => {
      if (index >= this.layers.length) {
        done(err);
        return;
      }

      const layer = this.layers[index++];

      try {
        const params = layer.match(req.method, req.path);
        if (!params) {
          next(err);
          return;
        }

        req.params = params;
        const isErrorHandler = layer.handler.length === 4;

        if (err) {
          if (isErrorHandler) {
            layer.handler(err, req, res, next);
          } else {
            next(err);
          }
          return;
        }

        if (isErrorHandler) {
          next();
          return;
        }

        const result = layer.handler(req, res, next);
        if (result && typeof result.then === 'function') {
          result.then(undefined, next);
        }
      } catch (error) {
        next(error);
      }
    };

    next();
  }
}

module.exports = Router;
