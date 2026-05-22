const redisClient = require("../config/redis");
const User = require("../Models/user");
const validate = require('../utils/validator');
const bcrypt = require("bcryptjs");
const jwt = require('jsonwebtoken');
const Submission = require("../Models/submission");

const register = async (req, res) => {
  try {
    validate(req.body);
    const { firstName, emailId, password } = req.body;

    const existingUser = await User.findOne({ emailId });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email is already registered" });
    }

    req.body.password = await bcrypt.hash(password, 10);
    req.body.role = 'user'; // Force role to user

    const user = await User.create(req.body);
    
    // Standardize to use process.env.JWT_SECRET
    const token = jwt.sign(
      { _id: user._id, emailId: emailId, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: 60 * 60 }
    );

    res.cookie('token', token, {
      maxAge: 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production'
    });

    res.status(201).json({
      success: true,
      message: "User Registered Successfully",
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        emailId: user.emailId,
        role: user.role
      }
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message || err });
  }
};

const login = async (req, res) => {
  try {
    const { emailId, password } = req.body;

    if (!emailId || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ emailId });
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid Credentials" });
    }

    // Bug Fix: await comparison
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: "Invalid Credentials" });
    }

    const token = jwt.sign(
      { _id: user._id, emailId: emailId, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: 60 * 60 }
    );

    res.cookie('token', token, {
      maxAge: 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production'
    });

    res.status(200).json({
      success: true,
      message: "Logged In Successfully",
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        emailId: user.emailId,
        role: user.role
      }
    });
  } catch (err) {
    res.status(401).json({ success: false, message: err.message || err });
  }
};

const logout = async (req, res) => {
  try {
    const { token } = req.cookies;
    if (token) {
      const payload = jwt.decode(token);
      if (payload && payload.exp) {
        await redisClient.set(`token:${token}`, 'Blocked');
        await redisClient.expireAt(`token:${token}`, payload.exp);
      }
    }

    res.cookie("token", null, { expires: new Date(0), httpOnly: true });
    res.status(200).json({ success: true, message: "Logged Out Successfully" });
  } catch (err) {
    res.status(503).json({ success: false, message: err.message || err });
  }
};

const adminRegister = async (req, res) => {
  try {
    validate(req.body);
    const { firstName, emailId, password } = req.body;

    const existingUser = await User.findOne({ emailId });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email is already registered" });
    }

    req.body.password = await bcrypt.hash(password, 10);
    req.body.role = 'admin'; // Force role to admin

    const user = await User.create(req.body);
    
    const token = jwt.sign(
      { _id: user._id, emailId: emailId, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: 60 * 60 }
    );

    res.cookie('token', token, {
      maxAge: 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production'
    });

    res.status(201).json({
      success: true,
      message: "Admin Registered Successfully",
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        emailId: user.emailId,
        role: user.role
      }
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message || err });
  }
};

const deleteProfile = async (req, res) => {
  try {
    // Bug Fix: req.result -> req.user
    const userId = req.user._id;

    const deletedUser = await User.findByIdAndDelete(userId);
    if (!deletedUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({ success: true, message: "Deleted Successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Internal Server Error: " + err.message });
  }
};

module.exports = {
  register,
  login,
  logout,
  adminRegister,
  deleteProfile
};