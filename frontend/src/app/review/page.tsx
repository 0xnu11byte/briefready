"use client";
import { useState, useEffect } from "react";
import { postJson } from "@/lib/api";

type Review = {
  document: string;
  expires: number;
  decision: string | null;
  note: string | null;
};
export default function ClientReview() {
  const [data, setData] = useState<Review>(),
    [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const token = location.hash.slice(1);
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
      await postJson("/api/reviews/answer", {
        token: location.hash.slice(1),
        decision,
        note,
      });
      setData({ ...data, decision, note });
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
              <p>{data.note}</p>
            </div>
          ) : (
            <>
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
                  disabled={busy}
                  onClick={() => respond("Approved")}
                >
                  Approve listed work
                </button>
                <button
                  className="action"
                  disabled={busy || !note.trim()}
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
