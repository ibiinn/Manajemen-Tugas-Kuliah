require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const compression = require('compression');

const studentRoutes = require('./modules/student/student.routes');
const aiRoutes = require('./modules/ai/ai.routes');
const prismaService = require('./config/prisma');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: di production isi CORS_ORIGIN dengan URL frontend (pisahkan koma jika
// lebih dari satu). Kalau kosong (pengembangan lokal), semua origin diizinkan.
const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = corsOrigins.length > 0
  ? {
      origin(origin, callback) {
        // Request tanpa Origin (curl, health check) tetap diizinkan.
        if (!origin || corsOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-api-key'],
    }
  : {};

app.use(cors(corsOptions));
// Optimisasi performa: kompres respons (gzip/brotli) untuk HTML/CSS/JS/JSON.
app.use(compression({ threshold: 0 }));
app.use(express.json());

// Halaman utama statis (untuk audit Lighthouse Tugas 12) +
// cache 1 hari untuk file statis supaya tidak diunduh ulang setiap kunjungan.
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1d', index: false }));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

app.use('/api/students', studentRoutes);
app.use('/api/ai', aiRoutes);

app.get('/api-info', (req, res) => {
  res.json({
    message: 'Student API berjalan. Coba GET /api/students',
    endpoints: [
      'GET /api/students',
      'GET /api/students/stats',
      'GET /api/students/:id',
      'POST /api/ai/parse-student',
      'POST /api/students',
      'PUT /api/students/:id',
      'DELETE /api/students/:id',
    ],
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

const server = app.listen(PORT, async () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
  try {
    await prismaService.onModuleInit();
    await prismaService.testConnection();
  } catch (error) {
    console.error('Gagal terhubung ke database:', error.message);
  }
});

async function shutdown(signal) {
  console.log(`\n${signal} diterima, menutup server dan koneksi database...`);
  server.close(async () => {
    await prismaService.onModuleDestroy();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
