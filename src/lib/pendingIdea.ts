// §4 Validate→Save→Journey bridge.
//
// The validate quiz has one free-text field (Q1 = the idea) and four choice
// fields (Q2 audience, Q3 channel, Q4 payment-likelihood, Q5 obstacle). Only
// Q1 and Q2 map to real user_ideas columns; Q3–Q5 are diagnostic and have no
// column, so they are NOT persisted onto the idea record.
//
// iq_score is intentionally NOT set from the validate score: the validate tool
// scores 1–10 while user_ideas.iq_score is the 0–100 journey score (computed by
// the canvas/journey). Setting it here would corrupt that metric — it's left at
// its default (0) and the journey computes the real score later.
import { supabase } from '../supabase';
import { assessIdea } from './assessIdea';
import { recomputeIqScore } from './iqScore';

import {
  type IdeaPayload, type PendingIdea, type ValidationResults,
  parseStash, metaStashFrom, restorePendingIdeaCore, singleFlightByKey, pendingIdeaForMetadata as trimForMetadata,
} from './pendingIdeaCore';
import { ideaLimitMessage } from './ideaLimit';

export type { IdeaPayload, PendingIdea, ValidationResults };

export const PENDING_IDEA_KEY = 'bethra_pending_idea';
export const SELECTED_IDEA_KEY = 'bethra_selected_idea_id';
// The founder's validated idea also rides in auth user_metadata (see pendingIdeaCore.ts).
const META_CLAIMED_KEY = 'pending_idea_claimed';

export function buildIdeaPayload(answers: Record<number, string>): IdeaPayload {
  const idea = (answers[1] ?? '').trim();
  return {
    title: (idea || 'فكرتي').slice(0, 200),
    solution: idea,
    target_customer: (answers[2] ?? '').trim(),
  };
}

// Creates a user_ideas row (letting NOT-NULL text columns default to '') and,
// best-effort, records the AI validation score as a validation_entries note.
// Returns the new idea id. Also stores it as the selected idea so the journey
// opens on it.
export async function createUserIdea(
  userId: string,
  payload: IdeaPayload,
  results?: ValidationResults | null,
): Promise<string> {
  const { data, error } = await supabase
    .from('user_ideas')
    .insert({ ...payload, user_id: userId })
    .select('id')
    .single();
  if (error || !data) throw error ?? new Error('Failed to create idea');

  const ideaId = data.id as string;

  // Everything after the insert is non-fatal: the idea exists now, so a failure here must not
  // make the caller think the create failed (restoring the stash would then create it twice).
  try {
    if (results) {
      // AWAITED (not fire-and-forget): assessIdea below reads validation_entries, so this must
      // land first or the assessment would see zero real entries even right after logging one.
      await supabase.from('validation_entries').insert({
        user_idea_id: ideaId,
        type: 'stress_test', // the AI first read: never customer evidence (excluded from the score)
        notes: `اختبار الفكرة — درجة الذكاء الاصطناعي: ${results.score}/10. ${results.verdict}`,
        amount: 0,
        sentiment: results.score >= 7 ? 'positive' : results.score >= 5 ? 'neutral' : 'negative',
      });
    }

    // AI-Coach assessment (Phase 2), then derive the real score. A brand-new idea
    // will score low — honest. Create-path only: Bethra has no re-validate flow;
    // the dashboard's 14-day staleness refresh handles re-assessment.
    await assessIdea(ideaId);
    await recomputeIqScore(ideaId);
  } catch { /* the idea is saved; the dashboard's refresh will assess it later */ }

  try { localStorage.setItem(SELECTED_IDEA_KEY, ideaId); } catch { /* ignore */ }
  return ideaId;
}

export function stashPendingIdea(p: PendingIdea): void {
  try { localStorage.setItem(PENDING_IDEA_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

/** The stash on this device, or null. Older than 24 hours, or corrupt: deleted. */
export function readPendingIdea(): PendingIdea | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(PENDING_IDEA_KEY); } catch { return null; }
  if (!raw) return null;
  const idea = parseStash(raw, Date.now());
  if (!idea) clearPendingIdea();
  return idea;
}

export function clearPendingIdea(): void {
  try { localStorage.removeItem(PENDING_IDEA_KEY); } catch { /* ignore */ }
}

/** The stash, trimmed for `supabase.auth.signUp({ options: { data: { pending_idea } } })`. */
export const pendingIdeaForMetadata = trimForMetadata;

// ── cross-device copy in auth user_metadata ────────────────────────────────────
async function readMetadataStash(): Promise<{ idea: PendingIdea | null; claimed: string | null }> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const meta = (session?.user?.user_metadata ?? {}) as Record<string, unknown>;
    return {
      idea: metaStashFrom(meta.pending_idea),
      claimed: typeof meta[META_CLAIMED_KEY] === 'string' ? (meta[META_CLAIMED_KEY] as string) : null,
    };
  } catch {
    return { idea: null, claimed: null };
  }
}

async function writeMetadataStash(idea: PendingIdea | null, claimed: string | null): Promise<void> {
  try { await supabase.auth.updateUser({ data: { pending_idea: idea, [META_CLAIMED_KEY]: claimed } }); } catch { /* ignore */ }
}

// ── a message that survives the page change after login ────────────────────────
// Restoring happens just before a redirect (login, onboarding, the landing page), so the
// message is parked in sessionStorage and shown by <PendingIdeaNotice /> wherever the person lands.
const NOTICE_KEY = 'bethra_pending_idea_notice';
export const PENDING_NOTICE_EVENT = 'bethra:pending-idea-notice';

export function setPendingIdeaNotice(message: string): void {
  try { sessionStorage.setItem(NOTICE_KEY, message); } catch { /* ignore */ }
  try { window.dispatchEvent(new Event(PENDING_NOTICE_EVENT)); } catch { /* ignore */ }
}
export function readPendingIdeaNotice(): string | null {
  try { return sessionStorage.getItem(NOTICE_KEY); } catch { return null; }
}
export function clearPendingIdeaNotice(): void {
  try { sessionStorage.removeItem(NOTICE_KEY); } catch { /* ignore */ }
}

// Restore a stashed pending idea after ANY successful auth (login, signup confirmation) or
// when a signed-in founder lands on the home page: create the user_ideas row, set it
// selected, and return its id (or null if there was nothing to restore, or it could not be
// created, in which case the person is told why). See pendingIdeaCore.ts for the rules:
// 24-hour expiry, both copies claimed first, no duplicate from a second device, and the
// plan's idea limit is reported instead of the idea being dropped silently. The
// founder-only decision belongs to the caller (investors have no ideas).
export const restorePendingIdea: (userId: string) => Promise<string | null> = singleFlightByKey((userId) =>
  restorePendingIdeaCore({
    now: () => Date.now(),
    readLocalRaw: () => { try { return localStorage.getItem(PENDING_IDEA_KEY); } catch { return null; } },
    clearLocal: clearPendingIdea,
    writeLocalRaw: (raw) => { try { localStorage.setItem(PENDING_IDEA_KEY, raw); } catch { /* ignore */ } },
    readMeta: readMetadataStash,
    writeMeta: writeMetadataStash,
    createIdea: (payload, results) => createUserIdea(userId, payload, results),
    limitMessageOf: ideaLimitMessage,
    notify: setPendingIdeaNotice,
  }));
