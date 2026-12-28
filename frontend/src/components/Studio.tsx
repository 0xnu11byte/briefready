import { Compare } from "./Clarity";
import { useEffect, useState, useRef } from "react";
import {
  analyseMessage,
  reconcileReply,
  recomputeOutputs,
  fetchHealth,
} from "@/lib/api";
import { review, selectChanges, type Proposal } from "@/lib/changeReview";
import { hints, health, estimate } from "@/lib/studio";
import type { Draft } from "./Workspace";
import { sections, documentText, type Terms } from "@/lib/delivery";
import "./studio.css";

export const example =
  "Hume cafe ke liye 5 pages ki website chahiye. Photos hum denge. Need a way to book tables. No online payments. Design modern hona chahiye.";
const reply =
  "Ab teen pages karo. Add Stripe payments. Just a booking request form.";
export function Demo({ take, paused }: { paused: boolean; take: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [step, go] = useState(0),
    [play, set] = useState(false),
    [slides, load] = useState<string[][]>([]),
    [err, error] = useState(""),
    [keep, choose] = useState(true);
  const [ask, question] = useState("");
  const seq = useRef(0);
  const launch = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const check = () => {
      if (location.hash === "#demo" && !modal.current?.open)
        launch.current?.click();
    };
    const timer = setTimeout(check, 0);
    window.addEventListener("hashchange", check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", check);
    };
  }, []);
  const titles = [
    "A message from Meera",
    "Check before sharing",
    "What she confirmed",
    "What to ask next",
    "A new reply",
    "Compare both requests",
    "Which changes belong?",
    "Your café brief",
  ];
  async function start() {
    const id = ++seq.current;
    go(0);
    set(!paused && !matchMedia("(prefers-reduced-motion: reduce)").matches);
    error("");
    load([]);
    question("");
    choose(true);
    modal.current?.showModal();
    try {
      const a = await analyseMessage({
        text: example,
        mode: "rules_only",
        project_type: "website",
      });
      if (id !== seq.current) return;
      const b = await reconcileReply({
        original_text: example,
        previous_decisions: a.decisions,
        reply_text: reply,
        mode: "rules_only",
        project_type: "website",
      });
      if (id !== seq.current) return;
      const changes = review(a.decisions, a.decisions, b);
      const output = async (accept: boolean) => {
        const decisions = selectChanges(
          a.decisions,
          b.decisions,
          Object.fromEntries(
            changes.map((c) => [
              c.after.id,
              c.extra && !accept ? "keep" : "apply",
            ]),
          ),
        );
        const r = await recomputeOutputs({
          decisions,
          original_text: example,
          project_type: "website",
        });
        return [
          ...r.brief.confirmed_deliverables,
          ...r.brief.confirmed_exclusions,
        ].map((d) => d.label);
      };
      const [basic, more] = await Promise.all([output(false), output(true)]);
      if (id === seq.current)
        load([
          [],
          [],
          a.decisions
            .filter((d) => d.status.startsWith("Confirmed"))
            .map((d) => d.summary),
          a.questions.slice(0, 3).map((q) => q.question),
          [reply],
          changes.map(
            (c) =>
              c.after.title +
              " · " +
              (c.before?.summary || "New") +
              " → " +
              c.after.summary +
              (c.extra ? " · approval needed" : ""),
          ),
          [],
          basic,
          more,
        ]);
    } catch {
      if (id === seq.current) {
        error(
          "The live demo could not reach the service. Retry or use the example in the editor.",
        );
        set(false);
      }
    }
  }
  const waiting = step >= 2 && !slides.length;
  useEffect(() => {
    if (!play || step === 7 || waiting) return;
    const timer = setTimeout(() => go(step + 1), step === 6 ? 12000 : 8000);
    return () => clearTimeout(timer);
  }, [step, play, waiting]);
  return (
    <>
      <button
        className="vlaunch"
        onClick={() => document.getElementById("raw-client-message")?.focus()}
      >
        Start with your message
      </button>
      <button className="vlaunch" ref={launch} onClick={start}>
        Explore in 60 seconds →
      </button>
      <dialog
        className="vmodal"
        ref={modal}
        onClose={() => {
          if (location.hash === "#demo")
            window.history.replaceState(
              null,
              "",
              location.pathname + location.search,
            );
          seq.current++;
          set(false);
        }}
      >
        <div className="v3">
          <small>LIVE DEMO · {step + 1} / 8 · Fictional data only</small>
          <progress max={8} value={step + 1} />
          <div className="scene4" key={step}>
            <svg width="62" height="62" viewBox="0 0 72 72" aria-hidden>
              <circle cx="36" cy="36" r="35" fill="#ffdea4" />
              <path
                d="M7 60 Q17 40 17 25 Q20 0 46 10 Q60 14 57 36 L65 60Z"
                fill="#412e36"
              />
              <path d="M13 65Q35 38 59 65Q36 79 13 65" fill="#008574" />
              <ellipse cx="36" cy="34" rx="17" ry="19" fill="#ce8052" />
              <path
                d="M17 36 Q17 6 37 10 Q55 10 56 31 L39 20 Q33 30 17 36"
                fill="#412e36"
              />
              <circle cx="30" cy="35" r="1.8" />
              <circle cx="44" cy="35" r="1.8" />
              <path
                d="M32 42Q38 47 42 41"
                fill="none"
                stroke="#572c27"
                strokeWidth="2"
              />
            </svg>
            <h2>{titles[step]}</h2>
          </div>
          {step === 3 && !waiting && !err && (
            <div className="choice4">
              <b>Which question would you send first?</b>
              <div>
                <button
                  aria-pressed={ask === "form"}
                  onClick={() => {
                    set(false);
                    question("form");
                  }}
                >
                  Form or instant booking?
                </button>
                <button
                  aria-pressed={ask === "colour"}
                  onClick={() => {
                    set(false);
                    question("colour");
                  }}
                >
                  Which colour?
                </button>
              </div>
              {ask && (
                <p>
                  {ask === "form"
                    ? "A form lets the café call back. Instant booking needs live availability."
                    : "Colour matters for design. Ask about availability before pricing the booking work."}
                </p>
              )}
            </div>
          )}
          {step === 7 && !err && (
            <p className="bubble4">
              {keep
                ? "Stripe stays outside this quote."
                : "Stripe included in this simulated approval."}{" "}
              Check the brief below, then try your own message.
            </p>
          )}
          {err ? (
            <>
              <p>{err}</p>
              <button onClick={start}>Retry demo</button>
            </>
          ) : waiting ? (
            <p role="status">Waiting for the live API…</p>
          ) : step === 0 ? (
            <>
              <p className="bubble4">
                {example
                  .split(/(5 pages|book tables|modern)/)
                  .map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t))}
              </p>
              {hints(example).map((h) => (
                <p className="vline" key={h.label}>
                  <b>{h.quote}</b> · {h.label}
                </p>
              ))}
            </>
          ) : step === 1 ? (
            <p>
              This sample has no contact details. For your own chat, check the
              masked preview before sending it.
            </p>
          ) : step === 6 ? (
            <>
              <p>
                Use the new page count and form. For this simulation, has Meera
                agreed to the extra work?
              </p>
              <button
                aria-pressed={keep}
                onClick={() => {
                  choose(true);
                  set(false);
                }}
              >
                Keep payments out
              </button>
              <button
                aria-pressed={!keep}
                onClick={() => {
                  choose(false);
                  set(false);
                }}
              >
                Assume she approved Stripe
              </button>
            </>
          ) : (
            slides[step === 7 && !keep ? 8 : step]?.map((line, i) => (
              <p className={step === 4 ? "bubble4" : "vline"} key={i}>
                {line}
              </p>
            ))
          )}
          <div className="vrow">
            <button
              disabled={!step}
              onClick={() => {
                set(false);
                go(step - 1);
              }}
            >
              Back
            </button>
            {step < 7 && (
              <>
                <button disabled={!!err} onClick={() => set(!play)}>
                  {play ? "Pause" : "Play"}
                </button>
                <button
                  disabled={waiting || !!err}
                  onClick={() => {
                    set(false);
                    go(step + 1);
                  }}
                >
                  Next
                </button>
              </>
            )}
            <button onClick={() => modal.current?.close()}>Exit demo</button>
          </div>
          {step === 7 && (
            <button
              className="vmain"
              onClick={() => {
                modal.current?.close();
                document.getElementById("raw-client-message")?.focus();
              }}
            >
              Try your own message →
            </button>
          )}
          <button
            className={step === 7 ? "" : "vmain"}
            onClick={() => {
              modal.current?.close();
              take();
            }}
          >
            Take over from the original message
          </button>
        </div>
      </dialog>
    </>
  );
}

export function Live({
  text,
  restore,
  online,
  ready,
}: {
  text: string;
  restore: (s: string) => void;
  online: boolean | null;
  ready: (h: Awaited<ReturnType<typeof fetchHealth>>) => void;
}) {
  const [saved, save] = useState(""),
    [on, toggle] = useState(false),
    [msg, say] = useState(""),
    [network, net] = useState(true);
  const key = "briefready.recovery.3";
  useEffect(() => {
    try {
      save(localStorage.getItem(key) || "");
    } catch {
      say("Local recovery unavailable.");
    }
    const sync = () => net(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  useEffect(() => {
    if (on)
      try {
        localStorage.setItem(key, text);
        save(text);
      } catch {
        say("Cannot store this draft.");
        toggle(false);
      }
  }, [text, on]);
  const found = hints(text);
  return (
    <div className="v3 vsmall" data-live={!!text.trim()}>
      {text.trim() && (
        <>
          <b>Live clues · on this device</b>
          <p>Preliminary only. Check the full review before quoting.</p>
          {!found.length && (
            <p>No quick matches yet. Review the wording after analysis.</p>
          )}
          <div className="vrow clues4">
            {found.map((h) => (
              <span key={h.label}>
                <strong>{h.quote}</strong>
                <i aria-hidden="true">→</i>
                {h.label}
              </span>
            ))}
          </div>
        </>
      )}
      {(!network || online === false) && (
        <button
          onClick={() =>
            fetchHealth()
              .then((h) => {
                ready(h);
                say("Service ready. Retry your request.");
              })
              .catch(() => say("Still unavailable. You can keep writing."))
          }
        >
          {network ? "Check connection again" : "Offline · retry connection"}
        </button>
      )}
      <label>
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => {
            if (
              e.target.checked &&
              saved &&
              saved !== text &&
              !confirm("Replace your saved draft?")
            )
              return;
            toggle(e.target.checked);
            if (!e.target.checked)
              try {
                localStorage.removeItem(key);
                save("");
              } catch {
                say("Clear site data to remove the copy.");
              }
          }}
        />{" "}
        Save unmasked text on this device for recovery
      </label>
      {!on && saved && (
        <>
          <button
            onClick={() => {
              if (!text || confirm("Replace current text?")) restore(saved);
            }}
          >
            Recover draft
          </button>
          <button
            onClick={() => {
              try {
                localStorage.removeItem(key);
                save("");
              } catch {
                say("Clear site data to remove the copy.");
              }
            }}
          >
            Forget draft
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}

export function Quote({
  items,
  update,
}: {
  items: Proposal[];
  update?: (t: Terms) => void;
}) {
  const [rate, R] = useState(""),
    [day, D] = useState("8"),
    [lines, L] = useState(() =>
      items.filter((i) => i.extra).map((i) => ({ name: i.after.title, h: "" })),
    ),
    [draft, M] = useState<string | null>(null),
    [status, S] = useState("");
  const calc = estimate(
    +rate,
    lines.map((l) => +l.h),
    +day,
  );
  const cost = "₹" + calc?.cost.toLocaleString("en-IN"),
    time = calc?.days + " working day(s)";
  function reset() {
    M(null);
    S("");
  }
  return (
    <details className="v3">
      <summary>Estimate extra work · {lines.length} items</summary>
      <p>
        Enter your own figures. Review the list before sharing. No automatic
        billing.
      </p>
      <div className="vrow">
        <label>
          ₹ per hour{" "}
          <input
            type="number"
            min="0"
            value={rate}
            onChange={(e) => {
              reset();
              R(e.target.value);
            }}
          />
        </label>
        <label>
          Hours per day{" "}
          <input
            type="number"
            min="1"
            max="24"
            value={day}
            onChange={(e) => {
              reset();
              D(e.target.value);
            }}
          />
        </label>
      </div>
      {lines.map((l, i) => (
        <div className="vrow" key={i}>
          <input
            aria-label={"Task " + (i + 1)}
            value={l.name}
            onChange={(e) => {
              reset();
              L(
                lines.map((t) =>
                  t === l ? { ...t, name: e.target.value } : t,
                ),
              );
            }}
          />
          <input
            type="number"
            aria-label={"Hours " + (i + 1)}
            placeholder="Hours"
            min="0"
            value={l.h}
            onChange={(e) => {
              reset();
              L(lines.map((t) => (t === l ? { ...t, h: e.target.value } : t)));
            }}
          />
          {calc && <b>₹{(+rate * +l.h).toFixed(2)}</b>}
          <button
            onClick={() => {
              reset();
              L(lines.filter((t) => t !== l));
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        onClick={() => {
          reset();
          L([...lines, { name: "", h: "" }]);
        }}
      >
        + Add task
      </button>
      {calc && lines.every((l) => l.name.trim()) ? (
        <>
          <p>
            <strong>
              {cost} · {calc.hours} hours · {time}
            </strong>
          </p>
          <Compare cost={calc.cost} days={calc.days} />
          <button
            onClick={() =>
              M(
                "Hi, adding " +
                  lines.map((l) => l.name + " (" + l.h + " hours)").join(", ") +
                  " would cost an additional " +
                  cost +
                  " and take about " +
                  time +
                  ". Please confirm the cost and timeline before I proceed.",
              )
            }
          >
            Generate change request
          </button>
          {update && (
            <button
              onClick={() => {
                if (
                  confirm(
                    "Replace the proposed cost and delivery impact in your brief?",
                  )
                ) {
                  update({ cost, time });
                  S("Proposed terms updated.");
                }
              }}
            >
              Use estimate in brief
            </button>
          )}
        </>
      ) : (
        <p>Enter a positive rate, hours and task names to calculate.</p>
      )}
      {draft !== null && (
        <>
          <textarea
            aria-label="Change request"
            rows={4}
            value={draft}
            onChange={(e) => {
              M(e.target.value);
              S("");
            }}
          />
          <button
            disabled={!draft.trim()}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(draft);
                S("Copied");
              } catch {
                S("Select the message and copy manually.");
              }
            }}
          >
            Copy change request
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </details>
  );
}
export function Pulse({
  d,
  report,
  update,
}: {
  d: Draft;
  report: boolean;
  update: (t: Terms) => void;
}) {
  const h = health(d.decisions),
    next = h.blockers[0] || h.open[0];
  const latest = d.log.filter(
    (x, i) => !d.log.slice(i + 1).some((y) => y.after.id === x.after.id),
  );
  const extra = latest.filter((x) => x.extra && x.choice !== "keep");
  const unchecked = d.notAssessed.length + d.replyNotAssessed.length;
  function downloadReport() {
    const text = [
      "BriefReady · Internal project report",
      h.settled +
        "/" +
        d.decisions.length +
        " decisions settled · " +
        h.blockers.length +
        " priority gaps",
      "Coverage does not imply client approval.",
      ...h.open.map((x) => x.status + " · " + x.title),
      ...[...d.notAssessed, ...d.replyNotAssessed].map(
        (x) => "Check manually · " + x,
      ),
      "",
      documentText(
        d.brief.project_title,
        sections(d.brief, d.questions, d.log, d.terms),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    link.download = "BriefReady-internal-report.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  return (
    <>
      <section className="v3">
        <small>
          {report ? "PROJECT REPORT" : "SCOPE HEALTH"} · {h.settled}/
          {d.decisions.length} decisions settled
        </small>
        <h3>
          {h.score}% settled · {h.open.length} open · {h.blockers.length}{" "}
          priority
        </h3>
        <progress max={100} value={h.score} />
        <p>
          {next
            ? "Next · " +
              (d.questions.find((q) => q.decision_id === next.id)?.question ||
                "Check " + next.title)
            : "Review the final wording before sending."}
        </p>
        {!!unchecked && (
          <p>
            {unchecked} unassessed passage(s) outside this score. Review
            manually.
          </p>
        )}
        {report && (
          <button onClick={downloadReport}>Download internal report</button>
        )}
        <details>
          <summary>Breakdown and change history</summary>
          <p>
            Confirmed work and exclusions divided by all decisions. This
            measures coverage, not client approval.
          </p>
          <p>
            {d.decisions.filter((x) => x.status === "Unclear").length} unclear ·{" "}
            {d.decisions.filter((x) => x.status === "Missing").length} missing ·{" "}
            {d.log.filter((x) => x.conflict && x.choice === "apply").length}{" "}
            conflicts updated · {extra.length} extra items under consideration
            or accepted · {latest.filter((x) => x.choice === "ask").length}{" "}
            deferred
          </p>
          <p>
            Proposed cost · {d.terms.cost || "Unset"} · Delivery impact ·{" "}
            {d.terms.time || "Unset"}
          </p>
          <ol className="vtrail">
            <li>Original request · {d.initial.length} decisions</li>
            {d.log.map((x, i) => (
              <li key={i}>
                <b>
                  Reply {x.round} · {x.after.title} ·{" "}
                  {x.choice === "ask"
                    ? "Ask client"
                    : x.choice === "keep"
                      ? "Kept original"
                      : "Applied"}
                </b>
                <p>
                  {x.before?.summary || "New"} → {x.after.summary}
                </p>
                <q>{x.after.evidence_quote}</q>
              </li>
            ))}
          </ol>
        </details>
      </section>
      {report && (
        <Quote
          key={d.maskedText + d.log.length}
          items={extra}
          update={update}
        />
      )}
    </>
  );
}
