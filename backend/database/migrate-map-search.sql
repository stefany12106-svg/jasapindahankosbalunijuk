ALTER TABLE map_locations
  ADD COLUMN district VARCHAR(100) NULL AFTER address,
  ADD COLUMN regency VARCHAR(120) NULL AFTER district,
  ADD COLUMN price DECIMAL(12, 2) UNSIGNED NULL AFTER longitude,
  ADD COLUMN amenities_json JSON NULL AFTER price,
  ADD COLUMN photo_url VARCHAR(1000) NULL AFTER amenities_json,
  ADD COLUMN owner_contact VARCHAR(80) NULL AFTER photo_url,
  ADD INDEX idx_map_locations_region_active (regency, is_active);
