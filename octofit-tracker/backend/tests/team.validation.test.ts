import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Team } from '../src/models/index.js';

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
  await Team.deleteMany({});
});

describe('team input validation', () => {
  it('rejects invalid names, mascots, and member IDs without saving', async () => {
    const valid = { name: 'Octocats', mascot: 'Mona' };
    for (const invalid of [{ name: ' ' }, { name: 1 }, { mascot: '' }, { mascot: null }, { members: 'invalid' }, { members: ['invalid'] }]) {
      const response = await request(app).post('/api/teams').send({ ...valid, ...invalid });
      expect(response.status).toBe(400);
    }
    expect(await Team.countDocuments()).toBe(0);
  });

  it('defaults omitted members to an empty array', async () => {
    const response = await request(app).post('/api/teams').send({ name: 'Octocats', mascot: 'Mona' });
    expect(response.status).toBe(201);
    expect(response.body.team.members).toEqual([]);
  });
});
