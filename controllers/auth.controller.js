import User from '../models/user.model.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_EXPIRES_IN, JWT_SECRET } from '../config/env.js';

function signToken(user) {
  return jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export async function signUp(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (typeof email !== 'string') return res.status(400).json({ error: 'Email is required' });
    if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: 'Use at least 6 characters and at most 72 bytes for your password.' });
    }

    const user = new User({ name, email, password: await bcrypt.hash(password, 10) });
    const token = signToken(user);
    await user.save();
    res.status(201).json({ success: true, message: 'User created successfully', data: { token, user } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'User already exists' });
    next(error);
  }
}

export async function signIn(req, res, next) {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    res.json({ success: true, message: 'User signed in successfully', data: { token: signToken(user), user } });
  } catch (error) {
    next(error);
  }
}
