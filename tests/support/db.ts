import {db} from '#/db/client.server';
import {
  approvalChallenge,
  approvalRequest,
  passkey,
  reservation,
  spentToken,
} from '#/db/schema/index';

/** Empties the in-memory database the tests of one file share. */
export const emptyDb = async () => {
  await db.delete(approvalRequest);
  await db.delete(reservation);
  await db.delete(passkey);
  await db.delete(approvalChallenge);
  await db.delete(spentToken);
};
