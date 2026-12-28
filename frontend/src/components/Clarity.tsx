import { useEffect, useRef, useState } from "react";
import type { Decision, DependencyItem } from "@/lib/types";
import { documentText, sections, type Terms } from "@/lib/delivery";
import type { Draft, Link } from "./Workspace";
import { Orbit, CornerDownRight, Clock3 } from "lucide-react";

export function copyOf(d: Draft) {
  return documentText(
    d.brief.project_title,
    sections(d.brief, d.questions, d.log, d.terms),
  );
}
export function statusOf(d: Draft, links: Link[]) {
  const match = links.find(
    (l) => l.document === copyOf(d) && l.expires > Date.now() / 1000,
  );
  return match
    ? match.decision || "Awaiting response"
    : "No active review for this copy";
}
export type Moment = {
  at: number;
  reason: string;
  chat: string;
  rows: Decision[];
  doc: string;
  terms: Terms;
  status: string;
};
export function capture(d: Draft, links: Link[], reason: string): Moment {
  return {
    at: Date.now(),
    reason,
    chat: [d.maskedText, ...d.replyTexts].join("\n\n↳ "),
    rows: d.decisions,
    doc: copyOf(d),
    terms: d.terms,
    status: statusOf(d, links),
  };
}
export function MapView({
  rows,
  links = [],
  jump,
}: {
  rows: Decision[];
  links?: DependencyItem[];
  jump?: (id: string) => void;
}) {
  const [pick, set] = useState("");
  const current =
    rows.find((x) => x.id === pick) ??
    rows.find((x) => x.is_critical_blocker) ??
    rows[0];
  const dependency = links.find((x) => x.decision_id === current?.id);
  if (!current) return null;
  return (
    <div className="tree4">
      <b>
        <Orbit size={18} /> Project scope
      </b>
      <div className="limbs4">
        {["Confirmed", "Confirmed exclusion", "Unclear", "Missing"].map(
          (status, i) => {
            const list = rows.filter((x) => x.status === status);
            return (
              <div key={status} data-kind={i}>
                <strong>
                  {["Included", "Excluded", "Unclear", "Missing"][i]} ·{" "}
                  {list.length}
                </strong>
                {list.map((x) => (
                  <button
                    key={x.id}
                    aria-pressed={current.id === x.id}
                    onClick={() => set(x.id)}
                  >
                    {x.title}
                  </button>
                ))}
              </div>
            );
          },
        )}
      </div>
      <article aria-live="polite">
        <b>
          {current.title} · {current.status}
        </b>
        <p>{current.summary}</p>
        {current.status !== "Missing" && <q>{current.evidence_quote}</q>}
        {dependency && (
          <>
            <p>{dependency.why_it_matters}</p>
            {dependency.branches.map((v, i) => (
              <p key={i}>
                <CornerDownRight size={14} /> {v.label} · {v.scope_impact}
              </p>
            ))}
          </>
        )}
        {jump && (
          <button onClick={() => jump(current.id)}>Inspect decision →</button>
        )}
      </article>
    </div>
  );
}
export function TimeMachine({
  d,
  links,
  versions,
}: {
  d: Draft;
  links: Link[];
  versions: { at: number; draft: Draft }[];
}) {
  const [index, set] = useState<number | null>(null);
  const frames = [
    ...(d.history || []),
    ...versions.map((v) => ({
      ...capture(v.draft, [], "Saved version"),
      at: v.at,
      status: v.draft.atSave || "Response not recorded",
    })),
  ].sort((a, b) => a.at - b.at);
  const all = [...frames, capture(d, links, "Current draft")];
  const i = Math.min(index ?? frames.length, frames.length),
    f = all[i],
    prev = all[i - 1];
  const diff = f.rows.filter(
    (x) =>
      prev &&
      !prev.rows.some(
        (y) =>
          y.id === x.id && y.status === x.status && y.summary === x.summary,
      ),
  );
  return (
    <details className="v3 machine4">
      <summary>
        <Clock3 size={17} /> Project time machine · {all.length}{" "}
        {frames.length ? "moments" : "moment"}
      </summary>
      <p>Read-only replay. Save a version or review a reply to add a point.</p>
      <input
        type="range"
        aria-valuetext={f.reason}
        aria-label="Project history"
        min={0}
        max={frames.length}
        value={i}
        disabled={!frames.length}
        onChange={(e) =>
          set(+e.target.value === frames.length ? null : +e.target.value)
        }
      />
      <div className="vrow">
        <button disabled={!i} onClick={() => set(i - 1)}>
          ← Earlier
        </button>
        <button disabled={i === frames.length} onClick={() => set(null)}>
          Latest
        </button>
        <small>
          {i + 1} / {all.length} ·{" "}
          {i === frames.length ? "Now" : new Date(f.at).toLocaleString()}
        </small>
      </div>
      <h3>{f.reason}</h3>
      <p>
        Proposed extra · {f.terms.cost || "Unset"} · {f.terms.time || "Unset"} ·{" "}
        {f.status}
      </p>
      <details>
        <summary>Why did this change?</summary>
        {!prev ? (
          <p>First available record.</p>
        ) : (
          <>
            {diff.map((x) => (
              <p key={x.id}>
                {x.title} ·{" "}
                {prev.rows.find((y) => y.id === x.id)?.summary || "New"} →{" "}
                {x.summary} · {x.evidence_quote}
              </p>
            ))}
            {!diff.length && (
              <p>
                Decision values are unchanged. Compare the copy, terms and
                feedback.
              </p>
            )}
            <p>
              Previous terms · {prev.terms.cost || "Unset"} /{" "}
              {prev.terms.time || "Unset"}
            </p>
          </>
        )}
      </details>
      <div className="replay4">
        <div>
          <b>Conversation</b>
          <pre>{f.chat}</pre>
        </div>
        <div>
          <b>Document</b>
          <pre>{f.doc}</pre>
        </div>
      </div>
      <MapView key={i} rows={f.rows} />
    </details>
  );
}
export function Compare({ cost, days }: { cost: number; days: number }) {
  const [price, P] = useState(""),
    [duration, D] = useState(""),
    [include, I] = useState(true);
  return (
    <div className="compare4">
      <p>Compare a scenario · separate from approval</p>
      <div className="vrow">
        <label>
          Original ₹{" "}
          <input
            type="number"
            min="0"
            value={price}
            onChange={(e) => P(e.target.value)}
          />
        </label>
        <label>
          Original days{" "}
          <input
            type="number"
            min="0"
            value={duration}
            onChange={(e) => D(e.target.value)}
          />
        </label>
      </div>
      <label>
        <input
          type="checkbox"
          checked={include}
          onChange={(e) => I(e.target.checked)}
        />{" "}
        Simulate including this work
      </label>
      {[price, duration].map((x, i) => {
        if (!x || +x < 0 || !Number.isFinite(+x)) return null;
        const total = +x + (include ? (i ? days : cost) : 0);
        const fmt = (a: number) =>
          i
            ? +a.toFixed(2) + " days"
            : "₹" + a.toLocaleString("en-IN", { maximumFractionDigits: 2 });
        return (
          <div key={i}>
            <p>
              {fmt(+x)} → <b>{fmt(total)}</b>
            </p>
            <div className="bar4">
              <div style={{ width: 100 * (total ? +x / total : 1) + "%" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
export function Tools({
  go,
  max,
  paused,
  dark,
  set,
}: {
  dark: boolean;
  set: (value: boolean) => void;
  go: (step: 1 | 2 | 3 | 4) => void;
  max: number;
  paused: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open],.processing")
      ) {
        e.preventDefault();
        dialog.current?.showModal();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      <button
        title="Open commands"
        className="cmd4"
        onClick={() => dialog.current?.showModal()}
        aria-label="Commands"
      >
        Ctrl K
      </button>
      <dialog ref={dialog} className="vmodal" aria-label="Commands">
        <div className="v3">
          <small>WORKSPACE · {paused ? "Still" : "Motion"}</small>
          <h3>Jump to a step</h3>
          {(["Message", "Review", "Your brief", "Reply"] as const).map(
            (name, i) => (
              <button
                key={name}
                disabled={i >= max}
                onClick={() => {
                  dialog.current?.close();
                  go((i + 1) as 1 | 2 | 3 | 4);
                }}
              >
                {name}
              </button>
            ),
          )}
          <button onClick={() => set(!dark)}>
            {dark ? "Light" : "Dark"} reading panels
          </button>
          <button onClick={() => dialog.current?.close()}>Done</button>
        </div>
      </dialog>
    </>
  );
}
