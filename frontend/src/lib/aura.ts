import { maskSensitiveText } from "./masking";
import { postJson } from "./api";

const patterns = {
  privacy: /mask|privacy|private|personal|redact|hide|गोपनीय/,
  conflicts:
    /conflict|creep|extra work|change[s]? in scope|badla|badlav|बदल|टकराव/,
  pdf: /pdf|download|export/,
  save: /save|version|restore|recover|सेव/,
  share: /share|approval|link|शेयर/,
  start: /example|demo|sample|walkthrough|उदाहरण/,
  launch: /launch|deadline|delivery|timeline|लॉन्च/,
  handover: /handover|sign.off|acceptance/,
  estimate:
    /follow.up|draft|ask client|questions|estimate|quote|sawaal|sawal|pooch|puch|पूछ|सवाल/,
  missing:
    /missing|unclear|pending|blocker|unanswered|open items|baaki|baki|बाकी/,
  summary: /summary|summari[sz]e|overview|confirmed|scope|सार/,
  reply: /reply|respond|compare|जवाब/,
  brief: /brief|checklist|ब्रीफ/,
  review: /review|evidence|verify|proof/,
  next: /next|start|begin|analyse|analyze|kya kar|kaise|aage|शुरू|आगे|क्या कर/,
  help: /.*/,
};
export type Intent = keyof typeof patterns;
export type Stage =
  "message" | "preview" | "review" | "brief" | "reply" | "changes";
export async function route(
  prompt: string,
  stage: Stage,
  ai: boolean,
): Promise<{ intent: Intent; ai: boolean }> {
  const clean = maskSensitiveText(prompt).maskedText.slice(0, 450);
  if (ai) {
    try {
      const r = await postJson<{ intent: string | null }>("/api/guide", {
        prompt: clean,
        stage,
        mode: "hybrid",
      });
      if (r.intent && Object.hasOwn(patterns, r.intent))
        return { intent: r.intent as Intent, ai: true };
    } catch {
      /* Keep the local toolkit available. */
    }
  }
  return {
    intent:
      (Object.keys(patterns) as Intent[]).find((k) =>
        patterns[k].test(clean.toLowerCase()),
      ) || "help",
    ai: false,
  };
}
