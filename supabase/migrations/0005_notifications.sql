-- Each order / booking sends its emails once.
alter table public.orders   add column if not exists notified_at timestamptz;
alter table public.bookings add column if not exists notified_at timestamptz;
