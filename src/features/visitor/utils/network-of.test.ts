import {expect, it} from 'vitest';

import {networkOf} from '#/features/visitor/utils/network-of';

it.each([
  ['the same line', '2001:db8:1:2::1', '2001:db8:1:2:aaaa:bbbb:cccc:dddd'],
  ['another spelling', '2001:DB8:1:2::1', '2001:0db8:0001:0002::0001'],
  ['zeros left out', '2001:db8::1', '2001:db8:0:0:1::'],
  ['IPv4 inside IPv6', '::ffff:192.0.2.1', '192.0.2.1'],
])('counts %s as one caller', (_name, one, other) => {
  expect(networkOf(one)).toBe(networkOf(other));
});

it.each([
  ['the next line', '2001:db8:1:2::1', '2001:db8:1:3::1'],
  ['two IPv4 addresses', '192.0.2.1', '192.0.2.2'],
  ['two IPv4 addresses inside IPv6', '::ffff:192.0.2.1', '::ffff:192.0.2.2'],
])('counts %s apart', (_name, one, other) => {
  expect(networkOf(one)).not.toBe(networkOf(other));
});

it.each(['', 'unknown', 'a:b', ':::', '2001:db8::1, 192.0.2.1'])(
  'counts %j, which is no address, with all others that are none',
  (address) => {
    expect(networkOf(address)).toBe('unknown');
  },
);
