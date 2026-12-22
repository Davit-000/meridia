import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import {relations, sql} from 'drizzle-orm';

const moment = (name: string) => timestamp(name, {withTimezone: true});

export const reservation = pgTable(
  'reservation',
  {
    id: text('id').primaryKey(),
    visitorId: text('visitor_id').notNull(),
    createdAt: moment('created_at').notNull(),
    expiresAt: moment('expires_at').notNull(),
    cancelledAt: moment('cancelled_at'),
  },
  (table) => [
    index('reservation_visitor_idx').on(table.visitorId, table.createdAt),
  ],
);

export const reservationItem = pgTable(
  'reservation_item',
  {
    reservationId: text('reservation_id')
      .notNull()
      .references(() => reservation.id, {onDelete: 'cascade'}),
    slug: text('slug').notNull(),
    quantity: integer('quantity').notNull(),
    position: integer('position').notNull(),
  },
  (table) => [
    primaryKey({columns: [table.reservationId, table.slug]}),
    check('reservation_item_quantity_positive', sql`${table.quantity} > 0`),
  ],
);

export const reservationRelations = relations(reservation, ({many}) => ({
  items: many(reservationItem),
}));

export const reservationItemRelations = relations(reservationItem, ({one}) => ({
  reservation: one(reservation, {
    fields: [reservationItem.reservationId],
    references: [reservation.id],
  }),
}));
