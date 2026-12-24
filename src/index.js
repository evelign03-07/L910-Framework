const framework = require('../framework');
const resources = require('./resources');
const registerCrud = require('./crud');
const logger = require('./logger');

const PORT = process.env.PORT || 3000;
const app = framework();

app.use(logger);

app.get('/', (req, res) => {
  res.json({
    message: 'API is running',
    resources: resources.map((resource) => '/' + resource.name)
  });
});

resources.forEach((resource) => registerCrud(app, resource));

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
