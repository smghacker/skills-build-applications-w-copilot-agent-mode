import { useApiData } from '../api/useApiData.js';
import { getJson } from '../api/client.js';

type Workout = { title: string; focus: string; minutes: number; difficulty: string; reason: string };
type WorkoutResponse = { suggestions: Workout[] };

export default function Workouts() {
  const path = `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`;
  const { data, loading, error } = useApiData<WorkoutResponse>(path, getJson<WorkoutResponse>);
  return <section><h2>Workout suggestions</h2><p>Recommend workouts from activity patterns.</p>
    {loading && <p role="status">Loading workout suggestions...</p>}
    {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
    {!loading && !error && data?.suggestions.length === 0 && <p>No workout suggestions available.</p>}
    {!loading && !error && data && data.suggestions.length > 0 && <ul>
      {data.suggestions.map((workout) => <li key={workout.title}>
        {workout.title} ({workout.focus}, {workout.minutes} minutes, {workout.difficulty}) - {workout.reason}
      </li>)}
    </ul>}
  </section>;
}
