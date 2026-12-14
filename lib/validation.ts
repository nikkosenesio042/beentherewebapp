const len = (s: string) => Array.from(s).length;

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;
export const COMMENT_MAX = 500;
export const MESSAGE_MAX = 1000;
export const TOPICS = ["invite", "recommend", "feedback"] as const;

type Fail<K extends string> = { ok: false; errors: Record<K, string> };

export function validateComment(input: { nickname: string; body: string }):
  | { ok: true; value: { nickname: string; body: string } }
  | Fail<"nickname" | "body"> {
  const nickname = input.nickname.trim();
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

export function validateMessage(input: { topic: string; body: string }):
  | { ok: true; value: { topic: (typeof TOPICS)[number]; body: string } }
  | Fail<"topic" | "body"> {
  const body = input.body.trim();
  const errors = {} as Record<"topic" | "body", string>;
  const topic = TOPICS.find((t) => t === input.topic);
  if (!topic) errors.topic = "Please choose a topic.";
  if (len(body) < 1 || len(body) > MESSAGE_MAX) {
    errors.body = `Message must be 1-${MESSAGE_MAX} characters.`;
  }
  if (errors.topic || errors.body || !topic) return { ok: false, errors };
  return { ok: true, value: { topic, body } };
}

export function isRateLimited(recentCount: number, max = 3): boolean {
  return recentCount >= max;
}
