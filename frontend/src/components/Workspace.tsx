import { useEffect, useState, useRef } from "react";
import type {
  Decision,
  ReadinessCheck,
  DependencyItem,
  ProjectType,
  ReconcileChange,
} from "@/lib/types";
import type { Output } from "@/lib/merge";
import type { LogEntry } from "@/lib/changeReview";
import { postJson } from "@/lib/api";
import { sections, documentText, pdf, word, type Terms } from "@/lib/delivery";
import {
  FolderOpen,
  FileDown,
  History,
  Send,
  Save,
  CheckCircle2,
} from "lucide-react";

export type Link = {
  client: string;
  owner: string;
  expires: number;
  document: string;
  decision?: string;
  note?: string;
  answered?: number;
};
export type Draft = Output & {
  modeUsed: "rules_only" | "hybrid";
  maskedText: string;
  projectType: ProjectType;
  decisions: Decision[];
  readiness: ReadinessCheck;
  dependencyMap: DependencyItem[];
  notAssessed: string[];
  initial: Decision[];
  baseline: Output;
  replyTexts: string[];
  replyNotAssessed: string[];
  changes: ReconcileChange[];
  log: LogEntry[];
  terms: Terms;
};
type Version = { at: number; draft: Draft };
type Project = {
  id: string;
  latest: Version;
  versions: Version[];
  links: Link[];
};
const key = "briefready.workspace.2";
function stamp(n: number) {
  return new Date(n).toLocaleString();
}
export function useProjects(draft: Draft | null, restore: (d: Draft) => void) {
  const [projects, setProjects] = useState<Project[]>([]),
    [id, select] = useState(""),
    [issue, warn] = useState("");
  const source = useRef<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      source.current = localStorage.getItem(key);
      const data = JSON.parse(source.current || "[]");
      if (!Array.isArray(data)) throw Error();
      setProjects(data);
    } catch {
      warn("Local storage unavailable. Export a copy before leaving.");
    }
  }, []);
  const current = projects.find((p) => p.id === id);
  function store(list: Project[]) {
    try {
      if (localStorage.getItem(key) !== source.current) {
        warn(
          "Projects changed in another tab. Export your edits before reloading.",
        );
        return false;
      }
      const next = JSON.stringify(list);
      localStorage.setItem(key, next);
      source.current = next;
      setProjects(list);
      warn("");
      return true;
    } catch {
      warn("Could not save. Free browser storage or download your brief.");
      return false;
    }
  }
  function save(version = false, links = current?.links || []) {
    if (!draft) return false;
    const project: Project = {
      id: id || crypto.randomUUID(),
      latest: { at: Date.now(), draft },
      versions: current?.versions || [],
      links,
    };
    if (version)
      project.versions = [project.latest, ...project.versions].slice(0, 12);
    if (!store([project, ...projects.filter((p) => p.id !== id)])) return false;
    select(project.id);
    return true;
  }
  const encoded = JSON.stringify(draft);
  const dirty =
    !!current && !!draft && JSON.stringify(current.latest.draft) !== encoded;
  useEffect(() => {
    if (!dirty) return;
    save();
    // Only observed draft edits trigger persistence. No input or unmasked map is stored.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, dirty, id]);
  function open(p: Project, v: Version) {
    if (draft && !current && !confirm("Leave the unsaved draft?")) return;
    if (v !== p.latest) {
      if (
        !confirm(
          "Restore this version? The current draft will remain in history.",
        )
      )
        return;
      const saved = {
        ...p,
        latest: { at: Date.now(), draft: v.draft },
        versions: [p.latest, ...p.versions].slice(0, 12),
      };
      if (!store([saved, ...projects.filter((x) => x.id !== p.id)])) return;
    }
    restore(v.draft);
    select(p.id);
    dialog.current?.close();
  }
  function remove(p: Project) {
    if (p.links.some((l) => l.expires > Date.now() / 1000)) {
      warn(
        "Revoke active review links in Your brief before deleting this project.",
      );
      return;
    }
    if (
      confirm("Delete this project and all its local versions?") &&
      store(projects.filter((x) => x.id !== p.id)) &&
      id === p.id
    )
      select("");
  }
  const dashboard = (
    <dialog aria-label="Saved projects" className="work-dialog" ref={dialog}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">Your projects</h2>
        <button className="action" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
      <p className="my-4 text-sm">
        Saved only in this browser. Anyone using this browser profile can open
        them. Clearing site data removes your projects and link controls.
      </p>
      {!projects.length && (
        <div className="rounded-xl bg-forest-50 p-5">
          Analyse a request, then choose <b>Save project</b> to keep a local
          draft.
        </div>
      )}
      {issue && <p role="alert">{issue}</p>}
      {projects.map((p) => (
        <div key={p.id} className="my-3 rounded-xl border p-4">
          <b className="break-words text-lg">
            {p.latest.draft.brief.project_title}
          </b>
          <p className="my-2 text-sm">
            {stamp(p.latest.at)} ·{" "}
            {p.latest.draft.brief.confirmed_deliverables.length} included ·{" "}
            {p.links.length} reviews
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className="action primary"
              onClick={() => open(p, p.latest)}
            >
              Resume project
            </button>
            <button className="action" onClick={() => remove(p)}>
              Delete
            </button>
          </div>
          {!!p.versions.length && (
            <details className="mt-4">
              <summary>Version history ({p.versions.length})</summary>
              {p.versions.map((v, i) => (
                <div key={i} className="mt-3 border-t pt-3">
                  <b>{stamp(v.at)}</b>
                  <details>
                    <summary>Compare with latest</summary>
                    {[
                      ["Earlier", v.draft, p.latest.draft],
                      ["Latest", p.latest.draft, v.draft],
                    ].map(([label, first, second]) => {
                      const lines = (d: Draft) =>
                        documentText(
                          d.brief.project_title,
                          sections(d.brief, d.questions, d.log, d.terms),
                        ).split("\n");
                      const other = new Set(lines(second as Draft));
                      return (
                        <p className="break-words" key={String(label)}>
                          {String(label)} ·{" "}
                          {lines(first as Draft)
                            .filter((l) => l && !other.has(l))
                            .join(" / ") || "No unique lines"}
                        </p>
                      );
                    })}
                  </details>
                  <p className="my-2 break-words text-sm">
                    {v.draft.brief.confirmed_deliverables
                      .map((r) => r.label)
                      .join(" · ")}
                  </p>
                  <button className="action" onClick={() => open(p, v)}>
                    Restore version
                  </button>
                </div>
              ))}
            </details>
          )}
        </div>
      ))}
    </dialog>
  );
  return {
    id,
    current,
    issue,
    save,
    dashboard,
    detach: () => {
      select("");
      warn("");
    },
    button: (
      <button className="action" onClick={() => dialog.current?.showModal()}>
        <FolderOpen size={16} />
        Projects ({projects.length})
      </button>
    ),
    control: draft && (
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
        <button className="action" onClick={() => save(true)}>
          {current ? <History size={16} /> : <Save size={16} />}
          {current ? "Save version" : "Save project"}
        </button>
        <span role="status">
          {issue ||
            (current
              ? "Autosaved on this device · " +
                current.versions.length +
                " versions"
              : "Save to enable local recovery. Only use a private device.")}
        </span>
      </div>
    ),
  };
}

export function Handoff({
  draft,
  workspace,
  update,
  reply,
  setLocked,
}: {
  setLocked: (active: boolean) => void;
  draft: Draft;
  workspace: ReturnType<typeof useProjects>;
  update: (t: Terms) => void;
  reply: (note: string) => void;
}) {
  const { brief: b, questions, terms, log } = draft;
  const groups = sections(b, questions, log, terms),
    text = documentText(b.project_title, groups);
  const links = workspace.current?.links || [];
  const [feedback, say] = useState(""),
    [busy, lock] = useState(false),
    [checked, check] = useState("");
  const open = b.to_be_confirmed.length;
  const prompts =
    groups.find((g) => g.title === "Questions for the client")?.lines || [];
  async function run(fn: () => Promise<void>) {
    setLocked(true);
    lock(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say((e as Error).message || "Could not finish. Please retry.");
    } finally {
      lock(false);
      setLocked(false);
    }
  }
  async function create() {
    const copy = await postJson<Link>("/api/reviews/create", {
      document: text,
    });
    if (!workspace.save(true, [{ ...copy, document: text }, ...links])) {
      await postJson("/api/reviews/revoke", { token: copy.owner });
      throw Error("Could not save the link. Free local storage first.");
    }
    check("");
    say("Link created. Copy it below and send it privately.");
  }
  async function manage(link: Link, revoke = false) {
    if (revoke && !confirm("Delete the shared copy and disable this link?"))
      return;
    const res = await postJson<Pick<Link, "decision" | "note" | "answered">>(
      "/api/reviews/" + (revoke ? "revoke" : "read"),
      { token: link.owner },
    ).catch((e) => {
      if (e.status === 404) return null;
      throw e;
    });
    const list =
      revoke || !res
        ? links.filter((x) => x !== link)
        : links.map((x) => (x === link ? { ...x, ...res } : x));
    if (!workspace.save(false, list))
      throw Error("Could not save status locally. Check storage and refresh.");
    say(
      !res
        ? "Review unavailable. Removed local link."
        : revoke
          ? "Link revoked."
          : res.decision || "No response yet.",
    );
  }
  return (
    <section className="panel handoff mb-5" aria-label="Delivery">
      <div className="flex items-center gap-2 text-lg font-bold">
        <CheckCircle2 size={20} />
        Your draft is ready
      </div>
      <p className="my-2 text-sm">
        {b.confirmed_deliverables.length} included · {open} open ·{" "}
        {prompts.length} client questions.{" "}
        {open
          ? "Send questions before quoting."
          : "Check the details before sharing."}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          disabled={busy}
          className="action primary"
          onClick={() => run(() => pdf(b.project_title, groups))}
        >
          <FileDown size={16} />
          Download PDF
        </button>
        <button
          disabled={busy}
          className="action"
          onClick={() => run(() => word(b.project_title, groups))}
        >
          Download DOCX
        </button>
        <button
          className="action"
          onClick={() =>
            run(async () => {
              await navigator.clipboard.writeText(prompts.join("\n"));
              say("Questions copied.");
            })
          }
          disabled={!prompts.length || busy}
        >
          Copy client questions
        </button>
      </div>
      <details className="mt-4">
        <summary className="font-semibold">
          Change report, costs &amp; client approval
        </summary>
        <div className="my-3 grid gap-3 sm:grid-cols-2">
          {(["cost", "time"] as const).map((f) => (
            <label key={f} className="text-sm">
              {f === "cost" ? "Additional cost" : "Delivery impact"}
              <input
                disabled={busy}
                maxLength={140}
                className="mt-1 w-full rounded-xl border p-3"
                placeholder={f === "cost" ? "e.g. ₹5,000" : "e.g. 2 extra days"}
                value={terms[f]}
                onChange={(e) => update({ ...terms, [f]: e.target.value })}
              />
            </label>
          ))}
        </div>
        {log.length > 0 && (
          <button
            className="action"
            onClick={() =>
              run(() =>
                pdf(
                  "Scope change report",
                  groups.filter((g) =>
                    /Change report|Proposed terms/.test(g.title),
                  ),
                ),
              )
            }
          >
            Download change report
          </button>
        )}
        <h3 className="mb-2 mt-4 font-bold">Preview the client copy</h3>
        <article className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-paper-100 p-4 text-sm leading-6">
          {text}
        </article>
        <p className="my-3 text-sm">
          Sharing sends this preview to the server. The link works for up to 7
          days. Anyone with the link can read it and reply once. Approval is
          feedback, not a verified signature. Your project and link controls
          will be saved on this browser.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={checked === text}
            onChange={(e) => check(e.target.checked ? text : "")}
          />
          I checked this copy and removed sensitive details.
        </label>
        <button
          className="action primary mt-3"
          disabled={busy || checked !== text}
          onClick={() => run(create)}
        >
          <Send size={16} />
          Create review link
        </button>
        {links.map((link) => {
          const url = location.origin + "/review#" + link.client;
          return (
            <div
              key={link.client}
              className="mt-4 rounded-xl border p-4 text-sm"
            >
              <b>
                {link.expires < Date.now() / 1000
                  ? "Expired"
                  : link.decision || "Awaiting response"}{" "}
                · {link.document === text ? "Current copy" : "Earlier copy"}
              </b>
              <p>
                Expires {stamp(link.expires * 1000)}{" "}
                {link.answered && " · Responded " + stamp(link.answered * 1000)}
              </p>
              {link.note && (
                <p className="my-2 whitespace-pre-wrap break-words">
                  {link.note}
                </p>
              )}
              <input
                aria-label="Private review link"
                readOnly
                value={url}
                className="my-2 w-full rounded-xl border p-2"
                onFocus={(e) => e.target.select()}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={busy}
                  className="action"
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(url);
                      say("Private link copied.");
                    })
                  }
                >
                  Copy link
                </button>
                <button
                  disabled={busy}
                  className="action"
                  onClick={() => run(() => manage(link))}
                >
                  Check response
                </button>
                {link.note && (
                  <button className="action" onClick={() => reply(link.note!)}>
                    Review client message
                  </button>
                )}
                <button
                  disabled={busy}
                  className="action"
                  onClick={() => run(() => manage(link, true))}
                >
                  Revoke
                </button>
              </div>
            </div>
          );
        })}
      </details>
      <p role="status" className="mt-2 text-sm">
        {busy ? "Working…" : feedback}
      </p>
    </section>
  );
}
