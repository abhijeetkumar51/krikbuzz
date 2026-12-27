import React, { useEffect, useState } from 'react';
import { getLeaderboard } from '../services/leaderboard';

export default function Leaderboard({ user, cycle }) {
  const [entries, setEntries] = useState([]); const [error, setError] = useState('');
  useEffect(() => { getLeaderboard().then(({ leaderboard }) => setEntries(leaderboard)).catch((reason) => setError(reason.message)); }, [cycle]);
  return <section className="panel leaderboard"><div className="leaderboard-title"><div><h2>Prediction leaderboard</h2><p>10 points for every correct match winner.</p></div><span>TOP 20</span></div>
    {error ? <p className="auth-error">{error}</p> : entries.length ? <div className="leaderboard-table" role="table" aria-label="Prediction leaderboard">
      <div className="leaderboard-row header" role="row"><span>Rank</span><span>Fan</span><span>Correct</span><span>Points</span></div>
      {entries.map((entry) => <div className={`leaderboard-row ${entry.id === user?.id ? 'current-user' : ''}`} role="row" key={entry.id}>
        <b>#{entry.rank}</b><span>{entry.name}{entry.id === user?.id && ' (You)'}</span><span>{entry.correct_predictions}/{entry.predictions}</span><strong>{entry.points}</strong>
      </div>)}
    </div> : <p>No predictions yet. Be the first fan on the board.</p>}
  </section>;
}
