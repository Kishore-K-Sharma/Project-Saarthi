/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: 'src',
  watchman: false,
  testRegex: '.*\\.spec\\.ts$',
};
