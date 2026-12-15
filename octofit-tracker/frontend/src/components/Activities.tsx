import { useApiData } from '../api/useApiData.js';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };
type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const { data, loading, error } = useApiData<ActivityResponse>('/api/activities', getJson<ActivityResponse>);
  return <section><h2>Activities</h2><p>Track student activity minutes and points.</p>
    {loading && <p role="status">Loading activities...</p>}
    {error && <p role="alert">Unable to load activities: {error}</p>}
    {!loading && !error && data?.activities.length === 0 && <p>No activities yet.</p>}
    {!loading && !error && data && data.activities.length > 0 && <ul>
      {data.activities.map((activity, index) => <li key={`${activity.type}-${index}`}>{activity.type}: {activity.minutes} minutes, {activity.points} points</li>)}
    </ul>}
  </section>;
}
