import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import pool from './db.js';

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })
);
app.use(express.json({ limit: '20kb' }));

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
} = req.body;

  const validTypes = ['crew', 'package'];
  const validText = (value, maxLength) =>
    typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
  const parsedMoveDate = new Date(`${moveDate}T00:00:00.000Z`);
  const validMoveDate = /^\d{4}-\d{2}-\d{2}$/.test(moveDate || '') &&
    !Number.isNaN(parsedMoveDate.getTime()) &&
    parsedMoveDate.toISOString().slice(0, 10) === moveDate;

  if (!validTypes.includes(bookingType) ||
      !validText(customerName, 120) ||
      !validText(phone, 30) ||
      !validText(originAddress, 500) ||
      !validText(destinationAddress, 500) ||
      !validMoveDate ||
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
    const [result] = await connection.execute(
      `INSERT INTO bookings
        (booking_type, customer_name, phone, origin_address, destination_address, move_date,
         service_id, package_id, crew_count, notes, estimated_total, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        bookingType,
        customerName.trim(),
        phone.trim(),
        originAddress.trim(),
        destinationAddress.trim(),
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

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Terjadi kendala pada server. Silakan coba kembali.' });
});

app.listen(port, () => {
  console.log(`API pindahan kos berjalan di http://localhost:${port}`);
});
