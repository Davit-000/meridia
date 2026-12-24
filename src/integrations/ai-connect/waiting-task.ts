import {z} from 'zod';

const KEY = 'ai-connect:waiting-task';

const WaitingTaskSchema = z.object({
  name: z.string(),
  /** What the task needs to start again, where the page does not keep it. */
  detail: z.string().optional(),
});

/** A task that the visitor asked for and that no AI has taken up yet. */
export type WaitingTask = Readonly<z.infer<typeof WaitingTaskSchema>>;

/** Also after the visitor closed the connect window, for `takeAlong`. */
let asked: WaitingTask | undefined;

const write = (task: WaitingTask | undefined) => {
  try {
    if (task) sessionStorage.setItem(KEY, JSON.stringify(task));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Without storage, a task waits as long as the page.
  }
};

/** Keeps a task for the tab, since a sign-in can take the page away. */
export const keepWaiting = (task: WaitingTask) => {
  asked = task;
  write(task);
};

/** The visitor closed the connect window. A page that loads later starts anew. */
export const letWaitingGo = () => write(undefined);

/** Nothing waits any more: it started, or the visitor stopped it. */
export const forgetWaiting = () => {
  asked = undefined;
  write(undefined);
};

/** Before the page loads again on purpose, so that what was asked for goes on. */
export const takeAlong = () => {
  if (asked) write(asked);
};

/** The task of this name that waited when the page was left. Given once. */
export const takeWaiting = (name: string): WaitingTask | undefined => {
  try {
    const task = WaitingTaskSchema.safeParse(
      JSON.parse(sessionStorage.getItem(KEY) ?? 'null'),
    ).data;
    if (task?.name !== name) return undefined;
    write(undefined);
    return task;
  } catch {
    return undefined;
  }
};
