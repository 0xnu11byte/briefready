"use client";
import {
  TimeMachine,
  Tools,
  capture,
  statusOf,
  type Moment,
} from "@/components/Clarity";
import "@/components/clarity.css";

import { useCallback, useEffect, useRef, useState } from "react";
import { Demo, Live, Pulse, example } from "@/components/Studio";
import { ChangeReview, ChangeLog } from "@/components/ChangeReview";
import {
  review,
  selectChanges,
  type Choice,
  type LogEntry,
  type Proposal,
} from "@/lib/changeReview";
import { useProjects, Handoff, type Draft } from "@/components/Workspace";
import { Journey, ScopeGuide } from "@/components/ScopeGuide";
import { mergeOutput, type Output } from "@/lib/merge";
import { BriefStep } from "@/components/BriefStep";
import { Aura } from "@/components/Aura";
import { useAuroraSound } from "@/lib/auroraSound";
import { Splash } from "@/components/Splash";
import { Sky } from "@/components/Sky";
import { StoryFilm } from "@/components/StoryFilm";
import { LayoutDashboard, Coffee, ShieldCheck, Languages } from "lucide-react";
import { Header } from "@/components/Header";
import { MaskStep } from "@/components/MaskStep";
import { ReplyStep } from "@/components/ReplyStep";
import { ReviewStep } from "@/components/ReviewStep";
import { Stepper, type WorkflowStep } from "@/components/Stepper";
import { Toast, type ToastMessage } from "@/components/Toast";
import {
  analyseMessage,
  fetchHealth,
  recomputeOutputs,
  reconcileReply,
} from "@/lib/api";
import { maskSensitiveText } from "@/lib/masking";
import {
  SAMPLE_CLIENT_MESSAGE,
  SAMPLE_CLIENT_REPLY,
  SAMPLE_MASKING_MESSAGE,
} from "@/lib/samples";
import type {
  AnalysisMode,
  BriefSections,
  Decision,
  DependencyItem,
  MaskReplacement,
  PriorityQuestion,
  ProjectType,
  ReadinessCheck,
  ReconcileChange,
  ReconcileResponse,
} from "@/lib/types";

export default function BriefReadyPage() {
  const { sound, toggleSound, ping } = useAuroraSound();
  const [paused, pause] = useState(false);
  useEffect(() => {
    try {
      pause(localStorage.getItem("br-motion") === "off");
    } catch {}
  }, []);
  function toggle() {
    pause(!paused);
    try {
      localStorage.setItem("br-motion", paused ? "on" : "off");
    } catch {}
  }
  // Navigation & global controls
  const [currentStep, setCurrentStep] = useState<WorkflowStep>(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState<WorkflowStep>(1);
  const [mode, setMode] = useState<AnalysisMode>("rules_only");
  const [projectType, setProjectType] = useState<ProjectType>("website");
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [backendReachable, setBackendReachable] = useState<boolean | null>(
    null,
  );

  // Step 1: Raw & Masked state (raw never leaves browser memory)
  const [rawText, setRawText] = useState("");
  const [maskPreviewOpen, setMaskPreviewOpen] = useState(false);
  const [maskedText, setMaskedText] = useState("");
  const [replacements, setReplacements] = useState<MaskReplacement[]>([]);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [analyseError, setAnalyseError] = useState<string | null>(null);

  // Step 2 & 3: Verified results
  const [modeUsed, setModeUsed] = useState<AnalysisMode>("rules_only");
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [rejectedProposalsCount, setRejectedProposalsCount] = useState(0);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [readiness, setReadiness] = useState<ReadinessCheck | null>(null);
  const [dependencyMap, setDependencyMap] = useState<DependencyItem[]>([]);
  const [brief, setBrief] = useState<BriefSections | null>(null);
  const [questions, setQuestions] = useState<PriorityQuestion[]>([]);
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(
    null,
  );
  const [notAssessed, setNotAssessed] = useState<string[]>([]);

  // Step 4: Client reply loop
  const [rawReply, setRawReply] = useState("");
  // Every masked reply, oldest first, so evidence from earlier rounds stays highlightable
  const [replyTexts, setReplyTexts] = useState<string[]>([]);
  const [replyNotAssessed, setReplyNotAssessed] = useState<string[]>([]);
  const [isReconciling, setIsReconciling] = useState(false);
  const [reconcileError, setReconcileError] = useState<string | null>(null);
  const [reconcileNotice, setReconcileNotice] = useState<string | null>(null);
  const [changes, setChanges] = useState<ReconcileChange[]>([]);

  const [pending, setPending] = useState<{
    result: ReconcileResponse;
    reply: string;
    items: Proposal[];
  } | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const initial = useRef<Decision[]>([]);
  const baseline = useRef<Output | null>(null);
  const [saving, setSaving] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const busy = delivering || saving || isAnalysing || isReconciling;

  const [history, remember] = useState<Moment[]>([]);
  const [undo, checkpoint] = useState<Draft | null>(null);
  const [terms, setTerms] = useState({ cost: "", time: "" });
  const [ink, readDark] = useState(false);
  const [focus, setFocus] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, [busy]);
  const [tour, setTour] = useState(false);
  const draft: Draft | null =
    brief && readiness && baseline.current
      ? {
          brief,
          questions,
          history,
          modeUsed,
          terms,
          log,
          maskedText,
          projectType,
          decisions,
          readiness,
          dependencyMap,
          notAssessed,
          initial: initial.current,
          baseline: {
            brief: baseline.current.brief,
            questions: baseline.current.questions,
          },
          replyTexts,
          replyNotAssessed,
          changes,
        }
      : null;
  const workspace = useProjects(draft, (d) => restoreDraft(d, true));
  function beforeChange(reason: string) {
    if (!draft) return;
    checkpoint(draft);
    const item = capture(draft, workspace.current?.links || [], reason);
    remember((old) => [...old, item].slice(-12));
  }
  function restoreDraft(d: Draft, external: boolean) {
    if (external) handleReset();
    else {
      setPending(null);
      setRawReply("");
      setSelectedDecisionId(null);
      setReconcileNotice(null);
      setReconcileError(null);
    }
    remember(d.history || []);
    checkpoint(null);
    setModeUsed(d.modeUsed);
    setRawText(d.maskedText);
    setMaskedText(d.maskedText);
    setMaskPreviewOpen(true);
    setBrief(d.brief);
    setQuestions(d.questions);
    setTerms(d.terms);
    setLog(d.log);
    setProjectType(d.projectType);
    setDecisions(d.decisions);
    setReadiness(d.readiness);
    setDependencyMap(d.dependencyMap);
    setNotAssessed(d.notAssessed);
    initial.current = d.initial;
    baseline.current = d.baseline;
    setReplyTexts(d.replyTexts);
    setReplyNotAssessed(d.replyNotAssessed);
    setChanges(d.changes);
    setCurrentStep(3);
    setMaxUnlockedStep(4);
    showToast(external ? "Saved project opened." : "Previous draft restored.");
  }
  function applyOutput(next: Output) {
    const output =
      baseline.current && brief
        ? mergeOutput(baseline.current, { brief, questions }, next)
        : next;
    baseline.current = next;
    setQuestions(output.questions);
    setBrief(output.brief);
  }

  function invalidate() {
    if (!brief) return true;
    if (
      !window.confirm(
        "Replace this project? The review, edits and replies will be cleared.",
      )
    )
      return false;
    handleReset();
    return true;
  }

  useEffect(() => {
    if (maskPreviewOpen && currentStep === 1)
      document
        .getElementById("mask-preview-panel")
        ?.scrollIntoView({ block: "start" });
  }, [maskPreviewOpen, currentStep]);

  // Toast feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "success") => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
    },
    [],
  );

  // Start each step at the top of the page
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [currentStep]);

  // Probe backend health & AI availability on mount
  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((h) => {
        if (!active) return;
        setBackendReachable(true);
        setAiConfigured(h.ai_configured);
      })
      .catch(() => {
        if (!active) return;
        setBackendReachable(false);
        setAiConfigured(null);
      });
    return () => {
      active = false;
    };
  }, []);

  function loadExample(
    text: string,
    type: ProjectType = "website",
    guided = false,
  ) {
    if (
      !brief &&
      (rawText.trim() || (maskPreviewOpen && maskedText.trim())) &&
      !window.confirm(
        "Replace your current message and privacy preview with this example?",
      )
    )
      return;
    if (!invalidate()) return;
    setTour(guided);
    setProjectType(type);
    setRawText(text);
    const result = maskSensitiveText(text);
    setMaskedText(result.maskedText);
    setReplacements(result.replacements);
    setMaskPreviewOpen(true);
    setAnalyseError(null);
    setCurrentStep(1);
    showToast(
      "Example loaded. Check the privacy preview before analysis.",
      "info",
    );
  }

  function startGuide() {
    loadExample(SAMPLE_CLIENT_MESSAGE, "website", true);
  }

  function loadReplyExample(value: string) {
    if (
      rawReply.trim() &&
      !window.confirm("Replace the reply you typed with a sample?")
    )
      return;
    setRawReply(value);
    setReconcileError(null);
    setReconcileNotice(null);
    showToast("Sample client reply loaded.", "info");
  }

  function handlePreviewMask() {
    const result = maskSensitiveText(rawText);
    setMaskedText(result.maskedText);
    setReplacements(result.replacements);
    setMaskPreviewOpen(true);
    setAnalyseError(null);
  }

  async function runAnalyse(overrideMode?: AnalysisMode) {
    const activeMode = overrideMode || mode;
    if (!maskedText.trim()) return;
    if (maskedText.length > 10000) {
      setAnalyseError(
        "The masked text is over the 10,000-character limit. Please shorten it.",
      );
      return;
    }
    if (
      brief &&
      !window.confirm(
        "Analyse again and replace the existing review, edits and replies?",
      )
    )
      return;
    setIsAnalysing(true);
    setAnalyseError(null);

    try {
      const response = await analyseMessage({
        text: maskedText,
        mode: activeMode,
        project_type: projectType,
      });
      setTerms({ cost: "", time: "" });
      baseline.current = response;
      initial.current = response.decisions;
      setPending(null);
      remember([]);
      checkpoint(null);
      setLog([]);
      setRawReply("");
      setReconcileError(null);
      setModeUsed(response.mode_used);
      setAiNotice(response.ai_notice || null);
      setRejectedProposalsCount(response.rejected_proposals_count);
      setDecisions(response.decisions);
      setReadiness(response.readiness);
      setDependencyMap(response.dependency_map);
      setQuestions(response.questions);
      setBrief(response.brief);
      setNotAssessed(response.not_assessed ?? []);
      setBackendReachable(true);
      setChanges([]);
      setReplyTexts([]);
      setReplyNotAssessed([]);
      setReconcileNotice(null);

      // Auto-select booking method if present to show interactive quote highlighting immediately
      const booking = response.decisions.find(
        (d) => d.category === "booking_method",
      );
      setSelectedDecisionId(
        booking ? booking.id : response.decisions[0]?.id || null,
      );

      setMaxUnlockedStep(4);
      setCurrentStep(2);
      ping();
      showToast(
        response.mode_used === "hybrid"
          ? "Request analysed and verified in Hybrid Mode."
          : "Review ready. Check the highlighted details.",
        "success",
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to reach the FastAPI backend. Check that it is running.";
      setAnalyseError(msg);
    } finally {
      setIsAnalysing(false);
    }
  }

  async function handleUpdateDecision(updated: Decision) {
    const nextDecisions = decisions.map((d) =>
      d.id === updated.id ? updated : d,
    );
    setSaving(true);
    try {
      const res = await recomputeOutputs({
        decisions: nextDecisions,
        original_text: maskedText,
        project_type: projectType,
      });
      setReadiness(res.readiness);
      setDependencyMap(res.dependency_map);
      beforeChange("Before editing " + updated.title);
      setDecisions(nextDecisions);
      applyOutput(res);
      showToast(
        `Updated "${updated.title}" to ${updated.status}. Questions re-ranked.`,
        "success",
      );
    } catch {
      showToast(
        "Change not saved. Please check the connection and try again.",
        "warning",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleReconcile(maskedReply: string) {
    if (!maskedReply.trim() || decisions.length === 0) return;
    setIsReconciling(true);
    setReconcileError(null);

    try {
      const res = await reconcileReply({
        previous_decisions: decisions,
        original_text: maskedText,
        reply_text: maskedReply,
        mode,
        project_type: projectType,
      });
      const items = review(decisions, initial.current, res);
      if (!items.length) {
        setReconcileError(
          "No decision changed. Try one decision per sentence or edit it in Review. " +
            (res.not_assessed || []).join(" "),
        );
        return;
      }
      setPending({ items, result: res, reply: maskedReply });
      ping();
      window.scrollTo({ top: 0 });
    } catch (err) {
      setReconcileError(
        err instanceof Error
          ? err.message
          : "Failed to reconcile client reply.",
      );
    } finally {
      setIsReconciling(false);
    }
  }

  async function applyReview(choices: Record<string, Choice>) {
    if (!pending || pending.items.some((p) => !choices[p.after.id])) return;
    const { items, result, reply } = pending;
    setSaving(true);
    setReconcileError(null);
    try {
      const selected = selectChanges(decisions, result.decisions, choices);
      const output = await recomputeOutputs({
        decisions: selected,
        original_text: maskedText,
        project_type: projectType,
      });
      beforeChange("Before reply " + (replyTexts.length + 1));
      setDecisions(selected);
      setReadiness(output.readiness);
      setDependencyMap(output.dependency_map);
      applyOutput(output);
      setLog((old) => [
        ...old,
        ...items.map((p) => ({
          ...p,
          choice: choices[p.after.id],
          round: replyTexts.length + 1,
        })),
      ]);
      setReplyTexts((old) => [...old, reply]);
      setReplyNotAssessed(result.not_assessed ?? []);
      const changes = result.changes.filter(
        (c) => !choices[c.decision_id] || choices[c.decision_id] === "apply",
      );
      setChanges(changes);
      ping();
      setPending(null);
      setRawReply("");
      setReconcileNotice(
        result.ai_notice ||
          "Only accepted changes were applied. See the decision log for other choices.",
      );
      showToast(
        "Changes reviewed. Open Your brief to see the result.",
        "success",
      );
      window.scrollTo({ top: 0 });
    } catch {
      setReconcileError(
        "Could not update the brief. Your choices are still here. Please retry.",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    workspace.detach();
    remember([]);
    checkpoint(null);
    setTour(false);
    setTerms({ cost: "", time: "" });
    baseline.current = null;
    initial.current = [];
    setPending(null);
    setLog([]);
    setRawText("");
    setMaskedText("");
    setReplacements([]);
    setMaskPreviewOpen(false);
    setAnalyseError(null);
    setDecisions([]);
    setReadiness(null);
    setDependencyMap([]);
    setBrief(null);
    setQuestions([]);
    setSelectedDecisionId(null);
    setNotAssessed([]);
    setModeUsed("rules_only");
    setAiNotice(null);
    setRejectedProposalsCount(0);
    setRawReply("");
    setReplyTexts([]);
    setReplyNotAssessed([]);
    setChanges([]);
    setReconcileNotice(null);
    setReconcileError(null);
    setCurrentStep(1);
    setMaxUnlockedStep(1);
    showToast("Cleared session. Ready for a new client request.", "info");
  }

  const sky =
    isAnalysing || isReconciling
      ? "scan"
      : pending?.items.some((x) => x.conflict)
        ? "amber"
        : currentStep === 1
          ? "night"
          : currentStep === 2
            ? "clear"
            : draft &&
                statusOf(draft, workspace.current?.links || []) === "Approved"
              ? "gold"
              : "dawn";
  return (
    <div
      data-sky={sky}
      data-active={rawText.length > 0}
      className={
        "studio " +
        (ink ? "ink4 " : "") +
        (focus ? "focus3 " : "") +
        (currentStep === 1 ? "welcome" : "working") +
        (paused ? " paused" : "")
      }
    >
      <Splash />
      <Sky paused={paused || focus} />
      <div inert={busy} className="contents">
        {workspace.dashboard}
        <Aura
          key={[currentStep, maskPreviewOpen, !!pending].join("-")}
          stage={
            pending
              ? "changes"
              : currentStep === 1
                ? maskPreviewOpen
                  ? "preview"
                  : "message"
                : currentStep === 2
                  ? "review"
                  : currentStep === 3
                    ? "brief"
                    : "reply"
          }
          selected={selectedDecisionId}
          draft={draft}
          pending={pending?.items}
          hasInput={!!rawText.trim() && rawText.length <= 10000}
          hasReply={!!rawReply.trim()}
          ai={mode === "hybrid" && aiConfigured === true}
          go={setCurrentStep}
          sample={startGuide}
          preview={handlePreviewMask}
          analyse={() => void runAnalyse()}
          compare={() =>
            void handleReconcile(maskSensitiveText(rawReply).maskedText)
          }
          save={() => workspace.save(true)}
          ping={ping}
        />
        <Tools
          dark={ink}
          set={readDark}
          paused={paused}
          max={maxUnlockedStep}
          go={(n) =>
            pending
              ? showToast("Finish the change review first.", "info")
              : setCurrentStep(n)
          }
        />
        <Header
          sound={sound}
          toggleSound={toggleSound}
          paused={paused}
          toggle={toggle}
          projects={pending ? null : workspace.button}
          mode={mode}
          onModeChange={setMode}
          aiConfigured={aiConfigured}
          backendReachable={backendReachable}
          onLoadSample={startGuide}
          onReset={invalidate}
          hasResults={decisions.length > 0}
        />

        <main id="main-content" className="studio-main">
          <Stepper
            currentStep={currentStep}
            maxUnlockedStep={maxUnlockedStep}
            onSelectStep={(step) => {
              if (pending && step !== 4) {
                showToast("Apply or cancel the pending review first.", "info");
                return;
              }
              setCurrentStep(step);
            }}
          />

          {currentStep === 1 && workspace.control}
          {tour && (
            <div className="guide">
              <span>
                <b>Guided café example · </b>
                {pending
                  ? "Choose one action for each change. Nothing is applied until you confirm."
                  : [
                      "Check the masked text below and choose Analyse Request.",
                      "Look for Booking method. Click the row to see why it needs an answer, then open your brief.",
                      "Edit the draft and copy the questions. Open Add client reply when you have an answer.",
                      "Load Sample Reply and choose Check changes.",
                    ][currentStep - 1]}
              </span>
              <button className="action" onClick={() => setTour(false)}>
                End guide
              </button>
            </div>
          )}
          {currentStep === 1 ? (
            <div className="opening">
              <h2>
                From chat to <em>clarity.</em>
              </h2>
              <p>Know what your client wants. What to ask. What to charge.</p>
              <Demo
                paused={paused}
                take={() => loadExample(example, "website", true)}
              />
              <StoryFilm
                trySample={rawText.trim() || brief ? undefined : startGuide}
              />
            </div>
          ) : (
            <Journey
              key={currentStep}
              step={currentStep}
              count={decisions.length}
              controls={!pending && workspace.control}
              open={
                decisions.filter(
                  (d) => d.status === "Unclear" || d.status === "Missing",
                ).length
              }
            />
          )}
          {draft && !pending && currentStep > 1 && (
            <>
              {undo && (
                <button
                  className="undo4"
                  onClick={() => {
                    if (
                      confirm(
                        "Restore the draft from before your last decision? Later unsaved edits will be replaced.",
                      )
                    )
                      restoreDraft(undo, false);
                  }}
                >
                  ↶ Undo last decision
                </button>
              )}
              <TimeMachine
                d={draft}
                versions={workspace.current?.versions || []}
                links={workspace.current?.links || []}
              />
            </>
          )}
          {draft && currentStep === 3 && (
            <Pulse
              d={draft}
              report
              update={(v) => {
                beforeChange("Before estimate");
                setTerms(v);
              }}
            />
          )}
          {currentStep === 3 && draft && (
            <Handoff
              draft={draft}
              setLocked={setDelivering}
              workspace={workspace}
              update={setTerms}
              reply={(note) => {
                setRawReply(note);
                setCurrentStep(4);
              }}
            />
          )}
          {currentStep === 3 && (
            <ScopeGuide
              key={JSON.stringify([questions, mode])}
              questions={questions}
              decisions={decisions}
              mode={mode}
            />
          )}

          {currentStep >= 3 && !pending && <ChangeLog entries={log} />}
          {currentStep === 1 && (
            <MaskStep
              samples={
                <details className="samples4">
                  <summary>Try a sample</summary>
                  <div>
                    <button
                      aria-label="Cafe sample"
                      onClick={() => loadExample(SAMPLE_CLIENT_MESSAGE)}
                    >
                      <Coffee size={15} />
                      Café website
                    </button>
                    <button
                      aria-label="Software sample"
                      onClick={() =>
                        loadExample(
                          "We need a stock tracking app for our shop. Staff need a login. Managers need a dashboard and CSV export. No email alerts. We want it ready soon.",
                          "small_software",
                        )
                      }
                    >
                      <LayoutDashboard size={15} />
                      Software
                    </button>
                    {[
                      [
                        "हिन्दी उदाहरण",
                        "हमें पाँच पेज की वेबसाइट चाहिए। मेन्यू चाहिए। ऑनलाइन भुगतान नहीं चाहिए। जल्दी लॉन्च करें।",
                      ],
                      [
                        "Hinglish sample",
                        "Hume paanch pages ki website chahiye. Menu bhi chahiye. Online payment nahi chahiye. Content hum denge.",
                      ],
                    ].map(([label, value]) => (
                      <button
                        key={label}
                        aria-label={label}
                        onClick={() => loadExample(value)}
                      >
                        <Languages size={15} />
                        {label.split(" ")[0]}
                      </button>
                    ))}
                    <button
                      onClick={() => loadExample(SAMPLE_MASKING_MESSAGE)}
                      aria-label="Sample with email/phone/URL"
                    >
                      <ShieldCheck size={15} />
                      Privacy demo
                    </button>
                  </div>
                </details>
              }

              clues={
                !maskPreviewOpen &&
                !brief && (
                  <Live
                    text={rawText}
                    restore={setRawText}
                    online={backendReachable}
                    ready={(h) => {
                      setBackendReachable(true);
                      setAiConfigured(h.ai_configured);
                    }}
                  />
                )
              }
              rawText={rawText}
              onRawTextChange={(val) => {
                if (!invalidate()) return;
                setTour(false);
                setRawText(val);
                if (maskPreviewOpen) {
                  setMaskPreviewOpen(false);
                }
              }}
              projectType={projectType}
              onProjectTypeChange={(value) => {
                if (value !== projectType && invalidate())
                  setProjectType(value);
              }}
              mode={mode}

              maskPreviewOpen={maskPreviewOpen}
              maskedText={maskedText}
              onMaskedTextChange={(value) => {
                const original = rawText;
                if (!invalidate()) return;
                setRawText(original);
                setReplacements(replacements);
                setMaskPreviewOpen(true);
                setMaskedText(value);
              }}
              replacements={replacements}
              onPreviewMask={handlePreviewMask}
              onAnalyse={() => runAnalyse()}
              isAnalysing={isAnalysing}
              errorMessage={analyseError}
              backendReachable={backendReachable}
              onSwitchToRulesOnly={() => {
                setMode("rules_only");
                void runAnalyse("rules_only");
              }}
            />
          )}

          {currentStep === 2 && readiness && (
            <ReviewStep
              overview={
                draft && <Pulse d={draft} report={false} update={setTerms} />
              }
              maskedText={maskedText}
              rawText={rawText}
              replyTexts={replyTexts}
              notAssessed={notAssessed}
              decisions={decisions}
              readiness={readiness}
              dependencyMap={dependencyMap}
              modeUsed={modeUsed}
              aiNotice={aiNotice}
              rejectedProposalsCount={rejectedProposalsCount}
              selectedDecisionId={selectedDecisionId}
              onSelectDecision={setSelectedDecisionId}
              onUpdateDecision={handleUpdateDecision}
              onNext={() => setCurrentStep(3)}
            />
          )}

          {currentStep === 3 && brief && (
            <BriefStep
              brief={brief}
              questions={questions}
              onBriefChange={setBrief}
              onQuestionsChange={setQuestions}
              onCopySuccess={(msg) => showToast(msg, "success")}
              onCopyError={(msg) => showToast(msg, "warning")}
              onNext={() => setCurrentStep(4)}
            />
          )}

          {pending && (
            <ChangeReview
              items={pending.items}
              error={reconcileError}
              unmatched={pending.result.not_assessed ?? []}
              onCancel={() => {
                setPending(null);
                setReconcileError(null);
              }}
              onApply={applyReview}
            />
          )}
          {currentStep === 4 && !pending && !tour && (
            <button
              className="mb-4 rounded-xl bg-forest-50 p-3 text-sm font-semibold text-forest-800"
              onClick={() =>
                loadReplyExample(
                  "Ab teen pages karo. Add Stripe payments. Admin dashboard bhi add karo.",
                )
              }
            >
              Try a conflicting reply with extra work
            </button>
          )}
          {currentStep === 4 && brief && !pending && (
            <ReplyStep
              rawReply={rawReply}
              onRawReplyChange={setRawReply}
              onLoadSampleReply={() => loadReplyExample(SAMPLE_CLIENT_REPLY)}
              onReconcile={handleReconcile}
              isReconciling={isReconciling}
              errorMessage={reconcileError}
              changes={changes}
              decisions={decisions}
              brief={brief}
              reconcileNotice={reconcileNotice}
              replyCount={replyTexts.length}
              notAssessed={replyNotAssessed}
              onGoToBrief={() => setCurrentStep(3)}
            />
          )}
        </main>

        <footer className="studio-footer">
          <button
            className="underline"
            aria-pressed={focus}
            onClick={() => setFocus(!focus)}
          >
            {focus ? "Restore scenery" : "Focus mode"}
          </button>{" "}
          · BriefReady 4.0 · Save on this device by choice · Shared reviews
          expire in 7 days · Check before sending
        </footer>
      </div>
      {busy && (
        <div
          role="status"
          className="processing fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-forest-800 px-5 py-3 text-sm text-white"
        >
          {isAnalysing && (
            <div className="scan4">
              <i />
              <b>Privacy preview accepted</b>
              <small>Checking wording, scope and gaps together…</small>
              <div className="loading4" aria-hidden="true" />
            </div>
          )}
          {slow
            ? "Still waiting for the service. Your input is safe in this tab. "
            : null}
          {delivering
            ? "Preparing your copy…"
            : saving
              ? "Saving decision…"
              : isAnalysing
                ? "Checking the request…"
                : "Comparing replies…"}
        </div>
      )}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
