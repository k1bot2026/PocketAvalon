import type { Role } from '@/engine/types';
import './RoleCard.css';

const NAMES: Record<Role, string> = {
  merlin: 'Merlin',
  percival: 'Percival',
  'loyal-servant': 'Loyal Servant of Arthur',
  assassin: 'The Assassin',
  morgana: 'Morgana',
  mordred: 'Mordred',
  oberon: 'Oberon',
  minion: 'Minion of Mordred',
  sorcerer: 'The Sorcerer',
  'lancelot-good': 'Good Lancelot',
  'lancelot-evil': 'Evil Lancelot',
  'cleric': 'Cleric',
  'lunatic': 'Lunatic',
  'brute': 'Brute',
  'revealer': 'Revealer',
  'trickster': 'Trickster',
  'troublemaker': 'Troublemaker',
  'untrustworthy-servant': 'Untrustworthy Servant',
};

const GLYPHS: Record<Role, string> = {
  merlin: '✧',
  percival: '☆',
  'loyal-servant': '⚜',
  assassin: '☠',
  morgana: '☾',
  mordred: '♆',
  oberon: '◈',
  minion: '☗',
  sorcerer: '✶',
  'lancelot-good': '⚔',
  'lancelot-evil': '⚔',
  'cleric': '✝',
  'lunatic': '🌀',
  'brute': '🛡',
  'revealer': '👁',
  'trickster': '🃏',
  'troublemaker': '🔀',
  'untrustworthy-servant': '⚠',
};

const DESCRIPTIONS: Record<Role, string> = {
  merlin: 'You know the agents of evil — but they have a mind to kill you. Whisper the truth to the loyal, but not loud enough for the shadows to hear.',
  percival: 'You see two figures of power; one is Merlin, the other is Morgana. You must guess who to trust.',
  'loyal-servant': 'You are one of the loyal servants of Arthur. Vote wisely, quest honestly.',
  assassin: 'Blend in with Arthur\'s servants. If evil loses three quests, you may still win by killing Merlin.',
  morgana: 'You appear as Merlin to Percival. Mislead him.',
  mordred: 'You are hidden from Merlin. The evil team\'s most dangerous asset.',
  oberon: 'You are evil, but the other agents of evil do not know you — nor you them.',
  minion: 'You are a loyal agent of Mordred. Work in the shadows.',
  sorcerer: 'You are an agent of evil with a magic token. Once per game, you may reverse a quest you were on.',
  'lancelot-good': 'You are a loyal Lancelot — for now. The swap deck may change your allegiance.',
  'lancelot-evil': 'You are an evil Lancelot — for now. The swap deck may change your allegiance.',
  'cleric': 'You see the allegiance of the first leader during the night phase.',
  'lunatic': 'You are evil — but you are compelled to vote Success on every quest.',
  'brute': 'You are evil — but on quest 4 or later you cannot vote Fail.',
  'revealer': 'You are evil. If you personally fail two quests, your role is revealed to all.',
  'trickster': 'You are evil. You may declare either allegiance when your role is shown.',
  'troublemaker': 'You are good — but when your allegiance is revealed, it flips automatically.',
  'untrustworthy-servant': 'You are loyal to Arthur — but Merlin thinks you are evil.',
};

const VISIBILITY: Record<Role, string> = {
  merlin: 'Tonight you will see: all evil except Mordred (Oberon visible).',
  percival: 'Tonight you will see: Merlin and Morgana (indistinguishable).',
  'loyal-servant': 'Tonight you will see: no one. Keep your eyes shut.',
  assassin: 'Tonight you will see: your fellow agents of evil (except Oberon).',
  morgana: 'Tonight you will see: your fellow agents of evil (except Oberon). To Percival, you appear as Merlin.',
  mordred: 'Tonight you will see: your fellow agents of evil (except Oberon). Merlin will not see you.',
  oberon: 'Tonight you will see: no one. The other agents of evil do not know you exist.',
  minion: 'Tonight you will see: your fellow agents of evil (except Oberon).',
  sorcerer: 'Tonight you will see: the other agents of evil (except Oberon).',
  'lancelot-good': 'Tonight you will see: the other Lancelot.',
  'lancelot-evil': 'Tonight you will see: the other Lancelot, and the other agents of evil.',
  'cleric': 'Tonight you will see: the allegiance of the first leader.',
  'lunatic': 'Tonight you will see: your fellow agents of evil.',
  'brute': 'Tonight you will see: no one. Keep your eyes shut.',
  'revealer': 'Tonight you will see: no one. Keep your eyes shut.',
  'trickster': 'Tonight you will see: no one. Keep your eyes shut.',
  'troublemaker': 'Tonight you will see: no one. Keep your eyes shut.',
  'untrustworthy-servant': 'Tonight you will see: no one. Keep your eyes shut.',
};

export interface RoleCardProps { role: Role; }

export function RoleCard({ role }: RoleCardProps) {
  const isEvil = !['merlin', 'percival', 'loyal-servant', 'lancelot-good', 'cleric', 'troublemaker', 'untrustworthy-servant'].includes(role);

  return (
    <div className="pa-role-card" data-allegiance={isEvil ? 'evil' : 'good'}>
      <div className="pa-role-glyph" aria-hidden>{GLYPHS[role]}</div>
      <div className="pa-role-name">{NAMES[role]}</div>
      <div className="pa-role-description">{DESCRIPTIONS[role]}</div>
      <div className="pa-role-visibility">{VISIBILITY[role]}</div>
    </div>
  );
}
