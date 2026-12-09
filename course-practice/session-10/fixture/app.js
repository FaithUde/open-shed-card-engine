const $ = (id) => document.getElementById(id);
function showState(state) {
  $('permitted').textContent = state.view.legalActions.playableCardIds.join(', ');
  $('revision').textContent = String(state.view.revision);
  $('moves').textContent = String(state.executedMoves);
}
try {
  const response = await fetch('/state', { cache: 'no-store' });
  if (!response.ok) throw Error('Fixture unavailable');
  showState(await response.json()); $('ask').disabled = false;
} catch { $('status').textContent = 'Fixture unavailable'; }
$('ask').addEventListener('click', async () => {
  $('ask').disabled = true; $('status').textContent = 'Checking';
  $('card').textContent = 'None'; $('citation').textContent = 'None';
  try {
    const response = await fetch('/coach', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ choice: $('choice').value }), cache: 'no-store' });
    if (!response.ok) throw Error('Fixture unavailable');
    const result = await response.json();
    $('status').textContent = result.status; $('reason').textContent = result.reason;
    $('card').textContent = result.cardId ?? 'None'; $('citation').textContent = result.ruleId ?? 'None';
    $('message').textContent = result.text; showState(result.state);
  } catch {
    $('status').textContent = 'stopped'; $('reason').textContent = 'local_transport_error';
    $('message').textContent = 'No verified suggestion. Ask a person or consult the rulebook.';
  } finally { $('ask').disabled = false; }
});
