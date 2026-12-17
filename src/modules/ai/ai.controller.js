const aiService = require('./ai.service');
const { validateAiInput } = require('./ai.utils');

// Guard sederhana: endpoint AI wajib header x-api-key yang cocok dengan
// APP_API_KEY di .env backend. Frontend tidak menyimpan API key provider AI.
function requireApiKey(req, res, next) {
  const expected = process.env.APP_API_KEY;
  if (!expected) {
    return res.status(503).json({
      success: false,
      message: 'APP_API_KEY belum dikonfigurasi di .env backend',
    });
  }

  const provided = req.get('x-api-key');
  if (!provided || provided !== expected) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak: header x-api-key tidak ada atau salah',
    });
  }

  return next();
}

async function parseStudent(req, res) {
  try {
    const errors = validateAiInput(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Input tidak valid',
        errors,
      });
    }

    const { data, warnings } = await aiService.parseStudentWithAi(req.body.text.trim());

    return res.status(200).json({
      success: true,
      message: 'Draf berhasil dibuat. Periksa dan konfirmasi sebelum disimpan.',
      data,
      warnings,
    });
  } catch (error) {
    const statusCode = error.statusCode || 502;
    console.error('[POST /api/ai/parse-student]', error.message);
    return res.status(statusCode).json({
      success: false,
      message: error.statusCode ? error.message : 'Gagal memproses permintaan AI',
    });
  }
}

module.exports = { requireApiKey, parseStudent };
