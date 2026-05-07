/**
 * Seed random sensor data into sensor_readings for all aquariums.
 * Uses realistic ranges: pH, Temperature, TDS, Ammonia, Turbidity (matches Analytics component).
 * Run: node scripts/seed_sensor_data.js
 */
const mysql = require('mysql2/promise');

const SENSORS = [
  { name: 'pH', min: 6.5, max: 7.8 },
  { name: 'Temperature', min: 21, max: 26 },
  { name: 'TDS', min: 220, max: 1200 },
  { name: 'Ammonia', min: 0.02, max: 0.28 },
  { name: 'Turbidity', min: 22, max: 32 }
];

function randomInRange(min, max, decimals = 2) {
  const v = min + Math.random() * (max - min);
  return decimals === 0 ? Math.round(v) : parseFloat(v.toFixed(decimals));
}

async function main() {
  const c = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });

  const [rows] = await c.query('SELECT aquarium_id FROM aquariums');
  const aquariumIds = rows.map((r) => r.aquarium_id);
  if (aquariumIds.length === 0) {
    console.log('No aquariums in database. Add aquariums first, then run this script.');
    await c.end();
    return;
  }

  // Insert readings: one "latest" set per aquarium per sensor, plus some history (last 24h)
  const now = new Date();
  const inserts = [];

  for (const aquariumId of aquariumIds) {
    for (const sensor of SENSORS) {
      // Latest reading (so dashboard shows current value)
      const value = randomInRange(sensor.min, sensor.max);
      inserts.push([aquariumId, sensor.name, value, now]);

      // Optional: a few older readings in the last 24h for analytics
      for (let i = 1; i <= 6; i++) {
        const past = new Date(now.getTime() - i * 4 * 60 * 60 * 1000);
        const oldValue = randomInRange(sensor.min, sensor.max);
        inserts.push([aquariumId, sensor.name, oldValue, past]);
      }
    }
  }

  const sql = 'INSERT INTO sensor_readings (aquarium_id, sensor, value, created_at) VALUES (?, ?, ?, ?)';
  for (const row of inserts) {
    await c.execute(sql, row);
  }

  console.log(`Seeded ${inserts.length} sensor readings for ${aquariumIds.length} aquarium(s).`);
  console.log('Sensors: pH, Temperature, TDS, Ammonia, Turbidity');
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
