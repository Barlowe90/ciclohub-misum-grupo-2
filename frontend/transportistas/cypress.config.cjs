const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3014',
    supportFile: false,
    testIsolation: true,
  },
});
