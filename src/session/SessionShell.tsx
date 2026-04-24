import { useEffect, useMemo, useState } from 'react';
import { useGameSession } from './GameSessionProvider';
import { PlotHand } from '@/ui/cards/PlotHand';
import { PlayedPlotCardReveal } from '@/ui/cards/PlayedPlotCardReveal';
import { PlayedPlotToast } from '@/ui/primitives/PlayedPlotToast';
import { TargetPicker } from '@/ui/primitives/TargetPicker';
import { PLOT_CARD_CATALOG } from '@/engine/plot-cards';
import { QuestTrack } from '@/ui/quest-track/QuestTrack';
import { RoleReveal } from '@/ui/screens/RoleReveal';
import { Night } from '@/ui/screens/Night';
import { TeamProposal } from '@/ui/screens/TeamProposal';
import { TeamVote } from '@/ui/screens/TeamVote';
import { QuestVote } from '@/ui/screens/QuestVote';
import { Lady } from '@/ui/screens/Lady';
import { Assassination } from '@/ui/screens/Assassination';
import { Recruitment } from '@/ui/screens/Recruitment';
import { CompanionBoard } from '@/ui/screens/CompanionBoard';
import { Summary } from '@/ui/screens/Summary';
import { DisconnectBanner } from '@/ui/primitives/DisconnectBanner';
import { LeaderOverlay } from '@/ui/leader/LeaderOverlay';
import { ViewRoleBadge } from '@/ui/role/ViewRoleBadge';
import { teamSizeTable } from '@/engine/config';
import { allegianceOf } from '@/engine/roles';
import type { Allegiance, NightBeat } from '@/engine/types';
import './SessionShell.css';

const IN_GAME_PHASES = new Set([
  'NIGHT_PHASE', 'TEAM_PROPOSAL', 'TEAM_VOTE', 'QUEST', 'QUEST_RESOLVED',
  'LADY_OF_THE_LAKE', 'ASSASSINATION',
]);

export function SessionShell() {
  const { state, myPlayerId, privatePayload, dispatch, isHost, onPlayAgain, lastPublicPlot, clearPublicPlot } = useGameSession();
  const [ladyAllegiance, setLadyAllegiance] = useState<Allegiance | null>(null);
  const [recruitmentSplash, setRecruitmentSplash] = useState(true);
  const [plotToast, setPlotToast] = useState<{ cardTitle: string; playerName: string } | null>(null);

  // Reset splash each time we enter RECRUITMENT (handles play-again cycles)
  useEffect(() => {
    if (state?.phase === 'RECRUITMENT') setRecruitmentSplash(true);
  }, [state?.phase]);
  const [pendingPlotCard, setPendingPlotCard] = useState<string | null>(null);
  const requiredTeamSize = useMemo(
    () => state ? (teamSizeTable(state.config.playerCount)[state.currentRound - 1] ?? 0) : 0,
    [state],
  );

  if (!state) {
    return (
      <div className="pa-session-empty">
        <div className="pa-session-empty-sigil" aria-hidden>✦</div>
        <div>Waiting for session…</div>
      </div>
    );
  }

  const me = state.players.find(p => p.id === myPlayerId);
  const leader = state.players[state.leaderIndex];
  const isLeader = !!me && !!leader && me.id === leader.id;
  const showQuestTrack = IN_GAME_PHASES.has(state.phase);

  const currentQuest = state.quests.at(-1);

  let body: React.ReactNode;
  switch (state.phase) {
    case 'WAITING':
    case 'ROLE_ASSIGNMENT': {
      const assassinName = privatePayload?.knownAssassinId
        ? state.players.find(p => p.id === privatePayload.knownAssassinId)?.name
        : undefined;
      body = me ? (
        <RoleReveal
          role={me.role}
          playerName={me.name}
          assassinName={assassinName}
          onConfirm={() => dispatch({ type: 'confirm-role-reveal', playerId: me.id })}
        />
      ) : null;
      break;
    }

    case 'NIGHT_PHASE': {
      const beat = (state.nightBeats[state.nightBeatIndex] ?? 'NIGHT_ALL_CLOSE') as NightBeat;
      const visibility = privatePayload?.observations.find(o => o.beat === beat)?.playerIds ?? [];
      body = (
        <Night
          key={`${beat}-${state.nightBeatIndex}`}
          beat={beat}
          beatTimerSeconds={state.config.narration.beatTimerSeconds}
          revealTimerSeconds={state.config.narration.revealTimerSeconds}
          ttsEnabled={state.config.narration.tts}
          hapticsOnly={state.config.narration.hapticsOnly}
          visiblePlayerIds={visibility}
          players={state.players}
          isHost={isHost}
          onAdvance={() => dispatch({ type: 'advance-night-beat', playerId: myPlayerId ?? '' })}
        />
      );
      break;
    }

    case 'TEAM_PROPOSAL':
      body = (
        <TeamProposal
          players={state.players}
          requiredSize={requiredTeamSize}
          isLeader={isLeader}
          leaderName={leader?.name ?? ''}
          onPropose={(team) => dispatch({ type: 'propose-team', playerId: me?.id ?? '', team })}
          onConfirm={() => dispatch({ type: 'confirm-team', playerId: me?.id ?? '' })}
        />
      );
      break;

    case 'TEAM_VOTE': {
      const votes = currentQuest?.teamVotes ?? {};
      body = (
        <TeamVote
          proposedTeam={currentQuest?.proposedTeam ?? []}
          players={state.players}
          totalVoters={state.players.length}
          votesCastCount={Object.keys(votes).length}
          reveal={Object.keys(votes).length === state.players.length ? votes : undefined}
          onVote={(v) => dispatch({ type: 'team-vote', playerId: me?.id ?? '', vote: v })}
          onContinue={() => dispatch({ type: 'resolve-continue', playerId: me?.id ?? '' })}
        />
      );
      break;
    }

    case 'QUEST': {
      const onTeam = !!currentQuest && !!me && currentQuest.proposedTeam.includes(me.id);
      const isEvil = !!me && allegianceOf(me.role, state.lancelotSwapped) === 'evil';
      const bruteBlocked = !!me && me.role === 'brute' && state.currentRound >= 4;
      const canFail = isEvil && !bruteBlocked;
      const canSuccess = !(!!me && me.role === 'lunatic');
      const canFailHint = bruteBlocked ? 'As the Brute, you cannot vote Fail from quest 4 onward.' : undefined;
      const teamSize = currentQuest?.proposedTeam.length ?? 0;
      const voteCount = currentQuest?.questVotes?.length ?? 0;
      body = onTeam ? (
        <QuestVote
          canFail={canFail}
          canSuccess={canSuccess}
          canFailHint={canFailHint}
          teamSize={teamSize}
          votesCastCount={voteCount}
          onVote={(v) => dispatch({ type: 'quest-vote', playerId: me?.id ?? '', vote: v })}
        />
      ) : (
        <div className="pa-session-notice">The quest team is voting in secret. {voteCount}/{teamSize} votes cast.</div>
      );
      break;
    }

    case 'QUEST_RESOLVED': {
      const fails = currentQuest?.failCount ?? 0;
      const result = currentQuest?.result ?? 'success';
      const canUseMagic =
        !!me &&
        state.config.modules.sorcerer &&
        me.role === 'sorcerer' &&
        !!currentQuest?.proposedTeam.includes(me.id) &&
        !state.magicTokenUsed;
      body = (
        <QuestVote
          key={`resolved-${state.currentRound}-${state.magicTokenUsed ? '1' : '0'}`}
          canFail={false}
          teamSize={currentQuest?.proposedTeam.length ?? 0}
          votesCastCount={currentQuest?.proposedTeam.length ?? 0}
          failCount={fails}
          result={result}
          questNumber={state.currentRound}
          canUseMagicToken={canUseMagic}
          onVote={() => {}}
          onContinue={() => dispatch({ type: 'resolve-continue', playerId: me?.id ?? '' })}
          onUseMagicToken={() => dispatch({ type: 'use-magic-token', playerId: me?.id ?? '' })}
        />
      );
      break;
    }

    case 'LADY_OF_THE_LAKE':
      body = (
        <Lady
          holderName={state.players.find(p => p.id === state.ladyHolderId)?.name ?? '—'}
          isHolder={state.ladyHolderId === myPlayerId}
          players={state.players}
          excluded={[...state.ladyHistory, state.ladyHolderId ?? '']}
          revealedAllegiance={ladyAllegiance}
          onPick={(target) => {
            dispatch({ type: 'lady-pick', playerId: me?.id ?? '', targetId: target });
            const t = state.players.find(p => p.id === target);
            if (t) setLadyAllegiance(allegianceOf(t.role, state.lancelotSwapped));
          }}
          onDismiss={() => setLadyAllegiance(null)}
        />
      );
      break;

    case 'ASSASSINATION': {
      const isAssassin = me?.role === 'assassin';
      const goodCandidates = state.players.filter(p => allegianceOf(p.role, state.lancelotSwapped) === 'good');
      const assassinName = state.players.find(p => p.role === 'assassin')?.name ?? '—';
      body = (
        <Assassination
          isAssassin={isAssassin}
          assassinName={assassinName}
          candidates={goodCandidates}
          onAssassinate={(targetId) => dispatch({ type: 'assassinate', playerId: me?.id ?? '', targetId })}
        />
      );
      break;
    }

    case 'RECRUITMENT': {
      const isAssassin = me?.role === 'assassin';
      const assassinPlayer = state.players.find(p => p.role === 'assassin');
      // Exclude only the assassin themselves — engine accepts any guess, resolves as incorrect if wrong
      const eligibleTargets = state.players.filter(p => p.role !== 'assassin' && !p.disconnected);
      body = assassinPlayer ? (
        <Recruitment
          assassin={assassinPlayer}
          eligibleTargets={eligibleTargets}
          isAssassin={isAssassin}
          splashVisible={recruitmentSplash}
          onDismissSplash={() => setRecruitmentSplash(false)}
          onGuess={(targetId) => dispatch({ type: 'recruitment-guess', playerId: me?.id ?? '', targetId })}
        />
      ) : null;
      break;
    }

    // @ts-expect-error -- COMPANION_GAME added by developer in M7 engine task
    case 'COMPANION_GAME': {
      body = (
        <CompanionBoard
          state={state}
          myPlayerId={myPlayerId ?? ''}
          isHost={isHost}
          onTally={(result) => dispatch({ type: 'companion-quest-tally', playerId: me?.id ?? '', result } as unknown as Parameters<typeof dispatch>[0])}
          onAssassinate={() => dispatch({ type: 'force-assassination', playerId: me?.id ?? '' } as unknown as Parameters<typeof dispatch>[0])}
        />
      );
      break;
    }

    case 'GAME_OVER': {
      const reason = deriveReason(state);
      body = <Summary state={state} reason={reason} onPlayAgain={isHost ? onPlayAgain : undefined} />;
      break;
    }
  }

  const showRoleBadge =
    !!me && state.phase !== 'WAITING' && state.phase !== 'ROLE_ASSIGNMENT' && state.phase !== 'GAME_OVER';

  const showPlotHand =
    state.phase !== 'WAITING' && state.phase !== 'ROLE_ASSIGNMENT' && state.phase !== 'GAME_OVER' &&
    (me?.plotHand?.length ?? 0) > 0;

  return (
    <div className="pa-session-shell" data-phase={state.phase} data-has-plot-hand={showPlotHand}>
      <DisconnectBanner
        disconnectedNames={state.players.filter(p => p.disconnected).map(p => p.name)}
        kickablePlayers={isHost ? state.players.filter(p => p.disconnected && p.id !== leader?.id) : undefined}
        onKick={isHost ? (targetId) => dispatch({ type: 'kick', playerId: me?.id ?? '', targetId }) : undefined}
      />
      {showQuestTrack && <QuestTrack state={state} />}
      {body}
      {showRoleBadge && me && <ViewRoleBadge role={me.role} />}
      {showPlotHand && me && (
        <PlotHand
          cards={(me.plotHand ?? []).map(id => PLOT_CARD_CATALOG[id as keyof typeof PLOT_CARD_CATALOG]).filter(Boolean)}
          onPlay={(cardId) => {
            const def = PLOT_CARD_CATALOG[cardId as keyof typeof PLOT_CARD_CATALOG];
            if (!def) return;
            const needsTarget = Object.keys(def.targetShape).length > 0;
            if (needsTarget) {
              setPendingPlotCard(cardId);
            } else {
              dispatch({ type: 'plot-play', playerId: me.id, cardId, targets: {} });
            }
          }}
        />
      )}
      {pendingPlotCard && me && (
        <TargetPicker
          mode="player"
          players={state.players}
          selfId={me.id}
          title={`Play: ${PLOT_CARD_CATALOG[pendingPlotCard as keyof typeof PLOT_CARD_CATALOG]?.title ?? pendingPlotCard}`}
          confirmLabel="Play Card"
          onPick={(targetId) => {
            dispatch({ type: 'plot-play', playerId: me.id, cardId: pendingPlotCard, targets: { victim: targetId } });
            setPendingPlotCard(null);
          }}
          onCancel={() => setPendingPlotCard(null)}
        />
      )}
      {lastPublicPlot && (
        <PlayedPlotCardReveal
          cardId={lastPublicPlot.cardId}
          playerName={state.players.find(p => p.id === lastPublicPlot.playerId)?.name ?? lastPublicPlot.playerId}
          onDismiss={clearPublicPlot}
        />
      )}
      {plotToast && (
        <PlayedPlotToast
          playerName={plotToast.playerName}
          cardTitle={plotToast.cardTitle}
          onDismiss={() => setPlotToast(null)}
        />
      )}
      <LeaderOverlay
        isLeader={isLeader}
        phase={state.phase}
        paused={state.pausedAt != null}
        onAdvanceBeat={() => dispatch({ type: 'advance-night-beat', playerId: me?.id ?? '' })}
        onPauseToggle={() => dispatch({ type: state.pausedAt != null ? 'resume' : 'pause', playerId: me?.id ?? '' })}
        kickables={state.players.filter(p => p.disconnected && p.id !== leader?.id)}
        onKickPlayer={(targetId) => dispatch({ type: 'kick', playerId: me?.id ?? '', targetId })}
      />
    </div>
  );
}

function deriveReason(s: { winner?: Allegiance; questResults: Array<'success' | 'fail' | null>; rejectsThisRound: number }): 'three-quests' | 'three-fails' | 'assassination' | 'five-rejects' {
  const successes = s.questResults.filter(r => r === 'success').length;
  const fails = s.questResults.filter(r => r === 'fail').length;
  if (s.rejectsThisRound >= 5 && s.winner === 'evil') return 'five-rejects';
  if (successes >= 3) return s.winner === 'evil' ? 'assassination' : 'three-quests';
  if (fails >= 3) return 'three-fails';
  return s.winner === 'evil' ? 'assassination' : 'three-quests';
}
