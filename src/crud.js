const Storage = require('./storage');
const { validate } = require('./validators');
const { HttpError } = require('../framework');

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, 'Id must be a positive integer');
  }
  return id;
}

function findIndex(items, id) {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new HttpError(404, `Item with id ${id} not found`);
  }
  return index;
}

function matchesQuery(item, query) {
  return Object.entries(query).every(([key, value]) => {
    if (!Object.prototype.hasOwnProperty.call(item, key)) {
      return true;
    }
    if (Array.isArray(item[key])) {
      return item[key].map(String).includes(String(value));
    }
    return String(item[key]) === String(value);
  });
}

function registerCrud(app, resource) {
  const storage = new Storage(resource.file);
  const base = '/' + resource.name;
  const schema = resource.schema;

  app.get(base, async (req, res) => {
    const items = await storage.readAll();
    res.json(items.filter((item) => matchesQuery(item, req.query)));
  });

  app.get(base + '/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const items = await storage.readAll();
    res.json(items[findIndex(items, id)]);
  });

  app.post(base, async (req, res) => {
    const data = validate(req.body, schema, false);

    const created = await storage.transaction((items) => {
      const id = items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
      const item = { id, ...data, version: 1 };
      items.push(item);
      return item;
    });

    res.status(201).json(created);
  });

  app.put(base + '/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const data = validate(req.body, schema, false);

    const updated = await storage.transaction((items) => {
      const index = findIndex(items, id);
      items[index] = { id, ...data, version: items[index].version };
      return items[index];
    });

    res.json(updated);
  });

  app.patch(base + '/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const data = validate(req.body, schema, true);

    const updated = await storage.transaction((items) => {
      const index = findIndex(items, id);
      items[index] = { ...items[index], ...data, version: items[index].version + 1 };
      return items[index];
    });

    res.json(updated);
  });

  app.delete(base + '/:id', async (req, res) => {
    const id = parseId(req.params.id);

    const removed = await storage.transaction((items) => {
      const index = findIndex(items, id);
      return items.splice(index, 1)[0];
    });

    res.json({ message: 'Deleted', item: removed });
  });
}

module.exports = registerCrud;
