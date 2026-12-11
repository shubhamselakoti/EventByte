/**
 * Test setup, run before every frontend test file (see `test.setupFiles` in vite.config.js).
 */
import '@testing-library/jest-dom/vitest'; // adds matchers such as toBeInTheDocument()
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup(); // unmount whatever the test rendered
  localStorage.clear(); // each test starts logged out
});