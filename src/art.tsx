import { factions } from "./data";
export const star =
  "0,-10 2.4,-3.1 9.5,-3.1 3.8,1.2 5.9,8.1 0,4 -5.9,8.1 -3.8,1.2 -9.5,-3.1 -2.4,-3.1";
export function Eagle() {
  return (
    <svg width="54" height="39" viewBox="0 0 74 48" fill="#ffda76">
      {[0, 1].map((n) => (
        <g key={n} transform={n ? "translate(74) scale(-1 1)" : ""}>
          <path d="M34 17L26 7 0 2 5 9 27 14 6 11 11 17 28 19 13 19 18 24 29 24 22 26 25 29 34 27Z" />
          <path d="M36 29L25 41 31 40 31 45 37 41Z" />
        </g>
      ))}
      <path d="M32 16L35 9 33 6 41 6 45 10 40 10 41 17" />
      <path
        fill="#17366c"
        stroke="#ffda76"
        strokeWidth="2"
        d="M26 16H48Q49 32 37 37Q25 32 26 16Z"
      />
      <polygon points={star} transform="translate(37 25) scale(.77)" />
    </svg>
  );
}
export function Flag({ i }: { i: number }) {
  const bg = [
    "#194782",
    "#145740",
    "#923039",
    "#126181",
    "#e5e2c9",
    "#474777",
    "#b94928",
    "#15553d",
    "#9a3234",
  ][i];
  const gold = "#ffce54";
  return (
    <svg
      className="flag"
      viewBox="0 0 54 32"
      aria-label={factions[i].name + " flag"}
    >
      <path fill={bg} d="M0 0H54V32H0Z" />
      <g fill={gold}>
        {
          [
            <>
              <path
                fill="#fff6d9"
                d="M0 20Q7 16 14 20T28 20T42 20T56 20V26Q49 22 42 26T28 26T14 26T0 26Z"
              />
              <polygon points={star} transform="translate(26 10) scale(.85)" />
            </>,
            <>
              <path d="M18 0H36V32H18Z" />
              <path
                stroke="#12432d"
                strokeWidth="2"
                d="M27 28V6m0 7l-6-5m6 10l-6-5m6 10l-6-5m6-5l6-5m-6 10l6-5m-6 10l6-5"
              />
            </>,
            <>
              <path d="M0 26H54V32H0Z" />
              <polygon
                points={star}
                fill="#fff5d2"
                transform="translate(27 13) scale(1.13)"
              />
            </>,
            <>
              <path fill="white" d="M0 0H54V5H0ZM0 27H54V32H0Z" />
              <path
                d="M27 7V23M20 13H34M17 16Q27 31 37 16"
                fill="none"
                stroke={gold}
                strokeWidth="3"
              />
              <circle cx="27" cy="9" r="3" />
            </>,
            <>
              <path
                fill="#215639"
                d="M0 25H54V32H0ZM26 2L18 13H22L14 22H38L30 13H34Z"
              />
              <circle cx="44" cy="8" r="4" fill="#b63b24" />
            </>,
            <>
              <path fill="white" d="M0 27L15 11 20 16 30 3 54 27Z" />
              <path d="M0 27L16 17 20 22 29 11 31 17 36 15 52 27Z" />
            </>,
            <>
              <g stroke={gold} strokeWidth="2">
                {Array.from({ length: 11 }, (_, k) => (
                  <path
                    key={k}
                    transform={"rotate(" + k * 18 + " 27 23)"}
                    d="M11 23H7"
                  />
                ))}
              </g>
              <circle cx="27" cy="23" r="11" />
              <path d="M0 23H54V32H0Z" fill="#723123" />
            </>,
            <>
              <path fill="#3b82ab" d="M0 0H54V14H0Z" />
              <path fill="white" d="M0 12H54V21H0Z" />
              <path d="M27 1L16 23H38Z" fill="#103d2d" />
            </>,
            <>
              <path d="M0 0L27 18 11 0H18L27 18 25 0H29L27 18 36 0H43L27 18 54 0V18H0Z" />
              <path fill="#26365d" d="M0 17H54V32H0Z" />
              <polygon points={star} transform="translate(27 17)" />
            </>,
          ][i]
        }
      </g>
    </svg>
  );
}
export function Banner() {
  return (
    <div className="banner">
      <svg viewBox="0 0 360 127" preserveAspectRatio="none">
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stopColor="#0b2349" />
            <stop offset=".32" stopColor="#52517a" />
            <stop offset=".65" stopColor="#ee8660" />
            <stop offset=".85" stopColor="#ffcc73" />
            <stop offset="1" stopColor="#61416a" />
          </linearGradient>
        </defs>
        <path fill="url(#sky)" d="M0 0H360V127H0Z" />
        <circle cx="225" cy="91" r="22" fill="#ffdf89" />
        <g fill="#ffbd77" opacity=".72">
          <path d="M0 71L63 74H0ZM148 65L229 64 181 62ZM260 71L344 65H360V68ZM30 60L137 62 90 59ZM160 81L265 79 206 83Z" />
        </g>
        <path
          fill="#965268"
          d="M0 73L46 80 67 77 115 96 159 87 176 92 191 89 210 97 226 94 238 98 269 87 307 91 360 69V108H0Z"
        />
        <path
          fill="#4b3656"
          d="M0 74L61 85 79 83 120 96 161 101 202 98 227 103 263 98 360 76V107H0Z"
        />
        <path fill="#473458" d="M0 106H360V127H0Z" />
        {Array.from({ length: 85 }, (_, i) => (
          <rect
            key={i}
            x={(i * 97) % 360}
            y={107 + (i % 20)}
            width={(i % 16) + 1}
            height="1"
            fill={i % 3 ? "#b66365" : "#fa9b65"}
          />
        ))}
        <g fill="#231f39">
          {Array.from({ length: 35 }, (_, i) => (
            <rect
              key={i}
              x={234 + i * 4}
              y={100 - (i % 6) * 2 - ((i * 17) % 11)}
              width="5"
              height="21"
            />
          ))}
          <path d="M277 96L282 67 287 96M299 97V76L303 72 307 76V97M250 100V85H257V100" />
        </g>
        <g stroke="#361c32" fill="none">
          <path
            strokeWidth="2"
            d="M0 84Q40 82 74 47Q140 128 180 75Q210 103 257 103"
          />
          <path strokeWidth="4" d="M0 89L258 104" />
          {Array.from({ length: 17 }, (_, i) => {
            const t = i / 17;
            return (
              <path
                key={i}
                d={
                  "M" +
                  (74 + 132 * t - 26 * t * t) +
                  " " +
                  (47 + 162 * t - 134 * t * t) +
                  "V" +
                  (93 + 7 * t)
                }
              />
            );
          })}
          {[74, 180].map((x, i) => (
            <g
              key={x}
              transform={
                "translate(" +
                x +
                " " +
                (i ? 74 : 46) +
                ") scale(" +
                (i ? 0.58 : 1) +
                ")"
              }
              strokeWidth="3"
            >
              <path d="M-4 0V72M4 0V72M-6 70H6M-4 6H4M-4 15H4M-4 26H4M-4 36H4M-4 49H4" />
            </g>
          ))}
        </g>
        <path
          fill="#101c34"
          d="M0 80L56 95 100 117 137 120 169 127H0ZM231 127L270 114 292 113 360 89V127Z"
        />
        {Array.from({ length: 34 }, (_, i) => {
          const x = i < 17 ? i * 4 : 360 - (i - 17) * 4;
          const y = 84 + Math.min(360 - x, x) * 0.5;
          return (
            <path
              key={i}
              transform={
                "translate(" +
                x +
                " " +
                y +
                ") scale(" +
                ((i % 4) * 0.25 + 0.55) +
                ")"
              }
              d="M0 -31L-4 -13H-2L-7 0H7L2 -13H4Z"
              fill="#101c34"
            />
          );
        })}
      </svg>
      <strong>Fractured West</strong>
    </div>
  );
}
