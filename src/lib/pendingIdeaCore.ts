// Pure logic behind the "logged-out founder keeps their validated idea" flow. No Supabase,
// no browser APIs: everything it touches comes in through `RestoreDeps`, so the expiry, the
// duplicate guard and the failure handling can be tested directly (see pendingIdea.ts for
// the real wiring).
//
// The idea is kept in two places:
//   1. this device's localStorage, written as soon as a result is shown;
//   2. auth user_metadata.pending_idea, copied at signup, so confirming the email on a
//      DIFFERENT device (phone -> laptop) still finds it.
// A stash is good for 24 hours. Both copies are claimed before the idea is created, and the
// claimed stash's `stashedAt` is recorded in user_metadata.pending_idea_claimed so the
// ORIGINAL device, whose localStorage copy is still there, does not create it a second time.

export interface ValidationResults {
  score: number;
  verdict: string;
  strengths?: string[];
  weaknesses?: string[];
  suggestions?: string[];
}

// Only the fields that map to real user_ideas columns.
export interface IdeaPayload {
  title: string;
  solution: string;
  target_customer: string;
}

export interface PendingIdea {
  payload: IdeaPayload;
  // The quiz answers. Kept in the local copy only: the cross-device copy rides in the login
  // token, and nothing beyond `payload` and `results` is used to create the idea.
  answers?: Record<number, string>;
  results: ValidationResults | null;
  stashedAt: string; // ISO timestamp
}

export const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

/** Age in ms, or null when the timestamp is missing or unreadable. */
function ageMs(idea: PendingIdea | null, now: number): number | null {
  if (!idea || typeof idea.stashedAt !== 'string') return null;
  const t = Date.parse(idea.stashedAt);
  return Number.isNaN(t) ? null : now - t;
}

/** Older than 24 hours. A stash with no usable timestamp cannot be shown to be fresh, so it counts as expired. */
export function isExpired(idea: PendingIdea | null, now: number): boolean {
  const age = ageMs(idea, now);
  return age === null || age > PENDING_TTL_MS;
}

function looksLikeStash(v: unknown): v is PendingIdea {
  const p = v as PendingIdea | null;
  return !!p && typeof p === 'object' && !!p.payload && typeof p.payload.title === 'string'
    && typeof p.payload.solution === 'string' && typeof p.payload.target_customer === 'string';
}

/** Parse a stored stash. null when corrupt, malformed or expired. */
export function parseStash(raw: string | null, now: number): PendingIdea | null {
  if (!raw) return null;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!looksLikeStash(v) || isExpired(v, now)) return null;
  return v;
}

// ── the copy that rides in user_metadata ───────────────────────────────────────
// user_metadata is part of the login token, so the copy is trimmed.
const clip = (v: string, max: number) => v.slice(0, max);

// Creating the idea uses only the score and the verdict, so the strengths / risks /
// suggestions lists stay out of the copy: they would only make the login token bigger.
export function pendingIdeaForMetadata(idea: PendingIdea | null): PendingIdea | null {
  if (!idea) return null;
  const r = idea.results;
  return {
    payload: {
      title: clip(idea.payload.title, 100),
      solution: clip(idea.payload.solution, 500),
      target_customer: clip(idea.payload.target_customer, 300),
    },
    results: r ? { score: r.score, verdict: clip(String(r.verdict ?? ''), 240) } : null,
    stashedAt: idea.stashedAt,
  };
}

/** Validate what was read back from user_metadata (it is client-writable, so never trust its shape). */
export function metaStashFrom(v: unknown): PendingIdea | null {
  return looksLikeStash(v) ? v : null;
}

// ── messages (Arabic) ──────────────────────────────────────────────────────────
const shortTitle = (idea: PendingIdea) => idea.payload.title.trim().slice(0, 60) || 'فكرتك';

export function limitNotice(idea: PendingIdea, dbMessage: string): string {
  return `لم تُحفظ فكرتك «${shortTitle(idea)}» في حسابك. ${dbMessage}`;
}

export function retryNotice(idea: PendingIdea): string {
  return `تعذّر حفظ فكرتك «${shortTitle(idea)}» الآن. سنحاول مجدداً عند دخولك القادم خلال ٢٤ ساعة، أو أضفها بنفسك من «رحلتي».`;
}

// ── restore ────────────────────────────────────────────────────────────────────
export interface RestoreDeps {
  now(): number;
  readLocalRaw(): string | null;
  clearLocal(): void;
  writeLocalRaw(raw: string): void;
  readMeta(): Promise<{ idea: PendingIdea | null; claimed: string | null }>;
  writeMeta(idea: PendingIdea | null, claimed: string | null): Promise<void>;
  createIdea(payload: IdeaPayload, results: ValidationResults | null): Promise<string>;
  /** The database's Arabic message when the error is the plan's idea limit, else null. */
  limitMessageOf(error: unknown): string | null;
  /** Show the person a message (never a silent drop). */
  notify(message: string): void;
}

/**
 * Create the idea the person validated while logged out, once, and return its id (null if
 * there is nothing to create or it could not be created).
 *
 * - Source: this device's localStorage, else user_metadata.pending_idea.
 * - Older than 24 hours: ignored and deleted (both copies).
 * - Both copies are claimed BEFORE the create, so two tabs or two devices cannot both create it.
 * - Hitting the plan's idea limit: the idea is not created and the person is told, in Arabic,
 *   with the database's own message. It is not retried (it would fail the same way).
 * - Any other failure: both copies are put back so the next login can try again, and the
 *   person is told.
 */
export async function restorePendingIdeaCore(deps: RestoreDeps): Promise<string | null> {
  const now = deps.now();

  const rawLocal = deps.readLocalRaw();
  let local: PendingIdea | null = null;
  if (rawLocal) {
    deps.clearLocal();                    // claim, to prevent a double fire
    local = parseStash(rawLocal, now);    // corrupt or older than 24h -> dropped (already deleted)
  }

  const meta = await deps.readMeta();
  let metaIdea = meta.idea;
  if (metaIdea && isExpired(metaIdea, now)) {   // older than 24h -> delete, ignore
    await deps.writeMeta(null, meta.claimed);
    metaIdea = null;
  }

  // Already created from the metadata copy on another device -> drop this device's leftover copy.
  if (local && meta.claimed !== null && meta.claimed === local.stashedAt) return null;

  const idea = local ?? metaIdea;
  if (!idea) return null;                                        // nothing pending: soft degrade
  if (metaIdea) await deps.writeMeta(null, idea.stashedAt);      // claim the cross-device copy too

  try {
    return await deps.createIdea(idea.payload, idea.results);
  } catch (err) {
    const limit = deps.limitMessageOf(err);
    if (limit) {
      deps.notify(limitNotice(idea, limit));
      return null;
    }
    if (rawLocal && local) deps.writeLocalRaw(rawLocal);         // put the copies back
    if (metaIdea) await deps.writeMeta(metaIdea, meta.claimed);
    deps.notify(retryNotice(idea));
    return null;
  }
}

/**
 * While a restore is running for a person, a second call (login and the home-page bridge
 * firing together) gets the same result instead of starting another one. The cross-device
 * copy is only marked claimed after an async read, so without this two restores in the same
 * tab could both read it and both create the idea.
 */
export function singleFlightByKey<T>(fn: (key: string) => Promise<T>): (key: string) => Promise<T> {
  const inflight = new Map<string, Promise<T>>();
  return (key) => {
    const running = inflight.get(key);
    if (running) return running;
    const p = fn(key).finally(() => { inflight.delete(key); });
    inflight.set(key, p);
    return p;
  };
}
