import 'dotenv/config';
import pool from '../src/db.js';
import { geocodeMapLocations } from '../src/map-geocoder.js';

async function main() {
  const report = await geocodeMapLocations(pool);
  console.table(report.results.map((result) => ({
    name: result.name,
    address: result.address,
    latitude: result.latitude,
    longitude: result.longitude,
    status: result.status,
    reason: result.reason,
  })));
  console.log(
    `Selesai: ${report.found} ditemukan, ${report.notFound} tidak ditemukan, ${report.ambiguous} ambigu, ${report.skipped} dilewati.`
  );
}

try {
  await main();
} finally {
  await pool.end();
}
