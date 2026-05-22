const express = require('express');
const router = express.Router();
const {
  createProblem,
  updateProblem,
  deleteProblem,
  getProblemById,
  getAllProblem,
  solvedAllProblembyUser,
  submittedProblem
} = require('../Controllers/userProblem');

const adminMiddleWare = require('../MiddleWare/adminMiddleWare');
const userMiddleWare = require('../MiddleWare/userMiddleWare');

// Public routes
router.get('/', getAllProblem);
router.get('/:id', getProblemById);

// Admin-only routes for problem management
router.post('/', adminMiddleWare, createProblem);
router.put('/:id', adminMiddleWare, updateProblem);
router.delete('/:id', adminMiddleWare, deleteProblem);

// User-specific problem state routes
router.get('/user/solved/all', userMiddleWare, solvedAllProblembyUser);
router.get('/:pid/submissions', userMiddleWare, submittedProblem);

module.exports = router;
