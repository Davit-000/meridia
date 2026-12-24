/**
 * Whether a request brings more than so many bytes. Reads a copy, and no
 * further than the limit, so a caller who names no length gains nothing. The
 * request itself can still be read afterwards.
 */
export const isLargerThan = async (request: Request, maxBytes: number) => {
  if (!request.body) return false;
  if (Number(request.headers.get('content-length')) > maxBytes) return true;

  const reader = request.clone().body?.getReader();
  let bytes = 0;
  while (reader) {
    const {done, value} = await reader.read();
    if (done) return false;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      // Both copies have to be let go before the caller is.
      void reader.cancel().catch(() => {});
      void request.body.cancel().catch(() => {});
      return true;
    }
  }
  return false;
};
