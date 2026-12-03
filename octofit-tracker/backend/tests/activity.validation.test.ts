import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Activity, Team, User } from '../src/models/index.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({})]);
});

describe('activity input validation', () => {
  it('rejects invalid activity types and minutes without saving', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    const valid = { userId: user._id.toString(), teamId: team._id.toString(), type: 'run', minutes: 30 };

    for (const invalid of [{ type: '  ' }, { type: 1 }, { minutes: 0 }, { minutes: -1 }, { minutes: '30' }, { minutes: null }]) {
      const response = await request(app).post('/api/activities').send({ ...valid, ...invalid });
      expect(response.status).toBe(400);
    }
    expect(await Activity.countDocuments()).toBe(0);
  });

  it('rejects either nonexistent reference without saving', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    const missingId = new mongoose.Types.ObjectId().toString();
    const valid = { userId: user._id.toString(), teamId: team._id.toString(), type: 'run', minutes: 30 };

    for (const invalid of [{ userId: missingId }, { teamId: missingId }]) {
      const response = await request(app).post('/api/activities').send({ ...valid, ...invalid });
      expect(response.status).toBe(400);
    }
    expect(await Activity.countDocuments()).toBe(0);
  });
});
