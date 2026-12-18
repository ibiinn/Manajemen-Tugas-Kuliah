// Frontend halaman utama — Tugas 12 optimisasi performa:
// 1) Debounce pencarian: tidak memproses setiap ketikan, menunggu 300 ms.
// 2) Pagination / load more: hanya render 5 data per halaman.

// API_BASE diisi lewat public/config.js (dibuat dari env API_BASE_URL saat
// build frontend statis). Kalau kosong, request memakai origin yang sama.
const API_BASE = (window.__API_BASE__ || '').replace(/\/+$/, '');

const PAGE_SIZE = 5;
let page = 1;
let totalPages = Infinity;
let search = '';

const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const loadMoreBtn = document.getElementById('loadMore');
const searchEl = document.getElementById('search');

// Fungsi debounce yang sama dengan src/modules/student/student.utils.js
function debounce(fn, wait) {
  let timer = null;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

async function loadStudents(reset) {
  if (reset) {
    page = 1;
    listEl.innerHTML = '';
  }
  statusEl.textContent = 'Memuat data...';
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (search) params.set('search', search);

  try {
    const res = await fetch(`${API_BASE}/api/students?${params}`);
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'Gagal memuat data');

    totalPages = json.totalPages ?? 1;
    // Render hanya data halaman ini (append), bukan semua data sekaligus.
    const fragment = document.createDocumentFragment();
    for (const s of json.data) {
      const li = document.createElement('li');
      li.textContent = `${s.nama} — ${s.nim} — ${s.jurusan} (${s.angkatan})`;
      fragment.appendChild(li);
    }
    listEl.appendChild(fragment);
    statusEl.textContent = `Menampilkan ${listEl.children.length} dari ${json.total} student.`;
  } catch (error) {
    statusEl.textContent = `Data API tidak tersedia (${error.message}). Tampilkan data contoh.`;
    // Data contoh hanya jika API/DB mati, supaya halaman tetap bisa diaudit Lighthouse.
    if (reset && listEl.children.length === 0) {
      for (const s of [{ nama: 'Ahmad Fauzi', nim: '103022300001', jurusan: 'Informatika', angkatan: 2023 }]) {
        const li = document.createElement('li');
        li.textContent = `${s.nama} — ${s.nim} — ${s.jurusan} (${s.angkatan})`;
        listEl.appendChild(li);
      }
    }
  }
  loadMoreBtn.disabled = page >= totalPages;
}

const debouncedSearch = debounce((value) => {
  search = value.trim();
  loadStudents(true);
}, 300);

searchEl.addEventListener('input', (event) => debouncedSearch(event.target.value));
loadMoreBtn.addEventListener('click', () => {
  if (page < totalPages) {
    page += 1;
    loadStudents(false);
  }
});

loadStudents(true);

// ===== Fitur AI Tugas 13 (human-in-the-loop) =====
const aiTextEl = document.getElementById('aiText');
const aiKeyEl = document.getElementById('aiKey');
const aiDraftBtn = document.getElementById('aiDraftBtn');
const aiStatusEl = document.getElementById('aiStatus');
const draftForm = document.getElementById('draftForm');

function setAiStatus(message, isError) {
  aiStatusEl.textContent = message;
  aiStatusEl.className = isError ? 'error' : '';
}

aiDraftBtn.addEventListener('click', async () => {
  const text = aiTextEl.value.trim();
  if (!text) {
    setAiStatus('Isi deskripsi student terlebih dahulu.', true);
    return;
  }

  aiDraftBtn.disabled = true;
  setAiStatus('Meminta draf ke AI...', false);

  try {
    const res = await fetch(`${API_BASE}/api/ai/parse-student`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': aiKeyEl.value,
      },
      body: JSON.stringify({ text }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Gagal membuat draf AI');
    }

    // Hanya mengisi form sebagai draf; TIDAK menyimpan ke database.
    draftForm.elements.nim.value = json.data.nim || '';
    draftForm.elements.nama.value = json.data.nama || '';
    draftForm.elements.jurusan.value = json.data.jurusan || '';
    draftForm.elements.angkatan.value = json.data.angkatan || '';
    draftForm.elements.email.value = json.data.email || '';
    draftForm.hidden = false;
    aiDraftBtn.disabled = false;

    const warningText = json.warnings && json.warnings.length
      ? ` Catatan: ${json.warnings.join('; ')}.`
      : '';
    setAiStatus(`Draf siap. Periksa lalu klik "Simpan ke database".${warningText}`, false);
  } catch (error) {
    aiDraftBtn.disabled = false;
    setAiStatus(`Gagal: ${error.message}`, true);
  }
});

// Penyimpanan hanya terjadi setelah pengguna menekan tombol simpan.
draftForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = {
    nim: draftForm.elements.nim.value.trim(),
    nama: draftForm.elements.nama.value.trim(),
    jurusan: draftForm.elements.jurusan.value.trim(),
    angkatan: draftForm.elements.angkatan.value,
    email: draftForm.elements.email.value.trim(),
  };

  try {
    const res = await fetch(`${API_BASE}/api/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Gagal menyimpan student');
    }
    setAiStatus(`Draf tersimpan sebagai student ${json.data.nama}.`, false);
    draftForm.hidden = true;
    aiTextEl.value = '';
    loadStudents(true);
  } catch (error) {
    setAiStatus(`Gagal menyimpan: ${error.message}`, true);
  }
});
