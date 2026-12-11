// Hình minh họa cho từng cảnh khi phim Hero Reel chưa được sản xuất.
// Mỗi loại cảnh là một bố cục SVG đơn giản theo phong cách 2D.

const sky = {
  palace: ["#1b1f4b", "#53306b"],
  hero: ["#3b1414", "#a8432a"],
  map: ["#e9d9b4", "#d7c08d"],
  march: ["#2a3c63", "#c77b3c"],
  camp: ["#1f2c4f", "#7a4b3a"],
  fort: ["#141a33", "#3a2a4f"],
  battle: ["#3a1410", "#d0552d"],
  city: ["#f3b45b", "#ffe2a8"],
  river: ["#20456b", "#7fb3d5"],
  stakes: ["#1f3e5c", "#5f93b8"],
};

function Flags({ y = 300, count = 7, color = "#c8352b" }) {
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const x = 90 + i * (620 / (count - 1));
        return (
          <g
            key={i}
            className="dh-scene-flag"
            style={{ animationDelay: `${-i * 0.3}s` }}
          >
            <line
              x1={x}
              y1={y}
              x2={x}
              y2={y - 90}
              stroke="#3a2a1a"
              strokeWidth="4"
            />
            <path
              d={`M${x} ${y - 90} L${x + 46} ${y - 78} L${x} ${y - 64} Z`}
              fill={color}
            />
          </g>
        );
      })}
    </g>
  );
}

function Water({ level = 330, color = "#2d6a96" }) {
  return (
    <g>
      <rect x="0" y={level} width="800" height={450 - level} fill={color} />
      {[0, 1, 2].map((row) => (
        <path
          key={row}
          className="dh-scene-wave"
          style={{ animationDelay: `${-row * 1.2}s` }}
          d={`M-40 ${level + 18 + row * 30} q40 -14 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0`}
          fill="none"
          stroke="#ffffff"
          strokeOpacity=".35"
          strokeWidth="3"
        />
      ))}
    </g>
  );
}

function Boat({ x, y, color = "#5b3a1e", sail = "#e8d9b0", flip = false }) {
  return (
    <g
      transform={`translate(${x} ${y}) ${flip ? "scale(-1 1)" : ""}`}
      className="dh-scene-boat"
    >
      <path d="M-50 0 L50 0 L36 18 L-36 18 Z" fill={color} />
      <line x1="0" y1="0" x2="0" y2="-60" stroke="#3a2a1a" strokeWidth="4" />
      <path d="M2 -58 L38 -12 L2 -12 Z" fill={sail} />
    </g>
  );
}

export default function SceneArt({ visual, hero }) {
  const [top, bottom] = sky[visual] || sky.palace;
  const id = `dh-sky-${visual}`;
  return (
    <svg
      className="dh-scene-art"
      viewBox="0 0 800 450"
      role="presentation"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="100%" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill={`url(#${id})`} />

      {visual === "palace" && (
        <g>
          <circle cx="640" cy="90" r="40" fill="#ffe8b0" opacity=".85" />
          <path d="M120 300 L400 200 L680 300 Z" fill="#2a1630" />
          <rect x="170" y="300" width="460" height="150" fill="#3a1f3a" />
          <path
            d="M200 240 L400 170 L600 240 L560 250 L400 200 L240 250 Z"
            fill="#c8932f"
          />
          {[230, 330, 470, 570].map((x) => (
            <g key={x} className="dh-scene-lantern">
              <line
                x1={x}
                y1="300"
                x2={x}
                y2="320"
                stroke="#c8932f"
                strokeWidth="2"
              />
              <ellipse cx={x} cy="334" rx="12" ry="16" fill="#e8483a" />
            </g>
          ))}
          <rect
            x="360"
            y="350"
            width="80"
            height="100"
            rx="40"
            fill="#1a0e1f"
          />
        </g>
      )}

      {visual === "hero" && (
        <g>
          <g stroke="#ffd98a" strokeOpacity=".25" strokeWidth="3">
            {Array.from({ length: 24 }, (_, i) => (
              <line
                key={i}
                x1="400"
                y1="225"
                x2="400"
                y2="-200"
                transform={`rotate(${i * 15} 400 225)`}
              />
            ))}
          </g>
          <circle
            cx="400"
            cy="225"
            r="120"
            fill={hero?.color || "#c8352b"}
            stroke="#ffd98a"
            strokeWidth="8"
          />
          <circle
            cx="400"
            cy="225"
            r="94"
            fill="none"
            stroke="#ffd98a"
            strokeOpacity=".6"
            strokeWidth="3"
            strokeDasharray="6 8"
          />
          <text
            x="400"
            y="245"
            textAnchor="middle"
            fontSize="56"
            fontWeight="800"
            fill="#fff4d6"
          >
            {(hero?.altName || hero?.name || "")
              .split(/\s+/)
              .slice(-2)
              .map((word) => word[0])
              .join("")}
          </text>
        </g>
      )}

      {visual === "map" && (
        <g>
          <path
            d="M470 20 C420 80 380 120 400 180 C420 240 360 280 330 330 C300 380 340 420 360 450"
            fill="none"
            stroke="#7a5a2a"
            strokeWidth="5"
            strokeDasharray="4 10"
          />
          <path
            className="dh-scene-route"
            d="M360 430 C340 380 320 340 360 290 C400 240 420 200 410 150 C400 100 430 60 470 30"
            fill="none"
            stroke="#c8352b"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {[
            [360, 430],
            [360, 290],
            [410, 150],
            [470, 30],
          ].map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r="12"
              fill="#fff4d6"
              stroke="#c8352b"
              strokeWidth="5"
            />
          ))}
          <text x="560" y="420" fontSize="20" fill="#7a5a2a" fontStyle="italic">
            Sơ đồ minh họa
          </text>
        </g>
      )}

      {(visual === "march" || visual === "camp") && (
        <g>
          <circle cx="620" cy="120" r="50" fill="#ffd27a" opacity=".7" />
          <path
            d="M0 300 L150 210 L300 280 L460 190 L620 270 L800 210 L800 450 L0 450 Z"
            fill="#1f2a3f"
          />
          <path
            d="M0 360 L200 310 L420 350 L600 300 L800 340 L800 450 L0 450 Z"
            fill="#141c2d"
          />
          {visual === "camp" ? (
            <g fill="#a8432a">
              {[140, 300, 460, 620].map((x) => (
                <path key={x} d={`M${x - 60} 400 L${x} 330 L${x + 60} 400 Z`} />
              ))}
            </g>
          ) : (
            <g fill="#0b1220">
              {Array.from({ length: 16 }, (_, i) => (
                <g key={i} transform={`translate(${40 + i * 48} 392)`}>
                  <circle cx="0" cy="-34" r="8" />
                  <rect x="-7" y="-26" width="14" height="28" rx="4" />
                  <line
                    x1="10"
                    y1="-50"
                    x2="10"
                    y2="2"
                    stroke="#0b1220"
                    strokeWidth="3"
                  />
                </g>
              ))}
            </g>
          )}
          <Flags
            y={visual === "camp" ? 330 : 360}
            count={visual === "camp" ? 5 : 8}
          />
        </g>
      )}

      {visual === "fort" && (
        <g>
          <circle cx="160" cy="90" r="34" fill="#f4f0d8" opacity=".8" />
          <rect x="180" y="250" width="440" height="200" fill="#2c2440" />
          {Array.from({ length: 11 }, (_, i) => (
            <rect
              key={i}
              x={180 + i * 40}
              y="232"
              width="22"
              height="22"
              fill="#2c2440"
            />
          ))}
          <rect
            x="360"
            y="330"
            width="80"
            height="120"
            rx="40"
            fill="#120d1f"
          />
          <g fill="#e0a43a" opacity=".85">
            {[230, 290, 510, 570].map((x) => (
              <rect key={x} x={x} y="290" width="16" height="22" rx="4" />
            ))}
          </g>
          <Flags y={250} count={4} color="#4d6fa8" />
        </g>
      )}

      {visual === "battle" && (
        <g>
          {[
            [160, 220, 90],
            [380, 180, 120],
            [620, 230, 100],
          ].map(([x, y, r]) => (
            <circle
              key={x}
              className="dh-scene-smoke"
              cx={x}
              cy={y}
              r={r}
              fill="#ffffff"
              opacity=".12"
            />
          ))}
          <path d="M0 340 L800 320 L800 450 L0 450 Z" fill="#2a120d" />
          <Flags y={340} count={6} />
          <g stroke="#ffd98a" strokeWidth="6" strokeLinecap="round">
            <line x1="330" y1="150" x2="470" y2="290" />
            <line x1="470" y1="150" x2="330" y2="290" />
          </g>
        </g>
      )}

      {visual === "city" && (
        <g>
          <circle cx="400" cy="260" r="140" fill="#fff3cf" opacity=".9" />
          <rect x="190" y="280" width="420" height="170" fill="#8a3b22" />
          <path d="M170 280 L400 200 L630 280 Z" fill="#6e2a18" />
          <path
            d="M260 230 L400 170 L540 230 L510 236 L400 192 L290 236 Z"
            fill="#c8932f"
          />
          {[280, 400, 520].map((x) => (
            <rect
              key={x}
              x={x - 34}
              y="340"
              width="68"
              height="110"
              rx="34"
              fill="#4a1a0e"
            />
          ))}
          <Flags y={280} count={3} />
        </g>
      )}

      {(visual === "river" || visual === "stakes") && (
        <g>
          <path
            d="M0 260 L120 200 L240 250 L360 190 L500 240 L640 180 L800 230 L800 320 L0 320 Z"
            fill="#1d3a2e"
          />
          <Water level={visual === "stakes" ? 340 : 310} />
          {visual === "stakes" &&
            Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d={`M${120 + i * 50} 420 L${130 + i * 50} 352 L${140 + i * 50} 420 Z`}
                fill="#4a2f1a"
                stroke="#c9c9c9"
                strokeWidth="2"
              />
            ))}
          <Boat
            x={visual === "stakes" ? 160 : 220}
            y={visual === "stakes" ? 326 : 296}
          />
          <Boat
            x={visual === "stakes" ? 640 : 560}
            y={visual === "stakes" ? 326 : 300}
            color="#2f2a44"
            sail="#c94b3a"
            flip
          />
        </g>
      )}
    </svg>
  );
}
