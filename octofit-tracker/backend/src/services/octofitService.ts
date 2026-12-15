import { Activity, Team, User, Workout } from '../models/index.js';

type RequestRecord = Record<string, unknown>;

function isRecord(input: unknown): input is RequestRecord {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

function validId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw badRequest('Activity details are required');
  const { userId, teamId, type, minutes } = input;
  if (!validId(userId) || !validId(teamId)) throw badRequest('Valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) throw badRequest('Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw badRequest('Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw notFound('The specified user or team does not exist');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw badRequest('Team details are required');
  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || !name.trim()) throw badRequest('Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw badRequest('Team mascot is required');
  if (!Array.isArray(members) || !members.every(validId)) {
    throw badRequest('Team members must be an array of valid user IDs');
  }

  const uniqueMembers = [...new Set(members)];
  const existingMembers = await User.countDocuments({ _id: { $in: uniqueMembers } });
  if (existingMembers !== uniqueMembers.length) throw badRequest('One or more team members do not exist');

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: uniqueMembers });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate<{ _id: unknown; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [String(_id), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: pointsByTeam.get(String(team._id)) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function focusForActivity(type: string) {
  const normalizedType = type.toLowerCase();
  if (normalizedType === 'run' || normalizedType === 'cycle' || normalizedType === 'walk') return 'endurance';
  return normalizedType;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase().trim() }).lean();
  if (!user) throw notFound('No user was found for that email address');

  const [workouts, latestActivity] = await Promise.all([
    Workout.find().lean(),
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean(),
  ]);
  const goal = user.fitnessGoal.toLowerCase();
  const goalSuggestions = workouts.filter((workout) => workout.focus.toLowerCase() === goal);
  const activityFocus = latestActivity ? focusForActivity(latestActivity.type) : undefined;
  const activitySuggestions = activityFocus
    ? workouts.filter((workout) => workout.focus.toLowerCase() === activityFocus)
    : [];
  const matchedByGoal = goalSuggestions.length > 0;
  const matches = matchedByGoal ? goalSuggestions : activitySuggestions;
  const reason = matchedByGoal
    ? `Recommended to support your ${user.fitnessGoal} fitness goal.`
    : latestActivity
      ? `Recommended based on your recent ${latestActivity.type} activity.`
      : '';
  return matches.map((workout) => ({ ...workout, reason }));
}

export { User };
