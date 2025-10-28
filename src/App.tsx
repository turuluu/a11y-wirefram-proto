import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";

// Utility for clamping values
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// Visually-hidden utility class (Tailwind-friendly)
const srOnly = "sr-only";

// A11y-friendly Knob component with mouse/touch drag + keyboard support
// Exposes value text on screen and via ARIA. Styled to resemble audio plugin knobs.
interface KnobProps {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onChange: (v: number) => void;
  id?: string;
}

const Knob: React.FC<KnobProps> = ({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  onChange,
  id,
}) => {
  // Geometry
  const knobRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const startValRef = useRef(0);

  const percent = (value - min) / (max - min);
  const rotation = useMemo(() => {
    // Map percent to an arc, e.g., -135deg to +135deg (common in plugin UIs)
    const minDeg = -135;
    const maxDeg = 135;
    return minDeg + percent * (maxDeg - minDeg);
  }, [percent]);

  const setFromDelta = useCallback(
    (deltaY: number) => {
      // Drag down increases value (typical in audio UIs)
      const sensitivity = (max - min) / 150; // pixels per unit
      const raw = startValRef.current + deltaY * sensitivity;
      const next = clamp(Math.round(raw / step) * step, min, max);
      onChange(next);
    },
    [min, max, step, onChange]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    draggingRef.current = true;
    startYRef.current = e.clientY;
    startValRef.current = value;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const delta = startYRef.current - e.clientY; // drag down => positive delta
    setFromDelta(delta);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    draggingRef.current = false;
    try { (e.target as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
  };

  // Keyboard support for accessibility
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      e.preventDefault();
      onChange(clamp(value + step, min, max));
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      e.preventDefault();
      onChange(clamp(value - step, min, max));
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(min);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(max);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      onChange(clamp(value + step * 10, min, max));
    } else if (e.key === "PageDown") {
      e.preventDefault();
      onChange(clamp(value - step * 10, min, max));
    }
  };

  const valueId = id ? `${id}-value` : undefined;
  const labelId = id ? `${id}-label` : undefined;

  return (
    <div className="flex flex-col items-center select-none">
      <div id={labelId} className="text-sm text-gray-800 dark:text-gray-200 mb-2" aria-live="polite">
        {label}
      </div>

      <div
        ref={knobRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        tabIndex={0}
        role="slider"
        aria-roledescription="knob"
        aria-labelledby={labelId}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value}`}
        aria-describedby={valueId}
        onKeyDown={onKeyDown}
        className="relative h-24 w-24 rounded-full bg-gradient-to-b from-zinc-200 to-zinc-300 dark:from-zinc-700 dark:to-zinc-800 shadow-inner border border-zinc-400 dark:border-zinc-600 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        {/* Ticks */}
        <div className="absolute inset-1 rounded-full bg-zinc-100 dark:bg-zinc-900 shadow" />
        {/* Indicator */}
        <div
          className="absolute top-1 left-1 right-1 bottom-1 rounded-full"
          aria-hidden
          style={{
            transform: `rotate(${rotation}deg)`,
          }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[calc(50%-40px)] h-5 w-1 rounded bg-indigo-600 dark:bg-indigo-400 shadow" />
        </div>
      </div>

      <div id={valueId} className="mt-2 text-sm font-mono text-gray-900 dark:text-gray-100" aria-live="polite">
        {value}
      </div>
    </div>
  );
};

// Slider field with visible label and value text
interface SliderProps {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onChange: (v: number) => void;
  id?: string;
}

const Slider: React.FC<SliderProps> = ({ label, min = 0, max = 100, step = 1, value, onChange, id }) => {
  const valueId = id ? `${id}-value` : undefined;
  const labelId = id ? `${id}-label` : undefined;

  return (
    <div className="w-full">
      <label id={labelId} htmlFor={id} className="block text-sm text-gray-800 dark:text-gray-200 mb-1">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-labelledby={labelId}
        aria-describedby={valueId}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 rounded bg-zinc-300 dark:bg-zinc-700 appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      <div id={valueId} className="mt-1 text-sm font-mono text-gray-900 dark:text-gray-100" aria-live="polite">
        {value}
      </div>
    </div>
  );
};

// Simple text label (static), included to satisfy requirement and be screen readable
const SRLabel: React.FC<{ id?: string; text: string }> = ({ id, text }) => (
  <p id={id} className="text-sm text-gray-800 dark:text-gray-200" aria-live="polite">{text}</p>
);

// Main plugin faceplate
const Faceplate: React.FC = () => {
  const [gain, setGain] = useState(50);
  const [mix, setMix] = useState(25);

  return (
    <main className="max-w-3xl mx-auto p-6">
      <section
        className="rounded-2xl p-6 bg-gradient-to-br from-zinc-50 to-zinc-200 dark:from-zinc-900 dark:to-zinc-800 shadow-xl border border-zinc-300 dark:border-zinc-700"
        aria-label="Audio plugin demo panel"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 mb-4">
          Demo
        </h1>

        <SRLabel text="Plugin on a stick" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start mt-6">
          <div className="flex flex-col items-center">
            <Knob id="gain" label="Input Gain" value={gain} onChange={setGain} min={0} max={100} step={1} />
          </div>

          <div className="md:col-span-2 flex flex-col gap-4">
            <Slider id="mix" label="Wet/Dry Mix" value={mix} onChange={setMix} min={0} max={100} step={1} />

            {/* A clearly visible text label as requested */}
            <div className="rounded-xl p-4 bg-white/60 dark:bg-zinc-900/60 border border-zinc-300 dark:border-zinc-700">
              <h2 className="text-base font-medium text-gray-900 dark:text-gray-100">Status</h2>
              <p className="text-sm text-gray-800 dark:text-gray-200 mt-1">
                Current settings — Gain: <span className="font-mono">{gain}</span>, Mix: <span className="font-mono">{mix}</span>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

// Secondary/help page
const Help: React.FC = () => (
  <main className="max-w-3xl mx-auto p-6">
    <section className="rounded-2xl p-6 bg-white dark:bg-zinc-900 shadow-xl border border-zinc-200 dark:border-zinc-800">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Help & Keyboard Tips</h1>
      <ul className="list-disc pl-5 text-sm text-gray-800 dark:text-gray-200 space-y-2">
        <li>Knob: drag up/down with the mouse, or use Arrow keys for fine steps, PageUp/PageDown for coarse steps, Home/End to jump to min/max.</li>
        <li>Slider: use your mouse or keyboard arrows. Values are announced via screen readers and are visible as text.</li>
        <li>All controls are focusable and expose <code className="font-mono">role="slider"</code> semantics with live value text.</li>
      </ul>
    </section>
  </main>
);

// App with React Router
const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gradient-to-b from-zinc-100 to-zinc-200 dark:from-zinc-950 dark:to-zinc-900">
        <nav className="sticky top-0 backdrop-blur bg-white/70 dark:bg-zinc-950/50 border-b border-zinc-200 dark:border-zinc-800 z-10">
          <div className="max-w-3xl mx-auto px-6 py-3 flex items-center gap-4">
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">A11y Plugin Demo</span>
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `text-sm px-3 py-1 rounded-full ${isActive ? "bg-indigo-600 text-white" : "text-gray-800 dark:text-gray-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70"}`
              }
            >
              Demo
            </NavLink>
            <NavLink
              to="/help"
              className={({ isActive }) =>
                `text-sm px-3 py-1 rounded-full ${isActive ? "bg-indigo-600 text-white" : "text-gray-800 dark:text-gray-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70"}`
              }
            >
              Help
            </NavLink>
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<Faceplate />} />
          <Route path="/help" element={<Help />} />
        </Routes>

        <footer className="max-w-3xl mx-auto px-6 py-6 text-xs text-gray-600 dark:text-gray-400">
        </footer>
      </div>
    </BrowserRouter>
  );
};

export default App;
