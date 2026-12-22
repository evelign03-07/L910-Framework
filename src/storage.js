const fs = require('fs/promises');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

class Storage {
  constructor(fileName) {
    this.filePath = path.join(DATA_DIR, fileName);
    this.queue = Promise.resolve();
  }

  async readAll() {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) {
        throw new Error(this.filePath + ' must contain a JSON array');
      }
      return data;
    } catch (err) {
      if (err.code === 'ENOENT') {
        return [];
      }
      throw err;
    }
  }

  async writeAll(items) {
    const tempPath = this.filePath + '.tmp';
    await fs.writeFile(tempPath, JSON.stringify(items, null, 2), 'utf8');
    await fs.rename(tempPath, this.filePath);
  }

  transaction(task) {
    const run = this.queue.then(async () => {
      const items = await this.readAll();
      const result = await task(items);
      await this.writeAll(items);
      return result;
    });

    this.queue = run.catch(() => {});
    return run;
  }
}

module.exports = Storage;
