import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

const demoDevices = [
  { deviceId: 'DEV-001', ownerName: 'נועה ברק', ownerPhone: '050-100-0001', registrationType: 'mobile_defib_lora', hasLora: true, batteryStatus: 87, locationLat: 32.0893, locationLng: 34.7829, lastLoraUpdate: new Date('2026-07-01T10:00:00Z') },
  { deviceId: 'DEV-002', ownerName: 'ארז סול', ownerPhone: '050-100-0002', registrationType: 'mobile_defib_lora', hasLora: true, batteryStatus: 14, locationLat: 32.0912, locationLng: 34.7840, lastLoraUpdate: new Date('2026-06-30T22:15:00Z') },
  { deviceId: 'DEV-003', ownerName: 'מיה פנחס', ownerPhone: '050-100-0003', registrationType: 'mobile_defib_no_lora', hasLora: false, batteryStatus: 91, locationLat: 32.0871, locationLng: 34.7798, lastLoraUpdate: new Date('2026-07-02T09:30:00Z') },
  { deviceId: 'DEV-004', ownerName: 'רוני כהן', ownerPhone: '050-100-0004', registrationType: 'mobile_defib_lora', hasLora: true, batteryStatus: 66, locationLat: 32.0880, locationLng: 34.7860, lastLoraUpdate: new Date('2026-07-03T12:20:00Z') },
  { deviceId: 'DEV-005', ownerName: 'יואב לוי', ownerPhone: '050-100-0005', registrationType: 'lora_only', hasLora: true, batteryStatus: 55, locationLat: 32.0950, locationLng: 34.7920, lastLoraUpdate: new Date('2026-07-04T07:10:00Z') },
];

for (let i = 6; i <= 50; i += 1) {
  const base = demoDevices[(i - 6) % demoDevices.length];
  const offsetLat = (i % 7) * 0.0012;
  const offsetLng = (i % 5) * 0.0015;
  demoDevices.push({
    deviceId: `DEV-${String(i).padStart(3, '0')}`,
    ownerName: `דמות ${i}`,
    ownerPhone: `050-100-${String(i).padStart(4, '0')}`,
    registrationType: i % 3 === 0 ? 'lora_only' : i % 2 === 0 ? 'mobile_defib_no_lora' : 'mobile_defib_lora',
    hasLora: i % 2 === 0 || i % 3 === 0,
    batteryStatus: 30 + (i % 7) * 8,
    locationLat: base.locationLat + offsetLat,
    locationLng: base.locationLng + offsetLng,
    lastLoraUpdate: new Date(Date.now() - (i % 4) * 86400000),
  });
}

async function main() {
  const demoDeviceIds = demoDevices.map((device) => device.deviceId);

  await prisma.device.deleteMany({
    where: {
      deviceId: {
        startsWith: 'DEV-',
        notIn: demoDeviceIds,
      },
    },
  });

  for (const device of demoDevices) {
    await prisma.device.upsert({
      where: { deviceId: device.deviceId },
      update: { ...device, availability: 'available', isActive: true },
      create: { ...device, availability: 'available', isActive: true },
    });
  }

  const marketingData = {
    heroTitle: 'דפי בדרכים',
    heroDescription: 'סימולציה חינוכית למציאת מכשירי דפיברילטור ניידים בסביבת אירוע.',
    loraExplanation: 'LoRa ו-Meshtastic מאפשרים שידור קצר עם חיסכון בסוללה.',
    ctaText: 'התחל סימולציה',
  };
  const existingMarketing = await prisma.marketingContent.findFirst();
  if (existingMarketing) {
    await prisma.marketingContent.update({ where: { id: existingMarketing.id }, data: marketingData });
  } else {
    await prisma.marketingContent.create({ data: marketingData });
  }

  console.log(`Seeded exactly ${demoDevices.length} fictional DEV-* devices and marketing content without deleting registrations or emergencies.`);
}

main().finally(() => prisma.$disconnect());
