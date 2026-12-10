// @ts-check

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  packageManager: 'npm',
  testRunner: 'jest',

  jest: {
    projectType: 'custom',
    configFile: 'package.json',
  },

  mutate: ['src/**/*.service.ts', '!src/**/*.spec.ts'],

  coverageAnalysis: 'perTest',

  reporters: ['html', 'clear-text', 'progress', 'json'],
};

export default config;
