import { getJson } from '../api/client.js';
import { useApiList } from '../api/useApiList.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

function loadLeaderboard(path: string) {
  return getJson<{ leaderboard: LeaderboardEntry[] }>(path);
}

export default function Leaderboard() {
  const state = useApiList<LeaderboardEntry>('/api/leaderboard', 'leaderboard', loadLeaderboard);

  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      emptyText="No leaderboard scores yet."
      state={state}
      renderItems={(entries) => (
        <ol className="list-group list-group-numbered">
          {entries.map((entry) => (
            <li className="list-group-item" key={entry.rank}>
              {entry.teamName}: {entry.totalPoints} points
            </li>
          ))}
        </ol>
      )}
    />
  );
}
