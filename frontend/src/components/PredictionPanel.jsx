import {Flag,Icon} from './Icons';
import React, { useEffect, useState } from 'react';
import { getMyPrediction, savePrediction } from '../services/predictions';

export default function PredictionPanel({ match, user, onSignIn }) {
  const [prediction, setPrediction] = useState(null); const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  const locked = Boolean(match.predictionsLocked);
  useEffect(() => { if (!user) { setPrediction(null); return; } getMyPrediction().then(({ prediction: saved }) => setPrediction(saved)).catch((reason) => setError(reason.message)); }, [user, match.cycle]);
  async function choose(team) { setSaving(true); setError(''); try { const { prediction: saved } = await savePrediction(team); setPrediction(saved); } catch (reason) { setError(reason.message); } finally { setSaving(false); } }
  return <section className="panel prediction-panel"><div><h2><Icon name="pick"/> Match prediction</h2><p>{locked ? 'Predictions are locked for this cycle.' : 'Who will win this match?'}</p></div>
    {<div className="prediction-actions">
      {[match.team_a, match.team_b].map((team) => <button key={team} disabled={locked || saving} className={`prediction-button ${prediction?.predictedTeam === team ? 'selected' : ''}`} onClick={() => user?choose(team):onSignIn()}><Flag team={team}/>{team}</button>)}
    </div>}
    {!locked&&<small>{user?'Picks lock at the second innings.':'Sign in to predict'} · 10 points for a correct pick</small>}
    {prediction && <p className="prediction-note">Your pick: <b>{prediction.predictedTeam}</b>{prediction.points !== null && ` · ${prediction.points} points`}</p>}
    {error && <p className="auth-error" role="alert">{error}</p>}
  </section>;
}
