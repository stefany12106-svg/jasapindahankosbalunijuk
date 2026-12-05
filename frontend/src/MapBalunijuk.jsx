import { useCallback, useEffect, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Clock3, MapPin } from 'lucide-react';

export const DEFAULT_ROUTE = {
  pickup: null,
  destination: null,
  distanceKm: null,
};

export const BALUNIJUK_PLACES = [
  {
    id: 'al-ibra-kost',
    name: 'Al-Ibra Kost',
    category: 'kost',
    address: 'Jl. Raya Desa Balunijuk, Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
  },
  {
    id: 'beta-kost-balunijuk',
    name: 'Beta Kost Balunijuk',
    category: 'kost',
    address: 'Gang Hasan Basri, RT.1, Dusun 1, Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
  },
  {
    id: 'kost-graha-8',
    name: 'Kost Graha 8',
    category: 'kost',
    address: 'Jl. Raya Desa Balunijuk, Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
  },
  {
    id: 'kos-putri-bekawan',
    name: 'KOS PUTRI BEKAWAN',
    category: 'kost',
    address: 'Gg. Manggis No.22, Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
  },
  {
    id: 'kost-bali-kencana',
    name: 'KOST BALI KENCANA',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
  },
  {
    id: 'ubb',
    name: 'Universitas Bangka Belitung',
    category: 'landmark',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: -2.069861,
    lng: 106.077528,
    needsPinVerification: false,
    labelDirection: 'bottom',
  },
  {
    id: 'bukaka-cafe-resto',
    name: 'BUKAKA Cafe Resto (Bukit Kampus Senja)',
    category: 'landmark',
    address: 'Tua Tunu, Kec. Gerunggang, Kota Pangkal Pinang',
    lat: null,
    lng: null,
    needsPinVerification: true,
  },
  {
    id: 'toko-apo',
    name: 'Toko Apo',
    category: 'landmark',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
  },
];

const UBB_REFERENCE = BALUNIJUK_PLACES.find((place) => place.id === 'ubb');
const BALUNIJUK_CENTER = [UBB_REFERENCE.lat, UBB_REFERENCE.lng];

function getPlaceCoordinates(place) {
  return Number.isFinite(place.lat) && Number.isFinite(place.lng)
    ? [place.lat, place.lng]
    : null;
}

function isCoordinatePair(value) {
  return Array.isArray(value) &&
    value.length === 2 &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    value[0] >= -90 && value[0] <= 90 &&
    value[1] >= -180 && value[1] <= 180;
}

export function hitungJarakKm(titikA, titikB) {
  if (!isCoordinatePair(titikA) || !isCoordinatePair(titikB)) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const radiusKm = 6371;
  const dLat = toRad(titikB[0] - titikA[0]);
  const dLng = toRad(titikB[1] - titikA[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(titikA[0])) * Math.cos(toRad(titikB[0])) * Math.sin(dLng / 2) ** 2;
  const clampedHaversine = Math.min(1, Math.max(0, a));
  return Number((radiusKm * 2 * Math.atan2(Math.sqrt(clampedHaversine), Math.sqrt(1 - clampedHaversine))).toFixed(2));
}

function formatCoordinatePair(pair) {
  if (!isCoordinatePair(pair)) return 'Belum dipilih';
  return pair.map((coordinate) => coordinate.toFixed(5)).join(', ');
}

function createPinIcon(color) {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `<svg aria-hidden="true" viewBox="0 0 32 42" width="32" height="42" xmlns="http://www.w3.org/2000/svg"><path d="M16 40S28 27.6 28 16A12 12 0 1 0 4 16c0 11.6 12 24 12 24Z" fill="${color}"/><circle cx="16" cy="16" r="4.5" fill="#fbfaf6"/></svg>`,
    iconSize: [32, 42],
    iconAnchor: [16, 40],
    popupAnchor: [0, -38],
  });
}

const pickupIcon = createPinIcon('#294638');
const destinationIcon = createPinIcon('#9a704a');
const placeIcon = L.divIcon({
  className: 'map-place-marker',
  html: '<span aria-hidden="true"></span>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

function ClickMapHandler({ modeTitik, onPilihTitik }) {
  useMapEvents({
    click(event) {
      onPilihTitik(modeTitik, [event.latlng.lat, event.latlng.lng]);
    },
  });
  return null;
}

function ResizeMapHandler() {
  const map = useMap();

  useEffect(() => {
    let frame;
    const invalidateMapSize = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.invalidateSize({ pan: false }));
    };
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(invalidateMapSize);

    invalidateMapSize();
    if (observer) {
      observer.observe(map.getContainer());
    } else {
      window.addEventListener('resize', invalidateMapSize);
    }

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', invalidateMapSize);
    };
  }, [map]);

  return null;
}

function RouteViewportHandler({ pickup, destination }) {
  const map = useMap();

  useEffect(() => {
    if (pickup && destination) {
      map.fitBounds([pickup, destination], { padding: [36, 36], maxZoom: 15, animate: true });
    } else if (pickup || destination) {
      map.setView(pickup || destination, Math.max(map.getZoom(), 15), { animate: true });
    } else {
      map.setView(BALUNIJUK_CENTER, 15, { animate: true });
    }
  }, [destination, map, pickup]);

  return null;
}

function ZoomLevelHandler({ onZoomChange }) {
  const map = useMap();

  useEffect(() => {
    const updateZoom = () => onZoomChange(map.getZoom());
    updateZoom();
    map.on('zoomend', updateZoom);
    return () => map.off('zoomend', updateZoom);
  }, [map, onZoomChange]);

  return null;
}

export default function MapBalunijuk({
  rutePeta = DEFAULT_ROUTE,
  modeTitik = 'pickup',
  onRuteBerubah,
  onModeTitikChange,
}) {
  const [tileError, setTileError] = useState(false);
  const [tileLoaded, setTileLoaded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(15);
  const [placeFilter, setPlaceFilter] = useState('all');
  const [pendingPlaces, setPendingPlaces] = useState({ pickup: null, destination: null });
  const pickup = isCoordinatePair(rutePeta?.pickup) ? rutePeta.pickup : null;
  const destination = isCoordinatePair(rutePeta?.destination) ? rutePeta.destination : null;
  const jarakKm = hitungJarakKm(pickup, destination);
  const placeAtPickup = BALUNIJUK_PLACES.find((place) =>
    pickup && place.lat === pickup[0] && place.lng === pickup[1]
  );
  const placeAtDestination = BALUNIJUK_PLACES.find((place) =>
    destination && place.lat === destination[0] && place.lng === destination[1]
  );
  const filteredPlaces = BALUNIJUK_PLACES.filter((place) =>
    placeFilter === 'all' || place.category === placeFilter
  );
  const selectedPlaceId = pendingPlaces[modeTitik]?.id ||
    (modeTitik === 'pickup' ? placeAtPickup : placeAtDestination)?.id;
  const reportTileError = useCallback(() => setTileError(true), []);
  const reportTileLoaded = useCallback(() => {
    setTileLoaded(true);
    setTileError(false);
  }, []);
  const reportZoomChange = useCallback((zoom) => setZoomLevel(zoom), []);

  useEffect(() => {
    if (tileLoaded || tileError) return undefined;
    const timeout = setTimeout(() => setTileError(true), 8000);
    return () => clearTimeout(timeout);
  }, [tileError, tileLoaded]);

  useEffect(() => {
    if (rutePeta?.distanceKm !== jarakKm) {
      onRuteBerubah?.({ pickup, destination, distanceKm: jarakKm });
    }
  }, [destination, jarakKm, onRuteBerubah, pickup, rutePeta?.distanceKm]);

  const handlePilihTitik = (target, koordinat, place = null) => {
    setPendingPlaces((current) => ({
      ...current,
      [target]: place?.needsPinVerification && !koordinat ? place : null,
    }));
    const nextPickup = target === 'pickup' ? koordinat : pickup;
    const nextDestination = target === 'destination' ? koordinat : destination;
    const distanceKm = hitungJarakKm(nextPickup, nextDestination);
    onRuteBerubah?.({
      pickup: nextPickup,
      destination: nextDestination,
      distanceKm,
    }, target, place);
  };

  const handleMarkerDragEnd = (target, event) => {
    const { lat, lng } = event.target.getLatLng();
    handlePilihTitik(target, [lat, lng]);
  };

  const handlePilihTempat = (place) => {
    handlePilihTitik(modeTitik, getPlaceCoordinates(place), place);
  };

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-[#dfe5da] bg-[#fbfaf6] shadow-[0_12px_32px_rgba(41,56,47,.06)]">
      <div className="flex flex-col gap-3 bg-[#eef0e9] px-4 py-3 text-[#29382f] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold">Pilih titik pada peta</p>
          <p className="mt-1 text-[10px] text-[#788178]">
            Klik peta atau geser pin untuk memilih titik {modeTitik === 'pickup' ? 'jemput kos' : 'tujuan pindahan'}.
          </p>
        </div>
        <div className="flex rounded-full border border-[#d9dfd6] bg-white/80 p-1" role="group" aria-label="Pilih titik lokasi">
          <button
            type="button"
            aria-pressed={modeTitik === 'pickup'}
            onClick={() => onModeTitikChange?.('pickup')}
            className={`rounded-full px-3 py-2 text-[10px] font-semibold transition ${modeTitik === 'pickup' ? 'bg-forest text-white shadow-sm' : 'text-[#68756b] hover:text-forest'}`}
          >
            Titik jemput
          </button>
          <button
            type="button"
            aria-pressed={modeTitik === 'destination'}
            onClick={() => onModeTitikChange?.('destination')}
            className={`rounded-full px-3 py-2 text-[10px] font-semibold transition ${modeTitik === 'destination' ? 'bg-forest text-white shadow-sm' : 'text-[#68756b] hover:text-forest'}`}
          >
            Titik tujuan
          </button>
        </div>
      </div>

      <div className="relative h-72 w-full bg-[#f2f1e9]">
        <MapContainer center={BALUNIJUK_CENTER} zoom={15} className="map-canvas h-full w-full">
          <TileLayer
            attribution="© OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{ tileerror: reportTileError, tileload: reportTileLoaded }}
          />
          <ClickMapHandler modeTitik={modeTitik} onPilihTitik={handlePilihTitik} />
          <ResizeMapHandler />
          <RouteViewportHandler pickup={pickup} destination={destination} />
          <ZoomLevelHandler onZoomChange={reportZoomChange} />

          {BALUNIJUK_PLACES.filter((place) => getPlaceCoordinates(place)).map((place) => (
            <Marker
              key={place.id}
              position={getPlaceCoordinates(place)}
              icon={placeIcon}
              eventHandlers={{ click: () => handlePilihTempat(place) }}
            >
              <Tooltip
                permanent={zoomLevel >= 15 && placeAtPickup?.id !== place.id && placeAtDestination?.id !== place.id}
                direction={place.labelDirection}
                offset={[0, place.labelDirection === 'bottom' ? 4 : -4]}
                className="map-place-tooltip"
              >
                {place.name}
              </Tooltip>
              <Popup>
                <strong>{place.name}</strong>
                <br />
                {place.address}
              </Popup>
            </Marker>
          ))}

          {pickup && (
            <Marker
              position={pickup}
              icon={pickupIcon}
              draggable
              eventHandlers={{ dragend: (event) => handleMarkerDragEnd('pickup', event) }}
            >
              <Popup>Titik jemput kos · {formatCoordinatePair(pickup)}</Popup>
              <Tooltip permanent direction="top" offset={[0, -28]} className="map-point-tooltip">
                {placeAtPickup
                  ? `Jemput · ${placeAtPickup.name}`
                  : 'Jemput'}
              </Tooltip>
            </Marker>
          )}
          {destination && (
            <Marker
              position={destination}
              icon={destinationIcon}
              draggable
              eventHandlers={{ dragend: (event) => handleMarkerDragEnd('destination', event) }}
            >
              <Popup>Titik tujuan pindahan · {formatCoordinatePair(destination)}</Popup>
              <Tooltip permanent direction="top" offset={[0, -28]} className="map-point-tooltip">
                {placeAtDestination
                  ? `Tujuan · ${placeAtDestination.name}`
                  : 'Tujuan'}
              </Tooltip>
            </Marker>
          )}
          {pickup && destination && (
            <Polyline positions={[pickup, destination]} pathOptions={{ color: '#294638', weight: 4, opacity: 0.8, dashArray: '7 7' }} />
          )}
        </MapContainer>
        {tileError && (
          <div className="map-tile-notice" role="status">
            <MapPin size={14} />
            <span>Peta dasar lambat/tidak tersedia. Pin masih dapat dipilih.</span>
          </div>
        )}
      </div>

      <div className="border-t border-[#e5e8df] bg-[#f2f1e9] px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-semibold text-[#55645a]">Nama kos & patokan lokasi</p>
          <div className="flex rounded-full border border-[#d9dfd6] bg-white/80 p-1" role="group" aria-label="Filter tempat">
            {[
              ['all', 'Semua'],
              ['kost', 'Kos'],
              ['landmark', 'Patokan'],
            ].map(([filter, label]) => (
              <button
                key={filter}
                type="button"
                aria-pressed={placeFilter === filter}
                onClick={() => setPlaceFilter(filter)}
                className={`rounded-full px-3 py-1.5 text-[10px] font-semibold transition ${
                  placeFilter === filter ? 'bg-forest text-white' : 'text-[#68756b] hover:text-forest'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {pendingPlaces[modeTitik] && (
          <p className="mb-2 flex items-center gap-1.5 rounded-lg bg-[#f4eadb] px-3 py-2 text-[10px] leading-4 text-[#765b38]" role="status">
            <MapPin size={13} className="shrink-0" />
            {pendingPlaces[modeTitik].name} belum memiliki koordinat terverifikasi. Klik peta untuk menentukan titik, lalu geser pin bila perlu.
          </p>
        )}
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Pilih nama tempat">
          {filteredPlaces.map((place) => (
            <button
              key={place.id}
              type="button"
              aria-pressed={selectedPlaceId === place.id}
              onClick={() => handlePilihTempat(place)}
              className={`min-w-max rounded-xl border px-3 py-2 text-left transition ${
                selectedPlaceId === place.id
                  ? 'border-forest bg-forest text-white'
                  : 'border-[#dfe5da] bg-[#fbfaf6] text-forest hover:bg-white'
              }`}
            >
              <span className="block text-[10px] font-semibold">{place.name}</span>
              <span className={`mt-0.5 block max-w-[240px] whitespace-normal text-[9px] leading-4 ${selectedPlaceId === place.id ? 'text-white/75' : 'text-[#788178]'}`}>
                {place.address}
              </span>
              <span className={`mt-1 block text-[9px] font-semibold ${selectedPlaceId === place.id ? 'text-white' : place.needsPinVerification ? 'text-[#8b633d]' : 'text-forest'}`}>
                {place.needsPinVerification ? 'Pin perlu ditentukan / diverifikasi' : 'Titik acuan kawasan'}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1 border-t border-[#e5e8df] bg-[#fbfaf6] px-4 py-3 text-[10px] text-[#68756b] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <span>Jemput: {formatCoordinatePair(pickup)}</span>
        <span>Tujuan: {formatCoordinatePair(destination)}</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-forest">
          <Clock3 size={12} /> {jarakKm == null ? 'Pilih dua titik untuk estimasi jarak' : `Estimasi garis lurus: ${jarakKm} km`}
        </span>
      </div>
    </section>
  );
}
