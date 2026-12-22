const App = require('./app');
const bodyParser = require('./bodyParser');
const { HttpError } = require('./errors');

function createApp() {
  return new App();
}

createApp.App = App;
createApp.bodyParser = bodyParser;
createApp.HttpError = HttpError;

module.exports = createApp;
