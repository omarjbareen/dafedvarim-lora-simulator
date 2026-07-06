import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4002);
const JWT_SECRET = process.env.JWT_SECRET || 'development-secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'development-refresh-secret';
const allowMemoryFallback = process.env.ALLOW_MEMORY_FALLBACK === 'true';
let mongoReady = false;
const memoryUsers = new Map<string, { id: string; username: string; passwordHash: string }>();
const memoryRefreshTokens = new Map<string, string>();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5174', credentials: true }));
app.use(express.json());
app.use(cookieParser());

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const refreshTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
  token: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now, expires: '7d' },
});

const User = mongoose.model('User', userSchema);
const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);

app.get('/health', (_req, res) => res.json({ ok: true, service: 'auth-api', dbMode: mongoReady ? 'mongo' : 'memory' }));

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) return res.status(400).json({ error: 'Missing credentials' });

  let user: any = null;
  if (mongoReady) {
    user = await User.findOne({ username });
  } else {
    user = memoryUsers.get(username);
  }

  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const accessToken = jwt.sign({ sub: user.id, role: 'admin' }, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ sub: user.id, role: 'admin' }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
  if (mongoReady) {
    await RefreshToken.create({ userId: user._id, token: refreshToken });
  } else {
    memoryRefreshTokens.set(refreshToken, user.id);
  }

  res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ accessToken });
});

app.post('/api/auth/refresh', async (req, res) => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
  if (!refreshToken) return res.status(401).json({ error: 'Missing refresh token' });

  try {
    const payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as { sub?: string };
    if (mongoReady) {
      const existing = await RefreshToken.findOne({ token: refreshToken });
      if (!existing) return res.status(401).json({ error: 'Refresh token revoked' });
      await RefreshToken.deleteOne({ token: refreshToken });
      const newAccessToken = jwt.sign({ sub: payload.sub, role: 'admin' }, JWT_SECRET, { expiresIn: '15m' });
      const newRefreshToken = jwt.sign({ sub: payload.sub, role: 'admin' }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
      await RefreshToken.create({ userId: payload.sub, token: newRefreshToken });

      res.cookie('refreshToken', newRefreshToken, { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 });
      return res.json({ accessToken: newAccessToken });
    }

    if (!memoryRefreshTokens.has(refreshToken)) return res.status(401).json({ error: 'Refresh token revoked' });
    memoryRefreshTokens.delete(refreshToken);
    const newAccessToken = jwt.sign({ sub: payload.sub, role: 'admin' }, JWT_SECRET, { expiresIn: '15m' });
    const newRefreshToken = jwt.sign({ sub: payload.sub, role: 'admin' }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
    memoryRefreshTokens.set(newRefreshToken, payload.sub || '');

    res.cookie('refreshToken', newRefreshToken, { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 });
    return res.json({ accessToken: newAccessToken });
  } catch {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
  if (refreshToken) {
    if (mongoReady) {
      await RefreshToken.deleteMany({ token: refreshToken });
    } else {
      memoryRefreshTokens.delete(refreshToken);
    }
  }
  res.clearCookie('refreshToken');
  res.json({ ok: true });
});

app.get('/api/auth/me', async (req, res) => {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string; role?: string };
    let user: any = null;
    if (mongoReady) {
      user = await User.findById(payload.sub);
    } else {
      user = Array.from(memoryUsers.values()).find((item) => item.id === payload.sub);
    }
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ id: user.id, username: user.username, role: payload.role });
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
});

async function bootstrap() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/dafedvarim_auth');
    mongoReady = true;
    console.log('auth-api connected to mongodb');
  } catch (error) {
    if (!allowMemoryFallback) {
      throw error;
    }
    mongoReady = false;
    console.warn('auth-api using in-memory fallback store:', error instanceof Error ? error.message : error);
  }

  if (!mongoReady) {
    const passwordHash = await bcrypt.hash('1234', 10);
    memoryUsers.set('micha', { id: 'memory-user-1', username: 'micha', passwordHash });
  } else {
    const existing = await User.findOne({ username: 'micha' });
    if (!existing) {
      const passwordHash = await bcrypt.hash('1234', 10);
      await User.create({ username: 'micha', passwordHash });
    }
  }
  app.listen(PORT, () => console.log(`auth-api listening on ${PORT}`));
}

bootstrap().catch((error) => {
  console.error('auth-api failed to connect to mongodb:', error instanceof Error ? error.message : error);
  process.exit(1);
});
