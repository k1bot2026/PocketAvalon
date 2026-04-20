import { useState } from 'react';
import { Sheet } from '@/ui/primitives/Sheet';
import { Button } from '@/ui/primitives/Button';
import './RulesHelp.css';

export function RulesHelp() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="pa-rules-help-button"
        onClick={() => setOpen(true)}
        aria-label="How to play"
        title="How to play"
      >?</button>
      <Sheet open={open} onClose={() => setOpen(false)} title="How to play Avalon">
        <div className="pa-rules-help-body">
          <p><strong>The goal.</strong> Good and Evil secretly recruit knights for five quests. Good wins if three quests succeed; Evil wins if three fail, or if five team proposals in a row are rejected.</p>
          <p><strong>Roles.</strong> Everyone gets a role at night. <em>Merlin</em> sees the Evil players but must stay hidden — if the <em>Assassin</em> identifies Merlin at the end, Evil still wins. <em>Percival</em> sees Merlin (and Morgana, who poses as Merlin). Special Evil roles (<em>Mordred</em>, <em>Oberon</em>, <em>Morgana</em>) twist the information.</p>
          <p><strong>A round.</strong> The current leader proposes a team of the right size. Everyone votes approve or reject. If approved, the team secretly votes Success or Fail on the quest — good cannot vote Fail. If all five proposals in a round are rejected, Evil wins that round.</p>
          <p><strong>Endgame.</strong> Three failed quests → Evil wins outright. Three successes → the Assassin gets one shot to name Merlin; right = Evil wins, wrong = Good wins.</p>
          <p><strong>This app</strong> handles role dealing, vote counting, night narration and the final reveal. Pass the phone around during night beats for privacy.</p>
          <Button variant="secondary" onClick={() => setOpen(false)}>Got it</Button>
        </div>
      </Sheet>
    </>
  );
}
