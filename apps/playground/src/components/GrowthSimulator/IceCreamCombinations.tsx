import { useState } from "react";
import { PlaybackControls } from "../TracePlayer/PlaybackControls.js";
import { useTracePlayback } from "../TracePlayer/useTracePlayback.js";
import { growthCount } from "./GrowthCount.js";
import "./IceCreamCombinations.css";

const flavors = [
  { name: "Vanilla", color: "#e9d8a6" },
  { name: "Chocolate", color: "#926344" },
  { name: "Mint", color: "#78c6a3" },
  { name: "Strawberry", color: "#ed8ca0" },
  { name: "Mango", color: "#eeb34d" },
  { name: "Coffee", color: "#ad8b73" },
  { name: "Lemon", color: "#f4e36c" },
  { name: "Caramel", color: "#ca9b65" },
] as const;

export function IceCreamCombinations() {
  const [n, setN] = useState(4);
  const selected = flavors.slice(0, n);
  const total = growthCount("square", n, 1);
  const playback = useTracePlayback(total, 0, 350);
  const step = playback.index;
  const active = step > 0 ? step - 1 : -1;
  const first = selected[Math.floor(active / n)];
  const second = selected[active % n];

  return (
    <section className="simulator-panel ice-cream-combinations" aria-label="Ice cream combinations">
      <p>Choose the number of flavors. Each row represents a first scoop; each column represents a second scoop. Order matters and repeats are allowed.</p>
      <div role="group" aria-label="Number of flavors" className="simulator-actions">
        {[2, 4, 8].map(size => (
          <button type="button" key={size} aria-pressed={size === n}
            onClick={() => { playback.reset(); setN(size); }}>
            {size} flavors
          </button>
        ))}
      </div>
      <p className="ice-cream-total" aria-live="polite">{n} × {n} = <strong>{total} combinations</strong></p>
      <div className="ice-cream-scroll" role="region" aria-label="Ordered scoop combination grid" tabIndex={0}>
        <table className="ice-cream-grid">
          <caption>First scoop (rows) × second scoop (columns)</caption>
          <thead><tr><th scope="col">First / second</th>{selected.map(flavor => <th scope="col" key={flavor.name}>{flavor.name}</th>)}</tr></thead>
          <tbody>
            {selected.map((a, i) => (
              <tr key={a.name}>
                <th scope="row">{a.name}</th>
                {selected.map((b, j) => {
                  const index = i * n + j;
                  return (
                    <td key={b.name} data-visited={index < step} data-current={index === active} aria-label={a.name + " then " + b.name}>
                      <svg viewBox="0 0 46 54" aria-hidden="true" focusable="false">
                        <path d="M13 29 L23 51 L33 29 Z" fill="#d5a46a" stroke="#805b35" strokeWidth="1" />
                        <circle cx="23" cy="25" r="11" fill={a.color} stroke="#604a38" strokeWidth="1" />
                        <circle cx="23" cy="13" r="11" fill={b.color} stroke="#604a38" strokeWidth="1" />
                      </svg>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PlaybackControls playback={playback} />
      <p aria-live="polite">{step} / {total} combinations visited{first && second ? ": " + first.name + " then " + second.name : ""}</p>
      <p>One row is one outer-loop iteration. Moving across its columns is the inner loop. Doubling both dimensions quadruples the combinations.</p>
    </section>
  );
}
