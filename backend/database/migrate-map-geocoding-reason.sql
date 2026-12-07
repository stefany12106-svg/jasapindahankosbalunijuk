ALTER TABLE map_locations
  ADD COLUMN geocoding_reason VARCHAR(255) NULL AFTER geocoding_status;
