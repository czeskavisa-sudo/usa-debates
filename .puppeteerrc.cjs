const { join } = require('path');
// Браузер живе всередині папки репозиторію — однаково на macOS і Windows.
module.exports = { cacheDirectory: join(__dirname, '.cache', 'puppeteer') };
