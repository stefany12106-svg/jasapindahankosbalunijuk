import { useCallback, useEffect, useRef, useState } from 'react';
import MapBalunijuk, { DEFAULT_ROUTE, hitungJarakKm } from './MapBalunijuk.jsx';
import 'leaflet/dist/leaflet.css';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Box, Check,
  Clock3, Eye, EyeOff, Leaf, LockKeyhole, MapPin, Menu, PackageCheck,
  ShieldCheck, Truck, UserRound, Users, X
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'http://localhost:4000/api');
const API_CONNECTION_ERROR =
  'Tidak dapat menghubungi API. Periksa koneksi, URL API/VITE_API_URL, izin CORS, dan pastikan backend aktif (default: http://localhost:4000).';

const initialServices = [
  { id: 1, name: 'Pick-up ringkas', description: 'Pas untuk barang kos esensial dan beberapa kardus.', vehicle_type: 'Pick-up', base_price: 150000, unit_label: 'per perjalanan' },
  { id: 2, name: 'Mobil bak tertutup', description: 'Barang lebih terlindungi, lega untuk pindahan kamar kos.', vehicle_type: 'Bak tertutup', base_price: 250000, unit_label: 'per perjalanan' },
  { id: 3, name: 'Armada + 2 kru', description: 'Bantuan angkut praktis dari kamar sampai tujuan.', vehicle_type: 'Bak tertutup + 2 kru', base_price: 350000, unit_label: 'per perjalanan' }
];

const initialPackages = [
  { id: 1, name: 'Pindah Santai', description: 'Untuk pindahan sederhana tanpa bikin hari terasa penuh.', price: 299000, includes: ['Pick-up untuk barang kos', '2 kru angkut', 'Bantuan susun barang'], badge: 'Favorit' },
  { id: 2, name: 'Pindah Rapi', description: 'Paket lengkap untuk barang kos yang ingin tertata.', price: 499000, includes: ['Mobil bak tertutup', '3 kru angkut', '4 kardus pindahan', 'Bantuan susun barang'] },
  { id: 3, name: 'Pindah Komplit', description: 'Dari bungkus sampai beres, tinggal fokus ke tempat baru.', price: 699000, includes: ['Mobil bak tertutup', '3 kru angkut', '8 kardus pindahan', 'Bantuan packing dan susun'] }
];

const initialPromotions = [
  { id: 1, title: 'Diskon anak kos Balunijuk', description: 'Potongan Rp25.000 untuk pemesanan pertama di sekitar Balunijuk.', promo_code: 'KOSBALUNIJUK' },
  { id: 2, title: 'Pindah bareng teman', description: 'Ajak teman pindahan di hari yang sama dan nikmati harga lebih hemat.', promo_code: 'PINDAHBARENG' }
];

const initialGuides = [
  { id: 1, title: 'Checklist pindahan kos tanpa panik', summary: 'Mulai sortir barang, siapkan kardus, dan tandai barang penting beberapa hari sebelum pindah.', category: 'Persiapan', read_minutes: 3 },
  { id: 2, title: 'Tips pindahan saat hujan di Balunijuk', summary: 'Lindungi barang elektronik dan dokumen, lalu atur waktu angkut lebih awal.', category: 'Cuaca & rute', read_minutes: 4 },
  { id: 3, title: 'Cara packing kamar kos yang ringkas', summary: 'Pisahkan barang berdasarkan fungsi dan isi kardus secukupnya agar mudah diangkat.', category: 'Packing', read_minutes: 3 }
];

const rupiah = (number) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(number));

const formatCoordinatePair = (latitude, longitude) => {
  if (latitude == null || longitude == null) return 'Titik belum dipilih';
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return 'Titik belum dipilih';
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
};

function parseAddressCoordinates(address) {
  const text = String(address || '').trim();
  const coordinateMatch = text.match(/^(?:(?:titik (?:jemput|tujuan)|koordinat):\s*)?([-+]?\d+(?:\.\d+)?)\s*,\s*([-+]?\d+(?:\.\d+)?)$/i)
    || text.match(/[·;]\s*titik peta:\s*([-+]?\d+(?:\.\d+)?)\s*,\s*([-+]?\d+(?:\.\d+)?)\s*$/i);
  if (!coordinateMatch) return null;

  const pair = [Number(coordinateMatch[1]), Number(coordinateMatch[2])];
  if (!Number.isFinite(pair[0]) || !Number.isFinite(pair[1]) ||
      pair[0] < -90 || pair[0] > 90 || pair[1] < -180 || pair[1] > 180) {
    return null;
  }
  return pair;
}

function sameCoordinatePair(first, second) {
  return first === second ||
    (Array.isArray(first) && Array.isArray(second) &&
      first[0] === second[0] && first[1] === second[1]);
}

function formatAddressWithPoint(point, target, place) {
  const placeAddress = [place?.name, place?.address].filter(Boolean).join(', ');
  if (placeAddress) return placeAddress;
  return Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1])
    ? `Lokasi ${target} dipilih pada peta`
    : '';
}

function BrandLogo({ inverse = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${inverse ? 'bg-white/10 text-[#e7c89f]' : 'bg-forest text-[#f4eee2]'}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-7 w-7" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 11 8-6.5 8 6.5" />
          <path d="M6 9.5V19h11v-7.5M9.5 19v-5h4v5" />
          <path d="m14.5 14.5 3.5-2 3.5 2v4l-3.5 2-3.5-2zM18 12.5v4m-3.5-2 3.5 2 3.5-2" />
        </svg>
      </span>
      <span className={`font-display text-[17px] font-extrabold leading-tight ${inverse ? 'text-white' : 'text-forest'}`}>
        pindah<span className={inverse ? 'text-[#d2aa78]' : 'text-wood'}>teduh</span>
        <small className={`mt-0.5 block font-sans text-[9px] font-medium tracking-[.13em] ${inverse ? 'text-white/60' : 'text-[#829083]'}`}>BALUNIJUK & SEKITARNYA</small>
      </span>
    </span>
  );
}

function App() {
  const [services, setServices] = useState(initialServices);
  const [packages, setPackages] = useState(initialPackages);
  const [promotions, setPromotions] = useState(initialPromotions);
  const [guides, setGuides] = useState(initialGuides);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState(() =>
    localStorage.getItem('pt_admin_token') ? 'admin' : 'home'
  );
  const [bookingType, setBookingType] = useState('crew');
  const [selectedService, setSelectedService] = useState('1');
  const [selectedPackage, setSelectedPackage] = useState('1');
  const [crewCount, setCrewCount] = useState('2');
  const [form, setForm] = useState({
    customerName: '', phone: '', originAddress: '', destinationAddress: '',
    moveDate: '', notes: ''
  });
  const [modeTitik, setModeTitik] = useState('pickup');
  const [rutePeta, setRutePeta] = useState(() => ({
    ...DEFAULT_ROUTE,
  }));
  const rutePetaRef = useRef(rutePeta);
  const [authSession, setAuthSession] = useState(() => {
    const adminToken = localStorage.getItem('pt_admin_token');
    if (adminToken) return { token: adminToken, role: 'admin', user: null };
    const userToken = localStorage.getItem('pt_user_token');
    return userToken ? { token: userToken, role: 'user', user: null } : null;
  });
  const [showAuthPanel, setShowAuthPanel] = useState(() =>
    !localStorage.getItem('pt_admin_token') && !localStorage.getItem('pt_user_token')
  );
  const [selectedRole, setSelectedRole] = useState('admin');
  const [authMode, setAuthMode] = useState('login');
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', username: '', email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginImageFailed, setLoginImageFailed] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(() => Boolean(localStorage.getItem('pt_admin_token') || localStorage.getItem('pt_user_token')));
  const [sessionError, setSessionError] = useState('');
  const [sessionRetry, setSessionRetry] = useState(0);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState('');
  const [updatingBookingId, setUpdatingBookingId] = useState('');
  const [mapLocations, setMapLocations] = useState([]);
  const [mapLocationsError, setMapLocationsError] = useState('');

  function completeLogin(data, role) {
    localStorage.removeItem('pt_admin_token');
    localStorage.removeItem('pt_user_token');
    localStorage.setItem(role === 'admin' ? 'pt_admin_token' : 'pt_user_token', data.token);
    setAuthSession({ token: data.token, role, user: data.user });
    setSessionLoading(false);
    setActiveView(role === 'admin' ? 'admin' : 'home');
    setShowAuthPanel(false);
    setLoginError('');
    setSessionError('');
    setBookingsError('');
    setLoginForm({ identifier: '', password: '' });
    setRegisterForm({ name: '', username: '', email: '', password: '' });
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedRole === 'admin'
          ? { role: 'admin', username: loginForm.identifier, password: loginForm.password }
          : { role: 'user', identifier: loginForm.identifier, password: loginForm.password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setLoginError(data.message || data.error || 'Kredensial tidak sesuai dengan peran yang dipilih.');
        return;
      }

      if (typeof data.token !== 'string' || !data.token || data.role !== selectedRole) {
        setLoginError('Server tidak mengirim sesi yang sesuai dengan peran pilihan.');
        return;
      }

      completeLogin(data, selectedRole);
    } catch (error) {
      console.error('Permintaan login ke API gagal.', error);
      setLoginError(API_CONNECTION_ERROR);
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleUserRegistration(e) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setLoginError(data.message || data.error || 'Pendaftaran belum berhasil.');
        return;
      }
      if (typeof data.token !== 'string' || data.role !== 'user') {
        setLoginError('Server tidak mengirim sesi Pengguna yang valid.');
        return;
      }

      completeLogin(data, 'user');
    } catch (error) {
      console.error('Permintaan pendaftaran ke API gagal.', error);
      setLoginError(API_CONNECTION_ERROR);
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('pt_admin_token');
    localStorage.removeItem('pt_user_token');
    setAuthSession(null);
    setActiveView('home');
    setShowAuthPanel(true);
    setSessionLoading(false);
    setBookings([]);
    setBookingsError('');
    setMapLocations([]);
    setMapLocationsError('');
    setLoginError('');
    setSessionError('');
    setForm({ customerName: '', phone: '', originAddress: '', destinationAddress: '', moveDate: '', notes: '' });
    rutePetaRef.current = { ...DEFAULT_ROUTE };
    setRutePeta({ ...DEFAULT_ROUTE });
    setModeTitik('pickup');
    setBookingType('crew');
    setNotice(null);
  }

  function expireAdminSession(message) {
    localStorage.removeItem('pt_admin_token');
    localStorage.removeItem('pt_user_token');
    setAuthSession(null);
    setActiveView('home');
    setBookings([]);
    setBookingsError('');
    setMapLocations([]);
    setMapLocationsError('');
    setLoginError(message);
    setShowAuthPanel(true);
    setSelectedRole(authSession?.role === 'admin' ? 'admin' : 'user');
  }

  const authToken = authSession?.token;
  const authRole = authSession?.role;

  useEffect(() => {
    if (!authToken) {
      setSessionLoading(false);
      return undefined;
    }

    let active = true;
    async function verifySession() {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
          if (active) expireAdminSession(data.message || 'Sesi tidak valid. Silakan masuk kembali.');
          return;
        }
        if (!response.ok) {
          throw new Error(data.message || data.error || 'Sesi tidak dapat diverifikasi.');
        }
        if (data.role !== authRole) {
          if (active) expireAdminSession('Peran akun tidak sesuai dengan sesi yang tersimpan.');
          return;
        }
        if (active) {
          setAuthSession({ token: authToken, role: data.role, user: data.user });
          setActiveView(data.role === 'admin' ? 'admin' : 'home');
          setShowAuthPanel(false);
          setSessionError('');
        }
      } catch (error) {
        if (active) setSessionError(error.message || 'Sesi tidak dapat diverifikasi. Periksa koneksi lalu coba lagi.');
      } finally {
        if (active) setSessionLoading(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [authToken, authRole, sessionRetry]);

  useEffect(() => {
    if (!authToken || authRole !== 'admin' || activeView !== 'admin') return undefined;

    let active = true;
    async function loadBookings() {
      setBookingsLoading(true);
      setBookingsError('');

      try {
        const response = await fetch(`${API_URL}/bookings`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
          if (active) expireAdminSession(data.message || 'Sesi admin berakhir. Silakan masuk kembali.');
          return;
        }
        if (!response.ok) {
          throw new Error(data.message || data.error || 'Gagal memuat daftar pesanan.');
        }
        if (active) setBookings(Array.isArray(data) ? data : []);
      } catch (error) {
        if (active) setBookingsError(error.message || 'Gagal memuat daftar pesanan.');
      } finally {
        if (active) setBookingsLoading(false);
      }
    }

    loadBookings();
    return () => {
      active = false;
    };
  }, [authToken, authRole, activeView]);

  useEffect(() => {
    if (!authToken || sessionLoading || sessionError) return undefined;

    let active = true;
    async function loadMapLocations() {
      setMapLocationsError('');
      try {
        const response = await fetch(`${API_URL}/locations`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
          if (active) expireAdminSession(data.message || 'Sesi berakhir. Silakan masuk kembali.');
          return;
        }
        if (!response.ok) {
          throw new Error(data.message || data.error || 'Gagal memuat titik lokasi tersimpan.');
        }
        if (!Array.isArray(data)) {
          throw new Error('Respons lokasi dari server tidak valid.');
        }
        if (active) setMapLocations(data);
      } catch (error) {
        if (active) setMapLocationsError(error.message || 'Gagal memuat titik lokasi tersimpan.');
      }
    }

    loadMapLocations();
    return () => {
      active = false;
    };
  }, [authToken, sessionError, sessionLoading]);

  async function updateBookingStatus(id, status) {
    setUpdatingBookingId(String(id));
    setBookingsError('');

    try {
      const response = await fetch(`${API_URL}/bookings/${id}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        expireAdminSession(data.message || 'Sesi admin berakhir. Silakan masuk kembali.');
        return;
      }
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Status pesanan gagal diperbarui.');
      }
      setBookings((current) => current.map((booking) =>
        String(booking.id) === String(id) ? { ...booking, status: data.status } : booking
      ));
    } catch (error) {
      setBookingsError(error.message || 'Status pesanan gagal diperbarui.');
    } finally {
      setUpdatingBookingId('');
    }
  }

  async function saveMapLocation(place, coordinates) {
    if (!authToken || authRole !== 'admin') {
      throw new Error('Hanya admin yang dapat menyimpan pin lokasi.');
    }

    const latitude = coordinates?.[0] ?? (place.lat === '' || place.lat == null ? null : Number(place.lat));
    const longitude = coordinates?.[1] ?? (place.lng === '' || place.lng == null ? null : Number(place.lng));
    const response = await fetch(`${API_URL}/locations/${encodeURIComponent(place.id)}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: place.name,
        category: place.category,
        address: place.address,
        plusCode: place.plusCode || null,
        district: place.district || null,
        regency: place.regency || null,
        latitude,
        longitude,
        price: place.price == null || place.price === '' ? null : Number(place.price),
        amenities: Array.isArray(place.amenities)
          ? place.amenities
          : String(place.amenitiesText || '').split(/[,;\n]/).map((item) => item.trim()).filter(Boolean),
        photoUrl: place.photoUrl || null,
        ownerContact: place.ownerContact || null,
        labelDirection: place.labelDirection || 'top',
      }),
    });
    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
      expireAdminSession(data.message || 'Sesi admin berakhir. Silakan masuk kembali.');
      throw new Error(data.message || 'Sesi admin berakhir. Silakan masuk kembali.');
    }
    if (!response.ok) {
      throw new Error(data.message || data.error || 'Pin lokasi gagal disimpan.');
    }
    setMapLocations((current) => [
      ...current.filter((location) => location.slug !== data.slug),
      data,
    ]);
    setMapLocationsError('');
    return data;
  }

  async function deleteMapLocation(place) {
    if (!authToken || authRole !== 'admin') {
      throw new Error('Hanya admin yang dapat menghapus data kos.');
    }

    const response = await fetch(`${API_URL}/locations/${encodeURIComponent(place.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403) {
      expireAdminSession(data.message || 'Sesi admin berakhir. Silakan masuk kembali.');
      throw new Error(data.message || 'Sesi admin berakhir. Silakan masuk kembali.');
    }
    if (!response.ok) {
      throw new Error(data.message || data.error || 'Data kos gagal dihapus.');
    }
    setMapLocations((current) => current.filter((location) => location.slug !== data.slug));
  }

const [apiWarning, setApiWarning] = useState('');
const [notice, setNotice] = useState('');
const [submitting, setSubmitting] = useState(false);
  const handleRuteBerubah = useCallback((dataRute, target, place) => {
    const nextRoute = {
      pickup: dataRute.pickup,
      destination: dataRute.destination,
      distanceKm: hitungJarakKm(dataRute.pickup, dataRute.destination),
    };
    rutePetaRef.current = nextRoute;
    setRutePeta((current) =>
      sameCoordinatePair(current.pickup, nextRoute.pickup) &&
      sameCoordinatePair(current.destination, nextRoute.destination) &&
      current.distanceKm === nextRoute.distanceKm
        ? current
        : nextRoute
    );
    if (target === 'reset') {
      setModeTitik('pickup');
      setForm((previous) => ({
        ...previous,
        originAddress: '',
        destinationAddress: '',
        distanceKm: null,
      }));
      return;
    }

    setForm((previous) => {
      const originAddress = target === 'pickup'
        ? formatAddressWithPoint(nextRoute.pickup, 'jemput', place)
        : previous.originAddress;
      const destinationAddress = target === 'destination'
        ? formatAddressWithPoint(nextRoute.destination, 'tujuan', place)
        : previous.destinationAddress;

      if (previous.distanceKm === nextRoute.distanceKm &&
          previous.originAddress === originAddress &&
          previous.destinationAddress === destinationAddress) {
        return previous;
      }
      return {
        ...previous,
        originAddress,
        destinationAddress,
        distanceKm: nextRoute.distanceKm,
      };
    });
  }, []);

  useEffect(() => {
    if (showAuthPanel || sessionLoading || sessionError || activeView === 'admin') return undefined;

    const load = async (path, setter, transform = (data) => data) => {
      try {
        const response = await fetch(`${API_URL}/${path}`);
        if (!response.ok) throw new Error(`Gagal memuat ${path} (${response.status}).`);
        setter(transform(await response.json()));
      } catch (error) {
        setApiWarning(true);
        console.warn(error.message);
      }
    };
    load('services', setServices);
    load('packages', setPackages);
    load('promotions', setPromotions);
    load('guides', setGuides);
    return undefined;
  }, [showAuthPanel, sessionLoading, sessionError, activeView]);

  const activeService = services.find((service) => String(service.id) === selectedService) || services[0];
  const activePackage = packages.find((item) => String(item.id) === selectedPackage) || packages[0];
  const estimatedTotal = bookingType === 'crew'
    ? Number(activeService?.base_price || 0)
    : Number(activePackage?.price || 0);
  const today = new Date();
  const minMoveDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));

    const target = name === 'originAddress' ? 'pickup'
      : name === 'destinationAddress' ? 'destination'
        : null;
    if (!target) return;

    const point = parseAddressCoordinates(value);
    const currentRoute = rutePetaRef.current;
    const nextRoute = {
      ...currentRoute,
      [target]: point,
    };
    nextRoute.distanceKm = hitungJarakKm(nextRoute.pickup, nextRoute.destination);
    if (sameCoordinatePair(currentRoute[target], point) &&
        currentRoute.distanceKm === nextRoute.distanceKm) {
      return;
    }

    rutePetaRef.current = nextRoute;
    setRutePeta(nextRoute);
  };

  const submitBooking = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setNotice(null);
    const payload = {
      ...form,
      bookingType,
      serviceId: bookingType === 'crew' ? Number(selectedService) : undefined,
      crewCount: bookingType === 'crew' ? Number(crewCount) : undefined,
      packageId: bookingType === 'package' ? Number(selectedPackage) : undefined,
      originLat: rutePeta.pickup?.[0] ?? null,
      originLng: rutePeta.pickup?.[1] ?? null,
      destinationLat: rutePeta.destination?.[0] ?? null,
      destinationLng: rutePeta.destination?.[1] ?? null,
      distanceKm: rutePeta.distanceKm ?? null,
    };

    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Pemesanan belum berhasil dikirim.');
      setNotice({ type: 'success', text: `${result.message} Nomor pesanan #${result.id}.` });
      setForm({ customerName: '', phone: '', originAddress: '', destinationAddress: '', moveDate: '', notes: '' });
    } catch (error) {
      setNotice({ type: 'error', text: `${error.message} Pastikan layanan API dan database sudah aktif.` });
    } finally {
      setSubmitting(false);
    }
  };

  const navigateTo = (view, type) => {
    if (type) setBookingType(type);
    setActiveView(view);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToBooking = (type) => navigateTo('booking', type);

  if (showAuthPanel && !authSession) {
    return (
      <main className="min-h-screen bg-cream text-[#29382f]">
        <div className="mx-auto grid min-h-screen max-w-[1440px] grid-cols-1 md:grid-cols-2">
          <section className="relative flex min-h-[300px] flex-col justify-between overflow-hidden bg-gradient-to-br from-forest via-[#514332] to-[#1b2922] p-6 text-white sm:p-9 md:min-h-screen md:p-12">
            {loginImageFailed && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <svg viewBox="0 0 900 1100" preserveAspectRatio="xMidYMid slice" className="h-full w-full text-[#e2bd91]/20">
                  <path d="M75 635 450 310l375 325v360H75z" fill="currentColor" />
                  <path d="M0 655 450 265l450 390M235 995V670h170v325M520 705h180v190H520z" fill="none" stroke="currentColor" strokeWidth="18" />
                  <path d="m520 755 90-52 90 52v102l-90 52-90-52zM610 703v104m-90-52 90 52 90-52" fill="none" stroke="currentColor" strokeWidth="14" />
                </svg>
              </div>
            )}
            {!loginImageFailed && (
              <img
                src="https://images.pexels.com/photos/4246119/pexels-photo-4246119.jpeg?auto=compress&cs=tinysrgb&w=1600"
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setLoginImageFailed(true)}
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#29382f]/75 via-[#29382f]/60 to-[#17231d]/95" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[.14]"
              style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.7) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
            />
            <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full border border-white/10" />
            <a href="#" className="relative z-10 flex w-fit items-center gap-3" aria-label="Pindah Teduh">
              <BrandLogo inverse />
            </a>
            <div className="relative z-10 mx-auto w-full max-w-sm py-8">
              <div className="absolute left-0 top-0 rounded-2xl border border-white/20 bg-white/15 p-3 shadow-xl backdrop-blur-xl">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#a7d69c] shadow-[0_0_12px_#a7d69c]" />
                  <span className="text-[11px] font-bold text-white">Armada siap</span>
                </div>
                <p className="mt-1 pl-4 text-[9px] text-white/75">Balunijuk & Pangkalpinang</p>
              </div>
              <div className="relative flex h-36 items-end justify-center gap-3 py-3 sm:h-48">
                <div className="mb-1 grid h-20 w-20 place-items-center rounded-2xl border border-white/20 bg-white/15 text-[#f0d7b6] shadow-lg backdrop-blur-md sm:h-24 sm:w-24"><Box size={42} strokeWidth={1.5} /></div>
                <div className="mb-5 grid h-24 w-24 place-items-center rounded-2xl border border-white/20 bg-[#d2aa78]/30 text-[#f2dec5] shadow-lg backdrop-blur-md sm:h-28 sm:w-28"><PackageCheck size={48} strokeWidth={1.4} /></div>
                <div className="grid h-16 w-16 place-items-center rounded-2xl border border-white/20 bg-white/15 text-[#f0d7b6] shadow-lg backdrop-blur-md sm:h-20 sm:w-20"><Box size={34} strokeWidth={1.5} /></div>
                <Truck className="absolute bottom-1 right-2 text-white/35 sm:right-6" size={76} strokeWidth={1.2} />
              </div>
              <div className="absolute bottom-0 right-0 flex items-center gap-2 rounded-2xl border border-white/20 bg-[#29382f]/65 px-3 py-2.5 shadow-xl backdrop-blur-xl">
                <Clock3 size={17} className="text-[#e7c89f]" />
                <span>
                  <span className="block text-[9px] text-white/70">Jadwal pindahan</span>
                  <strong className="block text-[11px] text-white">Hari ini</strong>
                  <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-1 text-[8px] font-semibold text-white/85">Angkut Barang Kos & Crew</span>
                </span>
              </div>
            </div>
            <div className="relative z-10 max-w-lg">
              <p className="text-[10px] font-bold tracking-[.2em] text-[#d2aa78]">TEMAN PINDAHAN DI BALUNIJUK</p>
              <h1 className="mt-3 font-display text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">Pindah kos, tanpa ribet.</h1>
              <p className="mt-3 max-w-md text-sm leading-6 text-white/80">Biar tenaga dan pikiranmu bisa fokus ke hal baru. Urusan angkut barang, biar kami yang temani.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-semibold text-white/90 backdrop-blur-md">Barang aman, hati tenang</span>
                <span className="rounded-full border border-[#d2aa78]/40 bg-[#d2aa78]/20 px-3 py-1.5 text-[9px] font-semibold text-[#f3dfc5] backdrop-blur-md">Mulai 150rb</span>
              </div>
            </div>
          </section>

          <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
            <div className="w-full max-w-md rounded-[28px] border border-[#e9e9df] bg-white/90 p-6 shadow-[0_24px_70px_rgba(41,56,47,.09)] sm:p-8">
              <div className="mb-8 flex items-center justify-between gap-3">
                <BrandLogo />
                <span className="rounded-full bg-[#f2f3ee] px-3 py-1.5 text-[9px] font-bold tracking-[.12em] text-[#788178]">PORTAL ADMIN</span>
              </div>
              <p className="eyebrow">{selectedRole === 'admin' ? 'RUANG KERJA ADMIN' : 'SELAMAT DATANG'}</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-forest">
                {selectedRole === 'admin' ? 'Portal Admin Pindah Teduh' : 'Masuk ke Pindah Teduh'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#788178]">
                {selectedRole === 'admin' ? 'Masuk untuk mengelola pesanan, jadwal, dan armada pindahan.' : 'Pilih jenis akun untuk melanjutkan.'}
              </p>

              <div className="mt-7 grid grid-cols-2 rounded-full bg-[#eeefe8] p-1">
                {[
                  ['user', 'Masuk sebagai Pengguna'],
                  ['admin', 'Masuk sebagai Admin'],
                ].map(([role, label]) => (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={selectedRole === role}
                    onClick={() => {
                      setSelectedRole(role);
                      setAuthMode('login');
                      setLoginError('');
                    }}
                    className={`rounded-full px-2 py-3 text-xs font-semibold transition ${selectedRole === role ? 'bg-white text-forest shadow-sm' : 'text-[#899188] hover:text-forest'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {selectedRole === 'user' && authMode === 'register' ? (
                <form onSubmit={handleUserRegistration} className="mt-6 space-y-4">
                  <label className="field-label">Nama lengkap
                    <input required minLength="2" maxLength="120" value={registerForm.name} onChange={(event) => setRegisterForm({ ...registerForm, name: event.target.value })} className="field-input" autoComplete="name" />
                  </label>
                  <label className="field-label">Username
                    <input required minLength="3" maxLength="40" pattern="[A-Za-z0-9._-]+" value={registerForm.username} onChange={(event) => setRegisterForm({ ...registerForm, username: event.target.value })} className="field-input" autoComplete="username" />
                  </label>
                  <label className="field-label">Email
                    <input required type="email" maxLength="254" value={registerForm.email} onChange={(event) => setRegisterForm({ ...registerForm, email: event.target.value })} className="field-input" autoComplete="email" />
                  </label>
                  <label className="field-label">Password <span className="font-normal text-[#9aa198]">(minimal 8 karakter)</span>
                    <input required type="password" minLength="8" maxLength="72" value={registerForm.password} onChange={(event) => setRegisterForm({ ...registerForm, password: event.target.value })} className="field-input" autoComplete="new-password" />
                  </label>
                  {loginError && <p role="alert" className="rounded-xl bg-[#f9e9e3] px-4 py-3 text-sm text-[#9c4c36]">{loginError}</p>}
                  <button type="submit" disabled={loginLoading} className="w-full rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1e372b] disabled:cursor-wait disabled:opacity-60">
                    {loginLoading ? 'Membuat akun...' : 'Daftar sebagai Pengguna'}
                  </button>
                  <p className="text-center text-xs text-[#788178]">Sudah punya akun? <button type="button" onClick={() => { setAuthMode('login'); setLoginError(''); }} className="font-semibold text-forest underline">Masuk</button></p>
                </form>
              ) : (
                <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
                  <label className="field-label">{selectedRole === 'admin' ? 'Username Admin' : 'Email atau username'}
                    <span className="relative block">
                      <UserRound aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#899188]" />
                      <input
                        type="text"
                        autoComplete="username"
                        required
                        value={loginForm.identifier}
                        onChange={(event) => setLoginForm({ ...loginForm, identifier: event.target.value })}
                        className="field-input pl-10"
                      />
                    </span>
                  </label>
                  <label className="field-label">Password
                    <span className="relative block">
                      <LockKeyhole aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#899188]" />
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={loginForm.password}
                        onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })}
                        className="field-input pl-10 pr-12"
                      />
                      <button
                        type="button"
                        aria-label={showLoginPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        onClick={() => setShowLoginPassword((visible) => !visible)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#788178] transition hover:text-forest"
                      >
                        {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </span>
                  </label>
                  {loginError && <p role="alert" className="rounded-xl bg-[#f9e9e3] px-4 py-3 text-sm text-[#9c4c36]">{loginError}</p>}
                  <button type="submit" disabled={loginLoading} className="w-full rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1e372b] disabled:cursor-wait disabled:opacity-60">
                    {loginLoading ? 'Memeriksa...' : selectedRole === 'admin' ? 'Masuk ke Dashboard' : 'Masuk sebagai Pengguna'}
                  </button>
                  {selectedRole === 'user' && <p className="text-center text-xs text-[#788178]">Belum punya akun? <button type="button" onClick={() => { setAuthMode('register'); setLoginError(''); }} className="font-semibold text-forest underline">Daftar akun baru</button></p>}
                </form>
              )}
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen overflow-hidden bg-cream text-[#29382f]">
      <header className="relative z-20 border-b border-[#e9e9df] bg-cream/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-10">
          <button type="button" onClick={() => navigateTo('home')} className="flex items-center gap-2.5" aria-label="Pindah Teduh beranda">
            <BrandLogo />
          </button>
          {activeView === 'home' && !showAuthPanel && <nav className="hidden items-center gap-8 text-[13px] font-medium text-[#68756b] md:flex">
            <a className="nav-link" href="#layanan">Layanan</a>
            <a className="nav-link" href="#paket">Paket pindahan</a>
            <a className="nav-link" href="#cerita">Tips & promo</a>
          </nav>}
          {!showAuthPanel && activeView !== 'admin' && (
            <button
              type="button"
              onClick={() => activeView === 'booking' ? navigateTo('home') : goToBooking()}
              className="hidden items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1e372b] sm:inline-flex"
            >
              {activeView === 'booking' ? 'Kembali ke Beranda' : 'Pesan sekarang'}
              {activeView === 'booking' ? <ArrowRight className="ml-1 inline rotate-180" size={14} /> : <ArrowUpRight className="ml-1 inline" size={14} />}
            </button>
          )}
          {authSession?.role === 'admin' && !sessionLoading && !sessionError && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo(activeView === 'admin' ? 'home' : 'admin')}
                className="rounded-full border border-[#d9dfd6] px-4 py-2 text-xs font-semibold text-forest transition hover:bg-white"
              >
                {activeView === 'admin' ? 'Kembali ke Web' : 'Dashboard Admin'}
              </button>
              <button type="button" onClick={handleLogout} className="rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1e372b]">Keluar</button>
            </div>
          )}
          {authSession?.role === 'user' && !sessionLoading && !sessionError && (
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-medium text-[#68756b] sm:inline">{authSession.user?.name || authSession.user?.username}</span>
              <button type="button" onClick={handleLogout} className="rounded-full border border-[#d9dfd6] px-4 py-2 text-xs font-semibold text-forest transition hover:bg-white">Keluar</button>
            </div>
          )}
          {!authSession && !sessionLoading && !sessionError && !showAuthPanel && (
            <button
              type="button"
              onClick={() => {
                setShowAuthPanel(true);
                setLoginError('');
                setMenuOpen(false);
              }}
              className="rounded-full border border-[#d9dfd6] px-4 py-2 text-xs font-semibold text-forest transition hover:bg-white"
            >
              Masuk
            </button>
          )}
          {activeView === 'home' && !showAuthPanel && <button className="rounded-xl p-2 text-forest md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}>{menuOpen ? <X /> : <Menu />}</button>}
        </div>
        {menuOpen && activeView === 'home' && !showAuthPanel && <nav className="grid gap-1 border-t border-[#e9e9df] px-5 py-3 md:hidden">
          <a onClick={() => setMenuOpen(false)} className="mobile-link" href="#layanan">Layanan</a>
          <a onClick={() => setMenuOpen(false)} className="mobile-link" href="#paket">Paket pindahan</a>
          <a onClick={() => setMenuOpen(false)} className="mobile-link" href="#cerita">Tips & promo</a>
          <button onClick={() => goToBooking()} className="mt-1 flex items-center justify-between rounded-xl bg-forest px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#1e372b]">
            Pesan pindahan kos <ArrowUpRight size={16} />
          </button>
        </nav>}
      </header>
      {sessionLoading && (
        <main className="mx-auto my-16 max-w-md px-5 text-center text-sm text-[#788178]">Memeriksa sesi...</main>
      )}
      {!sessionLoading && sessionError && authSession && (
        <main className="mx-auto my-12 w-full max-w-md px-5">
          <section className="rounded-3xl border border-[#e8e8de] bg-white p-6 text-center shadow-[0_18px_55px_rgba(57,72,56,.06)]">
            <p role="alert" className="text-sm text-[#9c4c36]">{sessionError}</p>
            <div className="mt-5 flex justify-center gap-3">
              <button type="button" onClick={() => { setSessionError(''); setSessionLoading(true); setSessionRetry((attempt) => attempt + 1); }} className="rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white">Coba lagi</button>
              <button type="button" onClick={handleLogout} className="rounded-full border border-[#d9dfd6] px-5 py-2.5 text-sm font-semibold text-forest">Keluar</button>
            </div>
          </section>
        </main>
      )}
      {!sessionLoading && !sessionError && activeView === 'admin' && authSession?.role === 'admin' && (
        <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 lg:px-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="eyebrow">AREA OPERASIONAL</p>
              <h1 className="mt-2 font-display text-3xl font-bold text-forest">Dashboard Admin</h1>
              <p className="mt-2 text-sm text-[#788178]">Ringkasan dan daftar pesanan masuk.</p>
            </div>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              ['Total pesanan', bookings.length],
              ['Menunggu konfirmasi', bookings.filter((booking) => booking.status === 'pending').length],
              ['Selesai', bookings.filter((booking) => booking.status === 'completed').length],
            ].map(([label, count]) => (
              <article key={label} className="rounded-2xl border border-[#e8e8de] bg-white p-5">
                <p className="text-sm text-[#788178]">{label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-forest">{count}</p>
              </article>
            ))}
          </div>
          <section className="mt-8 overflow-hidden rounded-2xl border border-[#e8e8de] bg-white">
            <div className="border-b border-[#e8e8de] px-5 py-4">
              <h2 className="font-display text-lg font-bold text-forest">Pesanan masuk</h2>
            </div>
            {bookingsError && <p role="alert" className="m-5 rounded-xl bg-[#f9e9e3] px-4 py-3 text-sm text-[#9c4c36]">{bookingsError}</p>}
            {bookingsLoading ? (
              <p className="px-5 py-10 text-center text-sm text-[#788178]">Memuat pesanan...</p>
            ) : bookings.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-[#788178]">Belum ada pesanan masuk.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1180px] text-left text-sm">
                  <thead className="bg-[#f5f5ef] text-xs text-[#68756b]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Pelanggan & kontak</th>
                      <th className="px-5 py-3 font-semibold">Alamat asal</th>
                      <th className="px-5 py-3 font-semibold">Alamat tujuan</th>
                      <th className="px-5 py-3 font-semibold">Tanggal pindah</th>
                      <th className="px-5 py-3 font-semibold">Layanan</th>
                      <th className="px-5 py-3 font-semibold">Jarak</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eeeeE6]">
                    {bookings.map((booking) => (
                      <tr key={booking.id} className="align-top text-[#48564b]">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-forest">{booking.customer_name}</p>
                          <p className="mt-1 text-xs text-[#788178]">{booking.phone}</p>
                        </td>
                        <td className="max-w-56 whitespace-normal px-5 py-4">
                          <p>{booking.origin_address}</p>
                          <p className="mt-1 text-[10px] text-[#788178]">Titik jemput: {formatCoordinatePair(booking.origin_lat, booking.origin_lng)}</p>
                        </td>
                        <td className="max-w-56 whitespace-normal px-5 py-4">
                          <p>{booking.destination_address}</p>
                          <p className="mt-1 text-[10px] text-[#788178]">Titik tujuan: {formatCoordinatePair(booking.destination_lat, booking.destination_lng)}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          {new Date(`${String(booking.move_date).slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID')}
                        </td>
                        <td className="px-5 py-4">
                          {booking.booking_type === 'package' ? booking.package_name : booking.service_name}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          {booking.distance_km == null ? 'Belum dipilih' : `${Number(booking.distance_km).toLocaleString('id-ID', { maximumFractionDigits: 2 })} km`}
                        </td>
                        <td className="px-5 py-4">
                          <select
                            aria-label={`Status pesanan ${booking.customer_name}`}
                            value={booking.status}
                            disabled={updatingBookingId === String(booking.id)}
                            onChange={(event) => updateBookingStatus(booking.id, event.target.value)}
                            className="rounded-lg border border-[#d9dfd6] bg-white px-3 py-2 text-xs disabled:opacity-60"
                          >
                            <option value="pending">Menunggu</option>
                            <option value="confirmed">Dikonfirmasi</option>
                            <option value="in_progress">Dalam proses</option>
                            <option value="completed">Selesai</option>
                            <option value="cancelled">Dibatalkan</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      )}
      {!sessionLoading && !sessionError && activeView === 'home' && !showAuthPanel && <>
      {apiWarning && <div role="status" className="border-b border-[#eadfc7] bg-[#f7f0e2] px-5 py-2.5 text-center text-xs text-[#806d4d]">Data katalog contoh sedang ditampilkan karena API belum terhubung. Pemesanan memerlukan API dan database aktif.</div>}
      {authSession?.role === 'user' && (
        <div className="border-b border-[#dfe5da] bg-[#f2f5ee] px-5 py-3 text-center text-sm text-forest">
          Selamat datang, <strong>{authSession.user?.name || authSession.user?.username}</strong>. Jelajahi layanan dan buat pemesanan kapan saja.
        </div>
      )}

      <main className="page-view-enter">
        <section className="hero-section relative mx-auto max-w-7xl px-5 pb-16 pt-12 lg:px-10 lg:pb-24 lg:pt-20">
          <div className="hero-leaf hero-leaf-one" /><div className="hero-leaf hero-leaf-two" />
          <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
            <div className="max-w-[590px]">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dfe5da] bg-white/70 px-3.5 py-2 text-[11px] font-semibold tracking-wide text-moss"><MapPin size={13} /> TEMAN PINDAHAN DI BALUNIJUK</div>
              <h1 className="font-display text-[42px] font-semibold leading-[1.13] tracking-[-.045em] text-forest sm:text-6xl lg:text-[68px]">Pindah kos,<br /><span className="text-wood">tanpa ribet.</span></h1>
              <p className="mt-6 max-w-md text-[15px] leading-7 text-[#718076]">Biar tenaga dan pikiranmu bisa fokus ke hal baru. Urusan angkut barang, biar kami yang temani.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <button onClick={() => goToBooking()} className="inline-flex w-full items-center justify-center rounded-full bg-forest px-5 py-3.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(41,70,56,.15)] transition hover:-translate-y-0.5 hover:bg-[#1e372b] sm:w-auto sm:px-7 sm:py-4 sm:text-base">
                  Pesan pindahan kos <ArrowRight className="ml-2" size={17} />
                </button>
                <a href="#layanan" className="inline-flex w-full items-center justify-center rounded-full border border-[#d9dfd6] bg-white/50 px-5 py-3.5 text-sm font-semibold text-forest transition hover:bg-white sm:w-auto sm:px-6 sm:py-4">Lihat layanan <ArrowDown className="ml-2 inline" size={14} /></a>
              </div>
              <div className="mt-10 flex items-center gap-3">
                <div className="flex -space-x-2">{['#c68f6e', '#849478', '#d2ad80'].map((color, i) => <span key={color} className="grid h-8 w-8 place-items-center rounded-full border-2 border-cream text-[10px] font-bold text-white" style={{ backgroundColor: color }}>{['A', 'R', 'D'][i]}</span>)}</div>
                <p className="text-xs text-[#78847a]"><strong className="text-forest">Disayang anak kos</strong><br />ramah, ringan, terpercaya</p>
                <span className="ml-1 text-[11px] tracking-wider text-[#d29b4d]">★★★★★</span>
              </div>
            </div>
            <div className="hero-visual relative mx-auto w-full max-w-[500px]">
              <div className="hero-image relative aspect-[1.04/1] overflow-hidden rounded-[48%_48%_36%_36%] bg-[#dfe6d7]">
                <img className="h-full w-full object-cover" src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85" alt="Kamar kos bernuansa hangat dan alami" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#203a2e]/20 via-transparent to-white/10" />
                <div className="absolute bottom-8 left-8 right-8 rounded-2xl border border-white/60 bg-[#faf9f2]/90 p-4 shadow-lg backdrop-blur-md">
                  <div className="flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#e6ebdf] text-moss"><ShieldCheck size={18} /></span><div><p className="text-sm font-bold text-forest">Barang aman, hati tenang</p><p className="mt-1 text-xs text-[#7b857a]">Dijemput dan diantar dengan penuh perhatian.</p></div><BadgeCheck className="ml-auto mt-1 text-moss" size={18} /></div>
                </div>
              </div>
              <div className="float-note absolute -left-3 top-14 rounded-2xl bg-white px-4 py-3 shadow-[0_12px_35px_rgba(41,70,56,.12)] sm:-left-12"><span className="flex items-center gap-2 text-xs font-semibold text-forest"><Leaf size={15} className="text-moss" /> Pindahan lebih adem</span></div>
              <div className="absolute -right-2 top-1/2 rounded-2xl bg-[#f0e9dd] px-4 py-3 shadow-md sm:-right-8"><p className="font-display text-lg font-bold text-wood">Mulai 150rb</p><p className="text-[10px] text-[#89755f]">harga bersahabat</p></div>
              <div className="absolute -bottom-5 left-1/4 grid h-14 w-14 place-items-center rounded-full bg-[#829078] text-white shadow-lg"><Box size={22} /></div>
            </div>
          </div>
          <div className="mt-20 grid grid-cols-2 gap-y-7 border-t border-[#e4e6dc] pt-7 sm:grid-cols-4">
            {[['01', 'Harga jelas di awal'], ['02', 'Kru ramah & sigap'], ['03', 'Area Balunijuk'], ['04', 'Bisa pilih paket']].map(([number, text]) => <div key={number} className="flex items-center gap-3"><span className="font-display text-xs font-bold text-wood">{number}</span><span className="text-xs font-medium text-[#68766b]">{text}</span></div>)}
          </div>
        </section>

        <section className="relative overflow-hidden bg-forest py-10 text-[#f4f4ec] sm:py-12">
          <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-5 sm:flex-row sm:items-center sm:justify-between lg:px-10">
            <div>
              <span className="text-xs font-bold tracking-[.17em] text-[#c5d0bb]">SIAP JADWALKAN PINDAHAN?</span>
              <h2 className="mt-3 max-w-xl font-display text-2xl font-semibold leading-tight sm:text-3xl">Pilih jadwal pindahan kosmu dengan mudah.</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#d0d9ce]">Isi detail dan lokasi di halaman pemesanan. Tim kami akan membantu memastikan semuanya siap.</p>
            </div>
            <button onClick={() => goToBooking()} className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#e3e7d9] px-6 py-4 text-sm font-bold text-forest shadow-[0_8px_24px_rgba(0,0,0,.12)] transition hover:-translate-y-0.5 hover:bg-white sm:w-auto sm:px-7 sm:text-base">
              Pesan Pindahan Kos <ArrowUpRight size={17} />
            </button>
          </div>
        </section>

        <section id="layanan" className="scroll-mt-20 bg-[#edf0e9] py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-10">
            <div className="section-heading"><span className="eyebrow">PILIH YANG PAS</span><h2>Mulai dari kebutuhanmu.</h2><p>Tarif transparan, tinggal sesuaikan dengan barang dan tenaga yang kamu perlukan.</p></div>
            <div className="mt-11 grid gap-5 md:grid-cols-3">
              {services.map((service, index) => <article key={service.id} className={`service-card ${index === 1 ? 'service-card-featured' : ''}`}>
                <span className="service-icon">{index === 0 ? <Truck size={20} /> : index === 1 ? <PackageCheck size={20} /> : <Users size={20} />}</span>
                {index === 1 && <span className="popular-tag">PALING DIPILIH</span>}
                <p className="mt-6 text-[11px] font-semibold uppercase tracking-[.11em] text-[#9a8064]">{service.vehicle_type}</p>
                <h3 className="mt-2 font-display text-xl font-bold text-forest">{service.name}</h3>
                <p className="mt-2 min-h-[44px] text-sm leading-6 text-[#748076]">{service.description}</p>
                <div className="mt-6 border-t border-[#e7e7de] pt-5"><p className="font-display text-2xl font-bold text-forest">{rupiah(service.base_price)}<span className="ml-1 text-xs font-medium text-[#879087]">/ perjalanan</span></p></div>
                <button onClick={() => { setSelectedService(String(service.id)); goToBooking('crew'); }} className={`mt-5 w-full rounded-full px-4 py-3.5 text-sm font-semibold transition ${index === 1 ? 'bg-forest text-white hover:bg-[#1e372b]' : 'border border-[#dce2d8] text-forest hover:bg-[#f1f3ed]'}`}>Pilih layanan <ArrowRight className="ml-2 inline" size={15} /></button>
              </article>)}
            </div>
            <p className="mt-5 text-center text-xs text-[#838d82]">Harga dapat menyesuaikan jarak dan kondisi lokasi. Kami konfirmasi dulu sebelum berangkat.</p>
          </div>
        </section>

        <section id="paket" className="scroll-mt-20 py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-10">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div className="section-heading !mx-0 !text-left"><span className="eyebrow">TINGGAL PILIH</span><h2>Paket pindahan kos.</h2><p>Yang penting-penting sudah kami siapkan.</p></div>
              <button type="button" onClick={() => goToBooking('package')} className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-forest">Butuh bantuan memilih? <ArrowRight size={15} /></button>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {packages.map((item, index) => <article key={item.id} className={`package-card ${index === 1 ? 'package-featured' : ''}`}>
                {item.badge && <span className="popular-tag !static !inline-flex">{item.badge}</span>}
                <h3 className="mt-4 font-display text-xl font-bold text-forest">{item.name}</h3><p className="mt-2 min-h-[48px] text-sm leading-6 text-[#768176]">{item.description}</p>
                <p className="mt-5 font-display text-[27px] font-bold text-forest">{rupiah(item.price)}<span className="ml-1 text-xs font-medium text-[#879087]">/ pindahan</span></p>
                <div className="my-5 h-px bg-[#e7e7de]" />
                <ul className="grid gap-3">{(item.includes || []).map((include) => <li key={include} className="flex items-start gap-2.5 text-xs text-[#68766b]"><Check size={14} className="mt-0.5 shrink-0 text-moss" />{include}</li>)}</ul>
                <button onClick={() => { setSelectedPackage(String(item.id)); goToBooking('package'); }} className={`mt-7 w-full rounded-full px-4 py-3.5 text-sm font-semibold transition ${index === 1 ? 'bg-forest text-white hover:bg-[#1e372b]' : 'border border-[#dce2d8] text-forest hover:bg-[#f1f3ed]'}`}>Pilih paket <ArrowRight className="ml-2 inline" size={15} /></button>
              </article>)}
            </div>
          </div>
        </section>

        <section id="cerita" className="scroll-mt-20 bg-[#f0eee7] py-20 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[.8fr_1.2fr] lg:px-10">
            <div><span className="eyebrow">CERITA KECIL, PINDAH LEBIH MUDAH</span><h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-.03em] text-forest">Ada sedikit bonus dan bekal buatmu.</h2><p className="mt-4 max-w-sm text-sm leading-6 text-[#788178]">Tips ringan buat bantu persiapan pindahan kos di Balunijuk dan sekitarnya.</p>
              <div className="mt-8 grid gap-3">{promotions.map((promo) => <div key={promo.id} className="rounded-2xl border border-[#e0dfd5] bg-[#faf9f4] p-4"><div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#e9e6d9] text-wood"><Leaf size={17} /></span><div><h3 className="text-sm font-bold text-forest">{promo.title}</h3><p className="mt-1 text-xs leading-5 text-[#788178]">{promo.description}</p><span className="mt-2 inline-flex rounded-full bg-[#e9eee5] px-2.5 py-1 text-[10px] font-bold tracking-wider text-moss">KODE: {promo.promo_code}</span></div></div></div>)}</div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {guides.map((guide, index) => <article key={guide.id} className={`guide-card ${index === 0 ? 'sm:row-span-2 sm:flex sm:flex-col sm:justify-between' : ''}`}>
                <div><div className="flex items-center justify-between"><span className="rounded-full bg-[#e9eee5] px-3 py-1.5 text-[10px] font-semibold text-moss">{guide.category}</span><ArrowUpRight size={16} className="text-[#99a193]" /></div><h3 className="mt-5 font-display text-lg font-bold leading-snug text-forest">{guide.title}</h3><p className="mt-2 text-xs leading-6 text-[#788178]">{guide.summary}</p></div>
                <div className="mt-5 flex items-center gap-1.5 text-[10px] font-medium text-[#9a9c8e]"><Clock3 size={12} /> {guide.read_minutes} menit baca</div>
              </article>)}
            </div>
          </div>
        </section>

      </main>

      <footer className="bg-[#263e32] py-10 text-[#e9eee5]">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <div className="flex items-center gap-3"><BrandLogo inverse /><p className="text-[10px] text-[#b9c5b8]">Teman pindahan kos di Balunijuk.</p></div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-[#c5d0c3]"><a className="footer-link" href="#layanan">Layanan</a><a className="footer-link" href="#paket">Paket</a><a className="footer-link" href="#cerita">Tips & promo</a><button type="button" className="footer-link" onClick={() => goToBooking()}>Pesan pindahan</button></div>
          <p className="text-[10px] text-[#aebcaf]">© 2026 Pindah Teduh · Balunijuk</p>
        </div>
      </footer>
      </>}

      {!sessionLoading && !sessionError && activeView === 'booking' && !showAuthPanel && <>
        <main className="page-view-enter min-h-[70vh] bg-[#f7f6f0] py-8 sm:py-12">
          <section className="mx-auto max-w-7xl px-5 lg:px-10">
            <button type="button" onClick={() => navigateTo('home')} className="inline-flex items-center gap-2 rounded-full border border-[#d9dfd6] bg-white px-4 py-2.5 text-xs font-semibold text-forest transition hover:bg-[#eef0e9]">
              <ArrowRight className="rotate-180" size={14} /> Kembali ke Beranda
            </button>
            <div className="mt-8 max-w-2xl">
              <span className="eyebrow">LANGKAH PERTAMA</span>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-[-.03em] text-forest sm:text-4xl">Yuk, bikin pindahanmu terasa ringan.</h1>
              <p className="mt-4 text-sm leading-6 text-[#788178]">Isi detail pindahan kos. Tim kami akan menghubungi untuk memastikan semuanya pas.</p>
            </div>
            <div className="mt-8 grid gap-8">
            <div className="pt-3"><span className="eyebrow">PEMESANAN MUDAH</span><h2 className="mt-4 font-display text-2xl font-semibold leading-tight tracking-[-.03em] text-forest sm:text-3xl">Kami temani sampai tujuan.</h2><p className="mt-4 max-w-sm text-sm leading-6 text-[#788178]">Lengkapi kontak, jadwal, dan titik lokasi. Tim kami akan menghubungi untuk mengonfirmasi kebutuhan pindahanmu.</p>
              <div className="mt-8 grid gap-4">{[[<ShieldCheck size={17} />, 'Harga dikonfirmasi sebelum jalan'], [<Users size={17} />, 'Bisa tanya dulu tanpa komitmen'], [<MapPin size={17} />, 'Fokus area Balunijuk & sekitar']].map(([icon, text]) => <div key={text} className="flex items-center gap-3 text-xs font-medium text-[#6f7a70]"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#e9eee5] text-moss">{icon}</span>{text}</div>)}</div>
              <div className="mt-10 rounded-2xl bg-[#f0eee7] p-4"><p className="text-xs leading-5 text-[#788178]">Sudah siap pindah? Pilih tanggal dulu, sisanya bisa kita obrolkan bersama.</p></div>
            </div>
            <form onSubmit={submitBooking} className="min-w-0 rounded-[28px] border border-[#e8e8de] bg-white p-5 shadow-[0_18px_55px_rgba(57,72,56,.06)] sm:p-8">
              <div className="mb-6"><h3 className="font-display text-xl font-bold text-forest">Detail pemesanan</h3><p className="mt-1 text-xs text-[#879087]">Belum ada biaya sampai kamu konfirmasi.</p></div>
              <div className="mb-6 grid grid-cols-2 rounded-full bg-[#f2f3ee] p-1">
                <button type="button" onClick={() => setBookingType('crew')} className={`rounded-full py-2.5 text-xs font-semibold transition ${bookingType === 'crew' ? 'bg-white text-forest shadow-sm' : 'text-[#899188]'}`}>Armada & kru</button>
                <button type="button" onClick={() => setBookingType('package')} className={`rounded-full py-2.5 text-xs font-semibold transition ${bookingType === 'package' ? 'bg-white text-forest shadow-sm' : 'text-[#899188]'}`}>Paket pindahan</button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="field-label">Nama lengkap<input required maxLength="120" name="customerName" value={form.customerName} onChange={updateForm} placeholder="Nama kamu" className="field-input" /></label>
                <label className="field-label">Nomor WhatsApp<input required maxLength="30" name="phone" type="tel" value={form.phone} onChange={updateForm} placeholder="08xx xxxx xxxx" className="field-input" /></label>
                <label className="field-label sm:col-span-2">Alamat jemput<input required maxLength="500" name="originAddress" value={form.originAddress} onChange={updateForm} placeholder="Nama kos, jalan, dan patokan" className="field-input" /></label>
                <label className="field-label sm:col-span-2">Alamat tujuan<input required maxLength="500" name="destinationAddress" value={form.destinationAddress} onChange={updateForm} placeholder="Alamat tujuan pindahan" className="field-input" /></label>
                <div className="min-w-0 sm:col-span-2">
                  <p className="mb-2 text-[10px] leading-5 text-[#788178]">Pilih titik jemput, lalu titik tujuan dari daftar atau langsung pada peta. Pin dapat digeser untuk menyesuaikan lokasi.</p>
                  <MapBalunijuk
                    rutePeta={rutePeta}
                    modeTitik={modeTitik}
                    databaseLocations={mapLocations}
                    locationsError={mapLocationsError}
                    isAdmin={authRole === 'admin'}
                    onSaveLocation={saveMapLocation}
                    onDeleteLocation={deleteMapLocation}
                    onRuteBerubah={handleRuteBerubah}
                    onModeTitikChange={setModeTitik}
                  />
                </div>
                <label className="field-label">Tanggal pindahan<input required min={minMoveDate} name="moveDate" type="date" value={form.moveDate} onChange={updateForm} className="field-input" /></label>
                {bookingType === 'crew' ? <>
                  <label className="field-label">Jenis armada<select value={selectedService} onChange={(event) => setSelectedService(event.target.value)} className="field-input">{services.map((service) => <option key={service.id} value={service.id}>{service.name} · {rupiah(service.base_price)}</option>)}</select></label>
                  <label className="field-label sm:col-span-2">Jumlah kru<select value={crewCount} onChange={(event) => setCrewCount(event.target.value)} className="field-input"><option value="1">1 kru</option><option value="2">2 kru</option><option value="3">3 kru</option><option value="4">4 kru</option></select></label>
                </> : <label className="field-label sm:col-span-2">Pilih paket<select value={selectedPackage} onChange={(event) => setSelectedPackage(event.target.value)} className="field-input">{packages.map((item) => <option key={item.id} value={item.id}>{item.name} · {rupiah(item.price)}</option>)}</select></label>}
                <label className="field-label sm:col-span-2">Catatan tambahan <span className="font-normal text-[#9aa198]">(opsional)</span><textarea maxLength="2000" rows="3" name="notes" value={form.notes} onChange={updateForm} placeholder="Misalnya lantai kamar, barang khusus, atau waktu yang diinginkan" className="field-input resize-y" /></label>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#f1f3ed] px-4 py-3"><div><p className="text-[10px] font-medium text-[#849084]">ESTIMASI TARIF AWAL</p><p className="mt-1 text-[10px] text-[#9aa198]">Final dikonfirmasi setelah cek jarak</p></div><strong className="font-display text-lg text-forest">{rupiah(estimatedTotal)}</strong></div>
              {notice && <div role="status" className={`mt-4 rounded-xl px-4 py-3 text-xs leading-5 ${notice.type === 'success' ? 'bg-[#e9f2e7] text-[#3d6845]' : 'bg-[#f9e9e3] text-[#9c4c36]'}`}>{notice.text}</div>}
              <button disabled={submitting} className="mt-5 w-full rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1e372b] disabled:cursor-wait disabled:opacity-60">{submitting ? 'Mengirim...' : 'Kirim permintaan pindahan'} <ArrowRight className="ml-2 inline" size={15} /></button>
              <p className="mt-3 text-center text-[10px] text-[#9aa198]">Dengan mengirim, kamu setuju dihubungi untuk konfirmasi pesanan.</p>
            </form>
          </div>
        </section>
        </main>
      </>}
    </div>
  );
}
export default App;