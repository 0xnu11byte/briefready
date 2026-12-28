"use client";
import { useState, useEffect } from "react";
import { listed } from "@/lib/studio";
import { postJson } from "@/lib/api";

type Review = {
  document: string;
  answered?: number;
  expires: number;
  decision: string | null;
  note: string | null;
};
export default function ClientReview() {
  const [data, setData] = useState<Review>(),
    [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false);
  const [feedback, change] = useState<
    Record<number, { action: string; comment: string }>
  >({});
  const items = Object.entries(feedback)
    .filter(([, x]) => x.action)
    .map(([i, x]) => ({ index: +i, ...x }));
  const unresolved = items.some((x) =>
    ["Question", "Change"].includes(x.action),
  );
  const incomplete = items.some(
    (x) => x.action !== "Approve" && !x.comment.trim(),
  );
  const [token, setToken] = useState("");
  useEffect(() => {
    const token = location.hash.slice(1);
    setToken(token);
    if (!token) {
      setError("Open the complete link from your project manager.");
      return;
    }
    postJson<Review>("/api/reviews/read", { token })
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  async function respond(decision: string) {
    if (
      !data ||
      !confirm("Submit this response? You can respond once to this version.")
    )
      return;
    setBusy(true);
    setError("");
    try {
      const result = await postJson<{ note: string; answered: number }>(
        "/api/reviews/answer",
        {
          token,
          items,
          decision,
          note,
        },
      );
      setData({
        ...data,
        decision,
        note: result.note ?? note,
        answered: result.answered,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-10">
      <div className="journey">
        <b>BriefReady · Client review</b>
        <h1 className="mt-3 text-3xl font-bold">Check the proposed work</h1>
        <p>
          Approval covers the listed work only. Open items still need answers.
        </p>
      </div>
      {!data && !error && <p role="status">Opening review…</p>}
      {data && (
        <div className="panel mt-4">
          <p>
            Review expires {new Date(data.expires * 1000).toLocaleDateString()}
          </p>
          <article className="my-6 whitespace-pre-wrap break-words border-y py-5 leading-7">
            {data.document}
          </article>
          {data.decision ? (
            <div role="status">
              <b>Response recorded · {data.decision}</b>
              <p className="whitespace-pre-wrap break-words">{data.note}</p>
              {data.answered && new Date(data.answered * 1000).toLocaleString()}
            </div>
          ) : (
            <>
              {listed(data.document).length > 0 && (
                <details className="mb-5">
                  <summary className="cursor-pointer font-bold">
                    Review individual items
                  </summary>
                  <p>
                    Optional. Flag a question or change before sending one
                    response for this copy.
                  </p>
                  {listed(data.document).map((label, i) => {
                    const item = feedback[i] || { action: "", comment: "" };
                    return (
                      <fieldset key={i} className="my-4 border-t py-3">
                        <legend className="break-words">{label}</legend>
                        <select
                          className="w-full rounded-xl border p-3"
                          aria-label={"Response for " + label}
                          value={item.action}
                          onChange={(e) =>
                            change({
                              ...feedback,
                              [i]: { action: e.target.value, comment: "" },
                            })
                          }
                        >
                          <option value="">No individual response</option>
                          {["Approve", "Change", "Question", "Comment"].map(
                            (x) => (
                              <option key={x}>{x}</option>
                            ),
                          )}
                        </select>
                        {item.action && (
                          <textarea
                            aria-label={"Comment for " + label}
                            className="mt-2 w-full rounded-xl border p-3"
                            placeholder={
                              item.action === "Approve"
                                ? "Optional note"
                                : "Describe your request"
                            }
                            maxLength={350}
                            value={item.comment}
                            onChange={(e) =>
                              change({
                                ...feedback,
                                [i]: { ...item, comment: e.target.value },
                              })
                            }
                          />
                        )}
                      </fieldset>
                    );
                  })}
                </details>
              )}
              {incomplete && <p role="status">Describe each flagged item.</p>}
              {unresolved && <p>Use Request changes to send open questions.</p>}
              <label>
                Questions or requested changes
                <textarea
                  maxLength={1200}
                  className="mt-2 w-full rounded-xl border p-3"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <p className="my-3 text-sm">
                Anyone with this link can see this copy and response. Submit
                once. This is feedback, not a verified signature.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="action primary"
                  disabled={busy || unresolved || incomplete}
                  onClick={() => respond("Approved")}
                >
                  Approve listed work
                </button>
                <button
                  className="action"
                  disabled={
                    busy ||
                    incomplete ||
                    (!note.trim() && !items.some((i) => i.action !== "Approve"))
                  }
                  onClick={() => respond("Changes requested")}
                >
                  Request changes
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
