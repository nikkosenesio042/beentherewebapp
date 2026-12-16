const len = (s: string) => Array.from(s).length;

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;
export const COMMENT_MAX = 500;
/** Shown for visitors who skip the nickname. */
export const ANONYMOUS_NICKNAME = "Anonymous";

type Fail<K extends string> = { ok: false; errors: Record<K, string> };

export function validateComment(input: { nickname: string; body: string }):
  | { ok: true; value: { nickname: string; body: string } }
  | Fail<"nickname" | "body"> {
  // The nickname is optional: blank (or only spaces) means the visitor skipped it.
  const nickname = input.nickname.trim() || ANONYMOUS_NICKNAME;
  const body = input.body.trim();
  const errors = {} as Record<"nickname" | "body", string>;
  if (len(nickname) < NICKNAME_MIN || len(nickname) > NICKNAME_MAX) {
    errors.nickname = `Nickname must be ${NICKNAME_MIN}-${NICKNAME_MAX} characters.`;
  }
  if (len(body) < 1 || len(body) > COMMENT_MAX) {
    errors.body = `Comment must be 1-${COMMENT_MAX} characters.`;
  }
  if (errors.nickname || errors.body) return { ok: false, errors };
  return { ok: true, value: { nickname, body } };
}

export function isRateLimited(recentCount: number, max = 3): boolean {
  return recentCount >= max;
}
