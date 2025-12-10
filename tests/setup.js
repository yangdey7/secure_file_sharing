// Jest setup file
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-jwt';

// Suppress console.error during tests (expected errors are tested)
// Store original console.error to restore if needed
global.originalConsoleError = console.error;
console.error = () => {}; // Suppress expected error logs during tests

