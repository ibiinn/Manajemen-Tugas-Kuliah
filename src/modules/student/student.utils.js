// Fungsi JavaScript murni (tanpa database & tanpa I/O) untuk Tugas 12.
// Fungsi-fungsi ini dipakai controller & service, dan diuji dengan Jest.
//
// Kontrak fungsi (seharusnya / tidak seharusnya):
// 1. validateCreatePayload(body)
//    - Seharusnya: return [] jika nim, nama, jurusan, angkatan, email lengkap & valid.
//    - Tidak seharusnya: menerima body kosong / bukan object, field hilang,
//      email tanpa "@", angkatan di luar 1900-2100.
// 2. validateUpdatePayload(body)
//    - Seharusnya: return [] jika minimal 1 field terdaftar diubah dan nilainya valid.
//    - Tidak seharusnya: menerima body kosong, field kosong, email/angkatan tidak valid.
// 3. buildWhere({ jurusan, angkatan, search })
//    - Seharusnya: membuat object `where` Prisma yang sesuai filter.
//    - Tidak seharusnya: memasukkan filter kosong / angkatan bukan bilangan bulat ke `where`.
// 4. toStudentResponse(student)
//    - Seharusnya: mengubah createdAt menjadi created_at, field lain tetap sama.
//    - Tidak seharusnya: mengubah field lain, atau melempar error untuk null.
// 5. parsePagination({ page, limit })
//    - Seharusnya: page >= 1, limit 1-100 (default 10), hitung skip.
//    - Tidak seharusnya: limit raksasa / page negatif dipakai mentah ke database.
// 6. debounce(fn, wait)
//    - Seharusnya: hanya menjalankan fn setelah jeda `wait` ms sejak panggilan terakhir.
//    - Tidak seharusnya: menjalankan fn di setiap ketikan.

const REQUIRED_FIELDS = ['nim', 'nama', 'jurusan', 'angkatan', 'email'];
const ALLOWED_FIELDS = REQUIRED_FIELDS;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isValidAngkatan(value) {
  const angkatan = Number(value);
  return Number.isInteger(angkatan) && angkatan >= 1900 && angkatan <= 2100;
}

function isValidEmail(value) {
  return isNonEmptyString(value) && value.includes('@');
}

function validateCreatePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['Body request harus berupa object JSON'];
  }

  const errors = [];
  const missing = REQUIRED_FIELDS.filter(
    (field) => body[field] === undefined || body[field] === null || body[field] === ''
  );

  if (missing.length > 0) {
    errors.push(`Field wajib belum diisi: ${missing.join(', ')}`);
  }

  if (!missing.includes('nim') && !isNonEmptyString(body.nim)) {
    errors.push('nim harus berupa string yang tidak kosong');
  }

  if (!missing.includes('angkatan') && !isValidAngkatan(body.angkatan)) {
    errors.push('angkatan harus berupa angka tahun yang valid (contoh: 2023)');
  }

  if (!missing.includes('email') && !isValidEmail(body.email)) {
    errors.push('email tidak valid');
  }

  return errors;
}

function validateUpdatePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['Body request harus berupa object JSON'];
  }

  const providedFields = ALLOWED_FIELDS.filter((field) => body[field] !== undefined);

  if (providedFields.length === 0) {
    return [`Tidak ada field yang diubah. Field yang tersedia: ${ALLOWED_FIELDS.join(', ')}`];
  }

  const errors = [];

  for (const field of ['nim', 'nama', 'jurusan', 'email']) {
    if (body[field] !== undefined && !isNonEmptyString(body[field])) {
      errors.push(`${field} harus berupa string yang tidak kosong`);
    }
  }

  if (body.email !== undefined && !isValidEmail(body.email)) {
    errors.push('email tidak valid');
  }

  if (body.angkatan !== undefined && !isValidAngkatan(body.angkatan)) {
    errors.push('angkatan harus berupa angka tahun yang valid (contoh: 2023)');
  }

  return errors;
}

function toStudentResponse(student) {
  if (!student) return null;

  const { createdAt, ...rest } = student;
  return { ...rest, created_at: createdAt };
}

function buildWhere({ jurusan, angkatan, search } = {}) {
  const where = {};

  if (jurusan) {
    where.jurusan = { contains: jurusan, mode: 'insensitive' };
  }

  const angkatanNumber = Number(angkatan);
  if (angkatan !== undefined && angkatan !== '' && Number.isInteger(angkatanNumber)) {
    where.angkatan = angkatanNumber;
  }

  if (search) {
    where.OR = [
      { nama: { contains: search, mode: 'insensitive' } },
      { nim: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  return where;
}

function parsePagination({ page, limit } = {}) {
  const parsedPage = Number.parseInt(page, 10);
  const parsedLimit = Number.parseInt(limit, 10);

  const safePage = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const safeLimit =
    Number.isInteger(parsedLimit) && parsedLimit >= 1
      ? Math.min(parsedLimit, 100)
      : 10;

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
    take: safeLimit,
  };
}

function debounce(fn, wait = 300) {
  let timer = null;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

module.exports = {
  REQUIRED_FIELDS,
  ALLOWED_FIELDS,
  isNonEmptyString,
  isValidAngkatan,
  isValidEmail,
  validateCreatePayload,
  validateUpdatePayload,
  toStudentResponse,
  buildWhere,
  parsePagination,
  debounce,
};
