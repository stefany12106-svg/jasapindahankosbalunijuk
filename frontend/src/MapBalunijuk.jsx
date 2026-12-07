import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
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
    labelDirection: 'top',
  },
  {
    id: 'beta-kost-balunijuk',
    name: 'Beta Kost Balunijuk',
    category: 'kost',
    address: 'Gang Hasan Basri, RT.1, Dusun 1, Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kost-graha-8',
    name: 'Kost Graha 8',
    category: 'kost',
    address: 'Jl. Raya Desa Balunijuk, Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kos-putri-bekawan',
    name: 'KOS PUTRI BEKAWAN',
    category: 'kost',
    address: 'Gg. Manggis No.22, Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kost-bali-kencana',
    name: 'KOST BALI KENCANA',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kost-serena',
    name: 'Kost Serena',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kost-putri-aisyah',
    name: 'Kost Putri Aisyah',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kost-putri-diana',
    name: 'Kost Putri Diana',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kos-pelangi-putri',
    name: 'Kos Pelangi Putri',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kost-3-putri',
    name: 'Kost 3 putri',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kos-bali-asri',
    name: 'KOS BALI ASRI',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kost-khatulistiwa',
    name: 'Kost Khatulistiwa',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kost-kuning-sriwijaya',
    name: 'Kost Kuning Sriwijaya',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kos-merah',
    name: 'Kos Merah',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kos-orange',
    name: 'KOS ORANGE',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kost-yurin',
    name: 'Kost YURIN',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'student-kost',
    name: 'Student Kost',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kos7-balun-ijuk',
    name: 'KOS7 Balun Ijuk',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'kost-najwa',
    name: 'KOST NAJWA',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'top',
  },
  {
    id: 'kost-rian',
    name: 'Kost Rian',
    category: 'kost',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: null,
    lng: null,
    needsPinVerification: true,
    labelDirection: 'bottom',
  },
  {
    id: 'ubb',
    name: 'Universitas Bangka Belitung',
    category: 'landmark',
    address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
    lat: -2.0695764,
    lng: 106.0763199,
    needsPinVerification: false,
    labelDirection: 'bottom',
  },
];

const EXCLUDED_REFERENCE_PLACE_IDS = new Set([
  'toko-apo',
  'tua-tunu-reference',
  'pangkalpinang-reference',
]);
const POPULAR_PLACE_IDS = [
  'ubb',
  'al-ibra-kost',
  'beta-kost-balunijuk',
  'bintang-dormitory',
  'glory-kost-putri',
];
const BALUNIJUK_CENTER = [-2.0642, 106.0682];
const DEFAULT_MAP_ZOOM = 13;
const REGIONS = [
  'Kabupaten Bangka',
  'Kabupaten Belitung',
  'Kabupaten Bangka Barat',
  'Kabupaten Bangka Tengah',
  'Kabupaten Bangka Selatan',
  'Kabupaten Belitung Timur',
  'Kota Pangkalpinang',
];
let googleMapsLoadPromise = null;
let configuredGoogleMapsKey = '';

function loadGoogleMaps(apiKey) {
  if (!googleMapsLoadPromise) {
    configuredGoogleMapsKey = apiKey;
    setOptions({ key: apiKey, v: 'weekly', language: 'id', region: 'ID' });
    googleMapsLoadPromise = importLibrary('maps');
  }
  if (configuredGoogleMapsKey !== apiKey) {
    return Promise.reject(new Error('Google Maps API key changed during this session. Reload the page to apply it.'));
  }
  return googleMapsLoadPromise;
}

function inferLocationArea(address = '') {
  const normalizedAddress = address.toLocaleLowerCase('id-ID');
  if (normalizedAddress.includes('balun ijuk') || normalizedAddress.includes('balunijuk')) {
    return { district: 'Merawang', regency: 'Kabupaten Bangka' };
  }
  if (normalizedAddress.includes('tua tunu')) {
    return { district: 'Gerunggang', regency: 'Kota Pangkalpinang' };
  }
  if (normalizedAddress.includes('pangkalpinang') || normalizedAddress.includes('pangkal pinang')) {
    return { district: null, regency: 'Kota Pangkalpinang' };
  }
  return { district: null, regency: null };
}

function slugifyPlaceName(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

function createPlaceForm(place = null) {
  return place
    ? {
        id: place.id,
        name: place.name,
        address: place.address,
        plusCode: place.plusCode || '',
        district: place.district || '',
        regency: place.regency || '',
        lat: place.lat ?? '',
        lng: place.lng ?? '',
        price: place.price ?? '',
        amenitiesText: Array.isArray(place.amenities) ? place.amenities.join(', ') : '',
        photoUrl: place.photoUrl || '',
        ownerContact: place.ownerContact || '',
        labelDirection: place.labelDirection || 'top',
      }
    : {
        id: '',
        name: '',
        address: '',
        plusCode: '',
        district: 'Merawang',
        regency: 'Kabupaten Bangka',
        lat: '',
        lng: '',
        price: '',
        amenitiesText: '',
        photoUrl: '',
        ownerContact: '',
        labelDirection: 'top',
      };
}

function createGoogleMapLabel(text, variant = 'place') {
  const label = document.createElement('div');
  label.className = `map-google-label map-google-label-${variant}`;
  label.textContent = text;
  return label;
}

function getPlaceCoordinates(place) {
  return isCoordinatePair([place.lat, place.lng])
    ? [place.lat, place.lng]
    : null;
}

function parseDatabaseCoordinate(value, minimum, maximum) {
  const parsedValue = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim()
      ? Number(value)
      : Number.NaN;
  return Number.isFinite(parsedValue) && parsedValue >= minimum && parsedValue <= maximum
    ? parsedValue
    : null;
}

function mergeDatabasePlaces(databaseLocations) {
  const savedBySlug = new Map(databaseLocations.map((location) => [location.slug, location]));
  const referencePlaces = BALUNIJUK_PLACES.filter((place) =>
    place.category !== 'kost' && !EXCLUDED_REFERENCE_PLACE_IDS.has(place.id)
  );
  const staticSlugs = new Set(referencePlaces.map((place) => place.id));
  const staticPlaces = referencePlaces.map((place) => {
    const saved = savedBySlug.get(place.id);
    const area = inferLocationArea(place.address);
    if (!saved) return { ...place, ...area };

    const latitude = parseDatabaseCoordinate(saved.latitude, -90, 90);
    const longitude = parseDatabaseCoordinate(saved.longitude, -180, 180);
    const hasSavedCoordinates = latitude != null && longitude != null;
    return {
      ...place,
      ...area,
      name: saved.name || place.name,
      category: saved.category || place.category,
      address: saved.address || place.address,
      plusCode: saved.plus_code || place.plusCode || null,
      district: saved.district || area.district,
      regency: saved.regency || area.regency,
      lat: hasSavedCoordinates ? latitude : place.lat,
      lng: hasSavedCoordinates ? longitude : place.lng,
      price: saved.price ?? null,
      amenities: Array.isArray(saved.amenities) ? saved.amenities : [],
      photoUrl: saved.photo_url || null,
      ownerContact: saved.owner_contact || null,
      labelDirection: saved.label_direction || place.labelDirection,
      geocodingStatus: saved.geocoding_status || null,
      needsPinVerification: saved.needs_pin_verification == null
        ? place.needsPinVerification
        : Boolean(saved.needs_pin_verification),
    };
  });
  const additionalPlaces = databaseLocations
    .filter((location) =>
      !staticSlugs.has(location.slug) && !EXCLUDED_REFERENCE_PLACE_IDS.has(location.slug)
    )
    .map((location) => {
      const area = inferLocationArea(location.address);
      return {
        id: location.slug,
        name: location.name,
        category: location.category,
        address: location.address,
        plusCode: location.plus_code || null,
        district: location.district || area.district,
        regency: location.regency || area.regency,
        lat: parseDatabaseCoordinate(location.latitude, -90, 90),
        lng: parseDatabaseCoordinate(location.longitude, -180, 180),
        price: location.price ?? null,
        amenities: Array.isArray(location.amenities) ? location.amenities : [],
        photoUrl: location.photo_url || null,
        ownerContact: location.owner_contact || null,
        labelDirection: location.label_direction || 'top',
        geocodingStatus: location.geocoding_status || null,
        needsPinVerification: Boolean(location.needs_pin_verification),
      };
    });

  return [...staticPlaces, ...additionalPlaces];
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

function createPinIcon(color) {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `<svg aria-hidden="true" viewBox="0 0 32 42" width="32" height="42" xmlns="http://www.w3.org/2000/svg"><path d="M16 40S28 27.6 28 16A12 12 0 1 0 4 16c0 11.6 12 24 12 24Z" fill="${color}" stroke="#fff" stroke-width="1.5"/><circle cx="16" cy="16" r="4.5" fill="#fbfaf6"/></svg>`,
    iconSize: [32, 42],
    iconAnchor: [16, 40],
    popupAnchor: [0, -38],
  });
}

const pickupIcon = createPinIcon('#294638');
const destinationIcon = createPinIcon('#9a704a');
const landmarkIcon = L.divIcon({
  className: 'map-place-marker',
  html: '<span aria-hidden="true"></span>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});
const selectedPlaceIcon = L.divIcon({
  className: 'map-place-marker map-place-marker-selected',
  html: '<span aria-hidden="true"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function ClickMapHandler({ modeTitik, onPilihTitik }) {
  useMapEvents({
    click(event) {
      onPilihTitik(modeTitik, [event.latlng.lat, event.latlng.lng]);
    },
  });
  return null;
}

function ResizeMapHandler({ modeTitik }) {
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
  }, [map, modeTitik]);

  return null;
}

function RouteViewportHandler({ pickup, destination, focusTarget, focusRevision, resetRevision }) {
  const map = useMap();
  const lastFocusRevision = useRef(0);
  const lastResetRevision = useRef(resetRevision);
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      map.setView(BALUNIJUK_CENTER, DEFAULT_MAP_ZOOM, { animate: false });
      return;
    }

    if (resetRevision !== lastResetRevision.current) {
      lastResetRevision.current = resetRevision;
      lastFocusRevision.current = focusRevision;
      map.flyTo(BALUNIJUK_CENTER, DEFAULT_MAP_ZOOM, { duration: 0.45 });
    } else if (focusTarget && focusRevision !== lastFocusRevision.current) {
      lastFocusRevision.current = focusRevision;
      map.flyTo(focusTarget, Math.max(map.getZoom(), 15), { duration: 0.45 });
    } else if (pickup && destination) {
      map.fitBounds([pickup, destination], { padding: [36, 36], maxZoom: 15, animate: true });
    } else if (pickup || destination) {
      map.setView(pickup || destination, Math.max(map.getZoom(), 15), { animate: true });
    }
  }, [destination, focusRevision, focusTarget, map, pickup, resetRevision]);

  return null;
}

function PlaceLabelLayoutHandler({ places, pickup, destination, onVisiblePlaceLabels }) {
  const map = useMap();

  useEffect(() => {
    const updateVisibleLabels = () => {
      const reserved = [pickup, destination]
        .filter(isCoordinatePair)
        .map((coordinates) => {
          const point = map.latLngToContainerPoint(coordinates);
          return {
            left: point.x - 100,
            right: point.x + 100,
            top: point.y - 52,
            bottom: point.y - 18,
          };
        });
      const visibleIds = [];

      places
        .filter((place) => getPlaceCoordinates(place))
        .sort((placeA, placeB) => placeA.name.length - placeB.name.length)
        .forEach((place) => {
          const coordinates = getPlaceCoordinates(place);
          const point = map.latLngToContainerPoint(coordinates);
          const width = Math.min(280, Math.max(100, place.name.length * 7 + 20));
          const mapSize = map.getSize();
          if (point.x < -width || point.x > mapSize.x + width ||
              point.y < -34 || point.y > mapSize.y + 34) {
            return;
          }
          const top = place.labelDirection === 'bottom' ? point.y + 10 : point.y - 34;
          const candidate = {
            left: point.x - width / 2,
            right: point.x + width / 2,
            top,
            bottom: top + 28,
          };
          const overlaps = reserved.some((label) =>
            candidate.left < label.right &&
            candidate.right > label.left &&
            candidate.top < label.bottom &&
            candidate.bottom > label.top
          );
          if (!overlaps) {
            visibleIds.push(place.id);
            reserved.push(candidate);
          }
        });

      onVisiblePlaceLabels((currentIds) =>
        currentIds.length === visibleIds.length &&
        currentIds.every((id, index) => id === visibleIds[index])
          ? currentIds
          : visibleIds
      );
    };

    updateVisibleLabels();
    map.on('moveend zoomend resize', updateVisibleLabels);
    return () => map.off('moveend zoomend resize', updateVisibleLabels);
  }, [destination, map, onVisiblePlaceLabels, pickup, places]);

  return null;
}

function GoogleMapsCanvas({
  apiKey,
  places,
  mapCoordinates,
  pickup,
  destination,
  pickupPlace,
  destinationPlace,
  modeTitik,
  focusTarget,
  focusRevision,
  locationEditMode,
  editingPlace,
  onPilihTitik,
  onSaveLocation,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const routeMarkersRef = useRef({ pickup: null, destination: null });
  const routeInfoWindowsRef = useRef({ pickup: null, destination: null });
  const placeMarkersRef = useRef([]);
  const placeInfoWindowsRef = useRef([]);
  const locationEditMarkerRef = useRef(null);
  const locationEditListenerRef = useRef(null);
  const routeLineRef = useRef(null);
  const listenersRef = useRef([]);
  const placeListenersRef = useRef([]);
  const latestSelectionRef = useRef({
    modeTitik,
    onPilihTitik,
    onSaveLocation,
    editingPlace,
  });
  const lastFocusRevisionRef = useRef(0);
  const [mapReady, setMapReady] = useState(false);
  const [loadError, setLoadError] = useState(false);

  latestSelectionRef.current = { modeTitik, onPilihTitik, onSaveLocation, editingPlace };

  useEffect(() => {
    let active = true;
    loadGoogleMaps(apiKey)
      .then(() => {
        if (!active || !containerRef.current) return;
        const map = new window.google.maps.Map(containerRef.current, {
          center: { lat: BALUNIJUK_CENTER[0], lng: BALUNIJUK_CENTER[1] },
          zoom: DEFAULT_MAP_ZOOM,
          mapTypeId: 'roadmap',
          zoomControl: true,
          zoomControlOptions: { position: window.google.maps.ControlPosition.LEFT_TOP },
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
        });
        mapRef.current = map;
        listenersRef.current.push(map.addListener('click', (event) => {
          if (!event.latLng) return;
          latestSelectionRef.current.onPilihTitik(
            latestSelectionRef.current.modeTitik,
            [event.latLng.lat(), event.latLng.lng()]
          );
        }));

        setMapReady(true);
      })
      .catch((error) => {
        if (!active) return;
        console.error('Google Maps gagal dimuat:', error);
        setLoadError(true);
      });

    return () => {
      active = false;
      listenersRef.current.forEach((listener) => listener.remove());
      listenersRef.current = [];
      routeMarkersRef.current.pickup?.setMap(null);
      routeMarkersRef.current.destination?.setMap(null);
      locationEditListenerRef.current?.remove();
      locationEditMarkerRef.current?.setMap(null);
      Object.values(routeInfoWindowsRef.current).forEach((infoWindow) => infoWindow?.close());
      routeInfoWindowsRef.current = { pickup: null, destination: null };
      placeListenersRef.current.forEach((listener) => listener.remove());
      placeListenersRef.current = [];
      placeInfoWindowsRef.current.forEach(({ infoWindow }) => infoWindow.close());
      placeInfoWindowsRef.current = [];
      placeMarkersRef.current.forEach((marker) => marker.setMap(null));
      routeLineRef.current?.setMap(null);
      mapRef.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return undefined;
    const map = mapRef.current;
    placeMarkersRef.current = places
      .filter((place) => getPlaceCoordinates(place))
      .map((place) => {
        const marker = new window.google.maps.Marker({
          map,
          position: { lat: place.lat, lng: place.lng },
          title: place.name,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: '#73826a',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
        });
        const infoWindow = new window.google.maps.InfoWindow({
          content: createGoogleMapLabel(place.name),
          disableAutoPan: true,
          pixelOffset: new window.google.maps.Size(0, -14),
        });
        infoWindow.open({ map, anchor: marker, shouldFocus: false });
        placeInfoWindowsRef.current.push({ infoWindow, place, marker });
        placeListenersRef.current.push(marker.addListener('click', () => {
          latestSelectionRef.current.onPilihTitik(
            latestSelectionRef.current.modeTitik,
            getPlaceCoordinates(place),
            place
          );
        }));
        return marker;
      });

    return () => {
      placeListenersRef.current.forEach((listener) => listener.remove());
      placeListenersRef.current = [];
      placeInfoWindowsRef.current.forEach(({ infoWindow }) => infoWindow.close());
      placeInfoWindowsRef.current = [];
      placeMarkersRef.current.forEach((marker) => marker.setMap(null));
      placeMarkersRef.current = [];
    };
  }, [mapReady, places]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return undefined;
    const map = mapRef.current;
    const resizeMap = () => {
      window.google.maps.event.trigger(map, 'resize');
      map.setCenter(map.getCenter());
    };
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(resizeMap);
    resizeMap();
    if (observer) {
      observer.observe(containerRef.current);
    } else {
      window.addEventListener('resize', resizeMap);
    }
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', resizeMap);
    };
  }, [mapReady, modeTitik]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    const google = window.google;
    const route = [
      ['pickup', pickup, '#294638'],
      ['destination', destination, '#9a704a'],
    ];

    route.forEach(([target, coordinates, color]) => {
      let marker = routeMarkersRef.current[target];
      let infoWindow = routeInfoWindowsRef.current[target];
      if (locationEditMode) {
        marker?.setMap(null);
        infoWindow?.close();
        return;
      }
      if (!coordinates) {
        marker?.setMap(null);
        infoWindow?.close();
        routeMarkersRef.current[target] = null;
        routeInfoWindowsRef.current[target] = null;
        return;
      }

      const position = { lat: coordinates[0], lng: coordinates[1] };
      if (!marker) {
        marker = new google.maps.Marker({
          map,
          position,
          draggable: true,
          title: target === 'pickup' ? 'Titik jemput' : 'Titik tujuan',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
        });
        listenersRef.current.push(marker.addListener('dragend', (event) => {
          if (!event.latLng) return;
          latestSelectionRef.current.onPilihTitik(target, [event.latLng.lat(), event.latLng.lng()]);
        }));
        routeMarkersRef.current[target] = marker;
      } else {
        marker.setMap(map);
        marker.setPosition(position);
      }

      const selectedPlace = target === 'pickup' ? pickupPlace : destinationPlace;
      const pointName = target === 'pickup' ? 'Jemput' : 'Tujuan';
      const labelText = selectedPlace
        ? `${pointName} · ${selectedPlace.name}`
        : `${pointName} · titik manual`;
      if (!infoWindow) {
        infoWindow = new google.maps.InfoWindow({
          content: createGoogleMapLabel(labelText, 'route'),
          disableAutoPan: true,
          pixelOffset: new google.maps.Size(target === 'pickup' ? -56 : 56, -18),
        });
        routeInfoWindowsRef.current[target] = infoWindow;
      } else {
        infoWindow.setContent(createGoogleMapLabel(labelText, 'route'));
      }
      infoWindow.open({ map, anchor: marker, shouldFocus: false });
    });

    placeInfoWindowsRef.current.forEach(({ infoWindow, place, marker }) => {
      const coordinates = getPlaceCoordinates(place);
      const closeToRoute = !locationEditMode && [pickup, destination].some((point) =>
        point && coordinates && hitungJarakKm(point, coordinates) < 0.25
      );
      if (closeToRoute || (locationEditMode && editingPlace?.id === place.id)) {
        infoWindow.close();
      } else {
        if (marker) infoWindow.open({ map, anchor: marker, shouldFocus: false });
      }
    });

    if (locationEditMode) {
      routeLineRef.current?.setMap(null);
    } else if (pickup && destination) {
    routeLineRef.current?.setMap(map);
      const path = [
        { lat: pickup[0], lng: pickup[1] },
        { lat: destination[0], lng: destination[1] },
      ];
      if (!routeLineRef.current) {
        routeLineRef.current = new google.maps.Polyline({
          map,
          path,
          strokeColor: '#294638',
          strokeOpacity: 0.8,
          strokeWeight: 4,
        });
      } else {
        routeLineRef.current.setPath(path);
      }
    } else {
      routeLineRef.current?.setMap(null);
      routeLineRef.current = null;
    }
  }, [destination, destinationPlace, editingPlace, locationEditMode, mapReady, pickup, pickupPlace]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    const coordinates = locationEditMode && editingPlace
      ? getPlaceCoordinates(editingPlace)
      : null;
    let marker = locationEditMarkerRef.current;

    if (!coordinates) {
      marker?.setMap(null);
      return;
    }

    if (!marker) {
      marker = new window.google.maps.Marker({
        map,
        position: { lat: coordinates[0], lng: coordinates[1] },
        draggable: true,
        title: `Atur pin: ${editingPlace.name}`,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: '#9a704a',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3,
        },
      });
      locationEditMarkerRef.current = marker;
      locationEditListenerRef.current = marker.addListener('dragend', (event) => {
        const selectedPlace = latestSelectionRef.current.editingPlace;
        if (!event.latLng || !selectedPlace) return;
        latestSelectionRef.current.onSaveLocation(selectedPlace, [
          event.latLng.lat(),
          event.latLng.lng(),
        ]);
      });
    } else {
      marker.setTitle(`Atur pin: ${editingPlace.name}`);
      marker.setPosition({ lat: coordinates[0], lng: coordinates[1] });
    }
    marker.setMap(map);
  }, [editingPlace, locationEditMode, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    if (focusTarget && focusRevision !== lastFocusRevisionRef.current) {
      lastFocusRevisionRef.current = focusRevision;
      map.panTo({ lat: focusTarget[0], lng: focusTarget[1] });
      map.setZoom(Math.max(map.getZoom(), 15));
    } else if (pickup && destination) {
      map.fitBounds({
        north: Math.max(pickup[0], destination[0]),
        south: Math.min(pickup[0], destination[0]),
        east: Math.max(pickup[1], destination[1]),
        west: Math.min(pickup[1], destination[1]),
      }, 36);
    } else if (pickup || destination) {
      const point = pickup || destination;
      map.setCenter({ lat: point[0], lng: point[1] });
      map.setZoom(Math.max(map.getZoom(), 15));
    } else {
      const bounds = new google.maps.LatLngBounds();
      (mapCoordinates.length ? mapCoordinates : DEFAULT_MAP_COORDINATES)
        .forEach(([lat, lng]) => bounds.extend({ lat, lng }));
      map.fitBounds(bounds, 36);
    }
  }, [destination, focusRevision, focusTarget, mapCoordinates, mapReady, pickup]);

  return (
    <>
      <div ref={containerRef} className="map-google-canvas" aria-label="Peta Google Maps" />
      {loadError && (
        <div className="map-google-error" role="alert">
          Google Maps tidak dapat dimuat. Periksa API key, billing, Maps JavaScript API, dan izin domain.
        </div>
      )}
    </>
  );
}

export default function MapBalunijuk({
  rutePeta = DEFAULT_ROUTE,
  modeTitik = 'pickup',
  databaseLocations = [],
  locationsError = '',
  isAdmin = false,
  onSaveLocation,
  onDeleteLocation,
  onRuteBerubah,
  onModeTitikChange,
}) {
  const [tileError, setTileError] = useState(false);
  const [tileLoaded, setTileLoaded] = useState(false);
  const [placeSearch, setPlaceSearch] = useState('');
  const [selectedPlaces, setSelectedPlaces] = useState({ pickup: null, destination: null });
  const [visiblePlaceLabels, setVisiblePlaceLabels] = useState([]);
  const [locationEditMode, setLocationEditMode] = useState(false);
  const [editingPlaceId, setEditingPlaceId] = useState('');
  const [locationSaveStatus, setLocationSaveStatus] = useState(null);
  const [showPlaceForm, setShowPlaceForm] = useState(false);
  const [placeForm, setPlaceForm] = useState(() => createPlaceForm());
  const [editingPlaceIdForm, setEditingPlaceIdForm] = useState('');
  const [placeFormBusy, setPlaceFormBusy] = useState(false);
  const [focusTarget, setFocusTarget] = useState(null);
  const [focusRevision, setFocusRevision] = useState(0);
  const [resetRevision, setResetRevision] = useState(0);
  const places = useMemo(() => mergeDatabasePlaces(databaseLocations), [databaseLocations]);
  const popularPlaces = useMemo(() => POPULAR_PLACE_IDS.map((id) =>
    places.find((place) => place.id === id) ||
    BALUNIJUK_PLACES.find((place) => place.id === id) ||
    ({
      id,
      name: id === 'bintang-dormitory' ? 'Bintang Dormitory' : 'Glory Kost Putri',
      category: 'kost',
      address: 'Balun Ijuk, Kec. Merawang, Kab. Bangka',
      lat: null,
      lng: null,
    })
  ), [places]);
  const pickup = isCoordinatePair(rutePeta?.pickup) ? rutePeta.pickup : null;
  const destination = isCoordinatePair(rutePeta?.destination) ? rutePeta.destination : null;
  const jarakKm = hitungJarakKm(pickup, destination);
  const placeAtPickup = places.find((place) =>
    pickup && place.lat === pickup[0] && place.lng === pickup[1]
  );
  const placeAtDestination = places.find((place) =>
    destination && place.lat === destination[0] && place.lng === destination[1]
  );
  const pickupPlace = selectedPlaces.pickup || placeAtPickup;
  const destinationPlace = selectedPlaces.destination || placeAtDestination;
  const editingPlace = places.find((place) => place.id === editingPlaceId) || null;
  const normalizedSearch = placeSearch.trim().toLocaleLowerCase('id-ID');
  const displayedPlaces = useMemo(() => {
    if (!normalizedSearch) return isAdmin ? places : popularPlaces;
    return places.filter((place) => {
      const searchableText = [
        place.name,
        place.address,
        place.district,
        place.regency,
      ].filter(Boolean).join(' ').toLocaleLowerCase('id-ID');
      return searchableText.includes(normalizedSearch);
    }).slice(0, 8);
  }, [isAdmin, normalizedSearch, places, popularPlaces]);
  const selectedPlaceId = locationEditMode
    ? editingPlaceId
    : selectedPlaces[modeTitik]?.id ||
      (modeTitik === 'pickup' ? placeAtPickup : placeAtDestination)?.id;
  const reportTileError = useCallback(() => setTileError(true), []);
  const reportTileLoaded = useCallback(() => {
    setTileLoaded(true);
    setTileError(false);
  }, []);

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

  useEffect(() => {
    if (isAdmin) return;
    setLocationEditMode(false);
    setEditingPlaceId('');
    setShowPlaceForm(false);
    setLocationSaveStatus(null);
  }, [isAdmin]);

  const focusMapOn = (coordinates) => {
    if (!coordinates) return;
    setFocusTarget(coordinates);
    setFocusRevision((revision) => revision + 1);
  };

  const handlePilihTitik = (target, koordinat, place = null, autoAdvance = true) => {
    if (!isCoordinatePair(koordinat)) return;
    focusMapOn(koordinat);
    setSelectedPlaces((current) => ({ ...current, [target]: place }));
    const nextPickup = target === 'pickup' ? koordinat : pickup;
    const nextDestination = target === 'destination' ? koordinat : destination;
    const distanceKm = hitungJarakKm(nextPickup, nextDestination);
    onRuteBerubah?.({
      pickup: nextPickup,
      destination: nextDestination,
      distanceKm,
    }, target, place);
    if (target === 'pickup' && autoAdvance) onModeTitikChange?.('destination');
  };

  const saveLocationCoordinates = async (place, coordinates) => {
    setLocationSaveStatus({ type: 'saving', text: 'Menyimpan titik lokasi...' });
    try {
      await onSaveLocation(place, coordinates);
      setLocationSaveStatus({ type: 'success', text: `Pin ${place.name} berhasil disimpan.` });
    } catch (error) {
      setLocationSaveStatus({
        type: 'error',
        text: error.message || 'Pin lokasi gagal disimpan.',
      });
    }
  };

  const handleSavePlaceForm = async (event) => {
    event.preventDefault();
    const slug = placeForm.id || slugifyPlaceName(placeForm.name);
    const hasLatitude = String(placeForm.lat).trim() !== '';
    const hasLongitude = String(placeForm.lng).trim() !== '';
    const latitude = hasLatitude ? Number(placeForm.lat) : null;
    const longitude = hasLongitude ? Number(placeForm.lng) : null;
    if (!slug || !placeForm.name.trim() || !placeForm.address.trim()) {
      setLocationSaveStatus({ type: 'error', text: 'Nama kos dan alamat wajib diisi.' });
      return;
    }
    if (placeForm.price !== '' &&
        (!Number.isFinite(Number(placeForm.price)) || Number(placeForm.price) < 0)) {
      setLocationSaveStatus({ type: 'error', text: 'Harga harus berupa angka nol atau lebih.' });
      return;
    }
    if (hasLatitude !== hasLongitude ||
        (hasLatitude && (!isCoordinatePair([latitude, longitude])))) {
      setLocationSaveStatus({
        type: 'error',
        text: 'Isi latitude dan longitude sebagai pasangan koordinat yang valid, atau biarkan keduanya kosong.',
      });
      return;
    }

    const place = {
      ...placeForm,
      id: slug,
      category: 'kost',
      name: placeForm.name.trim(),
      address: placeForm.address.trim(),
      amenities: placeForm.amenitiesText.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean),
      price: placeForm.price === '' ? null : Number(placeForm.price),
    };
    setPlaceFormBusy(true);
    setLocationSaveStatus({ type: 'saving', text: 'Menyimpan data kos...' });
    try {
      await onSaveLocation(place, [latitude, longitude]);
      if (isCoordinatePair([latitude, longitude])) {
        focusMapOn([latitude, longitude]);
      }
      setLocationSaveStatus({ type: 'success', text: `${place.name} berhasil disimpan.` });
      setShowPlaceForm(false);
      setPlaceForm(createPlaceForm());
      setEditingPlaceIdForm('');
    } catch (error) {
      setLocationSaveStatus({ type: 'error', text: error.message || 'Data kos gagal disimpan.' });
    } finally {
      setPlaceFormBusy(false);
    }
  };

  const handleDeletePlace = async (place) => {
    if (!onDeleteLocation || !window.confirm(`Hapus data kos "${place.name}"? Data akan dinonaktifkan, bukan dihapus permanen.`)) {
      return;
    }
    setLocationSaveStatus({ type: 'saving', text: 'Menonaktifkan data kos...' });
    try {
      await onDeleteLocation(place);
      setLocationSaveStatus({ type: 'success', text: `${place.name} dinonaktifkan.` });
    } catch (error) {
      setLocationSaveStatus({ type: 'error', text: error.message || 'Data kos gagal dinonaktifkan.' });
    }
  };

  const handleMapSelection = (target, coordinates, place = null) => {
    if (!locationEditMode) {
      handlePilihTitik(target, coordinates, place);
      return;
    }
    if (place) {
      setEditingPlaceId(place.id);
      setLocationSaveStatus(null);
      focusMapOn(coordinates);
      return;
    }
    if (!editingPlace) {
      setLocationSaveStatus({
        type: 'error',
        text: 'Pilih kos atau patokan dari daftar sebelum menentukan pinnya.',
      });
      return;
    }
    void saveLocationCoordinates(editingPlace, coordinates);
  };

  const handleMarkerDragEnd = (target, event) => {
    const { lat, lng } = event.target.getLatLng();
    handlePilihTitik(target, [lat, lng], null, false);
  };

  const handleLocationMarkerDragEnd = (event) => {
    if (!editingPlace) return;
    const { lat, lng } = event.target.getLatLng();
    void saveLocationCoordinates(editingPlace, [lat, lng]);
  };

  const handlePilihTempat = (place) => {
    if (locationEditMode) {
      setEditingPlaceId(place.id);
      setLocationSaveStatus(null);
      focusMapOn(getPlaceCoordinates(place));
      return;
    }
    const coordinates = getPlaceCoordinates(place);
    if (coordinates) handlePilihTitik(modeTitik, coordinates, place);
  };

  const handleResetRoute = () => {
    setSelectedPlaces({ pickup: null, destination: null });
    setFocusTarget(null);
    setResetRevision((revision) => revision + 1);
    onRuteBerubah?.({ ...DEFAULT_ROUTE }, 'reset');
    onModeTitikChange?.('pickup');
  };

  return (
    <section className="grid min-w-0 grid-cols-1 gap-4 overflow-hidden rounded-2xl border border-[#dfe5da] bg-[#fbfaf6] p-3 shadow-[0_12px_32px_rgba(41,56,47,.06)] sm:p-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,.8fr)] lg:items-start">
      <div className="flex flex-col gap-3 rounded-2xl bg-[#eef0e9] px-4 py-3 text-[#29382f] sm:flex-row sm:items-center sm:justify-between lg:col-start-2 lg:row-start-1">
        <div>
          <p className="text-xs font-semibold">Tentukan lokasi pindahan</p>
          <p className="mt-1 text-[10px] text-[#788178]">
            {locationEditMode
              ? 'Pilih lokasi yang akan diperbarui, lalu klik peta atau geser pin.'
              : `Pilih lokasi ${modeTitik === 'pickup' ? 'jemput' : 'tujuan'} dari peta atau daftar.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && onSaveLocation && (
            <>
              <button
                type="button"
                aria-pressed={locationEditMode}
                onClick={() => {
                  setLocationEditMode((editing) => !editing);
                  setEditingPlaceId('');
                  setLocationSaveStatus(null);
                }}
                className={`rounded-full border px-3 py-2 text-[10px] font-semibold transition ${
                  locationEditMode
                    ? 'border-forest bg-forest text-white'
                    : 'border-[#d9dfd6] bg-white text-forest hover:bg-[#f5f6f1]'
                }`}
              >
                {locationEditMode ? 'Selesai atur pin' : 'Atur pin database'}
              </button>
              <button
                type="button"
                aria-expanded={showPlaceForm}
                onClick={() => {
                  setShowPlaceForm((showing) => !showing);
                  setPlaceForm(createPlaceForm());
                  setEditingPlaceIdForm('');
                  setLocationSaveStatus(null);
                }}
                className="rounded-full border border-[#d9dfd6] bg-white px-3 py-2 text-[10px] font-semibold text-forest hover:bg-[#f5f6f1]"
              >
                {showPlaceForm ? 'Tutup kelola kos' : 'Kelola data kos'}
              </button>
            </>
          )}
          {!locationEditMode && (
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
          )}
        </div>
      </div>
      {isAdmin && locationsError && (
        <p className="border-t border-[#eadfc7] bg-[#fff9ed] px-4 py-2 text-[10px] text-[#806d4d] lg:col-start-2" role="alert">
          Titik tersimpan gagal dimuat dari server. {locationsError}
        </p>
      )}
      {isAdmin && locationEditMode && (
        <p className="border-t border-[#dfe5da] bg-[#f7f6f0] px-4 py-2 text-[10px] text-[#68756b] lg:col-start-2" role="status">
          {editingPlace
            ? `Sedang mengatur pin: ${editingPlace.name}. Klik peta untuk memindahkan pin atau geser marker yang tampil.`
            : 'Pilih nama kos atau patokan pada daftar, lalu klik peta untuk menentukan pin.'}
        </p>
      )}
      {isAdmin && locationSaveStatus && (
        <p
          className={`border-t px-4 py-2 text-[10px] lg:col-start-2 ${
            locationSaveStatus.type === 'error'
              ? 'border-[#f0d7cd] bg-[#fff5f1] text-[#9c4c36]'
              : locationSaveStatus.type === 'success'
                ? 'border-[#d7e6d3] bg-[#f1f8ef] text-[#3d6845]'
                : 'border-[#dfe5da] bg-[#f7f6f0] text-[#68756b]'
          }`}
          role={locationSaveStatus.type === 'error' ? 'alert' : 'status'}
        >
          {locationSaveStatus.text}
        </p>
      )}

      <div className="map-frame relative h-[24rem] w-full sm:h-[32rem] lg:col-start-1 lg:row-start-1 lg:row-span-4 xl:h-[42rem]">
          <MapContainer center={BALUNIJUK_CENTER} zoom={DEFAULT_MAP_ZOOM} className="map-canvas h-full w-full">
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              eventHandlers={{ tileerror: reportTileError, tileload: reportTileLoaded }}
            />
            <ClickMapHandler modeTitik={modeTitik} onPilihTitik={handleMapSelection} />
            <ResizeMapHandler modeTitik={modeTitik} />
            <RouteViewportHandler
              pickup={pickup}
              destination={destination}
              focusTarget={focusTarget}
              focusRevision={focusRevision}
              resetRevision={resetRevision}
            />
            <PlaceLabelLayoutHandler
              places={places}
              pickup={locationEditMode ? null : pickup}
              destination={locationEditMode ? null : destination}
              onVisiblePlaceLabels={setVisiblePlaceLabels}
            />

            {places.filter((place) => getPlaceCoordinates(place)).map((place) => (
              <Marker
                key={place.id}
                position={getPlaceCoordinates(place)}
                icon={place.id === selectedPlaceId ? selectedPlaceIcon : landmarkIcon}
                eventHandlers={{ click: () => handlePilihTempat(place) }}
              >
                {(place.category === 'kost' || visiblePlaceLabels.includes(place.id)) &&
                  !(locationEditMode && editingPlace?.id === place.id) && (
                  <Tooltip
                    permanent
                    direction={place.labelDirection || 'top'}
                    offset={[0, place.labelDirection === 'bottom' ? 12 : -12]}
                    className="map-place-tooltip"
                  >
                    {place.name}
                  </Tooltip>
                )}
                <Popup>
                  <div className="max-w-[240px] space-y-1.5 text-xs text-[#29382f]">
                    <h3 className="font-semibold">{place.name}</h3>
                    <p className="text-[10px] leading-4 text-[#68756b]">{place.address}</p>
                    {(place.district || place.regency) && (
                      <p className="text-[10px] text-[#68756b]">
                        {[place.district, place.regency].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}

            {locationEditMode && editingPlace && getPlaceCoordinates(editingPlace) && (
              <Marker
                position={getPlaceCoordinates(editingPlace)}
                icon={destinationIcon}
                draggable
                eventHandlers={{ dragend: handleLocationMarkerDragEnd }}
              >
                <Popup>Pin database · {editingPlace.name}</Popup>
                <Tooltip permanent direction="top" offset={[0, -28]} className="map-point-tooltip">
                  Atur pin · {editingPlace.name}
                </Tooltip>
              </Marker>
            )}
            {!locationEditMode && pickup && (
              <Marker
                position={pickup}
                icon={pickupIcon}
                draggable
                eventHandlers={{ dragend: (event) => handleMarkerDragEnd('pickup', event) }}
              >
                <Popup>Titik jemput pindahan</Popup>
                <Tooltip permanent direction="top" offset={[0, -28]} className="map-point-tooltip">
                  {pickupPlace ? `Jemput · ${pickupPlace.name}` : 'Jemput · titik manual'}
                </Tooltip>
              </Marker>
            )}
            {!locationEditMode && destination && (
              <Marker
                position={destination}
                icon={destinationIcon}
                draggable
                eventHandlers={{ dragend: (event) => handleMarkerDragEnd('destination', event) }}
              >
                <Popup>Titik tujuan pindahan</Popup>
                <Tooltip permanent direction="top" offset={[0, -28]} className="map-point-tooltip">
                  {destinationPlace ? `Tujuan · ${destinationPlace.name}` : 'Tujuan · titik manual'}
                </Tooltip>
              </Marker>
            )}
            {!locationEditMode && pickup && destination && (
              <Polyline positions={[pickup, destination]} pathOptions={{ color: '#294638', weight: 4, opacity: 0.8, dashArray: '7 7' }} />
            )}
          </MapContainer>
        {!locationEditMode && (
          <div className="map-legend" aria-label="Legenda peta">
            <span className="map-legend-item">
              <span className="map-legend-dot map-legend-pickup" />
              Titik Jemput / Kos
            </span>
            <span className="map-legend-item">
              <span className="map-legend-dot map-legend-destination" />
              Titik Tujuan / Lokasi Anda
            </span>
          </div>
        )}
        {tileError && (
          <div className="map-tile-notice" role="status">
            <MapPin size={14} />
            <span>Peta sedang lambat. Anda tetap bisa memilih titik.</span>
          </div>
        )}
      </div>

      <div className="min-w-0 rounded-2xl border border-[#e5e8df] bg-[#f7f6f0] p-4 lg:col-start-2">
        {!locationEditMode && (
          <>
            <div className="mb-3 grid gap-2">
              {[
                {
                  key: 'pickup',
                  title: 'Titik jemput',
                  name: pickupPlace?.name || (pickup ? 'Lokasi dipilih di peta' : 'Belum dipilih'),
                  address: pickupPlace?.address || (pickup ? 'Titik pilihan pada peta' : 'Pilih lokasi awal pindahan'),
                },
                {
                  key: 'destination',
                  title: 'Titik tujuan',
                  name: destinationPlace?.name || (destination ? 'Lokasi dipilih di peta' : 'Belum dipilih'),
                  address: destinationPlace?.address || (destination ? 'Titik pilihan pada peta' : 'Pilih lokasi tujuan pindahan'),
                },
              ].map((point) => (
                <button
                  key={point.key}
                  type="button"
                  aria-pressed={modeTitik === point.key}
                  onClick={() => onModeTitikChange?.(point.key)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    modeTitik === point.key
                      ? 'border-forest bg-white shadow-sm'
                      : 'border-[#dfe5da] bg-[#fbfaf6] hover:border-[#9aaa9a]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#788178]">{point.title}</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${point.key === 'pickup' ? 'bg-[#2f7b50]' : 'bg-[#b06a43]'}`} />
                  </span>
                  <span className="mt-1 block text-xs font-semibold text-forest">{point.name}</span>
                  <span className="mt-1 block text-[10px] leading-4 text-[#788178]">{point.address}</span>
                </button>
              ))}
            </div>
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-[#edf2eb] px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-forest">
                <Clock3 size={13} />
                {jarakKm == null ? 'Estimasi jarak muncul setelah dua titik dipilih' : `Estimasi jarak ${jarakKm} km`}
              </span>
              <button
                type="button"
                onClick={handleResetRoute}
                className="shrink-0 rounded-full border border-[#d4ddd1] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#58675c] transition hover:border-forest hover:text-forest"
              >
                Reset
              </button>
            </div>
            <label className="sr-only" htmlFor="kost-place-search">Cari lokasi pindahan</label>
            <input
              id="kost-place-search"
              type="search"
              value={placeSearch}
              onChange={(event) => setPlaceSearch(event.target.value)}
              placeholder="Cari nama kos atau alamat"
              className="mb-3 w-full rounded-xl border border-[#d9dfd6] bg-white px-3 py-2.5 text-xs text-[#29382f] outline-none placeholder:text-[#9aa198] focus:border-forest"
            />
            <p className="mb-2 text-[10px] font-semibold text-[#55645a]">
              {normalizedSearch ? 'Hasil pencarian' : isAdmin ? 'Daftar lokasi' : 'Lokasi populer'}
            </p>
          </>
        )}
        {showPlaceForm && isAdmin && (
          <form onSubmit={handleSavePlaceForm} className="mb-3 rounded-xl border border-[#d9dfd6] bg-white p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-forest">
                {editingPlaceIdForm ? `Edit data kos · ${placeForm.name}` : 'Tambah lokasi kos'}
              </p>
              {placeForm.id && <span className="text-[9px] text-[#788178]">ID: {placeForm.id}</span>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-[10px] font-medium text-[#68756b]">
                Nama kos *
                <input required maxLength={120} value={placeForm.name} onChange={(event) => {
                  const name = event.target.value;
                  setPlaceForm((current) => ({
                    ...current,
                    name,
                    id: editingPlaceIdForm ? current.id : slugifyPlaceName(name),
                  }));
                }} className="mt-1 w-full rounded-lg border border-[#d9dfd6] px-2.5 py-2 text-xs text-[#29382f] outline-none focus:border-forest" />
              </label>
              <label className="text-[10px] font-medium text-[#68756b] sm:col-span-2">
                Alamat *
                <input required maxLength={500} value={placeForm.address} onChange={(event) => setPlaceForm((current) => ({ ...current, address: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d9dfd6] px-2.5 py-2 text-xs text-[#29382f] outline-none focus:border-forest" />
              </label>
              <label className="text-[10px] font-medium text-[#68756b]">
                Plus Code (opsional)
                <input maxLength={20} value={placeForm.plusCode} onChange={(event) => setPlaceForm((current) => ({ ...current, plusCode: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d9dfd6] px-2.5 py-2 text-xs text-[#29382f] outline-none focus:border-forest" />
              </label>
              <label className="text-[10px] font-medium text-[#68756b]">
                Kecamatan
                <input maxLength={100} value={placeForm.district} onChange={(event) => setPlaceForm((current) => ({ ...current, district: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d9dfd6] px-2.5 py-2 text-xs text-[#29382f] outline-none focus:border-forest" />
              </label>
              <label className="text-[10px] font-medium text-[#68756b]">
                Kabupaten / kota
                <select value={placeForm.regency} onChange={(event) => setPlaceForm((current) => ({ ...current, regency: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d9dfd6] bg-white px-2.5 py-2 text-xs text-[#29382f] outline-none focus:border-forest">
                  <option value="">Pilih wilayah</option>
                  {REGIONS.map((region) => <option key={region} value={region}>{region}</option>)}
                </select>
              </label>
              <label className="text-[10px] font-medium text-[#68756b]">
                Latitude
                <input type="number" step="any" min="-90" max="90" value={placeForm.lat} onChange={(event) => setPlaceForm((current) => ({ ...current, lat: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d9dfd6] px-2.5 py-2 text-xs text-[#29382f] outline-none focus:border-forest" placeholder="Klik peta untuk mengisi" />
              </label>
              <label className="text-[10px] font-medium text-[#68756b]">
                Longitude
                <input type="number" step="any" min="-180" max="180" value={placeForm.lng} onChange={(event) => setPlaceForm((current) => ({ ...current, lng: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d9dfd6] px-2.5 py-2 text-xs text-[#29382f] outline-none focus:border-forest" placeholder="Klik peta untuk mengisi" />
              </label>
              <p className="text-[10px] leading-4 text-[#788178] sm:col-span-2 lg:col-span-3">
                Data ini hanya untuk menentukan titik asal/tujuan jasa pindahan, bukan listing sewa kamar. Pin yang belum diketahui dapat dibiarkan kosong lalu ditentukan dengan tombol Atur pin.
              </p>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => { setShowPlaceForm(false); setPlaceForm(createPlaceForm()); setEditingPlaceIdForm(''); }} className="rounded-full border border-[#d9dfd6] px-3 py-2 text-[10px] font-semibold text-[#68756b]">Batal</button>
              <button type="submit" disabled={placeFormBusy} className="rounded-full bg-forest px-4 py-2 text-[10px] font-semibold text-white disabled:opacity-60">{placeFormBusy ? 'Menyimpan...' : 'Simpan data kos'}</button>
            </div>
          </form>
        )}
        <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pb-1" role="group" aria-label="Pilih nama tempat">
          {displayedPlaces.map((place) => (
            <div key={place.id} className={`min-w-0 rounded-xl border p-2 ${selectedPlaceId === place.id ? 'border-forest bg-[#edf2eb]' : 'border-[#dfe5da] bg-[#fbfaf6]'}`}>
              <button
                type="button"
                disabled={!locationEditMode && !getPlaceCoordinates(place)}
                aria-pressed={selectedPlaceId === place.id}
                onClick={() => handlePilihTempat(place)}
                className="block w-full text-left text-forest disabled:cursor-not-allowed disabled:opacity-65"
              >
                <span className="block text-[10px] font-semibold">{place.name}</span>
                <span className="mt-0.5 block max-w-full whitespace-normal text-[9px] leading-4 text-[#788178]">
                  {place.address || [place.district, place.regency].filter(Boolean).join(', ')}
                </span>
                {!getPlaceCoordinates(place) && !locationEditMode && (
                  <span className="mt-1 block text-[9px] font-medium text-[#9a704a]">
                    Lokasi belum tersedia
                  </span>
                )}
              </button>
              {isAdmin && place.category === 'kost' && (
                <div className="mt-2 flex gap-2 border-t border-[#e5e8df] pt-2">
                  <button type="button" onClick={() => { setPlaceForm(createPlaceForm(place)); setEditingPlaceIdForm(place.id); setShowPlaceForm(true); setLocationSaveStatus(null); }} className="text-[9px] font-semibold text-forest hover:underline">Edit detail</button>
                  <button type="button" onClick={() => { setLocationEditMode(true); setEditingPlaceId(place.id); setFocusTarget(getPlaceCoordinates(place)); setFocusRevision((revision) => revision + 1); }} className="text-[9px] font-semibold text-forest hover:underline">Atur pin</button>
                  {onDeleteLocation && <button type="button" onClick={() => void handleDeletePlace(place)} className="ml-auto text-[9px] font-semibold text-[#9c4c36] hover:underline">Hapus</button>}
                </div>
              )}
            </div>
          ))}
          {!displayedPlaces.length && (
            <p className="rounded-xl border border-dashed border-[#d9dfd6] bg-[#fbfaf6] px-3 py-4 text-xs leading-5 text-[#788178]">
              Tidak ada lokasi yang cocok dengan pencarian.
            </p>
          )}
        </div>
      </div>

    </section>
  );
}
