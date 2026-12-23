/** Production entry point. MySQL configuration is mandatory; fail rather than reset data. */
import { startServer } from './server/src/mysql/app.js';
try { await startServer(); }
catch (error) { console.error('Startup failed:', error.message); process.exitCode = 1; }
