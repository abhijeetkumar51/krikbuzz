export function commentary(d) {
  if (d.wicket) return 'Wicket! The batter is dismissed.';
  if (d.extraType === 'wide') return 'Wide ball, one extra.';
  if (d.extraType === 'no-ball') return 'No ball, extra run added.';
  if (d.runs === 6) return 'A massive six!';
  if (d.runs === 4) return 'Boundary! Four runs.';
  if (d.runs === 0) return 'No run from the delivery.';
  return `${d.runs} run${d.runs > 1 ? 's' : ''} taken.`;
}
