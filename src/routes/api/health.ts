import {createFileRoute} from '@tanstack/react-router';

/**
 * Whether the app answers. It leaves the database alone, which would never go
 * to sleep under a watchdog. `/api/health/database` asks that one.
 */
export const Route = createFileRoute('/api/health')({
  server: {handlers: {GET: () => Response.json({status: 'ok'})}},
});
