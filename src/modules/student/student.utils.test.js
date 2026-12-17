// Unit test Tugas 12 — pola Arrange-Act-Assert (AAA)
// Minimal 3 test case per fungsi: happy path + edge case / input tidak valid.
// Test ini tidak butuh database, supaya cepat dan selalu bisa dijalankan.

const {
  validateCreatePayload,
  validateUpdatePayload,
  buildWhere,
  toStudentResponse,
  parsePagination,
  debounce,
} = require('./student.utils');

const payloadValid = {
  nim: '103022300001',
  nama: 'Ahmad Fauzi',
  jurusan: 'Informatika',
  angkatan: 2023,
  email: 'ahmad.fauzi@student.telkomuniversity.ac.id',
};

describe('validateCreatePayload', () => {
  test('happy path: payload lengkap dan valid menghasilkan tidak ada error', () => {
    // Arrange
    const body = { ...payloadValid };
    // Act
    const errors = validateCreatePayload(body);
    // Assert
    expect(errors).toEqual([]);
  });

  test('edge case: field wajib kosong ditolak dengan pesan field yang hilang', () => {
    // Arrange
    const body = { nim: '103022300001' };
    // Act
    const errors = validateCreatePayload(body);
    // Assert
    expect(errors.join(' ')).toMatch(/Field wajib belum diisi/);
    expect(errors.join(' ')).toMatch(/nama/);
  });

  test('input tidak valid: email tanpa @ dan angkatan di luar rentang ditolak', () => {
    // Arrange
    const body = { ...payloadValid, email: 'bukan-email', angkatan: 1800 };
    // Act
    const errors = validateCreatePayload(body);
    // Assert
    expect(errors).toContain('email tidak valid');
    expect(errors.join(' ')).toMatch(/angkatan harus berupa angka tahun/);
  });

  test('edge case: body bukan object ditolak', () => {
    // Arrange
    const body = 'teks-bebas';
    // Act
    const errors = validateCreatePayload(body);
    // Assert
    expect(errors).toEqual(['Body request harus berupa object JSON']);
  });
});

describe('validateUpdatePayload', () => {
  test('happy path: satu field valid boleh diubah', () => {
    // Arrange
    const body = { nama: 'Nama Baru' };
    // Act
    const errors = validateUpdatePayload(body);
    // Assert
    expect(errors).toEqual([]);
  });

  test('edge case: body kosong ditolak karena tidak ada field yang diubah', () => {
    // Arrange
    const body = {};
    // Act
    const errors = validateUpdatePayload(body);
    // Assert
    expect(errors.join(' ')).toMatch(/Tidak ada field yang diubah/);
  });

  test('input tidak valid: email buruk dan string kosong ditolak', () => {
    // Arrange
    const body = { email: 'salah', nama: '   ' };
    // Act
    const errors = validateUpdatePayload(body);
    // Assert
    expect(errors).toContain('email tidak valid');
    expect(errors.join(' ')).toMatch(/nama harus berupa string/);
  });
});

describe('buildWhere', () => {
  test('happy path: filter jurusan + angkatan + search dibuat jadi where Prisma', () => {
    // Arrange
    const filters = { jurusan: 'Informatika', angkatan: '2023', search: 'ahmad' };
    // Act
    const where = buildWhere(filters);
    // Assert
    expect(where.jurusan).toEqual({ contains: 'Informatika', mode: 'insensitive' });
    expect(where.angkatan).toBe(2023);
    expect(where.OR).toHaveLength(3);
  });

  test('edge case: filter kosong menghasilkan where kosong', () => {
    // Arrange
    const filters = {};
    // Act
    const where = buildWhere(filters);
    // Assert
    expect(where).toEqual({});
  });

  test('input tidak valid: angkatan bukan bilangan bulat diabaikan, bukan dimasukkan', () => {
    // Arrange
    const filters = { angkatan: 'bukan-angka' };
    // Act
    const where = buildWhere(filters);
    // Assert
    expect(where).not.toHaveProperty('angkatan');
  });
});

describe('toStudentResponse', () => {
  test('happy path: createdAt diubah jadi created_at, field lain tetap sama', () => {
    // Arrange
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const student = { id: 1, nim: '103022300001', nama: 'Ahmad', createdAt };
    // Act
    const result = toStudentResponse(student);
    // Assert
    expect(result).toEqual({ id: 1, nim: '103022300001', nama: 'Ahmad', created_at: createdAt });
    expect(result).not.toHaveProperty('createdAt');
  });

  test('edge case: null tetap null, tidak melempar error', () => {
    // Arrange
    const student = null;
    // Act
    const result = toStudentResponse(student);
    // Assert
    expect(result).toBeNull();
  });

  test('edge case: student tanpa createdAt tetap dikembalikan utuh', () => {
    // Arrange
    const student = { id: 2, nim: 'x' };
    // Act
    const result = toStudentResponse(student);
    // Assert
    expect(result).toEqual({ id: 2, nim: 'x', created_at: undefined });
  });
});

describe('parsePagination', () => {
  test('happy path: page dan limit valid dihitung skip-nya', () => {
    // Arrange
    const query = { page: '2', limit: '5' };
    // Act
    const result = parsePagination(query);
    // Assert
    expect(result).toEqual({ page: 2, limit: 5, skip: 5, take: 5 });
  });

  test('edge case: query kosong memakai default page 1 limit 10', () => {
    // Arrange
    const query = {};
    // Act
    const result = parsePagination(query);
    // Assert
    expect(result).toEqual({ page: 1, limit: 10, skip: 0, take: 10 });
  });

  test('input tidak valid: limit raksasa dibatasi 100 dan page negatif jadi 1', () => {
    // Arrange
    const query = { page: '-3', limit: '9999' };
    // Act
    const result = parsePagination(query);
    // Assert
    expect(result.page).toBe(1);
    expect(result.limit).toBe(100);
  });
});

describe('debounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('happy path: fn dijalankan setelah jeda wait ms', () => {
    // Arrange
    const fn = jest.fn();
    const debounced = debounce(fn, 300);
    // Act
    debounced('ahmad');
    jest.advanceTimersByTime(300);
    // Assert
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('ahmad');
  });

  test('edge case: panggilan berulang sebelum jeda hanya menjalankan panggilan terakhir', () => {
    // Arrange
    const fn = jest.fn();
    const debounced = debounce(fn, 300);
    // Act
    debounced('a');
    debounced('ah');
    debounced('ahmad');
    jest.advanceTimersByTime(300);
    // Assert
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('ahmad');
  });

  test('edge case: fn tidak jalan sebelum jeda selesai', () => {
    // Arrange
    const fn = jest.fn();
    const debounced = debounce(fn, 300);
    // Act
    debounced('x');
    jest.advanceTimersByTime(299);
    // Assert
    expect(fn).not.toHaveBeenCalled();
  });
});
