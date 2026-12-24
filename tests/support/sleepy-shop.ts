// The build for Node on a database that a test can put to sleep, as Neon does
// after some quiet minutes, or take away.
import type {Socket} from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {connect, createServer} from 'node:net';
import {setTimeout as wait} from 'node:timers/promises';

import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';
import {drizzle} from 'drizzle-orm/pglite';
import {migrate} from 'drizzle-orm/pglite/migrator';

type Mood = 'awake' | 'away' | Readonly<{wakesAfterMs: number}>;

type Options = Readonly<{port: number; root?: string}>;

/** Takes three ports from `port` on: the shop, the database, and it itself. */
export const openSleepyShop = async ({port, root = process.cwd()}: Options) => {
  const store = await PGlite.create();
  await migrate(drizzle(store), {migrationsFolder: './drizzle'});
  const database = new PGLiteSocketServer({
    db: store,
    port: port + 2,
    maxConnections: 100,
  });
  await database.start();

  let mood: Mood = 'awake';
  let awake: Promise<unknown> | undefined;
  const callers = new Set<Socket>();
  /** The first question wakes it, and all wait until it is awake. */
  const answers = () =>
    typeof mood === 'object' ? (awake ??= wait(mood.wakesAfterMs)) : undefined;

  const door = createServer(async (caller) => {
    callers.add(caller);
    caller.on('close', () => callers.delete(caller));
    caller.on('error', () => caller.destroy());
    if (mood === 'away') {
      caller.destroy();
      return;
    }
    await answers();
    if (caller.destroyed) return;
    const session = connect(port + 2);
    session.on('error', () => caller.destroy());
    caller.pipe(session).pipe(caller);
  });
  door.listen(port + 1, '127.0.0.1');
  await once(door, 'listening');

  const server = spawn('node', ['server.prod.mjs'], {
    cwd: root,
    stdio: ['ignore', 'inherit', 'ignore'],
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      DATABASE_URL: `postgres://postgres@127.0.0.1:${port + 1}/postgres`,
      APPROVAL_TOKEN_KEY: 'browser-test-key-at-least-32-characters',
      ADDRESS_HEADER: 'cf-connecting-ip',
    },
  });
  const origin = `http://localhost:${port}`;
  const isUp = () =>
    fetch(`${origin}/api/health`).then(
      ({ok}) => ok,
      () => false,
    );
  while (!(await isUp())) await wait(50);

  return {
    origin,
    /** Ends the connections it has, so that the next question meets the mood. */
    setMood: (next: Mood) => {
      mood = next;
      awake = undefined;
      callers.forEach((caller) => caller.destroy());
    },
    close: async () => {
      server.kill('SIGKILL');
      callers.forEach((caller) => caller.destroy());
      door.close();
      await database.stop();
      await store.close();
    },
  };
};

export type SleepyShop = Awaited<ReturnType<typeof openSleepyShop>>;
