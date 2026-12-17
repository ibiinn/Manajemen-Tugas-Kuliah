const express = require('express');
const aiController = require('./ai.controller');

const router = express.Router();

router.post('/parse-student', aiController.requireApiKey, aiController.parseStudent);

module.exports = router;
