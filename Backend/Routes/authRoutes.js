const express = require('express');
const router = express.Router();
const { register, login, logout, adminRegister, deleteProfile } = require('../Controllers/userAuthent');
const userMiddleWare = require('../MiddleWare/userMiddleWare');

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.post('/admin/register', adminRegister);

// Delete profile requires the user to be logged in
router.delete('/profile', userMiddleWare, deleteProfile);

module.exports = router;
