import { useMemo, useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import type { GameConfig } from '@/engine/types';
import { validateConfig, goodEvilSplit } from '@/engine/config';
import './HostSetup.css';

export interface HostSetupProps {
  onStart: (config: GameConfig) => void;
  onBack?: () => void;
}

const DEFAULT_CFG: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};
const STORAGE_CFG = 'pa.hostsetup.cfg';

function readStoredCfg(): GameConfig {
  if (typeof window === 'undefined') return DEFAULT_CFG;
  try {
    const raw = localStorage?.getItem?.(STORAGE_CFG);
    if (!raw) return DEFAULT_CFG;
    const parsed = JSON.parse(raw) as GameConfig;
    if (parsed && typeof parsed === 'object' && 'playerCount' in parsed) return parsed;
  } catch { /* bad JSON or no storage */ }
  return DEFAULT_CFG;
}

export function HostSetup({ onStart, onBack }: HostSetupProps) {
  const [cfg, _setCfg] = useState<GameConfig>(readStoredCfg);
  const setCfg: typeof _setCfg = (updater) => _setCfg(prev => {
    const next = typeof updater === 'function' ? (updater as (p: GameConfig) => GameConfig)(prev) : updater;
    try { localStorage?.setItem?.(STORAGE_CFG, JSON.stringify(next)); } catch { /* no storage */ }
    return next;
  });
  const result = useMemo(() => validateConfig(cfg), [cfg]);
  const split = goodEvilSplit(cfg.playerCount);

  const setMode = (m: 'full' | 'companion') => setCfg(c => ({ ...c, mode: m }));
  const mode = cfg.mode ?? 'full';

  const setCount = (n: GameConfig['playerCount']) => setCfg(c => ({ ...c, playerCount: n }));
  const toggleRole = (k: keyof GameConfig['roles']) => setCfg(c => ({ ...c, roles: { ...c.roles, [k]: !c.roles[k] } }));
  const toggleModule = (k: keyof GameConfig['modules']) => setCfg(c => ({ ...c, modules: { ...c.modules, [k]: !c.modules[k] } }));
  const setBeatTimer = (s: number) => setCfg(c => ({ ...c, narration: { ...c.narration, beatTimerSeconds: s } }));
  const setRevealTimer = (s: number) => setCfg(c => ({ ...c, narration: { ...c.narration, revealTimerSeconds: s } }));
  const toggleTts = () => setCfg(c => ({ ...c, narration: { ...c.narration, tts: !c.narration.tts } }));
  const toggleHapticsOnly = () => setCfg(c => ({ ...c, narration: { ...c.narration, hapticsOnly: !c.narration.hapticsOnly } }));

  return (
    <div className="pa-hostsetup">
      <header className="pa-hostsetup-top">
        {onBack && (
          <button className="pa-backlink" onClick={onBack} aria-label="Back to lobby">← Lobby</button>
        )}
        <h1>Host a Game</h1>
      </header>

      <div className="pa-hostsetup-body">
        <section className="pa-section">
          <h2>Mode</h2>
          <div className="pa-mode-toggle" role="group" aria-label="Game mode">
            <button
              className="pa-mode-btn"
              aria-pressed={mode === 'full'}
              onClick={() => setMode('full')}
            >Full Game</button>
            <button
              className="pa-mode-btn"
              aria-pressed={mode === 'companion'}
              onClick={() => setMode('companion')}
            >Companion</button>
          </div>
          {mode === 'companion' && (
            <p className="pa-companion-explainer" data-testid="companion-explainer">
              Companion mode deals roles and runs the night narration only. Use your physical cards
              for team proposals, voting, and quests. Tap the score track during play to mark each quest.
            </p>
          )}
        </section>

        <section className="pa-section">
          <h2>Players</h2>
          <div className="pa-stepper">
            <Button variant="ghost" size="md" disabled={cfg.playerCount <= 5}
              onClick={() => setCount(Math.max(5, cfg.playerCount - 1) as GameConfig['playerCount'])}>−</Button>
            <div className="pa-stepper-value">{cfg.playerCount}</div>
            <Button variant="ghost" size="md" disabled={cfg.playerCount >= 10}
              onClick={() => setCount(Math.min(10, cfg.playerCount + 1) as GameConfig['playerCount'])}>+</Button>
          </div>
          <div className="pa-split">
            <span className="pa-split-good">● Good {split.good}</span>
            <span className="pa-split-sep">·</span>
            <span className="pa-split-evil">● Evil {split.evil}</span>
          </div>
        </section>

        <section className="pa-section">
          <h2>Roles</h2>
          {(['merlin', 'percival', 'assassin', 'morgana', 'mordred', 'oberon'] as const).map(role => (
            <label key={role} className="pa-toggle">
              <input type="checkbox" checked={cfg.roles[role]} onChange={() => toggleRole(role)} />
              <span>{label(role)}</span>
            </label>
          ))}
        </section>

        <section className="pa-section">
          <h2>Expansion Roles</h2>
          {(['cleric', 'lunatic', 'brute', 'revealer', 'trickster', 'troublemaker', 'untrustworthy-servant'] as const).map(role => (
            <label key={role} className="pa-toggle">
              <input type="checkbox" checked={cfg.roles[role] ?? false} onChange={() => toggleRole(role)} />
              <span>{label(role)}</span>
            </label>
          ))}
        </section>

        <section className="pa-section">
          <h2>Coming Soon</h2>
          {(['Junior Messenger', 'Senior Messenger', 'Rogue (Good)', 'Rogue (Evil)', 'Apprentice'] as const).map(name => (
            <div key={name} className="pa-toggle pa-toggle--coming-soon" aria-disabled="true">
              <span className="pa-coming-soon-badge">Coming soon</span>
              <span className="pa-coming-soon-name">{name}</span>
            </div>
          ))}
        </section>

        <section className="pa-section">
          <h2>Modules</h2>
          {(['ladyOfTheLake', 'excalibur', 'sorcerer', 'lancelot'] as const).map(mod => (
            <label key={mod} className="pa-toggle">
              <input type="checkbox" checked={cfg.modules[mod]} onChange={() => toggleModule(mod)} />
              <span>{label(mod)}</span>
            </label>
          ))}
        </section>

        <section className="pa-section">
          <h2>Narration</h2>
          <label className="pa-toggle">
            <input type="checkbox" checked={cfg.narration.tts} onChange={toggleTts} />
            <span>Text-to-speech narration</span>
          </label>
          <label className="pa-toggle">
            <input type="checkbox" checked={cfg.narration.hapticsOnly} onChange={toggleHapticsOnly} />
            <span>Haptics only (silent mode)</span>
          </label>
          <label className="pa-slider">
            <span>Beat timer: {cfg.narration.beatTimerSeconds}s</span>
            <input type="range" min={3} max={15} value={cfg.narration.beatTimerSeconds} onChange={(e) => setBeatTimer(Number(e.target.value))} />
          </label>
          <label className="pa-slider">
            <span>Reveal timer: {cfg.narration.revealTimerSeconds}s</span>
            <input type="range" min={5} max={20} value={cfg.narration.revealTimerSeconds} onChange={(e) => setRevealTimer(Number(e.target.value))} />
          </label>
        </section>

        {!result.ok && (
          <div className="pa-warnings" role="alert">
            <strong>Config issues</strong>
            <ul>
              {result.reasons.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div className="pa-hostsetup-footer">
        <Button disabled={!result.ok} onClick={() => onStart(cfg)}>Start Game</Button>
      </div>
    </div>
  );
}

function label(k: string): string {
  const m: Record<string, string> = {
    merlin: 'Merlin (sees evil, except Mordred)',
    percival: 'Percival (sees Merlin+Morgana)',
    assassin: 'Assassin (final shot at Merlin)',
    morgana: 'Morgana (appears as Merlin to Percival)',
    mordred: 'Mordred (hidden from Merlin)',
    oberon: 'Oberon (unknown to evil team)',
    cleric: 'Cleric — good, sees first leader allegiance',
    lunatic: 'Lunatic — evil, must always vote Fail',
    brute: 'Brute — evil, cannot Fail quests 4+',
    revealer: 'Revealer — evil, revealed on 2nd failed quest',
    trickster: 'Trickster — evil, may claim either allegiance',
    troublemaker: 'Troublemaker — good, allegiance flips on reveal',
    'untrustworthy-servant': 'Untrustworthy Servant — appears evil to Merlin',
    ladyOfTheLake: 'Lady of the Lake',
    excalibur: 'Excalibur',
    sorcerer: 'Sorcerer expansion',
    lancelot: 'Lancelot (loyalty swap deck)',
  };
  return m[k] ?? k;
}
