const { buildPrompt, normalizeStudentDraft } = require('./ai.utils');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'llama-3.1-8b-instant';

class AiServiceError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function parseStudentWithAi(text) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new AiServiceError(
      'Layanan AI belum dikonfigurasi: GROQ_API_KEY belum diisi di .env backend',
      503
    );
  }

  let response;
  try {
    response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || DEFAULT_MODEL,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Kamu hanya membalas JSON valid.' },
          { role: 'user', content: buildPrompt(text) },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (error && error.name === 'TimeoutError') {
      throw new AiServiceError('Layanan AI tidak merespons (timeout 15 detik)', 504);
    }
    throw new AiServiceError('Gagal menghubungi layanan AI. Periksa koneksi internet server.', 502);
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.error?.message || '';
    } catch {
      // abaikan body yang bukan JSON
    }
    const hint = detail ? `: ${detail}` : '';
    if (response.status === 401 || response.status === 403) {
      throw new AiServiceError(
        `API key layanan AI tidak valid atau ditolak (HTTP ${response.status})${hint}`,
        502
      );
    }
    if (response.status === 429) {
      throw new AiServiceError('Kuota/rate limit layanan AI tercapai. Coba lagi nanti.', 503);
    }
    throw new AiServiceError(`Layanan AI mengembalikan error HTTP ${response.status}${hint}`, 502);
  }

  const body = await response.json();
  const content = body?.choices?.[0]?.message?.content;

  // Normalisasi selalu dijalankan: walau model membalas "HACKED", hasil akhir
  // tetap objek student dengan field valid atau fallback.
  const { data, warnings } = normalizeStudentDraft(content);

  return { data, warnings };
}

module.exports = { parseStudentWithAi, AiServiceError };
