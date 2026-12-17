const studentService = require('./student.service');
const {
  validateCreatePayload,
  validateUpdatePayload,
  parsePagination,
} = require('./student.utils');

function isUniqueConstraintError(error) {
  return error.code === 'P2002';
}

async function getStudents(req, res) {
  try {
    // Optimisasi: pagination (default tetap seperti lama: semua data).
    // Aktif hanya jika query page/limit dikirim, mis. ?page=1&limit=5
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;

    if (hasPagination) {
      const pagination = parsePagination(req.query);
      const { data, total } = await studentService.getStudentsPaginated(req.query, pagination);
      return res.status(200).json({
        success: true,
        message: 'Berhasil mengambil data student',
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(total / pagination.limit),
        data,
      });
    }

    const students = await studentService.getAllStudents(req.query);

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil data student',
      total: students.length,
      data: students,
    });
  } catch (error) {
    console.error('[GET /api/students]', error.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data student',
    });
  }
}

async function getStudentById(req, res) {
  try {
    const { id } = req.params;
    const student = await studentService.getStudentById(id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: `Student dengan id ${id} tidak ditemukan`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil detail student',
      data: student,
    });
  } catch (error) {
    console.error('[GET /api/students/:id]', error.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail student',
    });
  }
}

async function createStudent(req, res) {
  try {
    const errors = validateCreatePayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Data student tidak valid',
        errors,
      });
    }

    const student = await studentService.createStudent(req.body);

    return res.status(201).json({
      success: true,
      message: 'Berhasil menambahkan data student',
      data: student,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        success: false,
        message: `NIM ${req.body.nim} sudah terdaftar`,
      });
    }

    console.error('[POST /api/students]', error.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan data student',
    });
  }
}

async function updateStudent(req, res) {
  try {
    const errors = validateUpdatePayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Data student tidak valid',
        errors,
      });
    }

    const { id } = req.params;
    const student = await studentService.updateStudent(id, req.body);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: `Student dengan id ${id} tidak ditemukan`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Berhasil memperbarui data student',
      data: student,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        success: false,
        message: `NIM ${req.body.nim} sudah terdaftar`,
      });
    }

    console.error('[PUT /api/students/:id]', error.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui data student',
    });
  }
}

async function deleteStudent(req, res) {
  try {
    const { id } = req.params;
    const student = await studentService.deleteStudent(id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: `Student dengan id ${id} tidak ditemukan`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Berhasil menghapus data student',
      data: student,
    });
  } catch (error) {
    console.error('[DELETE /api/students/:id]', error.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus data student',
    });
  }
}

async function getStudentStats(req, res) {
  try {
    const stats = await studentService.getStudentStats();

    return res.status(200).json({
      success: true,
      message: 'Berhasil mengambil statistik student',
      data: stats,
    });
  } catch (error) {
    console.error('[GET /api/students/stats]', error.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil statistik student',
    });
  }
}

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudentStats,
};
