import { getJson } from '../api/client.js';
import { useApiList } from '../api/useApiList.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };

function loadTeams(path: string) {
  return getJson<{ teams: Team[] }>(path);
}

export default function Teams() {
  const state = useApiList<Team>('/api/teams', 'teams', loadTeams);

  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      emptyText="No teams yet."
      state={state}
      renderItems={(teams) => (
        <ul className="list-group">
          {teams.map((team, index) => (
            <li className="list-group-item" key={team._id ?? index}>
              <strong>{team.name}</strong>{team.mascot && <> - {team.mascot}</>}
              <div>Members: {team.members.length ? team.members.join(', ') : 'None'}</div>
            </li>
          ))}
        </ul>
      )}
    />
  );
}
