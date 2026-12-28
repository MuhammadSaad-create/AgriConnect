import { Injectable } from '@nestjs/common';

import { DataSource } from 'typeorm';

@Injectable()
export class ReportsService {
  constructor(
    private readonly db: DataSource,
  ) {}

  // 1. Order statistics report
  orders() {
    return this.db.query(`
      SELECT
        status,
        COUNT(*)::int AS orders,
        SUM(total_amount)::text AS order_value_pkr

      FROM public.orders

      GROUP BY status

      ORDER BY status
    `);
  }

  // 2. Confirmed payments report
  payments() {
    return this.db.query(`
      SELECT
        method,
        COUNT(*)::int AS records,
        SUM(amount)::text AS confirmed_pkr

      FROM public.payments

      WHERE status = 'CONFIRMED'

      GROUP BY method

      ORDER BY method
    `);
  }

  // 3. Transportation and delivery report
  logistics() {
    return this.db.query(`
      SELECT
        b.status,
        COUNT(*)::int AS bookings,
        SUM(b.weight_kg) AS declared_kg,
        COUNT(d.confirmed_at)::int
          AS buyer_confirmations

      FROM public.transport_bookings b

      LEFT JOIN public.deliveries d
        ON d.booking_id = b.id

      GROUP BY b.status

      ORDER BY b.status
    `);
  }

  // 4. Crop selling price analytics
  prices() {
    return this.db.query(`
      SELECT
        i.title,
        i.unit,
        i.quality_grade,

        COUNT(*)::int AS samples,

        ROUND(
          SUM(i.line_total)
          / NULLIF(SUM(i.quantity), 0),
          2
        )::text AS weighted_price_pkr

      FROM public.order_items i

      JOIN public.orders o
        ON o.id = i.order_id

      WHERE o.status = 'COMPLETED'

      GROUP BY
        i.title,
        i.unit,
        i.quality_grade

      ORDER BY
        samples DESC,
        i.title

      LIMIT 100
    `);
  }
}