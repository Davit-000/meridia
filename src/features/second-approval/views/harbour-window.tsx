import type {ReactNode} from 'react';

import {later} from '#/components/common/later';
import {DialogTitle} from '#/components/ui/dialog';
import {Spinner} from '#/components/ui/spinner';

/** The window before its content is there. It can be closed already. */
const place = (message?: ReactNode) => (
  <div className="grid h-full place-content-center p-5">
    <DialogTitle className="sr-only">The second person</DialogTitle>
    {message ?? <Spinner />}
  </div>
);

// What stands in the window of `SecondApproval`. Its code is not in the first
// load, since most visitors never have a kit for two.

export const RequestView = later(
  async () =>
    (await import('#/features/second-approval/views/request-view')).RequestView,
  {name: 'The window for the second person', place},
);

export const Rehearsal = later(
  async () =>
    (await import('#/features/second-approval/views/rehearsal')).Rehearsal,
  {name: 'The rehearsal', place},
);
