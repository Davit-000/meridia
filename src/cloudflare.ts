import server from '@tanstack/react-start/server-entry';

/** What Cloudflare runs. It answers on HTTP too, where passkeys do not work. */
export default {
  fetch: (request: Request) => {
    const url = new URL(request.url);
    if (url.protocol === 'http:' && url.hostname !== 'localhost') {
      url.protocol = 'https:';
      return Response.redirect(url.href, 308);
    }
    return server.fetch(request);
  },
};
