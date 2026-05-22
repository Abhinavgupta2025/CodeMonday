const express = require('express');
const router = express.Router();
const { submitCode, runCode } = require('../Controllers/userSubmission');
const userMiddleWare = require('../MiddleWare/userMiddleWare');

// Both code submission and execution require a logged-in user
router.post('/:id/submit', userMiddleWare, submitCode);
router.post('/:id/run', userMiddleWare, runCode);

module.exports = router;
