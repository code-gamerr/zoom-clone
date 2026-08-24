import { useEffect, useRef } from "react";

export type StrokePoint = { x: number; y: number };
export type WhiteboardStroke = {
  points: StrokePoint[];
  color: string;
  width: number;
};

interface Props {
  /** Called when the local user finishes a stroke (normalized 0–1 coords). */
  onStroke?: (id: string, stroke: WhiteboardStroke) => void;
  /** Remote (and echoed) strokes to paint (ids prevent double-draw). */
  remoteStrokes?: { id: string; stroke: WhiteboardStroke }[];
  /** Increment to wipe the canvas (synced clear). */
  clearVersion?: number;
  onClear?: () => void;
}

/** Full-size drawing surface for the in-meeting whiteboard. */
export default function DrawingCanvas({
  onStroke,
  remoteStrokes = [],
  clearVersion = 0,
  onClear,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const points = useRef<StrokePoint[]>([]);
  const paintedRemote = useRef(new Set<string>());

  const paintStroke = (stroke: WhiteboardStroke) => {
    const canvas = canvasRef.current;
    if (!canvas || stroke.points.length < 2) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
    }
    ctx.stroke();
  };

  const wipe = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    paintedRemote.current.clear();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width === w && canvas.height === h) return;
      const prev = document.createElement("canvas");
      prev.width = canvas.width;
      prev.height = canvas.height;
      const pctx = prev.getContext("2d");
      pctx?.drawImage(canvas, 0, 0);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx && prev.width && prev.height) {
        ctx.drawImage(prev, 0, 0, w, h);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (clearVersion <= 0) return;
    wipe();
  }, [clearVersion]);

  useEffect(() => {
    for (const { id, stroke } of remoteStrokes) {
      if (paintedRemote.current.has(id)) continue;
      paintedRemote.current.add(id);
      paintStroke(stroke);
    }
  }, [remoteStrokes]);

  const norm = (e: React.PointerEvent): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / Math.max(rect.width, 1),
      y: (e.clientY - rect.top) / Math.max(rect.height, 1),
    };
  };

  const start = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    points.current = [norm(e)];
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const p = points.current[0];
    ctx.strokeStyle = "#2d8cff";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x * canvas.width, p.y * canvas.height);
  };

  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const p = norm(e);
    points.current.push(p);
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.lineTo(p.x * canvas.width, p.y * canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x * canvas.width, p.y * canvas.height);
  };

  const stop = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (points.current.length >= 2) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      paintedRemote.current.add(id); // ignore our own WS echo
      onStroke?.(id, {
        points: points.current,
        color: "#2d8cff",
        width: 3,
      });
    }
    points.current = [];
  };

  return (
    <div className="relative h-full min-h-[320px] w-full overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/20">
      <span className="pointer-events-none absolute left-3 top-3 z-10 text-xs text-gray-400">
        Whiteboard — shared with everyone in the meeting
      </span>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-3 top-3 z-10 rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200"
        >
          Clear
        </button>
      )}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
      />
    </div>
  );
}
