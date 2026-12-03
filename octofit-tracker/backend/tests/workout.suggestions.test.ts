import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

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
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({}), Workout.deleteMany({})]);
});

describe('workout suggestions', () => {
  it('uses the most recent activity when no workout matches the fitness goal', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'mobility' });
    await Activity.create([
      { user: user._id, team: team._id, type: 'run', minutes: 20, points: 20, occurredAt: new Date('2026-01-01') },
      { user: user._id, team: team._id, type: 'strength', minutes: 30, points: 30, occurredAt: new Date('2026-01-02') },
    ]);
    await Workout.create([
      { title: 'Run', focus: 'run', minutes: 20, difficulty: 'easy' },
      { title: 'Strength Circuit', focus: 'strength', minutes: 30, difficulty: 'moderate' },
    ]);

    const response = await request(app).get('/api/workouts/suggestions/mona%40example.com');
    expect(response.status).toBe(200);
    expect(response.body.suggestions).toHaveLength(1);
    expect(response.body.suggestions[0]).toMatchObject({
      title: 'Strength Circuit',
      focus: 'strength',
      reason: expect.stringMatching(/strength.*activity/i),
    });
  });

  it('returns no suggestions when neither the goal nor activity matches', async () => {
    await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'mobility' });
    await Workout.create({ title: 'Intervals', focus: 'endurance', minutes: 30, difficulty: 'moderate' });

    const response = await request(app).get('/api/workouts/suggestions/mona%40example.com');
    expect(response.status).toBe(200);
    expect(response.body.suggestions).toEqual([]);
  });
});
