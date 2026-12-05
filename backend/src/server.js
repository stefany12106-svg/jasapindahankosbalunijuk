import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import pool from './db.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'rahasia-pindah-teduh-dev';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || bcrypt.hashSync('admin123', 10);
const app = express();
const port = Number(process.env.PORT || 4000);
const bookingStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];

function calculateDistanceKm(originLat, originLng, destinationLat, destinationLng) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const deltaLat = toRadians(destinationLat - originLat);
  const deltaLng = toRadians(destinationLng - originLng);
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(originLat)) * Math.cos(toRadians(destinationLat)) *
    Math.sin(deltaLng / 2) ** 2;
  const clampedHaversine = Math.min(1, Math.max(0, haversine));
  return Number((6371 * 2 * Math.atan2(Math.sqrt(clampedHaversine), Math.sqrt(1 - clampedHaversine))).toFixed(2));
}

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET wajib diatur saat NODE_ENV=production.');
}
if (process.env.NODE_ENV === 'production' && !process.env.ADMIN_PASSWORD_HASH) {
  throw new Error('ADMIN_PASSWORD_HASH wajib diatur saat NODE_ENV=production.');
}

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })
);
app.use(express.json({ limit: '20kb' }));

function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({ message: 'Token autentikasi tidak ditemukan.' });
  }

  try {
    const identity = jwt.verify(match[1], JWT_SECRET);
    if (!['admin', 'user'].includes(identity.role) || typeof identity.sub !== 'string') {
      return res.status(401).json({ message: 'Token autentikasi tidak valid.' });
    }

    if (identity.role === 'admin' && identity.sub !== ADMIN_USERNAME) {
      return res.status(401).json({ message: 'Token admin tidak valid.' });
    }

    req.auth = identity;
    return next();
  } catch {
    return res.status(401).json({ message: 'Sesi tidak valid atau sudah berakhir.' });
  }
}

function requireAdmin(req, res, next) {
  if (req.auth?.role !== 'admin') {
    return res.status(403).json({ message: 'Akses khusus admin.' });
  }
  return next();
}

function createAuthResponse(user, role) {
  const identity = role === 'admin'
    ? { sub: ADMIN_USERNAME, role: 'admin', username: ADMIN_USERNAME }
    : {
        sub: String(user.id),
        role: 'user',
      };
  const token = jwt.sign(identity, JWT_SECRET, { expiresIn: '8h' });

  return {
    token,
    role,
    admin: role === 'admin' ? { username: ADMIN_USERNAME, role } : undefined,
    user: role === 'user'
      ? { id: user.id, name: user.name, username: user.username, email: user.email, role }
      : undefined,
  };
}

app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

app.get('/api/services', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, description, vehicle_type, base_price, unit_label FROM services WHERE is_active = 1 ORDER BY sort_order, id'
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

app.get('/api/packages', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, description, price, includes_json, badge FROM packages WHERE is_active = 1 ORDER BY sort_order, id'
    );
    res.json(rows.map((row) => ({
      ...row,
      includes: typeof row.includes_json === 'string' ? JSON.parse(row.includes_json) : row.includes_json
    })));
  } catch (error) {
    next(error);
  }
});

app.get('/api/promotions', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, title, description, promo_code, valid_until FROM promotions WHERE is_active = 1 AND (valid_until IS NULL OR valid_until >= CURRENT_DATE) ORDER BY id'
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

app.get('/api/guides', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, title, summary, category, read_minutes FROM moving_guides WHERE is_published = 1 ORDER BY sort_order, id'
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

app.post('/api/bookings', async (req, res, next) => {
  const {
    customerName,
    phone,
    originAddress,
    destinationAddress,
    moveDate,
    bookingType,
    serviceId,
    crewCount,
    packageId,
    notes,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    distanceKm,
  } = req.body || {};

  const validTypes = ['crew', 'package'];
  const validText = (value, maxLength) =>
    typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
  const parsedMoveDate = new Date(`${moveDate}T00:00:00.000Z`);
  const validMoveDate = /^\d{4}-\d{2}-\d{2}$/.test(moveDate || '') &&
    !Number.isNaN(parsedMoveDate.getTime()) &&
    parsedMoveDate.toISOString().slice(0, 10) === moveDate;
  const coordinates = [originLat, originLng, destinationLat, destinationLng];
  const hasCoordinates = coordinates.some((coordinate) => coordinate != null);
  const validCoordinates = !hasCoordinates || (
    typeof originLat === 'number' && Number.isFinite(originLat) && originLat >= -90 && originLat <= 90 &&
    typeof originLng === 'number' && Number.isFinite(originLng) && originLng >= -180 && originLng <= 180 &&
    typeof destinationLat === 'number' && Number.isFinite(destinationLat) && destinationLat >= -90 && destinationLat <= 90 &&
    typeof destinationLng === 'number' && Number.isFinite(destinationLng) && destinationLng >= -180 && destinationLng <= 180
  );
  const validDistance = distanceKm == null ||
    (typeof distanceKm === 'number' && Number.isFinite(distanceKm) && distanceKm >= 0 && distanceKm <= 20000);

  if (!validTypes.includes(bookingType) ||
      !validText(customerName, 120) ||
      !validText(phone, 30) ||
      !validText(originAddress, 500) ||
      !validText(destinationAddress, 500) ||
      !validMoveDate ||
      !validCoordinates ||
      !validDistance ||
      (notes != null && (typeof notes !== 'string' || notes.length > 2000)) ||
      (bookingType === 'crew' && (!Number.isInteger(Number(serviceId)) || !Number.isInteger(Number(crewCount)) || Number(crewCount) < 1 || Number(crewCount) > 10)) ||
      (bookingType === 'package' && !Number.isInteger(Number(packageId)))) {
    return res.status(400).json({ error: 'Periksa kembali data pemesanan yang wajib diisi.' });
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    let service = null;
    let packageItem = null;

    if (bookingType === 'crew') {
      const [services] = await connection.execute(
        'SELECT id, name, base_price FROM services WHERE id = ? AND is_active = 1',
        [Number(serviceId)]
      );
      service = services[0];
      if (!service) {
        await connection.rollback();
        return res.status(400).json({ error: 'Layanan yang dipilih tidak tersedia.' });
      }
    } else {
      const [packages] = await connection.execute(
        'SELECT id, name, price FROM packages WHERE id = ? AND is_active = 1',
        [Number(packageId)]
      );
      packageItem = packages[0];
      if (!packageItem) {
        await connection.rollback();
        return res.status(400).json({ error: 'Paket yang dipilih tidak tersedia.' });
      }
    }

    const totalPrice = bookingType === 'crew' ? service.base_price : packageItem.price;
    const storedDistanceKm = hasCoordinates
      ? calculateDistanceKm(originLat, originLng, destinationLat, destinationLng)
      : distanceKm ?? null;
    const [result] = await connection.execute(
      `INSERT INTO bookings
        (booking_type, customer_name, phone, origin_address, destination_address,
         origin_lat, origin_lng, destination_lat, destination_lng, distance_km, move_date,
         service_id, package_id, crew_count, notes, estimated_total, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        bookingType,
        customerName.trim(),
        phone.trim(),
        originAddress.trim(),
        destinationAddress.trim(),
        hasCoordinates ? originLat : null,
        hasCoordinates ? originLng : null,
        hasCoordinates ? destinationLat : null,
        hasCoordinates ? destinationLng : null,
        storedDistanceKm,
        moveDate,
        service?.id ?? null,
        packageItem?.id ?? null,
        bookingType === 'crew' ? Number(crewCount) : null,
        notes?.trim() || null,
        totalPrice
      ]
    );
    await connection.commit();
    transactionStarted = false;
    res.status(201).json({
      id: result.insertId,
      status: 'pending',
      estimatedTotal: totalPrice,
      distanceKm: storedDistanceKm,
      message: 'Pemesanan diterima. Tim kami akan menghubungi Anda untuk konfirmasi.'
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Gagal membatalkan transaksi pemesanan.', rollbackError);
      }
    }
    next(error);
  } finally {
    connection?.release();
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { role = 'admin', username, identifier, password } = req.body || {};
    const loginIdentifier = typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';

    if (!['admin', 'user'].includes(role)) {
      return res.status(400).json({ message: 'Peran login tidak valid.' });
    }
    if (typeof password !== 'string' || !password || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Password wajib diisi dan maksimal 72 byte.' });
    }

    if (role === 'user') {
      if (!loginIdentifier) {
        return res.status(400).json({ message: 'Email atau username wajib diisi.' });
      }

      const [users] = await pool.execute(
        'SELECT id, name, username, email, password_hash FROM users WHERE email = ? OR username = ? LIMIT 1',
        [loginIdentifier, loginIdentifier]
      );
      const user = users[0];
      const validPassword = user
        ? await bcrypt.compare(password, user.password_hash)
        : await bcrypt.compare(password, ADMIN_PASSWORD_HASH);

      if (!user || !validPassword) {
        return res.status(401).json({ message: 'Email/username atau password pengguna salah.' });
      }

      return res.json(createAuthResponse(user, 'user'));
    }

    const adminUsername = typeof username === 'string' ? username.trim() : loginIdentifier;
    const validUser = adminUsername === ADMIN_USERNAME;
    const validPassword = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);

    if (!validUser || !validPassword) {
      return res.status(401).json({ message: 'Kredensial tidak valid untuk peran Admin.' });
    }

    return res.json(createAuthResponse(null, 'admin'));
  } catch (err) {
    return next(err);
  }
});

app.post('/api/auth/register', async (req, res, next) => {
  const { name, username, email, password } = req.body || {};
  const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120 ||
      !/^[a-z0-9._-]{3,40}$/.test(normalizedUsername) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254 ||
      typeof password !== 'string' || password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({
      message: 'Isi nama, username (3–40 karakter), email valid, dan password 8–72 byte.',
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      'INSERT INTO users (name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), normalizedUsername, normalizedEmail, passwordHash, 'user']
    );
    const user = {
      id: result.insertId,
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
    };
    return res.status(201).json(createAuthResponse(user, 'user'));
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Username atau email sudah terdaftar.' });
    }
    return next(error);
  }
});

app.get('/api/auth/me', requireAuth, async (req, res, next) => {
  const identity = req.auth;
  if (identity.role === 'admin') {
    return res.json({
      role: 'admin',
      user: { username: identity.username || identity.sub, role: 'admin' },
    });
  }

  try {
    const [users] = await pool.execute(
      'SELECT id, name, username, email, role FROM users WHERE id = ? LIMIT 1',
      [identity.sub]
    );
    if (!users.length) {
      return res.status(401).json({ message: 'Akun pengguna tidak ditemukan.' });
    }

    return res.json({ role: 'user', user: users[0] });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/bookings', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.customer_name, b.phone, b.origin_address, b.destination_address,
              b.origin_lat, b.origin_lng, b.destination_lat, b.destination_lng, b.distance_km,
              b.move_date, b.status, b.booking_type, b.crew_count, b.estimated_total,
              b.created_at, s.name AS service_name, p.name AS package_name
       FROM bookings b
       LEFT JOIN services s ON s.id = b.service_id
       LEFT JOIN packages p ON p.id = b.package_id
       ORDER BY b.created_at DESC, b.id DESC`
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

app.patch('/api/bookings/:id/status', requireAuth, requireAdmin, async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!/^[1-9]\d*$/.test(id) || !bookingStatuses.includes(status)) {
    return res.status(400).json({ message: 'ID atau status pesanan tidak valid.' });
  }

  try {
    const [existing] = await pool.execute('SELECT id FROM bookings WHERE id = ?', [id]);
    if (!existing.length) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }

    await pool.execute('UPDATE bookings SET status = ? WHERE id = ?', [status, id]);
    return res.json({ id, status });
  } catch (error) {
    return next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Terjadi kendala pada server. Silakan coba kembali.' });
});

app.listen(port, () => {
  console.log(`API pindahan kos berjalan di http://localhost:${port}`);
});