function parseQuery(search) {
  const result = {};
  const params = new URLSearchParams(search);

  for (const [key, value] of params) {
    if (key === '__proto__') {
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(result, key)) {
      result[key] = [].concat(result[key], value);
    } else {
      result[key] = value;
    }
  }

  return result;
}

function normalizePath(pathname) {
  let path = pathname.replace(/\/{2,}/g, '/');

  if (!path.startsWith('/')) {
    path = '/' + path;
  }
  if (path.length > 1 && path.endsWith('/')) {
    path = path.slice(0, -1);
  }

  return path;
}

function prepareRequest(req) {
  const rawUrl = req.url || '/';
  const index = rawUrl.indexOf('?');
  const pathname = index === -1 ? rawUrl : rawUrl.slice(0, index);
  const search = index === -1 ? '' : rawUrl.slice(index + 1);

  req.path = normalizePath(pathname);
  req.query = parseQuery(search);
  req.params = {};
  req.body = {};

  return req;
}

module.exports = { prepareRequest, parseQuery };
