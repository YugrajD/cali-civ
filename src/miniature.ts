import type { Place, Incident, townStats, seasonOf } from "./world";

export type Snapshot = ReturnType<typeof townStats> & {
  season: ReturnType<typeof seasonOf>;
  night: boolean;
  building: boolean;
  incident?: Incident;
  turbine: boolean;
  industry: boolean;
};
type Pen = CanvasRenderingContext2D;
export function randomStream(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function skyline(s: ReturnType<typeof townStats>) {
  return Math.max(
    1,
    Math.min(
      16,
      Math.floor(
        Math.log2(1 + s.people / 3500) * 1.1 +
          s.development * 0.55 +
          s.prosperity / 32,
      ),
    ),
  );
}
export function polygon(c: Pen, color: string, ...points: number[]) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function block(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  roof: string,
  night: boolean,
  tower: boolean,
  rand: () => number,
) {
  const side = w * 0.56,
    top = y - h;
  polygon(
    c,
    "#10142766",
    x - w,
    y - 2,
    x + side,
    y - 5,
    x + w * 1.6,
    y + 2,
    x,
    y + side,
  );
  polygon(
    c,
    night ? "#213148" : tower ? "#8796a0" : "#9a7560",
    x,
    y,
    x + side,
    y - side * 0.44,
    x + side,
    top - side * 0.44,
    x,
    top,
  );
  polygon(
    c,
    night ? "#344659" : tower ? "#d8e0dc" : "#f8e1ba",
    x - w,
    y - w * 0.25,
    x,
    y,
    x,
    top,
    x - w,
    top - w * 0.25,
  );
  polygon(
    c,
    night ? "#627086" : roof,
    x - w,
    top - w * 0.25,
    x - w + side,
    top - w * 0.25 - side * 0.44,
    x + side,
    top - side * 0.44,
    x,
    top,
  );
  if (!tower) {
    polygon(
      c,
      night ? "#45546a" : roof,
      x - w - 1,
      top - w * 0.25,
      x - w + side * 0.5,
      top - w * 0.7,
      x + side * 0.5,
      top - w * 0.45,
      x + 1,
      top + 1,
    );
    polygon(
      c,
      night ? "#202c45" : "#643624",
      x,
      top,
      x + side * 0.5,
      top - w * 0.45,
      x + side,
      top - side * 0.44,
    );
  }
  for (let row = 3; row < h - 1; row += 4) {
    for (let col = 2; col < w - 1; col += 3) {
      c.fillStyle = night && rand() > 0.33 ? "#ffd77b" : "#26364a";
      c.fillRect(x - col - 1, top + row - col * 0.25, 1.8, 2);
    }
  }
  if (tower && h > 32) {
    c.fillStyle = night ? "#ffe384" : "#445160";
    c.fillRect(x - 3, top - 12, 1, 10);
  }
}

export function drawDistrict(c: Pen, p: Place, s: Snapshot) {
  const n = skyline(s),
    rand = randomStream(+p.id);
  const { kind } = p,
    winter = s.season === "Winter",
    snow = s.incident === "snow" || (winter && kind === "mountain");
  const desert = kind === "desert" || s.incident === "drought";
  const land = s.night
    ? "#243542"
    : snow
      ? "#d1dcdf"
      : desert
        ? "#d9a767"
        : s.season === "Autumn"
          ? "#b7955c"
          : "#88965e";
  const roof = snow
    ? "#fff"
    : kind === "campus"
      ? "#bb6344"
      : desert
        ? "#deb578"
        : "#ce754b";
  const tower = kind === "metro" || n >= 11;
  polygon(c, "#17243280", -85, 1, -15, -27, 86, 0, 14, 33);
  polygon(c, land, -84, -2, -15, -30, 84, -3, 14, 29);
  if (kind === "farm" || kind === "rural") {
    for (let i = 0; i < 9; i++) {
      const x = i * 6 - 82;
      polygon(
        c,
        s.night
          ? "#38474a"
          : i % 2
            ? land
            : s.season === "Summer"
              ? "#f4c358"
              : "#5f7433",
        x,
        0 + i * 1.9,
        x + 32,
        -13 + i * 1.9,
        x + 37,
        -11 + i * 1.9,
        x + 5,
        2 + i * 1.9,
      );
    }
  }
  if (kind === "port") {
    polygon(
      c,
      s.night ? "#132939" : "#3983a5",
      -81,
      0,
      -52,
      -13,
      38,
      18,
      14,
      30,
    );
    for (let i = 0; i < 4; i++)
      polygon(
        c,
        "#85623c",
        -53 + i * 18,
        -10 + i * 6,
        -49 + i * 18,
        -9 + i * 6,
        -65 + i * 18,
        -1 + i * 6,
        -69 + i * 18,
        -2 + i * 6,
      );
  }
  for (let i = 0; i < (kind === "mountain" ? 42 : 15); i++) {
    const x = (rand() - 0.5) * 134,
      y = (rand() - 0.5) * (40 - Math.abs(x) * 0.44),
      h = (kind === "mountain" ? 10 : 4) + rand() * 9;
    if (desert || (kind === "port" && y > x * 0.35 + 6)) continue;
    polygon(c, s.night ? "#122332" : "#1c4937", x - 4, y, x, y - h, x + 4, y);
    polygon(
      c,
      snow ? "#f8ffff" : s.night ? "#253f44" : "#628457",
      x - 3,
      y - 3,
      x,
      y - h,
      x,
      y - 2,
    );
  }
  polygon(c, s.night ? "#151d2b" : "#716654", -63, 6, 29, -23, 35, -21, -59, 8);
  polygon(
    c,
    s.night ? "#151d2b" : "#74695a",
    -36,
    -20,
    58,
    9,
    53,
    12,
    -40,
    -18,
  );
  const blocks = Array.from({ length: 4 + n * 2 }, (_, i) => {
    const x = (rand() - 0.5) * (66 + n * 3),
      y = (rand() - 0.5) * (32 - Math.abs(x) * 0.25);
    const height = tower
      ? (n * 3 + 6) * (1 - Math.abs(x) / 70) * (0.4 + 0.72 * rand())
      : 5 + rand() * 9;
    return { x, y, h: height, w: i % 3 === 0 ? 14 : 9 };
  }).sort((a, b) => a.y - b.y);
  for (const b of blocks) {
    if (kind === "port" && b.y > b.x * 0.35 + 6) continue;
    block(
      c,
      b.x,
      b.y,
      b.w,
      b.h,
      b.h > 17 ? "#f0ead9" : roof,
      s.night,
      b.h > 17,
      rand,
    );
  }
  if (kind === "campus" || kind === "farm") {
    block(c, 15, 6, 20, 12, roof, s.night, false, rand);
    block(c, 8, 0, 8, 28, "#b95432", s.night, false, rand);
  }
  if (kind === "port" || s.building) {
    c.fillStyle = s.night ? "#b78e44" : "#ffb332";
    c.fillRect(29, -32, 3, 37);
    c.fillRect(19, -32, 32, 2);
    c.fillStyle = "#182a37";
    c.fillRect(47, -30, 1, 19);
    c.fillRect(45, -11, 5, 3);
    if (s.building) {
      for (let i = 0; i < 4; i++) {
        c.fillRect(17 + i * 5, -18, 1, 21);
        c.fillRect(17, -18 + i * 6, 16, 1);
      }
    }
  }
  if (s.industry) {
    for (let i = 0; i < 2; i++) {
      c.fillStyle = "#954832";
      c.fillRect(-32 + i * 7, -29, 5, 27);
      c.fillStyle = "#edcc9f";
      c.fillRect(-32 + i * 7, -25, 5, 4);
    }
  }
}

export function effects(c: Pen, s: Snapshot, t: number) {
  if (s.turbine) {
    c.save();
    c.translate(-43, -28);
    c.fillStyle = "#eee";
    c.fillRect(-1, 0, 2, 32);
    c.rotate(t * 1.4);
    for (let i = 0; i < 3; i++) {
      polygon(c, "#fff", 0, 0, 2, -4, 0, -17, -1, -3);
      c.rotate((Math.PI * 2) / 3);
    }
    c.restore();
  }
  if (
    (s.industry && s.activity > 0.24) ||
    s.incident === "quake" ||
    s.incident === "fire"
  ) {
    for (let i = 0; i < 6; i++) {
      const f = (t * 0.29 + i / 6) % 1;
      c.beginPath();
      c.arc(-29 + f * 21, -29 - f * 26, 3 + f * 7, 0, Math.PI * 2);
      c.fillStyle = "rgba(223,221,213," + 0.56 * (1 - f) + ")";
      c.fill();
    }
  }
  if (
    s.incident === "snow" ||
    (s.season === "Winter" && s.district === "Sierra Highlands")
  ) {
    for (let i = 0; i < (s.incident ? 75 : 20); i++) {
      c.fillStyle = "#fff";
      c.fillRect(
        ((i * 37 + t * 6) % 160) - 80,
        ((i * 29 + t * 19) % 85) - 69,
        1.7,
        1.7,
      );
    }
  }
  if (s.incident) {
    c.fillStyle = "#973318";
    c.fillRect(38, -43, 15, 18);
    c.fillStyle = "#fff";
    c.font = "bold 15px Arial";
    c.textAlign = "center";
    c.fillText("!", 45, -28);
  }
}

export function districtImage(p: Place, s: Snapshot) {
  const tile = document.createElement("canvas");
  tile.width = 360;
  tile.height = 240;
  const c = tile.getContext("2d")!;
  c.scale(2, 2);
  c.translate(90, 82);
  drawDistrict(c, p, s);
  return tile;
}

export function panorama(
  c: Pen,
  p: Place,
  s: Snapshot,
  t: number,
  tile: HTMLCanvasElement,
) {
  const rand = randomStream(+p.id);
  const sea =
    p.kind === "port" || ["San Francisco", "San Diego"].includes(p.name);
  const sky = c.createLinearGradient(0, 0, 0, 118);
  sky.addColorStop(0, s.night ? "#0a1633" : "#407b9f");
  sky.addColorStop(1, s.night ? "#814356" : "#f9ddaa");
  c.fillStyle = sky;
  c.fillRect(0, 0, 360, 210);
  if (s.night)
    for (let i = 0; i < 65; i++) {
      c.fillStyle = "#fff9";
      c.fillRect(rand() * 360, rand() * 93, 1, 1);
    }
  c.fillStyle = s.night ? "#e2ebff" : "#ffedb0";
  c.beginPath();
  c.arc(275, 42, 15, 0, Math.PI * 2);
  c.fill();
  for (let j = 0; j < 3; j++) {
    let y = 95;
    for (let i = 0; i < 360; i += 10) {
      const next =
        80 +
        16 * j +
        Math.sin(i * 0.037 + j * 9) * 15 +
        rand() * 12 -
        (p.kind === "mountain" ? 22 : 0);
      polygon(
        c,
        (s.night
          ? ["#423550", "#252f45", "#122032"]
          : ["#778497", "#516976", "#425451"])[j],
        i,
        y,
        i + 10,
        next,
        i + 10,
        210,
        i,
        210,
      );
      y = next;
    }
  }
  c.fillStyle = s.night
    ? "#162739"
    : sea
      ? "#336f94"
      : p.kind === "desert"
        ? "#bd895c"
        : "#81915e";
  c.fillRect(0, 127, 360, 83);
  for (let i = 0; i < 130; i++) {
    c.fillStyle = sea ? "#c9eaff5e" : "#32261238";
    c.fillRect(
      (rand() * 360 + (sea ? t * 4 : 0)) % 360,
      130 + rand() * 80,
      rand() * 21,
      1.2,
    );
  }
  c.drawImage(tile, 0, -8, 360, 240);
  c.save();
  c.translate(180, 156);
  c.scale(2, 2);
  effects(c, s, t);
  c.restore();
  if (!sea) {
    polygon(c, "#44474b", 0, 199, 360, 172, 360, 181, 0, 208);
    for (let i = 0; i < 3 + s.activity * 5; i++) {
      const x = (t * 23 + i * 79) % 360;
      c.fillStyle = i % 2 ? "#b95436" : "#e6c693";
      c.fillRect(x, 199 - x * 0.075, 9, 4);
      c.fillStyle = s.night ? "#fff393" : "#fff";
      c.fillRect(x + 8, 200 - x * 0.075, 2, 2);
    }
  }
}

// Draw the settlement fringe once per sprite. Its pattern is stable as the camera moves.
export function fringe(p: Place, s: Snapshot) {
  const tile = document.createElement("canvas");
  tile.width = 440;
  tile.height = 300;
  const c = tile.getContext("2d")!,
    rand = randomStream(+p.id + 311);
  c.translate(220, 150);
  const dry = s.incident === "drought" || p.kind === "desert";
  const palette = dry
    ? ["#bc7641", "#c29454", "#daa459", "#ce9e65"]
    : s.season === "Summer"
      ? ["#64844a", "#a3963e", "#e6b64e", "#c39349"]
      : s.season === "Autumn"
        ? ["#985333", "#bf8634", "#d8b46d", "#726e37"]
        : s.season === "Spring"
          ? ["#789c4a", "#5b8835", "#a5b74f", "#c6b662"]
          : ["#728043", "#a19553", "#ceb173", "#6e904d"];
  const suburb = p.kind === "metro" || p.kind === "campus";
  const farm =
    p.kind === "farm" || s.district === "Central Valley" || p.kind === "rural";
  const mountain = p.kind === "mountain";
  c.rotate((rand() - 0.5) * 0.6);
  c.scale(1, 0.67);
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const r = Math.hypot(i, j);
      if (r > 2.4 + rand() * 3 || rand() < 0.18) continue;
      const x = i * 36,
        y = j * 36;
      if (mountain) {
        for (let k = 0; k < 11; k++) {
          const a = x + rand() * 36,
            b = y + rand() * 36;
          polygon(
            c,
            s.night ? "#112335" : "#103a2ad4",
            a - 3,
            b,
            a,
            b - 13,
            a + 4,
            b,
          );
          polygon(
            c,
            s.season === "Winter" ? "#e1eceda6" : "#537642",
            a - 2,
            b - 6,
            a,
            b - 14,
            a + 2,
            b - 7,
          );
        }
      } else if (suburb && r < 1.65 + skyline(s) / 7) {
        c.fillStyle = s.night ? "#102238" : "#656253c9";
        c.fillRect(x, y, 36, 36);
        c.fillStyle = s.night ? "#635946" : "#dcc797";
        c.fillRect(x, y, 2, 36);
        c.fillRect(x, y, 36, 2);
        for (let m = 0; m < 4; m++)
          for (let n = 0; n < 3; n++) {
            c.fillStyle = s.night
              ? rand() < 0.4
                ? "#ffc064"
                : "#374961"
              : rand() < 0.4
                ? "#d2c5a2"
                : "#9f8b78";
            c.fillRect(
              x + 4 + m * 8,
              y + 4 + n * 11,
              rand() * 4 + 2,
              rand() * 6 + 3,
            );
          }
      } else if (farm || dry) {
        c.fillStyle = s.night ? "#252f36" : palette[Math.floor(rand() * 4)];
        c.fillRect(x, y, 35, 35);
        c.fillStyle = dry ? "#6e4e3577" : "#36453077";
        for (let k = 0; k < 8; k++) c.fillRect(x + 2 + k * 4, y, 2, 35);
        if (!dry && rand() < 0.32) {
          c.fillStyle = "#19442d";
          for (let k = 0; k < 8; k++) c.fillRect(x + 4 * k, y, 3, 4);
        }
      }
    }
  return tile;
}
