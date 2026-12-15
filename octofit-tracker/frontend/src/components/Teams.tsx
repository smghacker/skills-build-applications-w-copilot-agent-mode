import { useApiData } from '../api/useApiData.js';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot: string; members: unknown[] };
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const { data, loading, error } = useApiData<TeamResponse>('/api/teams', getJson<TeamResponse>);
  return <section><h2>Teams</h2><p>Manage teams and members.</p>
    {loading && <p role="status">Loading teams...</p>}
    {error && <p role="alert">Unable to load teams: {error}</p>}
    {!loading && !error && data?.teams.length === 0 && <p>No teams yet.</p>}
    {!loading && !error && data && data.teams.length > 0 && <ul>
      {data.teams.map((team) => <li key={team.name}>{team.name} (Mascot: {team.mascot}; {team.members.length} members)</li>)}
    </ul>}
  </section>;
}
