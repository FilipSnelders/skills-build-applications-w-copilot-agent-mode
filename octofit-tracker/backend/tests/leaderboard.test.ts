import { afterAll, beforeAll, describe, expect, it } from 'vitest';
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

describe('leaderboard', () => {
  it('includes teams without activities after teams with points', async () => {
    const activeTeam = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    await Team.create({ name: 'Robocats', mascot: 'Hubot' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    await Activity.create({ user: user._id, team: activeTeam._id, type: 'run', minutes: 20, points: 20, occurredAt: new Date() });

    const response = await request(app).get('/api/leaderboard');
    expect(response.status).toBe(200);
    expect(response.body.leaderboard).toEqual([
      { teamName: 'Octocats', totalPoints: 20, rank: 1 },
      { teamName: 'Robocats', totalPoints: 0, rank: 2 },
    ]);
  });
});
