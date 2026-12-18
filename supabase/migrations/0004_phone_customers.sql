-- Customers who sign in with a mobile OTP can read orders placed with that number.
-- (Supabase puts the verified phone in the JWT "phone" claim, digits only, e.g. 919895000046.)
drop policy if exists "customers read own orders by phone" on public.orders;
create policy "customers read own orders by phone" on public.orders
  for select to authenticated
  using (
    coalesce((select auth.jwt()->>'phone'), '') <> ''
    and right(regexp_replace(coalesce(customer->>'phone', ''), '\D', '', 'g'), 10)
        = right((select auth.jwt()->>'phone'), 10)
  );
