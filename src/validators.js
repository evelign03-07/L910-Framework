const { HttpError } = require('../framework');

const SERVICE_FIELDS = ['id', 'version'];

const CHECKS = {
  string: (value) => typeof value === 'string' && value.trim().length > 0,
  number: (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0,
  boolean: (value) => typeof value === 'boolean',
  date: (value) =>
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) && !Number.isNaN(Date.parse(value)),
  array: (value) => Array.isArray(value)
};

const HINTS = {
  string: 'a non-empty string',
  number: 'a non-negative number',
  boolean: 'true or false',
  date: 'a date string like 2025-01-31 or 2025-01-31T18:00:00Z',
  array: 'an array'
};

function validate(body, schema, partial) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }

  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const errors = [];
  const clean = {};

  for (const key of Object.keys(body)) {
    if (!has(schema, key) && !SERVICE_FIELDS.includes(key)) {
      errors.push(`Unknown field "${key}"`);
    }
  }

  for (const [field, type] of Object.entries(schema)) {
    if (!has(body, field)) {
      if (!partial) {
        errors.push(`Field "${field}" is required`);
      }
      continue;
    }

    if (CHECKS[type](body[field])) {
      clean[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
    } else {
      errors.push(`Field "${field}" must be ${HINTS[type]}`);
    }
  }

  if (partial && errors.length === 0 && Object.keys(clean).length === 0) {
    errors.push('Request body has no fields to update');
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Validation failed', errors);
  }

  return clean;
}

module.exports = { validate };
