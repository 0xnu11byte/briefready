"use client";

import {
  ArrowRight,
  Clipboard,
  MessageSquareText,
  Globe2,
  ChevronDown,
  Boxes,
  EyeOff,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import type { AnalysisMode, MaskReplacement, ProjectType } from "@/lib/types";

interface MaskStepProps {
  samples?: React.ReactNode;
  clues?: React.ReactNode;
  rawText: string;
  onRawTextChange: (val: string) => void;
  projectType: ProjectType;
  onProjectTypeChange: (val: ProjectType) => void;
  mode: AnalysisMode;
  maskPreviewOpen: boolean;
  maskedText: string;
  onMaskedTextChange: (val: string) => void;
  replacements: MaskReplacement[];
  onPreviewMask: () => void;
  onAnalyse: () => void;
  isAnalysing: boolean;
  errorMessage: string | null;
  backendReachable: boolean | null;
  onSwitchToRulesOnly: () => void;
}

export function MaskStep({
  samples,
  clues,
  rawText,
  onRawTextChange,
  projectType,
  onProjectTypeChange,
  mode,
  maskPreviewOpen,
  maskedText,
  onMaskedTextChange,
  replacements,
  onPreviewMask,
  onAnalyse,
  isAnalysing,
  errorMessage,
  backendReachable,
  onSwitchToRulesOnly,
}: MaskStepProps) {
  const charCount = rawText.length;
  const overLimit = charCount > 10000;
  const maskedOverLimit = maskedText.length > 10000;

  const [pasteHint, hint] = useState("");
  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        hint("Clipboard is empty.");
        return;
      }
      if (!rawText || confirm("Replace your current message?"))
        onRawTextChange(text);
      hint("");
    } catch {
      document.getElementById("raw-client-message")?.focus();
      hint("Paste directly into the box.");
    }
  }
  const detected = /[\u0900-\u097F]/.test(rawText)
    ? /[a-z]/i.test(rawText)
      ? "Hindi + English"
      : "Hindi"
    : /\b(hai|hum|karo|aur|nahi|chahiye|hume|mujhe|denge|jaldi|paanch|abhi)\b/i.test(
          rawText,
        )
      ? "Hinglish"
      : "English or other";
  return (
    <section className="intake" aria-labelledby="step-1-heading">
      <div className="composer">
        <div className="compose-top">
          <label id="step-1-heading" htmlFor="raw-client-message">
            <MessageSquareText size={19} />
            Client message
          </label>
          <div className="type-select">
            {projectType === "website" ? (
              <Globe2 size={15} />
            ) : (
              <Boxes size={15} />
            )}
            <select
              aria-label="Project type"
              value={projectType}
              onChange={(e) =>
                onProjectTypeChange(e.target.value as ProjectType)
              }
            >
              <option value="website">Website</option>
              <option value="small_software">Software</option>
            </select>
            <ChevronDown size={15} />
          </div>
        </div>
        <div className="draft-input">
          <textarea
            id="raw-client-message"
            aria-describedby="draft-help"
            rows={4}
            value={rawText}
            onChange={(e) => {
              hint("");
              onRawTextChange(e.target.value);
            }}
            placeholder="Paste a client’s email, WhatsApp message or notes here…"
          />
          <div
            className="input-meta"
            onClick={(e) => {
              if ((e.target as Element).closest(".samples4 button"))
                e.currentTarget
                  .querySelector("details")
                  ?.removeAttribute("open");
            }}
          >
            <button type="button" onClick={paste}>
              <Clipboard size={15} />
              Paste
            </button>
            {samples}
            <span role="status">
              {pasteHint || (rawText.trim() ? "Detected · " + detected : "")}
            </span>
            <span className={overLimit ? "limit" : ""}>
              {charCount.toLocaleString("en-US")} / 10,000
            </span>
          </div>
        </div>
        {clues}
        {overLimit && (
          <p role="alert" className="limit">
            Shorten the request to 10,000 characters.
          </p>
        )}
        <div className="compose-bottom">
          <p id="draft-help">
            <Lock size={15} />
            Hide emails, phone numbers and links before analysis.
          </p>
          <button
            type="button"
            className="proceed"
            onClick={onPreviewMask}
            disabled={!rawText.trim() || overLimit}
          >
            Check privacy <ArrowRight size={18} />
          </button>
        </div>
      </div>
      {/* Privacy preview Card */}
      {maskPreviewOpen && (
        <div
          id="mask-preview-panel"
          className="rounded-2xl border-2 border-forest-200 bg-white p-5 shadow-card sm:p-7"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Privacy preview
              </span>
              <h3 className="mt-1.5 font-display text-lg font-bold text-ink-900">
                Check what will be shared with the server
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-paper-300 bg-paper-50 px-3 py-1.5 text-xs font-medium text-ink-700">
              {mode === "hybrid" ? (
                <>
                  <Sparkles
                    className="h-3.5 w-3.5 text-forest-700"
                    aria-hidden="true"
                  />
                  Mode: Hybrid (Rules + AI)
                </>
              ) : (
                <>
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-forest-700"
                    aria-hidden="true"
                  />
                  Mode: Rules-Only (No AI)
                </>
              )}
            </span>
          </div>

          {/* Detected masked items */}
          <div className="mt-4 rounded-xl border border-paper-200 bg-paper-50 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
              Detected & masked items ({replacements.length})
            </p>
            {replacements.length === 0 ? (
              <p className="mt-1.5 text-xs text-ink-600">
                No emails, phone numbers, or URLs were detected. You can still
                manually redact names, addresses, or client secrets in the box
                below before clicking Analyse.
              </p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-2">
                {replacements.map((item) => (
                  <li
                    key={item.placeholder}
                    className="inline-flex items-center gap-2 rounded-lg border border-forest-200 bg-white px-2.5 py-1 text-xs"
                  >
                    <span className="rounded bg-forest-100 px-1.5 py-0.5 font-mono font-semibold text-forest-800">
                      {item.placeholder}
                    </span>
                    <span className="text-ink-500 capitalize">
                      {item.kind}:
                    </span>
                    <span
                      className="max-w-[200px] truncate font-mono text-ink-700"
                      title="Shown only here in your browser; never sent"
                    >
                      {item.original}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4">
            <label
              htmlFor="approved-masked-text"
              className="mb-1.5 block text-sm font-semibold text-ink-900"
            >
              Message to analyse · edit before sending
            </label>
            <textarea
              id="approved-masked-text"
              rows={4}
              value={maskedText}
              onChange={(e) => onMaskedTextChange(e.target.value)}
              className="w-full rounded-xl border border-forest-300 bg-forest-50/25 px-4 py-3 font-mono text-sm leading-relaxed text-ink-900 focus:border-forest-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest-500/20"
            />
            <p className="mt-1.5 text-xs text-ink-500">
              Automated masking cannot catch every name, price, address or
              confidential detail. Please double-check before analysing.
              {mode === "hybrid" &&
                " In Hybrid mode this masked text is also sent to the configured external AI provider."}
            </p>
            {maskedOverLimit && (
              <p className="mt-1 text-xs font-medium text-rose-700">
                The masked text is over the 10,000-character limit.
              </p>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">Could not complete analysis</p>
                  <p className="mt-0.5 text-xs text-rose-800">{errorMessage}</p>
                </div>
              </div>
              {mode === "hybrid" && (
                <button
                  type="button"
                  onClick={onSwitchToRulesOnly}
                  className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                >
                  Switch to Rules-Only Mode
                </button>
              )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
            {backendReachable === false && !errorMessage && (
              <p className="text-xs text-rose-800">
                The API did not answer the health check. Analysis will retry
                when you click.
              </p>
            )}
            <button
              type="button"
              onClick={onAnalyse}
              disabled={!maskedText.trim() || isAnalysing || maskedOverLimit}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-600 focus-visible:ring-offset-2"
            >
              {isAnalysing ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  {samples}
                  <span role="status">Analysing…</span>
                </>
              ) : (
                <>
                  <span>
                    {errorMessage ? "Retry analysis" : "Analyse Request"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
