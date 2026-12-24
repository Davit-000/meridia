import {createFileRoute} from '@tanstack/react-router';
import {sql} from 'drizzle-orm';

import {db} from '#/db/client.server';
import {
  secondsToRead,
  tooManyRequests,
} from '#/features/visitor/server/visitor.server';

const HOUR_MS = 60 * 60 * 1000;

/** When it answered last. A failure is not kept, so it ends when it is over. */
let answeredAt = 0;

const answers = async () => {
  if (Date.now() - answeredAt < HOUR_MS) return true;
  try {
    await db.execute(sql`select 1`);
    answeredAt = Date.now();
    return true;
  } catch (error) {
    console.error('The database does not answer:', error);
    return false;
  }
};

/**
 * Whether the database answers, for a look after a deploy and for tests. While
 * all is well it is asked once an hour, so that a watchdog here lets it sleep.
 */
export const Route = createFileRoute('/api/health_/database')({
  server: {
    handlers: {
      GET: async () => {
        const wait = secondsToRead();
        if (wait > 0) return tooManyRequests(wait);
        return (await answers())
          ? Response.json({
              status: 'ok',
              answeredAt: new Date(answeredAt).toISOString(),
            })
          : Response.json({status: 'unavailable'}, {status: 503});
      },
    },
  },
});
