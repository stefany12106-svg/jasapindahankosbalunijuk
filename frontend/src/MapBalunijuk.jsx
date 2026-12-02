import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const BALUNIJUK_CENTER = [-2.075, 106.135];

function hitungJarakKm(titikA, titikB) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(titikB[0] - titikA[0]);
  const dLng = toRad(titikB[1] - titikA[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(titikA[0])) * Math.cos(toRad(titikB[0])) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function KlikPetaHandler({ modeTitik, onPilihTitik }) {
  useMapEvents({
    click(e) {
      onPilihTitik(modeTitik, [e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

export default function MapBalunijuk({
  pickup = [-2.075, 106.135],
  destination = [-2.082, 106.142],
  modeTitik = 'pickup',
  onChangeRoute,
}) {
  useEffect(() => {
    if (onChangeRoute) {
      const jarak = hitungJarakKm(pickup, destination);
      onChangeRoute({ pickup, destination, distanceKm: jarak });
    }
  }, [pickup, destination, onChangeRoute]);

  const handlePilihTitik = (target, koordinat) => {
    const nextPickup = target === 'pickup' ? koordinat : pickup;
    const nextDest = target === 'destination' ? koordinat : destination;
    const jarak = hitungJarakKm(nextPickup, nextDest);
    onChangeRoute?.({
      pickup: nextPickup,
      destination: nextDest,
      distanceKm: jarak,
    });
  };

  const jarakKm = hitungJarakKm(pickup, destination);

  return (
    <div className="rounded-2xl overflow-hidden border border-[#d8cfc2] bg-[#faf7f2]">
      <div className="px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2 bg-[#f1eae0] text-[#2f3e34]">
        <span>Klik peta untuk mengatur titik <strong>{modeTitik === 'pickup' ? 'Jemput Kos' : 'Tujuan Baru'}</strong></span>
        <span className="font-semibold text-[#3d5a45]">Estimasi jarak: {jarakKm} km</span>
      </div>

      <div className="h-72 w-full z-0">
        <MapContainer center={BALUNIJUK_CENTER} zoom={14} className="h-full w-full">
          <TileLayer
            attribution="© OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <KlikPetaHandler modeTitik={modeTitik} onPilihTitik={handlePilihTitik} />

          <Marker position={pickup}>
            <Popup>Titik Jemput Kos</Popup>
          </Marker>

          <Marker position={destination}>
            <Popup>Titik Tujuan Pindahan</Popup>
          </Marker>

          <Polyline positions={[pickup, destination]} pathOptions={{ color: '#3d5a45', weight: 4 }} />
        </MapContainer>
      </div>
    </div>
  );
}