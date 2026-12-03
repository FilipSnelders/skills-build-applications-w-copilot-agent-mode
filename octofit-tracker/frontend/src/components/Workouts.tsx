import { useState } from 'react';
import { getJson } from '../api/client.js';
import { useApiList } from '../api/useApiList.js';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = { _id?: string; title: string; focus?: string; minutes?: number; difficulty?: string; reason: string };

function loadSuggestions(path: string) {
  return getJson<{ suggestions: Suggestion[] }>(path);
}

export default function Workouts() {
  const [email, setEmail] = useState('mona@example.com');
  const [requestedEmail, setRequestedEmail] = useState(email);
  const state = useApiList<Suggestion>(`/api/workouts/suggestions/${encodeURIComponent(requestedEmail)}`, 'suggestions', loadSuggestions);

  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      emptyText="No workout suggestions found."
      state={state}
      renderItems={(suggestions) => (
        <ul className="list-group">
          {suggestions.map((suggestion, index) => (
            <li className="list-group-item" key={suggestion._id ?? index}>
              <strong>{suggestion.title}</strong>
              {suggestion.focus && <div>Focus: {suggestion.focus}</div>}
              {suggestion.minutes !== undefined && <div>Duration: {suggestion.minutes} minutes</div>}
              {suggestion.difficulty && <div>Difficulty: {suggestion.difficulty}</div>}
              <div>{suggestion.reason}</div>
            </li>
          ))}
        </ul>
      )}
    >
      <form className="mb-3" onSubmit={(event) => { event.preventDefault(); setRequestedEmail(email.trim()); }}>
        <label className="form-label" htmlFor="workout-email">User email</label>
        <input
          className="form-control"
          id="workout-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button className="btn btn-primary mt-2" type="submit">Find suggestions</button>
      </form>
    </CapabilityCard>
  );
}
