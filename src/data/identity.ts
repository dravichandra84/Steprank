/**
 * Public identity — nickname + avatar.
 *
 * ── WHY A NICKNAME AT ALL ──────────────────────────────────────────────
 *
 * Every leaderboard in the app is geographic: your neighbours, your pincode,
 * 50 people who could plausibly recognise you in a park. Publishing real names
 * next to daily activity data in that setting is a genuine safety problem, not
 * a styling choice — it tells a stranger who you are, roughly where you live,
 * and when you're reliably out of the house.
 *
 * A nickname is the whole public surface. Real names stay on the device and in
 * the user's own backup, and never appear on a board, a clan roster, or a
 * shared card.
 *
 * ── WHY IT CAN'T BE CHANGED ────────────────────────────────────────────
 *
 * A stable handle is what makes a leaderboard legible over time — you learn
 * who's above you and it means something. Renameable handles let someone dodge
 * a reputation, re-enter a clan they were removed from wearing a new name, or
 * impersonate a top-ranked user by taking their old handle the moment it frees
 * up. Locking it also removes the whole "name squatting then trading" economy
 * before it starts.
 *
 * The cost is real: a user who picks a name they regret is stuck with it. That
 * is why the picker below validates hard, warns clearly, and requires an
 * explicit confirm — the permanence has to be obvious BEFORE the tap, not
 * discovered afterwards.
 * ───────────────────────────────────────────────────────────────────────
 */

export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 16;

/** Avatars are emoji, so nothing user-uploaded ever needs moderating. */
export const AVATAR_OPTIONS = [
  '🏃', '🚶', '🧗', '🚴', '🏋️', '🤸', '🥾', '🧘', '🏊', '⛹️', '🤾', '🚵',
  '🦅', '🐅', '🐆', '🦌', '🐎', '🦊', '🐺', '🦁', '🐉', '🦕', '🦈', '🐬',
  '⚡', '🔥', '🌟', '🌊', '🌋', '🏔️', '🌪️', '☄️',
];

/**
 * Words that shouldn't be claimable, because a name that looks official can be
 * used to mislead people ("StepRank Admin says send me…"). Not a profanity
 * filter — that needs a real service and a moderation queue in Phase 2.
 */
const RESERVED = [
  'admin', 'administrator', 'steprank', 'moderator', 'mod', 'staff', 'support',
  'official', 'system', 'root', 'owner', 'help', 'team',
];

export interface NicknameCheck {
  ok: boolean;
  reason?: string;
}

export function checkNickname(raw: string, taken: string[] = []): NicknameCheck {
  const name = raw.trim();

  if (name.length < NICKNAME_MIN) {
    return { ok: false, reason: `At least ${NICKNAME_MIN} characters.` };
  }
  if (name.length > NICKNAME_MAX) {
    return { ok: false, reason: `At most ${NICKNAME_MAX} characters.` };
  }
  if (!/^[A-Za-z0-9_][A-Za-z0-9_ ]*[A-Za-z0-9_]$/.test(name)) {
    return {
      ok: false,
      reason: 'Letters, numbers, spaces and underscores only — and it can’t start or end with a space.',
    };
  }
  if (/\s{2,}/.test(name)) {
    return { ok: false, reason: 'One space at a time.' };
  }

  const lower = name.toLowerCase();
  if (RESERVED.some((r) => lower === r || lower.replace(/[\s_]/g, '') === r)) {
    return { ok: false, reason: 'That one’s reserved — it could be mistaken for StepRank staff.' };
  }
  // Compare case- and space-insensitively so "Fast Ravi" can't shadow "fastravi".
  const norm = (s: string) => s.toLowerCase().replace(/[\s_]/g, '');
  if (taken.some((t) => norm(t) === norm(name))) {
    return { ok: false, reason: 'Someone already has that one. Try another.' };
  }

  return { ok: true };
}

/**
 * The only name any other user ever sees.
 *
 * Falls back to `name` before 'Anonymous'. A profile saved by a build from
 * before `nickname` existed has a name and no nickname, and this used to throw
 * that away and call the person Anonymous on every screen — on their own
 * device, where the app plainly knows who they are. 'Anonymous' is for a
 * profile with nothing in it at all, which is a state that should be
 * impossible after onboarding.
 *
 * `AppContext` also backfills the stored profile on load, so this fallback
 * repairs the display immediately and the underlying record shortly after.
 */
export function displayName(profile: { nickname?: string; name?: string } | null): string {
  const shown = profile?.nickname?.trim() || profile?.name?.trim();
  return shown || 'Anonymous';
}
