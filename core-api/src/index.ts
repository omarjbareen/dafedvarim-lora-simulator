import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 4001);
const isProduction = process.env.NODE_ENV === 'production';
const CLIENT_URL = process.env.CLIENT_URL || (isProduction ? '' : 'http://localhost:5174');
if (isProduction && !CLIENT_URL) {
  throw new Error('CLIENT_URL must be set in production.');
}
if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production.');
}
const JWT_SECRET = process.env.JWT_SECRET || 'development-secret';
const allowMemoryFallback = process.env.ALLOW_MEMORY_FALLBACK === 'true';
let dbMode: 'prisma' | 'memory' = 'prisma';

const memoryDevices: any[] = [];
const memoryRegistrations: any[] = [];
const memoryEvents: any[] = [];
const memoryMarketing: any[] = [];
const loraDeviceTypeValues = [
  'רכיב LoRa תואם Meshtastic בתדר 433MHz',
  'רכיב LoRa נייד עם GPS',
  'Gateway / Repeater',
  'אחר',
] as const;

function includesLora(registrationType: string) {
  return registrationType === 'mobile_defib_lora' || registrationType === 'lora_only';
}

function rankNearbyDevices<T extends { distance: number; batteryStatus: number; lastLoraUpdate: Date | string; availability?: string; isActive?: boolean }>(devices: T[]) {
  return devices.sort((a, b) => {
    const distanceRank = a.distance - b.distance;
    if (distanceRank !== 0) return distanceRank;

    const batteryRank = b.batteryStatus - a.batteryStatus;
    if (batteryRank !== 0) return batteryRank;

    const freshnessRank = new Date(b.lastLoraUpdate).getTime() - new Date(a.lastLoraUpdate).getTime();
    if (freshnessRank !== 0) return freshnessRank;

    const availabilityRank = Number(b.availability === 'available' && b.isActive !== false) - Number(a.availability === 'available' && a.isActive !== false);
    return availabilityRank;
  });
}

function seedFallbackData() {
  if (memoryDevices.length === 0) {
    memoryDevices.push(
      { id: 'mem-device-1', deviceId: 'DEV-1001', ownerName: 'Avi Cohen', ownerPhone: '0500000001', registrationType: 'mobile_defib_lora', hasLora: true, batteryStatus: 82, locationLat: 32.0897, locationLng: 34.7834, lastLoraUpdate: new Date(), availability: 'available', isActive: true },
      { id: 'mem-device-2', deviceId: 'DEV-1002', ownerName: 'Maya Levi', ownerPhone: '0500000002', registrationType: 'mobile_defib_no_lora', hasLora: false, batteryStatus: 41, locationLat: 32.0865, locationLng: 34.7880, lastLoraUpdate: new Date(), availability: 'available', isActive: true },
      { id: 'mem-device-3', deviceId: 'DEV-1003', ownerName: 'Noa Ben', ownerPhone: '0500000003', registrationType: 'lora_only', hasLora: true, batteryStatus: 67, locationLat: 32.0920, locationLng: 34.7760, lastLoraUpdate: new Date(), availability: 'available', isActive: true },
    );
  }
  if (memoryMarketing.length === 0) {
    memoryMarketing.push({ id: 'mem-marketing', heroTitle: 'דפי בדרכים', heroDescription: 'סימולציה חינוכית למציאת מכשירי דפיברילטור ניידים בסביבת אירוע.', loraExplanation: 'LoRa ומסך Meshtastic מאפשרים העברת הודעות קצרות עם חיסכון בסוללה.', ctaText: 'התחל סימולציה' });
  }
}

async function bootstrapDatabase() {
  try {
    await prisma.$connect();
    dbMode = 'prisma';
    console.log('core-api connected to prisma');
  } catch (error) {
    if (!allowMemoryFallback) {
      throw error;
    }
    dbMode = 'memory';
    seedFallbackData();
    console.warn('core-api using in-memory fallback store:', error instanceof Error ? error.message : error);
  }
}

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());

const authMiddleware = (req: any, res: any, next: any) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' });
  }
  try {
    const token = header.split('Bearer ')[1];
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string; role?: string };
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

app.get('/health', (_req, res) => res.json({ ok: true, service: 'core-api', dbMode }));

app.get('/api/devices', async (_req, res) => {
  if (dbMode === 'prisma') {
    const devices = await prisma.device.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(devices);
  }
  return res.json(memoryDevices);
});

app.get('/api/devices/:id', async (req, res) => {
  if (dbMode === 'prisma') {
    const device = await prisma.device.findUnique({ where: { id: req.params.id } });
    if (!device) return res.status(404).json({ error: 'Device not found' });
    return res.json(device);
  }
  const device = memoryDevices.find((item) => item.id === req.params.id);
  if (!device) return res.status(404).json({ error: 'Device not found' });
  return res.json(device);
});

app.post('/api/registrations', async (req, res) => {
  const schema = z.object({
    fullName: z.string().min(1).optional(),
    phone: z.string().min(7).optional(),
    city: z.string().optional(),
    deviceId: z.string().optional(),
    notes: z.string().optional(),
    firstName: z.string().min(1).optional(),
    lastName: z.string().optional(),
    mobileNumber: z.string().min(7).optional(),
    registrationType: z.enum(['mobile_defib_lora', 'mobile_defib_no_lora', 'lora_only']),
    loraDeviceId: z.string().optional(),
    loraDeviceType: z.enum(loraDeviceTypeValues).optional(),
    loraCustomModel: z.string().optional(),
    batteryStatus: z.number().int().min(0).max(100).optional(),
    locationLat: z.number(),
    locationLng: z.number(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const firstName = parsed.data.firstName || parsed.data.fullName?.split(/\s+/)[0] || '';
  const lastName = parsed.data.lastName || parsed.data.fullName?.split(/\s+/).slice(1).join(' ') || '';
  const mobileNumber = parsed.data.mobileNumber || parsed.data.phone || '';
  const registrationType = parsed.data.registrationType;

  if (!firstName.trim()) return res.status(400).json({ error: 'יש להזין שם פרטי.' });
  if (!mobileNumber.trim()) return res.status(400).json({ error: 'יש להזין מספר נייד.' });
  if (includesLora(registrationType)) {
    if (!parsed.data.loraDeviceId?.trim()) {
      return res.status(400).json({ error: 'יש להזין מזהה מכשיר LoRa.' });
    }
    if (!parsed.data.loraDeviceType?.trim()) {
      return res.status(400).json({ error: 'יש לבחור סוג / דגם רכיב LoRa.' });
    }
    if (parsed.data.loraDeviceType === 'אחר' && !parsed.data.loraCustomModel?.trim()) {
      return res.status(400).json({ error: 'יש להזין שם או דגם הרכיב האחר.' });
    }
  }
  if ((registrationType === 'mobile_defib_lora' || registrationType === 'mobile_defib_no_lora') && parsed.data.batteryStatus === undefined) {
    return res.status(400).json({ error: 'יש להזין אחוז סוללה.' });
  }

  const notes = [parsed.data.notes, parsed.data.city ? `עיר: ${parsed.data.city}` : null].filter(Boolean).join(' | ');

  if (dbMode === 'prisma') {
    const registration = await prisma.registration.create({
      data: {
        firstName,
        lastName,
        mobileNumber,
        registrationType,
        loraDeviceId: parsed.data.loraDeviceId || parsed.data.deviceId,
        loraDeviceType: includesLora(registrationType) ? parsed.data.loraDeviceType : null,
        loraCustomModel: includesLora(registrationType) ? parsed.data.loraCustomModel?.trim() || null : null,
        batteryStatus: parsed.data.batteryStatus ?? 100,
        locationLat: parsed.data.locationLat,
        locationLng: parsed.data.locationLng,
        notes,
        status: 'pending',
      },
    });

    if (registrationType === 'mobile_defib_lora' || registrationType === 'mobile_defib_no_lora') {
      await prisma.device.create({
        data: {
          deviceId: parsed.data.loraDeviceId || parsed.data.deviceId || `DEV-${Date.now()}`,
          ownerName: `${firstName} ${lastName}`.trim(),
          ownerPhone: mobileNumber,
          registrationType,
          hasLora: registrationType === 'mobile_defib_lora',
          loraDeviceType: parsed.data.loraDeviceType,
          loraCustomModel: parsed.data.loraCustomModel?.trim() || null,
          batteryStatus: parsed.data.batteryStatus ?? 100,
          locationLat: parsed.data.locationLat,
          locationLng: parsed.data.locationLng,
          lastLoraUpdate: new Date(),
        },
      });
    }
    return res.status(201).json(registration);
  }

  const registration = {
    id: `mem-reg-${Date.now()}`,
    firstName,
    lastName,
    mobileNumber,
    registrationType,
    loraDeviceId: parsed.data.loraDeviceId || parsed.data.deviceId,
    loraDeviceType: includesLora(registrationType) ? parsed.data.loraDeviceType : null,
    loraCustomModel: includesLora(registrationType) ? parsed.data.loraCustomModel?.trim() || null : null,
    batteryStatus: parsed.data.batteryStatus ?? 100,
    locationLat: parsed.data.locationLat,
    locationLng: parsed.data.locationLng,
    notes,
    status: 'pending',
    createdAt: new Date(),
  };
  memoryRegistrations.unshift(registration);
  if (registrationType === 'mobile_defib_lora' || registrationType === 'mobile_defib_no_lora') {
    memoryDevices.unshift({
      id: `mem-device-${Date.now()}`,
      deviceId: parsed.data.loraDeviceId || parsed.data.deviceId || `DEV-${Date.now()}`,
      ownerName: `${firstName} ${lastName}`.trim(),
      ownerPhone: mobileNumber,
      registrationType,
      hasLora: registrationType === 'mobile_defib_lora',
      loraDeviceType: parsed.data.loraDeviceType,
      loraCustomModel: parsed.data.loraCustomModel?.trim() || null,
      batteryStatus: parsed.data.batteryStatus ?? 100,
      locationLat: parsed.data.locationLat,
      locationLng: parsed.data.locationLng,
      lastLoraUpdate: new Date(),
      availability: 'available',
      isActive: true,
    });
  }
  return res.status(201).json(registration);
});

app.get('/api/registrations', authMiddleware, async (_req, res) => {
  if (dbMode === 'prisma') {
    const registrations = await prisma.registration.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(registrations);
  }
  return res.json(memoryRegistrations);
});

app.post('/api/emergencies', async (req, res) => {
  const schema = z.object({
    eventLocationLat: z.number(),
    eventLocationLng: z.number(),
    radiusMeters: z.number().min(500).max(5000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  if (dbMode === 'prisma') {
    const event = await prisma.emergencyEvent.create({ data: parsed.data });
    const devices = await prisma.device.findMany({ where: { isActive: true } });
    const nearby = rankNearbyDevices(devices.map((device: any) => {
      const distance = haversine(parsed.data.eventLocationLat, parsed.data.eventLocationLng, device.locationLat, device.locationLng);
      return { ...device, distance };
    }).filter((device: any) => device.distance <= parsed.data.radiusMeters / 1000)).slice(0, 8);
    return res.json({ event, nearby });
  }

  const event = { id: `mem-event-${Date.now()}`, ...parsed.data, createdAt: new Date(), status: 'simulated' };
  memoryEvents.unshift(event);
  const nearby = rankNearbyDevices(memoryDevices.filter((device: any) => device.isActive).map((device: any) => {
    const distance = haversine(parsed.data.eventLocationLat, parsed.data.eventLocationLng, device.locationLat, device.locationLng);
    return { ...device, distance };
  }).filter((device: any) => device.distance <= parsed.data.radiusMeters / 1000)).slice(0, 8);
  return res.json({ event, nearby });
});

app.get('/api/emergencies', authMiddleware, async (_req, res) => {
  if (dbMode === 'prisma') {
    const events = await prisma.emergencyEvent.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(events);
  }
  return res.json(memoryEvents);
});

app.get('/api/marketing', async (_req, res) => {
  if (dbMode === 'prisma') {
    const marketing = await prisma.marketingContent.findFirst();
    if (!marketing) {
      const created = await prisma.marketingContent.create({ data: {
        heroTitle: 'דפי בדרכים',
        heroDescription: 'סימולציה חינוכית למציאת מכשירי דפיברילטור ניידים בסביבת אירוע.',
        loraExplanation: 'LoRa ומסך Meshtastic מאפשרים העברת הודעות קצרות עם חיסכון בסוללה.',
        ctaText: 'התחל סימולציה',
      }});
      return res.json(created);
    }
    return res.json(marketing);
  }
  return res.json(memoryMarketing[0] || { heroTitle: 'דפי בדרכים', heroDescription: '', loraExplanation: '', ctaText: '' });
});

app.put('/api/marketing', authMiddleware, async (req, res) => {
  if (dbMode === 'prisma') {
    const marketing = await prisma.marketingContent.findFirst();
    if (!marketing) {
      const created = await prisma.marketingContent.create({ data: { heroTitle: req.body.heroTitle || 'דפי בדרכים', heroDescription: req.body.heroDescription || '', loraExplanation: req.body.loraExplanation || '', ctaText: req.body.ctaText || '' } });
      return res.json(created);
    }
    const updated = await prisma.marketingContent.update({ where: { id: marketing.id }, data: req.body });
    return res.json(updated);
  }
  const updated = { ...(memoryMarketing[0] || { heroTitle: 'דפי בדרכים' }), ...req.body };
  memoryMarketing[0] = updated;
  return res.json(updated);
});

app.get('/api/admin/devices', authMiddleware, async (_req, res) => {
  if (dbMode === 'prisma') {
    const devices = await prisma.device.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(devices);
  }
  return res.json(memoryDevices);
});

app.put('/api/admin/devices/:id', authMiddleware, async (req, res) => {
  if (dbMode === 'prisma') {
    const device = await prisma.device.update({ where: { id: req.params.id }, data: req.body });
    return res.json(device);
  }
  const device = memoryDevices.find((item) => item.id === req.params.id);
  if (!device) return res.status(404).json({ error: 'Device not found' });
  Object.assign(device, req.body);
  return res.json(device);
});

app.delete('/api/admin/devices/:id', authMiddleware, async (req, res) => {
  if (dbMode === 'prisma') {
    await prisma.device.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  }
  const index = memoryDevices.findIndex((item) => item.id === req.params.id);
  if (index >= 0) memoryDevices.splice(index, 1);
  return res.status(204).send();
});

app.get('/api/admin/registrations', authMiddleware, async (_req, res) => {
  if (dbMode === 'prisma') {
    const registrations = await prisma.registration.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(registrations);
  }
  return res.json(memoryRegistrations);
});

app.put('/api/admin/registrations/:id', authMiddleware, async (req, res) => {
  if (dbMode === 'prisma') {
    const registration = await prisma.registration.update({ where: { id: req.params.id }, data: req.body });
    return res.json(registration);
  }
  const registration = memoryRegistrations.find((item) => item.id === req.params.id);
  if (!registration) return res.status(404).json({ error: 'Registration not found' });
  Object.assign(registration, req.body);
  return res.json(registration);
});

app.delete('/api/admin/registrations/:id', authMiddleware, async (req, res) => {
  if (dbMode === 'prisma') {
    await prisma.registration.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  }
  const index = memoryRegistrations.findIndex((item) => item.id === req.params.id);
  if (index >= 0) memoryRegistrations.splice(index, 1);
  return res.status(204).send();
});

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(value: number) { return value * (Math.PI / 180); }

bootstrapDatabase()
  .then(() => {
    app.listen(PORT, () => console.log(`core-api listening on ${PORT}`));
  })
  .catch((error) => {
    console.error('core-api failed to connect to database:', error instanceof Error ? error.message : error);
    process.exit(1);
  });
