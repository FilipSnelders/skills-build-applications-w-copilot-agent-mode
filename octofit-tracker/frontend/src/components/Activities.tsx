import { getJson } from '../api/client.js';
import { useApiList } from '../api/useApiList.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };

function loadActivities(path: string) {
  return getJson<{ activities: Activity[] }>(path);
}

export default function Activities() {
  const state = useApiList<Activity>('/api/activities', 'activities', loadActivities);

  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      emptyText="No activities yet."
      state={state}
      renderItems={(activities) => (
        <ul className="list-group">
          {activities.map((activity, index) => (
            <li className="list-group-item" key={activity._id ?? index}>
              {activity.type}: {activity.minutes} minutes, {activity.points} points
            </li>
          ))}
        </ul>
      )}
    />
  );
}
