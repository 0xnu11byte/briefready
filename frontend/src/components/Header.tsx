"use client";

import {
  Volume2,
  VolumeX,
  Plus,
  CirclePlay,
  Pause,
  Play,
  WifiOff,
} from "lucide-react";
import type { AnalysisMode } from "@/lib/types";

interface HeaderProps {
  sound: boolean;
  toggleSound: () => void;
  paused: boolean;
  toggle: () => void;
  projects: React.ReactNode;
  mode: AnalysisMode;
  onModeChange: (mode: AnalysisMode) => void;
  aiConfigured: boolean | null;
  backendReachable: boolean | null;
  onLoadSample: () => void;
  onReset: () => void;
  hasResults: boolean;
}

export function Header({
  sound,
  toggleSound,
  projects,
  paused,
  toggle,
  mode,
  onModeChange,
  aiConfigured,
  backendReachable,
  onLoadSample,
  onReset,
  hasResults,
}: HeaderProps) {
  return (
    <header className="mast">
      <h1>
        <svg
          aria-hidden="true"
          width="39"
          height="39"
          viewBox="0 0 44 44"
          fill="none"
        >
          <path d="M2 17 42 3 18 25Z" fill="#effffe" />
          <path d="M42 3 31 40 18 25Z" fill="#77efcf" />
          <path d="M15 23 42 3 19 26 13 35Z" fill="#39b492" />
          <path d="M13 35 19 26 23 31Z" fill="#b6f7e8" />
        </svg>
        BriefReady
      </h1>
      <div className="mast-actions">
        {backendReachable === false && (
          <span role="status" title="Server unavailable">
            <WifiOff size={18} />
          </span>
        )}
        {aiConfigured && (
          <select
            className="mode"
            aria-label="Analysis mode"
            value={mode}
            onChange={(e) => onModeChange(e.target.value as AnalysisMode)}
          >
            <option value="rules_only">Rules only</option>
            <option value="hybrid">Use AI</option>
          </select>
        )}
        {projects}
        {hasResults ? (
          <button onClick={onReset} aria-label="Start over with a new request">
            <Plus size={17} />
            New
          </button>
        ) : (
          <button onClick={onLoadSample} aria-label="Guided example">
            <CirclePlay size={17} />
            <span>Guided example</span>
          </button>
        )}
        <button
          className="tone-switch"
          type="button"
          aria-label="Sound effects"
          aria-pressed={sound}
          title={sound ? "Mute sound effects" : "Enable soft sound effects"}
          onClick={toggleSound}
        >
          {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>
        <button
          className="motion"
          onClick={toggle}
          title={paused ? "Play motion" : "Pause motion"}
          aria-label={paused ? "Play motion" : "Pause motion"}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      </div>
    </header>
  );
}
