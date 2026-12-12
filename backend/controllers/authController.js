const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const PinConfig = require('../models/PinConfig');
const generateToken = require('../utils/generateToken');

const DEFAULT_PIN = '0730';

const ensurePinConfig = async () => {
  let config = await PinConfig.findOne();
  if (config) return config;

  let user = await User.findOne().sort({ createdAt: 1 });
  if (!user) {
    const randomPass = await bcrypt.hash(`mydays_${Date.now()}`, 12);
    user = await User.create({
      name: 'MY-DAYS User',
      email: 'workspace@mydays.local',
      password: randomPass,
    });
  }

  const pinHash = await bcrypt.hash(DEFAULT_PIN, 12);
  config = await PinConfig.create({ userId: user._id, pinHash });
  return config;
};

const verifyPin = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Incorrect PIN. Please try again.' });
  }

  const pin = typeof req.body.pin === 'string' ? req.body.pin.trim() : '';
  if (!/^\d{4}$/.test(pin)) {
    return res.status(401).json({ success: false, message: 'Incorrect PIN. Please try again.' });
  }

  const config = await ensurePinConfig();
  const isMatch = await bcrypt.compare(pin, config.pinHash);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Incorrect PIN. Please try again.' });
  }

  const user = await User.findById(config.userId).select('-password');
  if (!user) {
    return res.status(404).json({ success: false, message: 'Workspace user not found' });
  }

  const token = generateToken(user._id);
  res.json({
    success: true,
    message: 'Workspace unlocked',
    data: { token, user: { _id: user._id, name: user.name, email: user.email } },
  });
};

const changePin = async (req, res) => {
  const currentPin = typeof req.body.currentPin === 'string' ? req.body.currentPin.trim() : '';
  const newPin = typeof req.body.newPin === 'string' ? req.body.newPin.trim() : '';

  if (!/^\d{4}$/.test(currentPin) || !/^\d{4}$/.test(newPin)) {
    return res.status(400).json({ success: false, message: 'PIN must be exactly 4 digits' });
  }

  const config = await ensurePinConfig();
  const isMatch = await bcrypt.compare(currentPin, config.pinHash);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Current PIN is incorrect' });
  }

  config.pinHash = await bcrypt.hash(newPin, 12);
  await config.save();
  res.json({ success: true, message: 'PIN updated successfully' });
};

const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });

  const { name, email, password } = req.body;
  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ success: false, message: 'Email already registered' });

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: hashed });
  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { token, user: { _id: user._id, name: user.name, email: user.email } },
  });
};

const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });

  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = generateToken(user._id);
  res.json({
    success: true,
    message: 'Login successful',
    data: { token, user: { _id: user._id, name: user.name, email: user.email } },
  });
};

const getMe = async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
};

const updateProfile = async (req, res) => {
  const { name, email } = req.body;
  const user = await User.findById(req.user._id);
  if (email && email !== user.email) {
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ success: false, message: 'Email already in use' });
    user.email = email;
  }
  if (name) user.name = name;
  await user.save();
  res.json({ success: true, message: 'Profile updated', data: { user: { _id: user._id, name: user.name, email: user.email } } });
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id);
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }
  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ success: true, message: 'Password changed successfully' });
};

module.exports = { register, login, getMe, updateProfile, changePassword, verifyPin, changePin };
