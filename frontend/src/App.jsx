import { useEffect, useState } from 'react';
import MapBalunijuk from './MapBalunijuk.jsx';
import 'leaflet/dist/leaflet.css';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Box, Check,
  Clock3, Leaf, MapPin, Menu, PackageCheck, ShieldCheck,
  Truck, Users, X
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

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

function App() {
  const [services, setServices] = useState(initialServices);
  const [packages, setPackages] = useState(initialPackages);
  const [promotions, setPromotions] = useState(initialPromotions);
  const [guides, setGuides] = useState(initialGuides);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingType, setBookingType] = useState('crew');
  const [selectedService, setSelectedService] = useState('1');
  const [selectedPackage, setSelectedPackage] = useState('1');
  const [crewCount, setCrewCount] = useState('2');
  const [form, setForm] = useState({
    customerName: '', phone: '', originAddress: '', destinationAddress: '',
    moveDate: '', notes: ''
  });
  const [modeTitik, setModeTitik] = useState('pickup');
const [rutePeta, setRutePeta] = useState({
  pickup: [-2.075, 106.135],
  destination: [-2.082, 106.142],
  distanceKm: 1.1,
});
const [apiWarning, setApiWarning] = useState('');
const [notice, setNotice] = useState('');
const [submitting, setSubmitting] = useState(false);
const handleRuteBerubah = (dataRute) => {
  setRutePeta(dataRute);
  setForm((prev) => ({
    ...prev,
    distanceKm: dataRute.distanceKm,
  }));
};

  useEffect(() => {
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
  }, []);

  const activeService = services.find((service) => String(service.id) === selectedService) || services[0];
  const activePackage = packages.find((item) => String(item.id) === selectedPackage) || packages[0];
  const estimatedTotal = bookingType === 'crew'
    ? Number(activeService?.base_price || 0)
    : Number(activePackage?.price || 0);
  const today = new Date();
  const minMoveDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const updateForm = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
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

  const scrollToBooking = (type) => {
    if (type) setBookingType(type);
    document.getElementById('pesan')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen overflow-hidden bg-cream text-[#29382f]">
      <header className="relative z-20 border-b border-[#e9e9df] bg-cream/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-10">
          <a href="#" className="flex items-center gap-2.5" aria-label="Pindah Teduh beranda">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-forest text-[#eff1e8]"><Leaf size={21} /></span>
            <span className="font-display text-[17px] font-extrabold leading-tight text-forest">pindah<span className="text-wood">teduh</span><small className="mt-0.5 block font-sans text-[10px] font-medium tracking-[.13em] text-[#829083]">BALUNIJUK & SEKITARNYA</small></span>
          </a>
          <nav className="hidden items-center gap-8 text-[13px] font-medium text-[#68756b] md:flex">
            <a className="nav-link" href="#layanan">Layanan</a>
            <a className="nav-link" href="#paket">Paket pindahan</a>
            <a className="nav-link" href="#cerita">Tips & promo</a>
          </nav>
          <button onClick={() => scrollToBooking()} className="hidden rounded-full bg-forest px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#1e372b] sm:block">Pesan sekarang <ArrowUpRight className="ml-1 inline" size={14} /></button>
          <button className="rounded-xl p-2 text-forest md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
        {menuOpen && <nav className="grid gap-1 border-t border-[#e9e9df] px-5 py-3 md:hidden">
          <a onClick={() => setMenuOpen(false)} className="mobile-link" href="#layanan">Layanan</a>
          <a onClick={() => setMenuOpen(false)} className="mobile-link" href="#paket">Paket pindahan</a>
          <a onClick={() => setMenuOpen(false)} className="mobile-link" href="#cerita">Tips & promo</a>
          <button onClick={() => { setMenuOpen(false); scrollToBooking(); }} className="mobile-link text-left font-semibold text-forest">Pesan sekarang →</button>
        </nav>}
      </header>
      {apiWarning && <div role="status" className="border-b border-[#eadfc7] bg-[#f7f0e2] px-5 py-2.5 text-center text-xs text-[#806d4d]">Data katalog contoh sedang ditampilkan karena API belum terhubung. Pemesanan memerlukan API dan database aktif.</div>}

      <main>
        <section className="hero-section relative mx-auto max-w-7xl px-5 pb-16 pt-12 lg:px-10 lg:pb-24 lg:pt-20">
          <div className="hero-leaf hero-leaf-one" /><div className="hero-leaf hero-leaf-two" />
          <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
            <div className="max-w-[590px]">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dfe5da] bg-white/70 px-3.5 py-2 text-[11px] font-semibold tracking-wide text-moss"><MapPin size={13} /> TEMAN PINDAHAN DI BALUNIJUK</div>
              <h1 className="font-display text-[42px] font-semibold leading-[1.13] tracking-[-.045em] text-forest sm:text-6xl lg:text-[68px]">Pindah kos,<br /><span className="text-wood">tanpa ribet.</span></h1>
              <p className="mt-6 max-w-md text-[15px] leading-7 text-[#718076]">Biar tenaga dan pikiranmu bisa fokus ke hal baru. Urusan angkut barang, biar kami yang temani.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button onClick={() => scrollToBooking()} className="rounded-full bg-forest px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(41,70,56,.15)] transition hover:-translate-y-0.5 hover:bg-[#1e372b]">Atur pindahan <ArrowRight className="ml-2 inline" size={15} /></button>
                <a href="#layanan" className="rounded-full border border-[#d9dfd6] bg-white/50 px-6 py-3.5 text-sm font-semibold text-forest transition hover:bg-white">Lihat layanan <ArrowDown className="ml-2 inline" size={14} /></a>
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
                <button onClick={() => { setSelectedService(String(service.id)); scrollToBooking('crew'); }} className={`mt-5 w-full rounded-full px-4 py-3 text-xs font-semibold transition ${index === 1 ? 'bg-forest text-white hover:bg-[#1e372b]' : 'border border-[#dce2d8] text-forest hover:bg-[#f1f3ed]'}`}>Pilih layanan <ArrowRight className="ml-2 inline" size={14} /></button>
              </article>)}
            </div>
            <p className="mt-5 text-center text-xs text-[#838d82]">Harga dapat menyesuaikan jarak dan kondisi lokasi. Kami konfirmasi dulu sebelum berangkat.</p>
          </div>
        </section>

        <section id="paket" className="scroll-mt-20 py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-10">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div className="section-heading !mx-0 !text-left"><span className="eyebrow">TINGGAL PILIH</span><h2>Paket pindahan kos.</h2><p>Yang penting-penting sudah kami siapkan.</p></div>
              <a href="#pesan" onClick={() => setBookingType('package')} className="mb-1 inline-flex items-center gap-2 text-xs font-semibold text-forest">Butuh bantuan memilih? <ArrowRight size={14} /></a>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {packages.map((item, index) => <article key={item.id} className={`package-card ${index === 1 ? 'package-featured' : ''}`}>
                {item.badge && <span className="popular-tag !static !inline-flex">{item.badge}</span>}
                <h3 className="mt-4 font-display text-xl font-bold text-forest">{item.name}</h3><p className="mt-2 min-h-[48px] text-sm leading-6 text-[#768176]">{item.description}</p>
                <p className="mt-5 font-display text-[27px] font-bold text-forest">{rupiah(item.price)}<span className="ml-1 text-xs font-medium text-[#879087]">/ pindahan</span></p>
                <div className="my-5 h-px bg-[#e7e7de]" />
                <ul className="grid gap-3">{(item.includes || []).map((include) => <li key={include} className="flex items-start gap-2.5 text-xs text-[#68766b]"><Check size={14} className="mt-0.5 shrink-0 text-moss" />{include}</li>)}</ul>
                <button onClick={() => { setSelectedPackage(String(item.id)); scrollToBooking('package'); }} className={`mt-7 w-full rounded-full px-4 py-3 text-xs font-semibold transition ${index === 1 ? 'bg-forest text-white hover:bg-[#1e372b]' : 'border border-[#dce2d8] text-forest hover:bg-[#f1f3ed]'}`}>Pilih paket <ArrowRight className="ml-2 inline" size={14} /></button>
              </article>)}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-forest py-16 text-[#f4f4ec]">
          <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" /><div className="absolute -right-8 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-5 sm:flex-row sm:items-center sm:justify-between lg:px-10">
            <div><span className="text-[10px] font-semibold tracking-[.17em] text-[#b8c5ac]">KAMU FOKUS KE AWAL YANG BARU</span><h2 className="mt-3 max-w-xl font-display text-3xl font-semibold leading-tight sm:text-[38px]">Angkut barangnya, biar kami yang urus.</h2><p className="mt-3 text-sm text-[#d0d9ce]">Ceritakan kebutuhan pindahanmu. Kami bantu cari pilihan yang paling nyaman.</p></div>
            <button onClick={() => scrollToBooking()} className="shrink-0 rounded-full bg-[#e3e7d9] px-6 py-3.5 text-xs font-bold text-forest transition hover:bg-white">Konsultasi & pesan <ArrowUpRight className="ml-2 inline" size={14} /></button>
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

        <section id="pesan" className="scroll-mt-14 py-20 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[.75fr_1.25fr] lg:px-10">
            <div className="pt-3"><span className="eyebrow">LANGKAH PERTAMA</span><h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-.03em] text-forest sm:text-4xl">Yuk, bikin pindahanmu terasa ringan.</h2><p className="mt-4 max-w-sm text-sm leading-6 text-[#788178]">Isi detail singkatnya. Tim kami akan menghubungi untuk memastikan semuanya pas.</p>
              <div className="mt-8 grid gap-4">{[[<ShieldCheck size={17} />, 'Harga dikonfirmasi sebelum jalan'], [<Users size={17} />, 'Bisa tanya dulu tanpa komitmen'], [<MapPin size={17} />, 'Fokus area Balunijuk & sekitar']].map(([icon, text]) => <div key={text} className="flex items-center gap-3 text-xs font-medium text-[#6f7a70]"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#e9eee5] text-moss">{icon}</span>{text}</div>)}</div>
              <div className="mt-10 rounded-2xl bg-[#f0eee7] p-4"><p className="text-xs leading-5 text-[#788178]">Sudah siap pindah? Pilih tanggal dulu, sisanya bisa kita obrolkan bersama.</p></div>
            </div>
            <form onSubmit={submitBooking} className="rounded-[28px] border border-[#e8e8de] bg-white p-5 shadow-[0_18px_55px_rgba(57,72,56,.06)] sm:p-8">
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
                <div className="sm:col-span-2">
                  <MapBalunijuk
                    rutePeta={rutePeta}
                    modeTitik={modeTitik}
                    onRuteBerubah={setRutePeta}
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

      <footer className="bg-[#263e32] py-10 text-[#e9eee5]">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/10"><Leaf size={19} /></span><div><p className="font-display text-sm font-bold">pindahteduh</p><p className="mt-1 text-[10px] text-[#b9c5b8]">Teman pindahan kos di Balunijuk.</p></div></div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-[#c5d0c3]"><a className="footer-link" href="#layanan">Layanan</a><a className="footer-link" href="#paket">Paket</a><a className="footer-link" href="#cerita">Tips & promo</a><a className="footer-link" href="#pesan">Hubungi kami</a></div>
          <p className="text-[10px] text-[#aebcaf]">© 2026 Pindah Teduh · Balunijuk</p>
        </div>
      </footer>
    </div>
  );
}
export default App;