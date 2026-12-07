ALTER TABLE map_locations
  ADD COLUMN geocoding_status ENUM('pending', 'found', 'not_found', 'ambiguous', 'manual_verified')
    NOT NULL DEFAULT 'pending' AFTER needs_pin_verification,
  ADD COLUMN geocoding_checked_at TIMESTAMP NULL DEFAULT NULL AFTER geocoding_status;
