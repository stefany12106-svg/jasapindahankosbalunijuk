const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';
const DEFAULT_VIEWBOX = '106.04,-2.03,106.10,-2.10';
const LOCALITY_QUERY = 'Balun Ijuk, Merawang, Kabupaten Bangka, Kepulauan Bangka Belitung, Indonesia';
const REQUEST_INTERVAL_MS = 1100;

let lastRequestAt = 0;
let activeBatch = null;

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getNameKey(value) {
  return normalizeText(value)
    .split(' ')
    .filter((token) => ![
      'kos', 'kost', 'wisma', 'pondok', 'putri', 'putra', 'penginapan',
      'dormitory', 'asrama', 'balunijuk', 'balun', 'ijuk',
    ].includes(token))
    .join(' ');
}

function resultMatchesName(placeName, result) {
  const expectedName = normalizeText(placeName);
  const expectedKey = getNameKey(placeName);
  const resultNames = [
    result.name,
    ...Object.values(result.namedetails || {}),
  ].map(normalizeText).filter(Boolean);

  return resultNames.some((name) =>
    name === expectedName || (expectedKey && getNameKey(name) === expectedKey)
  );
}

function isAccommodation(result) {
  const category = normalizeText(result.category || result.class);
  const type = normalizeText(result.type);
  const tags = result.extratags || {};
  const building = normalizeText(tags.building);
  const tourism = normalizeText(tags.tourism);
  const amenity = normalizeText(tags.amenity);
  const buildingTypes = new Set([
    'apartments', 'house', 'residential', 'dormitory', 'yes', 'terrace',
    'detached', 'semidetached house',
  ]);
  const accommodationTypes = new Set(['guest house', 'hostel', 'motel', 'hotel', 'dormitory']);

  return (category === 'building' && (buildingTypes.has(type) || buildingTypes.has(building))) ||
    (category === 'tourism' && accommodationTypes.has(type)) ||
    accommodationTypes.has(tourism) ||
    amenity === 'dormitory';
}

function isInBalunIjuk(address) {
  const villageNames = [
    address.village,
    address.town,
    address.city_district,
    address.suburb,
    address.municipality,
  ].map(normalizeText);
  const regencyNames = [
    address.county,
    address.state_district,
    address.regency,
  ].map(normalizeText);
  const district = normalizeText(address.district || address.subdistrict);
  const countryCode = normalizeText(address.country_code);
  return villageNames.some((name) => name === 'balun ijuk' || name === 'desa balun ijuk') &&
    regencyNames.some((name) => name === 'bangka' || name === 'kabupaten bangka') &&
    (!district || district.includes('merawang')) &&
    (!countryCode || countryCode === 'id');
}

function parseCoordinates(result) {
  const latitude = Number(result.lat);
  const longitude = Number(result.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return null;
  }
  return [Number(latitude.toFixed(7)), Number(longitude.toFixed(7))];
}

function getViewbox() {
  const viewbox = process.env.NOMINATIM_BALUNIJUK_VIEWBOX || DEFAULT_VIEWBOX;
  const values = viewbox.split(',').map(Number);
  if (values.length !== 4 || values.some((value) => !Number.isFinite(value)) ||
      values[0] >= values[2] || values[1] <= values[3]) {
    throw new Error('NOMINATIM_BALUNIJUK_VIEWBOX harus berformat west,north,east,south.');
  }
  return viewbox;
}

async function waitForNominatimSlot() {
  const wait = REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt);
  if (lastRequestAt && wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  lastRequestAt = Date.now();
}

async function requestNominatim(endpoint, parameters) {
  await waitForNominatimSlot();
  const url = new URL(endpoint);
  for (const [key, value] of Object.entries(parameters)) {
    if (value != null && value !== '') url.searchParams.set(key, value);
  }
  if (process.env.NOMINATIM_EMAIL) {
    url.searchParams.set('email', process.env.NOMINATIM_EMAIL);
  }

  const response = await fetch(url, {
    headers: {
      'User-Agent': process.env.NOMINATIM_USER_AGENT ||
        'PindahTeduhGeocoder/1.0 (https://github.com/stefany12106-svg/jasapindahankosbalunijuk)',
      'Accept-Language': 'id,en',
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const error = new Error(
      response.status === 429
        ? 'Nominatim membatasi permintaan. Tunggu sebelum menjalankan geocoding lagi.'
        : `Nominatim mengembalikan HTTP ${response.status}.`
    );
    error.statusCode = response.status === 429 ? 503 : 502;
    throw error;
  }
  return response.json();
}

async function searchCandidates(query) {
  return requestNominatim(NOMINATIM_SEARCH_URL, {
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    namedetails: '1',
    extratags: '1',
    countrycodes: 'id',
    viewbox: getViewbox(),
    bounded: '1',
    limit: '10',
  });
}

async function getVerifiedAddress(result) {
  if (isInBalunIjuk(result.address || {})) return result.address;

  const coordinates = parseCoordinates(result);
  if (!coordinates) return null;
  const reverseResults = await requestNominatim(NOMINATIM_REVERSE_URL, {
    lat: String(coordinates[0]),
    lon: String(coordinates[1]),
    zoom: '18',
    format: 'jsonv2',
    addressdetails: '1',
  });
  return isInBalunIjuk(reverseResults.address || {}) ? reverseResults.address : null;
}

async function geocodePlace(place) {
  const locality = LOCALITY_QUERY;
  const queries = [
    [place.name, place.address, place.plus_code, locality].filter(Boolean).join(', '),
    [place.name, locality].join(', '),
    place.plus_code ? [place.plus_code, locality].join(', ') : null,
  ].filter(Boolean);
  const matchedResults = new Map();
  let sawNonAccommodation = false;
  let sawWrongLocality = false;

  for (const query of queries) {
    const results = await searchCandidates(query);
    const matchingNames = results.filter((result) => resultMatchesName(place.name, result));
    for (const result of matchingNames) {
      const coordinates = parseCoordinates(result);
      if (!coordinates) continue;
      if (!isAccommodation(result)) {
        sawNonAccommodation = true;
        continue;
      }

      const address = await getVerifiedAddress(result);
      if (!address) {
        sawWrongLocality = true;
        continue;
      }
      matchedResults.set(coordinates.join(','), { coordinates, address });
    }

    if (matchedResults.size) break;
    if (matchingNames.length && !sawWrongLocality && !sawNonAccommodation) break;
  }

  if (matchedResults.size === 1) {
    return {
      status: 'found',
      reason: 'Nama kos, tipe penginapan, dan lokasi Desa Balun Ijuk terverifikasi.',
      ...matchedResults.values().next().value,
    };
  }
  if (matchedResults.size > 1) {
    return {
      status: 'ambiguous',
      reason: 'Ada lebih dari satu titik penginapan bernama cocok di Desa Balun Ijuk.',
    };
  }
  if (sawNonAccommodation) {
    return {
      status: 'not_found',
      reason: 'Hasil bernama mirip ditolak karena bukan tipe penginapan/kos.',
    };
  }
  if (sawWrongLocality) {
    return {
      status: 'not_found',
      reason: 'Hasil bernama cocok tidak terverifikasi berada di Desa Balun Ijuk, Kabupaten Bangka.',
    };
  }
  return {
    status: 'not_found',
    reason: 'Tidak ada hasil Nominatim dengan nama kos yang cocok di area pencarian Balun Ijuk.',
  };
}

async function runGeocodingBatch(pool) {
  const [places] = await pool.query(
    `SELECT slug, name, address, plus_code
     FROM map_locations
     WHERE category = 'kost'
       AND is_active = 1
       AND latitude IS NULL
       AND longitude IS NULL
     ORDER BY name`
  );
  const results = [];

  for (let index = 0; index < places.length; index += 1) {
    const place = places[index];
    const geocoding = await geocodePlace(place);
    if (geocoding.status === 'found') {
      const [update] = await pool.execute(
        `UPDATE map_locations
         SET latitude = ?, longitude = ?, needs_pin_verification = 0,
             geocoding_status = 'found', geocoding_reason = ?,
             geocoding_checked_at = CURRENT_TIMESTAMP
         WHERE slug = ? AND category = 'kost'
           AND latitude IS NULL AND longitude IS NULL`,
        [...geocoding.coordinates, geocoding.reason, place.slug]
      );
      if (!update.affectedRows) {
        results.push({
          slug: place.slug,
          name: place.name,
          address: place.address,
          latitude: null,
          longitude: null,
          status: 'skipped',
          reason: 'Koordinat berubah saat proses geocoding berjalan; data yang ada dipertahankan.',
        });
        continue;
      }
    } else {
      await pool.execute(
        `UPDATE map_locations
         SET geocoding_status = ?, geocoding_reason = ?,
             geocoding_checked_at = CURRENT_TIMESTAMP
         WHERE slug = ? AND category = 'kost'
           AND latitude IS NULL AND longitude IS NULL`,
        [geocoding.status, geocoding.reason, place.slug]
      );
    }

    results.push({
      slug: place.slug,
      name: place.name,
      address: place.address,
      latitude: geocoding.coordinates?.[0] ?? null,
      longitude: geocoding.coordinates?.[1] ?? null,
      status: geocoding.status,
      reason: geocoding.reason,
    });
  }

  return {
    processed: results.length,
    found: results.filter((result) => result.status === 'found').length,
    notFound: results.filter((result) => result.status === 'not_found').length,
    ambiguous: results.filter((result) => result.status === 'ambiguous').length,
    skipped: results.filter((result) => result.status === 'skipped').length,
    results,
  };
}

export function geocodeMapLocations(pool) {
  if (!activeBatch) {
    activeBatch = runGeocodingBatch(pool).finally(() => {
      activeBatch = null;
    });
  }
  return activeBatch;
}
