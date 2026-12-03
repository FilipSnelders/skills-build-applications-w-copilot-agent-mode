import { isObjectIdOrHexString } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (
    !input || typeof input !== 'object' || Array.isArray(input) ||
    !('userId' in input) || !('teamId' in input) || !('type' in input) || !('minutes' in input) ||
    typeof input.userId !== 'string' || !isObjectIdOrHexString(input.userId) ||
    typeof input.teamId !== 'string' || !isObjectIdOrHexString(input.teamId) ||
    typeof input.type !== 'string' || !input.type.trim() ||
    typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes <= 0
  ) {
    throw Object.assign(new Error('Valid userId, teamId, type, and positive minutes are required'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: input.userId }),
    Team.exists({ _id: input.teamId }),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 400 });
  }

  return Activity.create({
    user: input.userId,
    team: input.teamId,
    type: input.type,
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (
    !input || typeof input !== 'object' || Array.isArray(input) ||
    !('name' in input) || typeof input.name !== 'string' || !input.name.trim() ||
    !('mascot' in input) || typeof input.mascot !== 'string' || !input.mascot.trim()
  ) {
    throw Object.assign(new Error('Team name and mascot are required'), { status: 400 });
  }

  const members = 'members' in input ? input.members : [];
  if (!Array.isArray(members) || !members.every((member: unknown) => typeof member === 'string' && isObjectIdOrHexString(member))) {
    throw Object.assign(new Error('Team members must be an array of valid IDs'), { status: 400 });
  }

  return Team.create({ name: input.name, mascot: input.mascot, members });
}

export async function getLeaderboard() {
  const teams = await Team.aggregate<{ teamName: string; totalPoints: number }>([
    { $lookup: { from: Activity.collection.name, localField: '_id', foreignField: 'team', as: 'activities' } },
    { $project: { teamName: '$name', totalPoints: { $sum: '$activities.points' } } },
    { $sort: { totalPoints: -1, teamName: 1, _id: 1 } },
  ]);
  return teams.map(({ teamName, totalPoints }, index) => ({ teamName, totalPoints, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1, _id: -1 }).lean();
  const focuses = [user.fitnessGoal];
  if (recentActivity) focuses.push(recentActivity.type);

  const workouts = await Workout.find({ focus: { $in: focuses } }).lean();
  workouts.sort((first, second) => Number(second.focus === user.fitnessGoal) - Number(first.focus === user.fitnessGoal));
  return workouts.map((workout) => ({
    ...workout,
    reason: workout.focus === user.fitnessGoal
      ? `Matches your ${user.fitnessGoal} fitness goal${recentActivity ? ` and considers your recent ${recentActivity.type} activity` : ''}.`
      : `Matches your recent ${workout.focus} activity.`,
  }));
}

export { User };
