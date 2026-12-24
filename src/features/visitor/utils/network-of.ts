const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/** The eight groups of an IPv6 address, or null for anything else. */
const groupsOf = (address: string) => {
  // Only the parser knows all spellings. It gives back the shortest one.
  const url = URL.parse(`http://[${address}]`);
  if (!url || !address.includes(':')) return null;
  const [head = '', tail] = url.hostname.slice(1, -1).split('::');
  const before = head ? head.split(':') : [];
  const after = tail ? tail.split(':') : [];
  const zeros = Array.from(
    {length: 8 - before.length - after.length},
    () => '0',
  );
  return [...before, ...zeros, ...after];
};

/**
 * What counts as one caller. A provider gives a line the first 64 bits of an
 * IPv6 address, and the caller chooses the rest, so only those are compared.
 */
export const networkOf = (address: string) => {
  if (IPV4.test(address)) return address;
  const groups = groupsOf(address);
  if (!groups) return 'unknown';
  if (groups.slice(0, 6).join() === '0,0,0,0,0,ffff') {
    return groups
      .slice(6)
      .map((group) => parseInt(group, 16))
      .flatMap((pair) => [pair >> 8, pair & 255])
      .join('.');
  }
  return groups.slice(0, 4).join(':');
};
