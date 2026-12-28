"use client";
import { useRef, useState } from "react";
import { ArrowUp, ArrowRight, Copy, Sparkles, X } from "lucide-react";
import { route, type Stage, type Intent } from "@/lib/aura";
import { planFollowUp } from "@/lib/api";
import { formatQuestionsAsText } from "@/lib/formatBrief";
import type { Proposal, LogEntry } from "@/lib/changeReview";
import type { Draft } from "./Workspace";
import { sections, pdf } from "@/lib/delivery";
import type { WorkflowStep } from "./Stepper";

type Action =
  | "example"
  | "focus"
  | "mask"
  | "analyse"
  | "review"
  | "brief"
  | "save"
  | "pdf"
  | "reply"
  | "compare"
  | "changes";
type Result = { text: string; button?: [string, Action]; draft?: string };
type Props = {
  stage: Stage;
  draft: Draft | null;
  pending?: Proposal[];
  hasInput: boolean;
  hasReply: boolean;
  ai: boolean;
  go: (step: WorkflowStep) => void;
  sample: () => void;
  preview: () => void;
  analyse: () => void;
  compare: () => void;
  save: () => boolean;
  ping: () => void;
};
const stages = {
  message: "Client message",
  preview: "Privacy preview",
  review: "Review",
  brief: "Your brief",
  reply: "Client reply",
  changes: "Proposed changes",
};
const tools: Partial<Record<Intent, string>> = {
  next: "What’s next?",
  privacy: "How privacy works",
  start: "Try a demo",
  summary: "Summarise scope",
  missing: "Find gaps",
  estimate: "Draft questions",
  launch: "Launch follow-up",
  handover: "Sign-off questions",
  save: "Save a version",
  pdf: "Export PDF",
  reply: "Compare a reply",
  conflicts: "Check conflicts",
  brief: "Open brief",
  share: "Share safely",
};
function changesText(rows: (Proposal | LogEntry)[]) {
  return rows
    .map(
      (p) =>
        (p.conflict ? "Conflict · " : "") +
        (p.extra ? "Extra work · " : "") +
        p.after.title +
        " — " +
        (p.before?.summary || "New") +
        " → " +
        p.after.summary +
        ("choice" in p
          ? " (" +
            { keep: "kept current", apply: "applied", ask: "ask client" }[
              p.choice
            ] +
            ")"
          : ""),
    )
    .join("\n\n");
}
export function Aura(p: Props & { selected?: string | null }) {
  const modal = useRef<HTMLDialogElement>(null);
  const seq = useRef(0);
  const [input, setInput] = useState(""),
    [answer, setAnswer] = useState<Result>(),
    [wait, loading] = useState(false),
    [origin, setOrigin] = useState(""),
    [status, notify] = useState("");
  const { stage, draft: d, pending, ai } = p;
  const selected = d?.decisions.find((x) => x.id === p.selected);
  function explainSelected() {
    if (!selected || !d) return;
    const q = d.questions.find((q) => q.decision_id === selected.id);
    setOrigin("Local evidence");
    setAnswer({
      text:
        selected.title +
        " · " +
        selected.status +
        ". " +
        (selected.status === "Missing"
          ? "The message does not settle this."
          : (selected.evidence_source === "user"
              ? "Your note"
              : "Original words") +
            " “" +
            selected.evidence_quote +
            "”. " +
            selected.summary) +
        (q
          ? " " + q.reason + " " + q.question
          : " Check the source before sharing."),
    });
  }
  function next(): Result {
    switch (stage) {
      case "message":
        return p.hasInput
          ? {
              text: "I can hide common contact details on this device. You’ll see the edited message before anything goes to the server.",
              button: ["Preview masked text", "mask"],
            }
          : {
              text: "Start with the message your client sent. English, Hindi and Hinglish work. I can load a fictional café project to show you around.",
              button: ["Start guided example", "example"],
            };
      case "preview":
        return {
          text:
            "Remove names and confidential details from the preview. Analyse sends that copy to the server" +
            (ai ? " and the AI provider." : ". Checking is rule-based."),
          button: ["Analyse preview", "analyse"],
        };
      case "review":
        return {
          text: "Check the highlighted quotes. Unclear items stay outside the agreed work. I can turn the open decisions into a short client message.",
          button: ["View editable brief", "brief"],
        };
      case "brief":
        return {
          text: "Check the draft, export a copy or send questions yourself. When the client responds, I can compare their reply with this version.",
          button: ["Go to replies", "reply"],
        };
      case "reply":
        return p.hasReply
          ? {
              text:
                "Check the masked reply first. Comparing sends the reply and previous decisions to the API" +
                (ai ? " and the masked reply to the AI provider." : ".") +
                " You decide what to apply.",
              button: ["Compare now", "compare"],
            }
          : {
              text: "Paste a reply in the workspace. I’ll flag changes before they enter the brief.",
              button: ["Enter a reply", "focus"],
            };
      case "changes":
        return {
          text: "Review each proposed change. Keep current preserves your agreement. Ask client defers it. Only mark extra work approved after agreeing on price and timing.",
          button: ["Return to decisions", "changes"],
        };
    }
  }
  function explain(intent: Intent): Result {
    if (intent === "next") return next();
    if (intent === "help")
      return {
        text: "I can guide you through the current step, check scope, draft questions and prepare an export. Try “What’s missing?” or “Client se kya poochu?” I cannot send messages or approve work.",
      };
    if (intent === "privacy")
      return {
        text: "Masking finds common emails, phone numbers and links locally. Remove other private details yourself. Saving uses this browser. Sharing uploads a separate copy for up to seven days.",
      };
    if (pending) {
      if (intent === "conflicts" || intent === "summary")
        return {
          text: changesText(pending),
          button: ["Review proposals", "changes"],
        };
      return next();
    }
    if (intent === "start")
      return {
        text: "This loads a sample and replaces the current message. Save your work first.",
        button: ["Load café example", "example"],
      };
    if (!d) return next();
    const open = d.decisions
      .filter((x) => ["Unclear", "Missing"].includes(x.status))
      .sort(
        (a, b) => Number(b.is_critical_blocker) - Number(a.is_critical_blocker),
      );
    switch (intent) {
      case "summary":
        return {
          text:
            "Included work\n" +
            (d.brief.confirmed_deliverables
              .map((x) => "• " + x.label)
              .join("\n") || "Nothing confirmed yet.") +
            "\n\nExcluded\n" +
            (d.brief.confirmed_exclusions
              .map((x) => "• " + x.label)
              .join("\n") || "Nothing specified.") +
            "\n\n" +
            open.length +
            " decisions need an answer.",
          button: ["View full brief", "brief"],
        };
      case "missing":
        return {
          text:
            open
              .map(
                (x) =>
                  (x.is_critical_blocker ? "Priority · " : "") +
                  x.title +
                  " — " +
                  x.status,
              )
              .join("\n") ||
            "No open decisions detected. Check the original message before sharing.",
          button: ["Check evidence", "review"],
        };
      case "save":
        return {
          text: "Save this draft and its masked source in this browser. Use a private device. You can restore earlier versions from Projects.",
          button: ["Save locally", "save"],
        };
      case "pdf":
        return {
          text: "Export this draft with the current scope, questions and proposed terms. The PDF is made in your browser.",
          button: ["Create PDF", "pdf"],
        };
      case "conflicts":
        return {
          text:
            [
              ...d.decisions
                .filter((x) => x.summary.includes("conflicting statements"))
                .map((x) => x.summary),
              changesText(d.log.filter((x) => x.extra || x.conflict)),
            ]
              .filter(Boolean)
              .join("\n") ||
            "No flagged conflicts or additions yet. Review the source for anything the checks may have missed.",
          button: ["Open reply comparison", "reply"],
        };
      case "review":
        return {
          text: "Click a decision to check its source. Choose Needs answers to narrow the list.",
          button: ["Go to review", "review"],
        };
      case "share":
        return {
          text: "Open Change report, costs & client approval. Check the preview, then create a private link. Anyone with it can read and respond once. I won’t share it for you.",
          button: ["Go to brief", "brief"],
        };
      case "brief":
        return {
          text: "The brief includes your edits and keeps unresolved decisions separate.",
          button: ["View brief", "brief"],
        };
      case "reply":
        return stage === "reply"
          ? next()
          : {
              text: "Compare a new client message without overwriting the scope.",
              button: ["Go to replies", "reply"],
            };
      default:
        return next();
    }
  }
  async function ask(action?: Intent) {
    if (wait || (!action && !input.trim())) return;
    if (!action && selected && /why|explain|kyu/i.test(input)) {
      explainSelected();
      setInput("");
      return;
    }
    const turn = ++seq.current;
    loading(true);
    notify("");
    setAnswer(undefined);
    setOrigin("");
    const r = action
      ? { intent: action, ai: false }
      : await route(input, stage, ai);
    if (turn !== seq.current) return;
    if (!action) setInput("");
    const goal = r.intent;
    let result: Result;
    let label = r.ai
      ? "AI matched your request"
      : !action && ai
        ? "Local guide · AI fallback"
        : "Local guide";
    if (
      d &&
      (goal === "estimate" || goal === "handover" || goal === "launch")
    ) {
      let lines = pending?.map((x) => x.question) ?? [];
      if (!pending) {
        const available = d.questions.filter(
          (q) =>
            q.question.trim() &&
            d.decisions.some(
              (x) =>
                x.id === q.decision_id &&
                ["Missing", "Unclear"].includes(x.status),
            ),
        );
        const topics = available.map((q) => ({
          category: q.category,
          critical: d.decisions.some(
            (x) => x.id === q.decision_id && x.is_critical_blocker,
          ),
        }));
        let selected = available.slice(0, 3);
        if (topics.length)
          try {
            const plan = await planFollowUp({
              goal,
              topics,
              mode: ai ? "hybrid" : "rules_only",
            });
            selected = plan.indices.map((i) => available[i]);
            label =
              plan.source === "ai"
                ? "AI ranked · verified topics"
                : "Rules ranked";
          } catch {
            label = "Local fallback · existing order";
          }
        const deferred = d.log.filter(
          (x, i) =>
            x.choice === "ask" &&
            !d.log
              .slice(i + 1)
              .some(
                (y) =>
                  x.after.title === y.after.title &&
                  x.after.category === y.after.category,
              ),
        );
        lines = [
          ...deferred.map((x) => x.question),
          ...selected.map((x) => x.question),
        ];
      }
      const unique = [...new Set(lines)].slice(0, 3);
      result = unique.length
        ? {
            text: "Here’s a short follow-up. Edit it before copying.",
            draft: formatQuestionsAsText(
              unique.map((question, i) => ({
                rank: i + 1,
                question,
                decision_id: "",
                category: "other",
                reason: "",
              })),
            ),
          }
        : {
            text: "No questions available. Check the brief for missing items.",
          };
    } else result = explain(goal);
    if (turn !== seq.current) return;
    setOrigin(label);
    setAnswer(result);
    loading(false);
    if (result.draft) p.ping();
  }
  function close() {
    modal.current?.close();
  }
  async function run(act: Action) {
    if (act === "save") {
      if (p.save()) {
        p.ping();
        notify("Version saved on this device.");
      } else notify("Could not save. Check browser storage.");
      return;
    }
    if (act === "pdf" && d) {
      loading(true);
      try {
        await pdf(
          d.brief.project_title,
          sections(d.brief, d.questions, d.log, d.terms),
        );
        notify("PDF prepared.");
        p.ping();
      } catch {
        notify("Export failed. Please retry.");
      } finally {
        loading(false);
      }
      return;
    }
    close();
    switch (act) {
      case "example":
        p.sample();
        break;
      case "mask":
        p.preview();
        break;
      case "analyse":
        p.analyse();
        break;
      case "compare":
        p.compare();
        break;
      case "brief":
        p.go(3);
        break;
      case "review":
        p.go(2);
        break;
      case "reply":
        p.go(4);
        break;
      case "focus":
        document
          .getElementById(
            stage === "reply" ? "client-reply-input" : "raw-client-message",
          )
          ?.focus();
        break;
      case "changes":
        document
          .querySelector('[data-testid="proposal"]')
          ?.scrollIntoView({ block: "center" });
        break;
    }
  }
  const result = answer || next();
  const choices: Intent[] = pending
    ? ["conflicts", "estimate", "next"]
    : !d
      ? ["privacy", "start", "next"]
      : [
          "missing",
          "estimate",
          "summary",
          "conflicts",
          "launch",
          "handover",
          "save",
          "pdf",
          "share",
          "next",
        ];
  return (
    <>
      <button
        type="button"
        aria-label="Ask Aura"
        aria-haspopup="dialog"
        className={"aura-launch" + (pending ? " above-review" : "")}
        onClick={() => {
          setAnswer(undefined);
          setOrigin("");
          notify("");
          modal.current?.showModal();
        }}
      >
        <span className="aura-star">
          <Sparkles size={22} />
        </span>
        <span>Ask Aura</span>
      </button>
      <dialog
        className="aura-window"
        ref={modal}
        aria-labelledby="aura-name"
        onClose={() => {
          seq.current++;
          loading(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="aura-layout">
          <div className="aura-head">
            <span className="aura-star">
              <Sparkles size={22} />
            </span>
            <div>
              <h2 id="aura-name">Aura</h2>
              <small>
                {ai ? "AI assist" : "Local guide"} · {stages[stage]}
              </small>
            </div>
            <button aria-label="Close Aura" onClick={close}>
              <X size={20} />
            </button>
          </div>
          {pending?.some((x) => x.extra) && (
            <p className="nudge4">
              Extra work detected. Check the estimate before you accept a
              change.
            </p>
          )}
          {!pending && selected?.is_critical_blocker && (
            <p className="nudge4">
              {selected.title} may affect your quote. Use Explain to see the
              evidence.
            </p>
          )}
          <div className="aura-body" key={wait ? "wait" : result.text}>
            <div aria-live="polite">
              {wait ? (
                "Preparing your next step…"
              ) : (
                <>
                  <p>{result.text}</p>
                  {result.draft !== undefined && (
                    <>
                      <textarea
                        aria-label="Aura follow-up"
                        value={result.draft}
                        onChange={(e) =>
                          setAnswer({ ...result, draft: e.target.value })
                        }
                      />
                      <button
                        className="aura-do"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              result.draft || "",
                            );
                            notify("Copied to clipboard.");
                          } catch {
                            notify("Select the text to copy it manually.");
                          }
                        }}
                      >
                        <Copy size={15} />
                        Copy draft
                      </button>
                    </>
                  )}
                  {result.button && (
                    <button
                      className="aura-do"
                      onClick={() => run(result.button![1])}
                    >
                      {result.button[0]}
                      <ArrowRight size={16} />
                    </button>
                  )}
                </>
              )}
            </div>
            {status && <p role="status">{status}</p>}
            <small>{origin}</small>
            <div className="aura-options">
              {selected && (
                <button disabled={wait} onClick={explainSelected}>
                  Explain {selected.title}
                </button>
              )}
              {choices.map((k) => (
                <button disabled={wait} key={k} onClick={() => ask(k)}>
                  {tools[k]}
                </button>
              ))}
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask();
            }}
          >
            <div>
              <input
                aria-label="Ask about this project"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="What should I ask the client?"
                maxLength={450}
              />
              <button disabled={wait || !input.trim()} aria-label="Ask">
                <ArrowUp size={19} />
              </button>
            </div>
            <small>
              {ai
                ? "AI receives your masked question and step. Leave out private details."
                : "Local commands · Try “kya baaki hai?”"}
            </small>
          </form>
        </div>
      </dialog>
    </>
  );
}
