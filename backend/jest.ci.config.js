const { jest } = require('./package.json');

/** Lanza juntos los tests unitarios y los e2e para medir la cobertura de los dos. */
module.exports = {
  ...jest,
  testRegex: '[.-]spec\\.ts$',
  coverageThreshold: { global: { lines: 85 } },
};
