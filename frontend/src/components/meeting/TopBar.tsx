import { useState, type ReactNode } from "react";
import {
  ShieldCheck,
  LayoutGrid,
  User,
  AlignJustify,
  Info,
  Check,
  ChevronDown,
} from "lucide-react";
import { useUserStore } from "@/store/useUserStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { initials } from "@/lib/mock";

interface TopBarProps {
  meetingId: string;
  elapsed: string;
  view: "gallery" | "speaker";
  onSetView: (v: "gallery" | "speaker") => void;
  /**
   * Applies the Original Sound preference to the live mic (rebuild the audio
   * track with/without DSP). Live-only; Demo has no real stream, so it's the
   * store toggle alone (label-only there).
   */
  onOriginalSoundChange?: (on: boolean) => void;
  /** Optional override; defaults to "{displayName}'s Zoom Meeting". */
  meetingTitle?: string;
}

export default function TopBar({
  meetingId,
  elapsed,
  view,
  onSetView,
  onOriginalSoundChange,
  meetingTitle,
}: TopBarProps) {
  const [info, setInfo] = useState(false);
  const [viewMenu, setViewMenu] = useState(false);
  const displayName = useUserStore((s) => s.displayName) || "User";
  const title = meetingTitle || `${displayName}'s Zoom Meeting`;
  const avatarLetters = initials(displayName);

  return (
    <div className="relative flex h-12 shrink-0 items-center justify-between bg-[#000000] px-3 text-text-primary md:px-4">
      {/* Left: info + meeting title (Zoom web client) */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="relative">
          <button
            onClick={() => setInfo((v) => !v)}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-hover"
            aria-label="Meeting info"
          >
            <Info className="h-4 w-4 text-text-secondary" />
          </button>
          {info && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setInfo(false)} />
              <div className="absolute left-0 top-9 z-20 w-72 rounded-lg bg-panel-2 p-3 text-xs shadow-lg ring-1 ring-panel-border">
                <div className="mb-2 text-sm font-medium text-text-primary">{title}</div>
                <div className="mb-1 flex justify-between gap-4">
                  <span className="text-text-secondary">Meeting ID</span>
                  <span className="tabular-nums">{meetingId}</span>
                </div>
                <div className="mb-2 break-all text-[11px] text-text-secondary">
                  Invite: {typeof window !== "undefined" ? `${window.location.origin}/meeting/${meetingId}` : meetingId}
                </div>
                <button
                  type="button"
                  className="mb-2 w-full rounded bg-zoom-blue px-2 py-1.5 text-xs font-medium text-white hover:bg-zoom-blue-hover"
                  onClick={() => {
                    const link = `${window.location.origin}/meeting/${meetingId}`;
                    void navigator.clipboard.writeText(link);
                  }}
                >
                  Copy invite link
                </button>
                <div className="mb-1 flex justify-between gap-4">
                  <span className="text-text-secondary">Elapsed</span>
                  <span className="tabular-nums">{elapsed}</span>
                </div>
                <OriginalSoundRow onOriginalSoundChange={onOriginalSoundChange} />
              </div>
            </>
          )}
        </div>
        <span className="truncate text-sm font-medium text-text-primary">{title}</span>
      </div>

      {/* Right: encryption, view, profile */}
      <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-full"
          title="Encrypted"
        >
          <ShieldCheck className="h-4 w-4 text-[#2D8C31]" />
        </div>

        <div className="relative">
          <button
            onClick={() => setViewMenu((v) => !v)}
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-hover"
            aria-label="Change view"
          >
            {view === "gallery" ? (
              <LayoutGrid className="h-4 w-4 text-text-secondary" />
            ) : (
              <AlignJustify className="h-4 w-4 text-text-secondary" />
            )}
          </button>
          {viewMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setViewMenu(false)} />
              <div className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-lg bg-panel-2 py-1 text-sm shadow-lg ring-1 ring-panel-border">
                <ViewOption
                  icon={<User className="h-4 w-4" />}
                  label="Speaker View"
                  selected={view === "speaker"}
                  onClick={() => {
                    onSetView("speaker");
                    setViewMenu(false);
                  }}
                />
                <ViewOption
                  icon={<LayoutGrid className="h-4 w-4" />}
                  label="Gallery View"
                  selected={view === "gallery"}
                  onClick={() => {
                    onSetView("gallery");
                    setViewMenu(false);
                  }}
                />
              </div>
            </>
          )}
        </div>

        <div
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#6E5B4D] text-[11px] font-semibold text-white"
          title={displayName}
        >
          {avatarLetters}
        </div>
      </div>
    </div>
  );
}

function OriginalSoundRow({
  onOriginalSoundChange,
}: {
  onOriginalSoundChange?: (on: boolean) => void;
}) {
  const originalSound = useSettingsStore((s) => s.originalSound);
  const setOriginalSound = useSettingsStore((s) => s.setOriginalSound);

  return (
    <button
      type="button"
      onClick={() => {
        const next = !originalSound;
        setOriginalSound(next);
        onOriginalSoundChange?.(next);
      }}
      className="mt-2 flex w-full items-center justify-between rounded px-1 py-1.5 text-left hover:bg-hover"
    >
      <span className="text-text-secondary">Original Sound</span>
      <span className="inline-flex items-center gap-1 text-text-primary">
        {originalSound ? "On" : "Off"}
        <ChevronDown className="h-3 w-3 text-text-secondary" />
      </span>
    </button>
  );
}

function ViewOption({
  icon,
  label,
  selected,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 px-3 py-2 text-left text-text-primary hover:bg-hover"
    >
      {icon}
      <span className="flex-1">{label}</span>
      {selected && <Check className="h-4 w-4 text-zoom-blue" />}
    </button>
  );
}
