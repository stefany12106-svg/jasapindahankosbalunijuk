ALTER TABLE bookings
  ADD COLUMN distance_km DECIMAL(8, 2) NULL AFTER destination_lng;
