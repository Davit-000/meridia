/** A failure whose words the visitor and the model may read. */
export class Refusal extends Error {
  override name = 'Refusal';
}

/** Runs `work`, and turns a refusal into words that a server function can send. */
export const orProblem = async <T extends object>(work: () => Promise<T>) => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Refusal) return {problem: error.message};
    throw error;
  }
};
