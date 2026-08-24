import { useState } from "react";
import {
  ScreenShare,
  Presentation,
  PictureInPicture2,
  MoreHorizontal,
  Sparkles,
  BarChart3,
  CircleDot,
} from "lucide-react";
import ControlBarButton from "./ControlBarButton";
import ReactionsFlyout from "@/components/panels/ReactionsFlyout";
import SecurityMenu from "./SecurityMenu";
import DeviceMenu from "./DeviceMenu";
import MoreToolsSheet from "./MoreToolsSheet";
import { useMediaDevices } from "./useMediaDevices";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useSettingsStore } from "@/store/useSettingsStore";
import type { Permission } from "@/store/useMeetingControlsStore";
import {
  ZMute,
  ZUnmute,
  ZStartVideo,
  ZStopVideo,
  ZSecurity,
  ZParticipants,
  ZChat,
  ZShareScreen,
  ZReaction,
} from "@/components/icons/ZoomIcons";
import type { PanelType } from "./types";

interface ControlBarProps {
  micOn: boolean;
  webcamOn: boolean;
  isHost: boolean;
  participantCount: number;
  activePanel: PanelType;
  onToggleMic: () => void;
  onToggleWebcam: () => void;
  onOpenPanel: (panel: PanelType) => void;
  onLeave: () => void;
  onShareScreen?: () => void;
  onWhiteboard?: () => void;
  /** True while the local participant is screen-sharing. */
  screenSharing?: boolean;
  onEnd?: () => void;
  /** Picture-in-Picture toggle (live mode; hidden when the browser lacks support). */
  onTogglePip?: () => void;
  pipActive?: boolean;
  pipSupported?: boolean;
  /** Recording toggle (host). `recordingBusy` covers the starting/stopping states. */
  onToggleRecording?: () => void;
  recordingActive?: boolean;
  recordingBusy?: boolean;
  /** Apply a device selection to the ongoing call (live mode). */
  onApplyMic?: (deviceId: string) => void;
  onApplyCamera?: (deviceId: string) => void;
  onReact?: (emoji: string) => void;
  onRaiseHand?: () => void;
  /** Host meeting controls for the Security menu. */
  controls?: {
    locked: boolean;
    waitingRoomEnabled: boolean;
    permissions: Record<Permission, boolean>;
  };
  onToggleLock?: () => void;
  onToggleWaitingRoom?: () => void;
  onTogglePermission?: (p: Permission) => void;
  /** Zoom AI Companion entry point. */
  onAiClick?: () => void;
}

export default function ControlBar({
  micOn,
  webcamOn,
  isHost,
  participantCount,
  activePanel,
  onToggleMic,
  onToggleWebcam,
  onOpenPanel,
  onLeave,
  onShareScreen,
  onWhiteboard,
  screenSharing = false,
  onEnd,
  onTogglePip,
  pipActive,
  pipSupported,
  onToggleRecording,
  recordingActive,
  recordingBusy,
  onApplyMic,
  onApplyCamera,
  onReact,
  onRaiseHand,
  controls,
  onToggleLock,
  onToggleWaitingRoom,
  onTogglePermission,
  onAiClick,
}: ControlBarProps) {
  const [leaveMenu, setLeaveMenu] = useState(false);
  const [shareMenu, setShareMenu] = useState(false);
  const [reactionsMenu, setReactionsMenu] = useState(false);
  const [securityMenu, setSecurityMenu] = useState(false);
  const [micMenu, setMicMenu] = useState(false);
  const [camMenu, setCamMenu] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreMenu, setMoreMenu] = useState(false);

  const isMobile = useIsMobile();
  const { cameras, mics, speakers } = useMediaDevices();
  const { micId, cameraId, speakerId, setMicId, setCameraId, setSpeakerId } =
    useSettingsStore();

  // Live enforcement: a non-host loses a control when the host disables it.
  const perm = controls?.permissions;
  const chatBlocked = !isHost && perm ? !perm.chat : false;
  const shareBlocked = !isHost && perm ? !perm.share : false;
  const unmuteBlocked = !isHost && perm ? !perm.unmute : false;

  return (
    <div className="relative flex h-[72px] shrink-0 items-center justify-between bg-[#242424] px-3 text-text-primary md:px-4">
      {/* Left: media controls (fixed widths so the label swap doesn't shift the bar) */}
      <div className="flex items-center gap-1">
        <div className="relative">
          <ControlBarButton
            icon={micOn ? ZMute : ZUnmute}
            label="Audio"
            danger={!micOn}
            hasMenu
            minWidth={72}
            disabled={unmuteBlocked && !micOn}
            menuDisabled={unmuteBlocked && !micOn}
            title={
              unmuteBlocked && !micOn
                ? "The host has disabled unmuting for participants"
                : micOn
                  ? "Mute"
                  : "Unmute"
            }
            onMenuClick={() => setMicMenu((v) => !v)}
            onClick={onToggleMic}
          />
          {micMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMicMenu(false)}
              />
              <div className="absolute bottom-full left-0 z-20 mb-3">
                <DeviceMenu
                  sections={[
                    {
                      title: "Select a Microphone",
                      devices: mics,
                      selectedId: micId,
                      fallback: "Microphone",
                      onSelect: (id) => {
                        setMicId(id);
                        onApplyMic?.(id);
                        setMicMenu(false);
                      },
                    },
                    {
                      title: "Select a Speaker",
                      devices: speakers,
                      selectedId: speakerId,
                      fallback: "Speaker",
                      onSelect: (id) => {
                        setSpeakerId(id);
                        setMicMenu(false);
                      },
                    },
                  ]}
                />
              </div>
            </>
          )}
        </div>
        <div className="relative">
          <ControlBarButton
            icon={webcamOn ? ZStopVideo : ZStartVideo}
            label="Video"
            danger={!webcamOn}
            hasMenu
            minWidth={72}
            title={webcamOn ? "Stop Video" : "Start Video"}
            onMenuClick={() => setCamMenu((v) => !v)}
            onClick={onToggleWebcam}
          />
          {camMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setCamMenu(false)}
              />
              <div className="absolute bottom-full left-0 z-20 mb-3">
                <DeviceMenu
                  sections={[
                    {
                      title: "Select a Camera",
                      devices: cameras,
                      selectedId: cameraId,
                      fallback: "Camera",
                      onSelect: (id) => {
                        setCameraId(id);
                        onApplyCamera?.(id);
                        setCamMenu(false);
                      },
                    },
                  ]}
                />
              </div>
            </>
          )}
        </div>
        {/* Mobile: everything else collapses into a "More" bottom sheet. Kept in
            normal flow (not the absolute-centered group) so it can't collide. */}
        {isMobile && (
          <ControlBarButton
            icon={MoreHorizontal}
            label="More"
            active={moreOpen}
            onClick={() => setMoreOpen(true)}
          />
        )}
      </div>

      {/* Center: meeting features — absolutely centered so side groups can't shift it.
          Desktop only; on mobile these live in the More sheet. */}
      {!isMobile && (
      <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
        <ControlBarButton
          icon={ZParticipants}
          label="Participants"
          badge={participantCount}
          hasMenu
          active={activePanel === "participants"}
          onClick={() => onOpenPanel("participants")}
          onMenuClick={() => onOpenPanel("participants")}
        />
        <ControlBarButton
          icon={ZChat}
          label="Chat"
          active={activePanel === "chat"}
          disabled={chatBlocked}
          title={chatBlocked ? "The host has disabled chat for participants" : undefined}
          onClick={() => !chatBlocked && onOpenPanel("chat")}
        />

        <div className="relative">
          <ControlBarButton
            icon={ZReaction}
            label="React"
            active={reactionsMenu}
            onClick={() => setReactionsMenu((v) => !v)}
          />
          {reactionsMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setReactionsMenu(false)}
              />
              <div className="absolute bottom-full left-1/2 z-20 mb-3 -translate-x-1/2">
                <ReactionsFlyout
                  onReact={(emoji) => {
                    onReact?.(emoji);
                    setReactionsMenu(false);
                  }}
                  onRaiseHand={() => {
                    onRaiseHand?.();
                    setReactionsMenu(false);
                  }}
                />
              </div>
            </>
          )}
        </div>

        {/* Share (green) + chevron menu with Whiteboard */}
        <div className="relative">
          <ControlBarButton
            icon={ZShareScreen}
            label={screenSharing ? "Stop Share" : "Share"}
            green
            active={screenSharing}
            hasMenu
            disabled={shareBlocked}
            title={
              shareBlocked
                ? "The host has disabled screen sharing for participants"
                : screenSharing
                  ? "Stop Share"
                  : "Share Screen"
            }
            onClick={() => !shareBlocked && onShareScreen?.()}
            onMenuClick={() => setShareMenu((v) => !v)}
          />
          {shareMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShareMenu(false)}
              />
              <div className="absolute bottom-16 left-0 z-20 w-52 overflow-hidden rounded-lg bg-panel-2 py-1 shadow-lg ring-1 ring-panel-border">
                <button
                  onClick={() => {
                    setShareMenu(false);
                    onShareScreen?.();
                  }}
                  disabled={shareBlocked}
                  title={
                    shareBlocked
                      ? "The host has disabled screen sharing for participants"
                      : undefined
                  }
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-text-primary hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <ScreenShare className="h-4 w-4" /> Share Screen
                </button>
                <button
                  onClick={() => {
                    setShareMenu(false);
                    onWhiteboard?.();
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-text-primary hover:bg-hover"
                >
                  <Presentation className="h-4 w-4" /> Whiteboard
                </button>
              </div>
            </>
          )}
        </div>

        {isHost && (
          <div className="relative">
            <ControlBarButton
              icon={ZSecurity}
              label="Host tools"
              active={securityMenu}
              onClick={() => setSecurityMenu((v) => !v)}
            />
            {securityMenu && controls && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setSecurityMenu(false)}
                />
                <div className="absolute bottom-full left-0 z-20 mb-3">
                  <SecurityMenu
                    locked={controls.locked}
                    waitingRoomEnabled={controls.waitingRoomEnabled}
                    permissions={controls.permissions}
                    onToggleLock={() => onToggleLock?.()}
                    onToggleWaitingRoom={() => onToggleWaitingRoom?.()}
                    onTogglePermission={(p) => onTogglePermission?.(p)}
                  />
                </div>
              </>
            )}
          </div>
        )}

        <ControlBarButton
          icon={Sparkles}
          label="Zoom AI"
          onClick={() => onAiClick?.()}
          title="Zoom AI Companion"
        />

        <div className="relative">
          <ControlBarButton
            icon={MoreHorizontal}
            label="More"
            active={moreMenu}
            onClick={() => setMoreMenu((v) => !v)}
          />
          {moreMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMoreMenu(false)} />
              <div className="absolute bottom-full right-0 z-20 mb-3 w-52 overflow-hidden rounded-lg bg-panel-2 py-1 shadow-lg ring-1 ring-panel-border">
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenu(false);
                    onOpenPanel("polls");
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-primary hover:bg-hover"
                >
                  <BarChart3 className="h-4 w-4" /> Polling
                </button>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenu(false);
                      onToggleRecording?.();
                    }}
                    disabled={recordingBusy}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-primary hover:bg-hover disabled:opacity-40"
                  >
                    <CircleDot className="h-4 w-4" />
                    {recordingActive ? "Stop recording" : "Record"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenu(false);
                    onWhiteboard?.();
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-primary hover:bg-hover"
                >
                  <Presentation className="h-4 w-4" /> Whiteboard
                </button>
                {pipSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenu(false);
                      onTogglePip?.();
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-primary hover:bg-hover"
                  >
                    <PictureInPicture2 className="h-4 w-4" />
                    {pipActive ? "Exit Picture in Picture" : "Picture in Picture"}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* Right: leave / end — Zoom web uses a red square with label */}
      <div className="relative flex items-center">
        <button
          onClick={() => (onEnd ? setLeaveMenu((v) => !v) : onLeave())}
          className="flex h-[52px] w-[52px] flex-col items-center justify-center gap-0.5 rounded-lg bg-[#DE382C] text-white transition-colors hover:bg-[#E74B40]"
          aria-label={onEnd ? "End" : "Leave"}
        >
          <span className="text-xl leading-none font-light">×</span>
          <span className="text-[11px] font-medium leading-none">
            {onEnd ? "End" : "Leave"}
          </span>
        </button>
        {leaveMenu && onEnd && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setLeaveMenu(false)} />
            <div className="absolute bottom-14 right-0 z-20 w-52 overflow-hidden rounded-lg bg-panel-2 py-1 shadow-lg ring-1 ring-panel-border">
              <button
                onClick={() => {
                  setLeaveMenu(false);
                  onEnd();
                }}
                className="block w-full px-4 py-2 text-left text-sm font-medium text-leave-hover hover:bg-hover"
              >
                End Meeting for All
              </button>
              <button
                onClick={() => {
                  setLeaveMenu(false);
                  onLeave();
                }}
                className="block w-full px-4 py-2 text-left text-sm text-text-primary hover:bg-hover"
              >
                Leave Meeting
              </button>
            </div>
          </>
        )}
      </div>

      {isMobile && (
        <MoreToolsSheet
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          isHost={isHost}
          participantCount={participantCount}
          activePanel={activePanel}
          chatBlocked={chatBlocked}
          shareBlocked={shareBlocked}
          onOpenPanel={onOpenPanel}
          onShareScreen={onShareScreen}
          onWhiteboard={onWhiteboard}
          onTogglePip={onTogglePip}
          pipActive={pipActive}
          pipSupported={pipSupported}
          onToggleRecording={onToggleRecording}
          recordingActive={recordingActive}
          recordingBusy={recordingBusy}
          onReact={onReact}
          onRaiseHand={onRaiseHand}
          controls={controls}
          onToggleLock={onToggleLock}
          onToggleWaitingRoom={onToggleWaitingRoom}
          onTogglePermission={onTogglePermission}
        />
      )}
    </div>
  );
}
