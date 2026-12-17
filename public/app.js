// Frontend halaman utama — Tugas 12 optimisasi performa:
// 1) Debounce pencarian: tidak memproses setiap ketikan, menunggu 300 ms.
// 2) Pagination / load more: hanya render 5 data per halaman.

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
    const res = await fetch(`/api/students?${params}`);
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
