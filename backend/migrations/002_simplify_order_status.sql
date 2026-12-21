-- Reduces order statuses to two: pending (new) and sent. Safe to run repeatedly.
--
-- Orders are never converted automatically: if any row still has a removed status
-- (e.g. cancelled), MySQL's strict mode rejects this statement and changes nothing.
-- Review those orders by hand, then run the migration again.
ALTER TABLE `orders`
  MODIFY `status` enum('pending','sent') NOT NULL DEFAULT 'pending';
