import { useRef } from "react";

// Sơ đồ minh họa cơ chế chiến thuật Bạch Đằng, không phải bản đồ khảo cổ.
// Nước lên: bãi cọc chìm, thuyền địch tiến vào. Nước rút: cọc nhô lên, thuyền mắc cọc.
const STAKES = Array.from({ length: 14 }, (_, i) => ({
  x: 300 + (i % 7) * 20,
  y: 150 + Math.floor(i / 7) * 34 + (i % 2) * 10,
}));
const ENEMY = [
  { x: 330, y: 168 },
  { x: 380, y: 196 },
  { x: 420, y: 160 },
];

export function isOnBank(y, lowTide) {
  return lowTide ? y < 130 || y > 236 : y < 112 || y > 252;
}

export default function BachDangMap({
  lowTide,
  showStakes,
  markers = [],
  onPlace,
  onRemove,
  readOnly = false,
}) {
  const svg = useRef(null);
  const water = lowTide ? { top: 130, bottom: 236 } : { top: 112, bottom: 252 };

  function place(event) {
    if (readOnly || !onPlace) return;
    const node = svg.current;
    const point = node.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(node.getScreenCTM().inverse());
    onPlace({ x: Math.round(local.x), y: Math.round(local.y) });
  }

  return (
    <svg
      ref={svg}
      className={`dh-bachdang${readOnly ? " is-readonly" : ""}`}
      viewBox="0 0 600 360"
      role="img"
      aria-label={`Sơ đồ sông Bạch Đằng, ${lowTide ? "nước rút" : "nước lên"}${showStakes ? ", đang hiển thị bãi cọc" : ""}, ${markers.length} vị trí phục binh`}
      onClick={place}
    >
      <rect width="600" height="360" fill="#5f8f4e" />
      <path
        d="M0 0 H600 V80 C520 96 460 70 380 90 C300 108 220 80 140 96 C80 108 40 92 0 100 Z"
        fill="#4b7a3d"
      />
      <path
        d="M0 360 H600 V280 C520 268 450 296 360 276 C280 260 200 290 120 272 C70 262 30 276 0 270 Z"
        fill="#4b7a3d"
      />
      <g fill="#3c6531" opacity=".8">
        <path d="M60 60 l30 -40 l30 40 Z" />
        <path d="M120 66 l24 -32 l24 32 Z" />
        <path d="M470 54 l28 -36 l28 36 Z" />
        <path d="M90 330 l26 -34 l26 34 Z" />
        <path d="M480 336 l30 -40 l30 40 Z" />
      </g>

      <rect
        className="dh-bd-water"
        x="0"
        y={water.top}
        width="600"
        height={water.bottom - water.top}
        fill="#2f6f9e"
      />
      <g
        className="dh-bd-flow"
        stroke="#ffffff"
        strokeOpacity=".35"
        strokeWidth="2"
        fill="none"
      >
        {[0, 1, 2].map((row) => (
          <path
            key={row}
            d={`M-30 ${water.top + 22 + row * ((water.bottom - water.top - 40) / 2)} q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`}
          />
        ))}
      </g>
      <text
        x="560"
        y={water.top + 20}
        textAnchor="end"
        fontSize="13"
        fill="#e6f2ff"
      >
        Ra biển →
      </text>

      {(showStakes || lowTide) &&
        STAKES.map((stake, i) => {
          const exposed = lowTide;
          return (
            <g key={i} opacity={exposed ? 1 : 0.55}>
              <path
                d={`M${stake.x - 5} ${stake.y + 14} L${stake.x} ${stake.y - 8} L${stake.x + 5} ${stake.y + 14} Z`}
                fill={exposed ? "#5b3a1e" : "none"}
                stroke={exposed ? "#d9d9d9" : "#e6f2ff"}
                strokeDasharray={exposed ? undefined : "3 3"}
                strokeWidth="2"
              />
            </g>
          );
        })}

      {ENEMY.map((ship, i) => (
        <g
          key={i}
          className="dh-bd-ship"
          transform={`translate(${lowTide ? ship.x : ship.x - 110 + i * 10} ${ship.y}) rotate(${lowTide ? (i % 2 ? 14 : -12) : 0})`}
        >
          <path d="M-22 0 L22 0 L15 9 L-15 9 Z" fill="#3a2a2a" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="-26"
            stroke="#2a1a1a"
            strokeWidth="2"
          />
          <path d="M1 -25 L17 -6 L1 -6 Z" fill="#c94b3a" />
        </g>
      ))}

      {markers.map((marker, i) => (
        <g
          key={`${i}-${marker.x}-${marker.y}`}
          className="dh-bd-marker"
          transform={`translate(${marker.x} ${marker.y})`}
          onClick={(event) => {
            if (readOnly) return;
            event.stopPropagation();
            onRemove?.(i);
          }}
        >
          <circle r="13" fill="#ffd166" stroke="#7a4a00" strokeWidth="3" />
          <text
            y="5"
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#4a2a00"
          >
            {i + 1}
          </text>
        </g>
      ))}

      <rect
        x="10"
        y="10"
        width="138"
        height="26"
        rx="13"
        fill="#0d1630"
        opacity=".75"
      />
      <text
        x="79"
        y="28"
        textAnchor="middle"
        fontSize="13"
        fill="#fff"
        fontWeight="700"
      >
        {lowTide ? "Nước rút" : "Nước lên"}
      </text>
    </svg>
  );
}
