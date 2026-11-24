export default {
  testEnvironment: 'node',
  transform: {},
  rootDir: '.',
  roots: ['<rootDir>/src', '<rootDir>/../tests'],
  testMatch: [
    '<rootDir>/../tests/api/**/*.test.js',
    '<rootDir>/src/**/*.test.js'
  ],
  verbose: true,
  testTimeout: 20000
};
