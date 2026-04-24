import type { Role } from '@/engine/types';
import { Card } from './Card';
import './RoleCard.css';

interface RoleCardProps {
  role: Role;
  revealed: boolean;
  playerId?: string;
  onTap?: () => void;
}

/** djb2-style hash — deterministic, no external deps */
function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33) ^ s.charCodeAt(i);
  }
  return h >>> 0; // unsigned 32-bit
}

function portraitVariantIndex(playerId: string, count: number): number {
  return hashString(playerId) % count;
}

const ROLE_LABELS: Record<Role, string> = {
  'merlin': 'Merlin',
  'percival': 'Percival',
  'loyal-servant': 'Loyal Servant',
  'assassin': 'Assassin',
  'morgana': 'Morgana',
  'mordred': 'Mordred',
  'oberon': 'Oberon',
  'minion': 'Minion of Mordred',
  'sorcerer': 'Sorcerer',
  'lancelot-good': 'Lancelot (Good)',
  'lancelot-evil': 'Lancelot (Evil)',
  'cleric': 'Cleric',
  'lunatic': 'Lunatic',
  'brute': 'Brute',
  'revealer': 'Revealer',
  'trickster': 'Trickster',
  'troublemaker': 'Troublemaker',
  'untrustworthy-servant': 'Untrustworthy Servant',
};

const ROLE_EFFECTS: Record<Role, string> = {
  'merlin': 'Knows the evil players. Must remain secret.',
  'percival': 'Sees Merlin and Morgana but cannot tell them apart.',
  'loyal-servant': 'A faithful servant of Arthur.',
  'assassin': 'Can end the game by identifying Merlin.',
  'morgana': 'Appears as Merlin to Percival.',
  'mordred': 'Hidden from Merlin. Unknown enemy.',
  'oberon': 'Unknown to other evil players.',
  'minion': 'A servant of Mordred.',
  'sorcerer': 'Knows one of two Merlin candidates.',
  'lancelot-good': 'May swap allegiance mid-game.',
  'lancelot-evil': 'May swap allegiance mid-game.',
  'cleric': 'Sees the allegiance of the first leader.',
  'lunatic': 'Evil, but must always vote Success on quests.',
  'brute': 'Good, but cannot vote Fail on quest 4+.',
  'revealer': 'Good. Revealed to all if they fail a quest twice.',
  'trickster': 'Good. May claim either allegiance.',
  'troublemaker': 'Good. Allegiance auto-flips on reveal.',
  'untrustworthy-servant': 'Good, but appears evil to Merlin.',
};

const ROLE_ALLEGIANCE: Record<Role, 'good' | 'evil'> = {
  'merlin': 'good',
  'percival': 'good',
  'loyal-servant': 'good',
  'assassin': 'evil',
  'morgana': 'evil',
  'mordred': 'evil',
  'oberon': 'evil',
  'minion': 'evil',
  'sorcerer': 'evil',
  'lancelot-good': 'good',
  'lancelot-evil': 'evil',
  'cleric': 'good',
  'lunatic': 'evil',
  'brute': 'good',
  'revealer': 'good',
  'trickster': 'good',
  'troublemaker': 'good',
  'untrustworthy-servant': 'good',
};

const BADGE_GLYPHS: Record<'good' | 'evil', string> = {
  good: '🦅',
  evil: '👿',
};

const LOYAL_SERVANT_VARIANTS = 6;
const MINION_VARIANTS = 3;

function portraitPath(role: Role, playerId?: string): string {
  if (role === 'loyal-servant') {
    const idx = playerId ? portraitVariantIndex(playerId, LOYAL_SERVANT_VARIANTS) + 1 : 1;
    return `/cards/portraits/loyal-servant-${idx}.svg`;
  }
  if (role === 'minion') {
    const idx = playerId ? portraitVariantIndex(playerId, MINION_VARIANTS) + 1 : 1;
    return `/cards/portraits/minion-${idx}.svg`;
  }
  return `/cards/portraits/${role}.svg`;
}

function FrontFace({ role, playerId }: { role: Role; playerId?: string }) {
  const allegiance = ROLE_ALLEGIANCE[role];
  return (
    <div className="pa-role-card-front">
      <span className="pa-role-card-badge" data-allegiance={allegiance} data-testid="role-card-badge">
        {BADGE_GLYPHS[allegiance]}
      </span>
      <img
        className="pa-role-card-portrait"
        src={portraitPath(role, playerId)}
        alt={ROLE_LABELS[role]}
        loading="lazy"
      />
      <div className="pa-role-card-info">
        <div className="pa-role-card-name">{ROLE_LABELS[role]}</div>
        <div className="pa-role-card-effect" data-testid="role-card-effect">{ROLE_EFFECTS[role]}</div>
      </div>
    </div>
  );
}

function BackFace() {
  return (
    <img
      className="pa-role-card-back-art"
      src="/cards/backs/role.svg"
      alt=""
      aria-hidden="true"
    />
  );
}

export function RoleCard({ role, revealed, playerId, onTap }: RoleCardProps) {
  return (
    <div className="pa-role-card">
      <Card
        frontArt={<FrontFace role={role} playerId={playerId} />}
        backArt={<BackFace />}
        faceUp={revealed}
        size="lg"
        onTap={onTap}
      />
    </div>
  );
}
