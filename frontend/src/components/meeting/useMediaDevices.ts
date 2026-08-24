import { useEffect, useState } from "react";

export interface MediaDeviceLists {
  cameras: MediaDeviceInfo[];
  mics: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
}

/**
 * Enumerates the browser's media devices, refreshing on device changes.
 * Labels are populated once media permission has been granted (as it is inside
 * a meeting, or after the PreJoin preview).
 *
 * Note: `navigator.mediaDevices` is undefined on insecure origins (e.g. plain
 * http://192.168.x.x). Guard so the meeting UI still loads without camera.
 */
export function useMediaDevices(): MediaDeviceLists {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    const media = navigator.mediaDevices;
    if (!media?.enumerateDevices) return;

    let cancelled = false;
    const load = async () => {
      try {
        const list = await media.enumerateDevices();
        if (!cancelled) setDevices(list);
      } catch {
        /* permission / insecure context */
      }
    };
    void load();
    media.addEventListener?.("devicechange", load);
    return () => {
      cancelled = true;
      media.removeEventListener?.("devicechange", load);
    };
  }, []);

  return {
    cameras: devices.filter((d) => d.kind === "videoinput"),
    mics: devices.filter((d) => d.kind === "audioinput"),
    speakers: devices.filter((d) => d.kind === "audiooutput"),
  };
}
