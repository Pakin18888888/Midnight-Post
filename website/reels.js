import { year } from "./config.js";
export const reels = {
  slate: ["#190f24", "#78243b", "#ffbb67", "#250d20"],
  recess: ["#133452", "#3e9492", "#ffbb71", "#17384d"],
  vault: ["#051f21", "#127458", "#fac976", "#0c3731"],
  duo: ["#181b48", "#2754c4", "#ff8e38", "#18194b"],
  wishes: ["#312465", "#9985cc", "#ffbfa9", "#403264"],
};
export function playReel({
  c,
  t,
  motif,
  take,
  z,
  actor,
  line,
  dot,
  glow,
  star,
  curve,
  ink,
  cream,
  place,
  box,
  label,
  pair,
  hall,
}) {
  const a = c.canvas.action || {},
    p = a.at ? curve(a.still ? 1 : (performance.now() - a.at) / 950) : 0,
    n = Math.round(take.frame),
    end = take.end,
    { sin, cos, PI } = Math,
    gold = "#ffd27a",
    rose = "#ff91b7",
    blue = "#82edff",
    swing = sin(take.push * PI);
  const coin = (x, y) => {
    dot(x, y, 12, gold);
    dot(x, y, 9, "#cf803a");
    label("฿", x, y + 5, 13, gold);
  };
  function food(x, y) {
    box(x - 12, y, 24, 24, "#ffc86c");
    line(
      [
        [x - 8, y],
        [x, y - 10],
        [x + 8, y],
      ],
      gold,
      3,
    );
    dot(x, y + 11, 4, ink);
  }
  function ball(x, y) {
    place(x, y, 1, t * 0.7 + take.frame * 3, () => {
      dot(0, 0, 14, cream);
      dot(0, 0, 5, ink);
      for (let j = 0; j < 5; j++)
        dot(11 * cos(j * 1.257), 11 * sin(j * 1.257), 3, ink);
    });
  }
  function cloud(x, y) {
    for (let i = -2; i <= 2; i++)
      dot(x + i * 16, y + Math.abs(i) * 4, 23 - Math.abs(i) * 5, "#ffe8e7");
  }
  const walk = sin(t * 6);
  c.save();
  c.translate(
    { slate: 0, recess: 22, vault: -13, duo: -32, wishes: 6 }[motif] * swing,
    (motif === "wishes" ? 26 : -9) * swing,
  );
  if (motif === "slate") {
    box(-139, -84, 278, 164, ink, 8);
    for (let i = -8; i <= 8; i++)
      for (const j of [-1, 1]) box(i * 15 - 4, j * 71 - 6, 9, 9, "#ffdb98");
    box(-126, -59, 252, 115, n === 3 && p ? "#777789" : "#873448");
    if (end || n === 5) {
      glow(0, 0, 98, "#ffbd5aaa");
      label(end ? year : "COMING SOON", 0, 13, end ? 49 : 19, cream);
      for (let i = -4; i <= 4; i++) box(i * 28 - 12, 39, 24, 19, "#451225", 7);
    } else if (!n) {
      box(-85, -18, 170, 65, ink);
      place(-85, -19, 1, -0.25 * (1 + sin(t * 2)), () => {
        box(0, -13, 170, 14, ink);
        for (let i = 0; i < 8; i++)
          line(
            [
              [8 + i * 20, -2],
              [15 + i * 20, -12],
            ],
            cream,
            8,
          );
      });
      label("SCENE 01", 0, 12, 22);
      label("HIGH SCHOOL", 0, 34, 11, gold);
    } else if (n === 1) {
      for (let i = -1; i <= 1; i++) {
        box(i * 80 - 36, -39, 72, 70, cream);
        line(
          [
            [i * 80 - 31, 20],
            [i * 80 - 8, -5],
            [i * 80 + 4, 6],
            [i * 80 + 31, -15],
          ],
          ink,
          3,
        );
        star(i * 80, -17 + sin(t * 3 + i) * 6, 7);
      }
    } else if (n === 2) {
      hall(-65, 28, 0.42);
      hall(65, 28, 0.42);
      pair(42, 49, true);
    } else {
      actor(0, 44, false, 0, 1, 0, 1);
      box(-26, 17, 52, 11, gold);
      if (n === 3)
        for (let i = 0; i < 17; i++)
          place(
            ((i * 67) % 212) - 106,
            p ? i * 5 - 44 : ((t * 46 + i * 73) % 92) - 46,
            1,
            sin(i + t * (1 - p)) * 0.4,
            () => {
              box(-19, -12, 38, 24, cream);
              box(-15, -8, 22, 2, ink);
            },
          );
      else label("DIRECTOR", 0, -37, 12, gold);
    }
  } else if (motif === "recess") {
    dot(75, -52, 30, gold);
    if (!n) {
      hall(0, 32, 1);
      for (const j of [-1, 1]) box(104 * j - 9, -66, 18, 130, ink);
      pair(29, 63, true);
    } else if (n < 4) {
      box(-114, -76, 228, 89, "#ffdd9355");
      for (let i = -1; i <= 1; i++) box(74 * i - 3, -76, 6, 89, ink);
      dot(0, -48, 23, cream);
      line(
        [
          [0, -64],
          [0, -48],
          [16 * cos(p * 17), -48 - 16 * sin(p * 17)],
        ],
        ink,
        3,
      );
      if (n === 1 || p > 0.3) pair(46, 65, true, 1);
      box(-84, 27, 168, 10, "#ab6539");
      for (const j of [-1, 1]) box(j * 64, 36, 7, 39, ink);
    } else {
      box(-134, 5, 268, 72, "#227161");
      line(
        [
          [-117, 65],
          [-91, 14],
          [91, 14],
          [117, 65],
          [-117, 65],
        ],
        cream,
        2,
      );
      pair(56, 43, true, end ? 1 : 0);
      ball(34 * sin(t * 2), 57);
    }
    for (let i = 0; i < 10; i++)
      place(
        ((t * 17 + i * 83) % 280) - 140,
        ((t * 22 + i * 59) % 172) - 88,
        1,
        t + i,
        () => box(-5, -2, 10, 4, gold),
      );
  } else if (motif === "vault") {
    for (let i = -4; i <= 4; i++) {
      const h = 58 + 35 * cos(i * 5);
      box(i * 31 - 14, 37 - h, 28, h, "#103537");
      for (let j = 0; j < h - 13; j += 13)
        box(i * 31 - 9, 44 - h + j, 14, 4, gold);
    }
    if (end || n === 4) {
      box(-73, -72, 146, 144, ink, 16);
      dot(0, 0, 60, gold);
      dot(0, 0, 54, "#136452");
      if (!end)
        for (let j = 0; j < 6; j++)
          line(
            [
              [0, 0],
              [42 * cos(t + (j * PI) / 3), 42 * sin(t + (j * PI) / 3)],
            ],
            gold,
            6,
          );
      else label(year, 0, 13, 38, gold);
    } else if (n === 2) {
      actor(-90, 54, false, 0, 1, 1);
      actor(-12, 54, true, 0, 1, 0, 1);
      actor(85, 54, false, 0, 1);
      box(-52, 15, 112, 9, ink);
      box(-6, -7, 41, 23, blue);
      food(-60 + 18 * p, 0);
      label(
        ["BOARDING PASS", "DINNER FOR TWO", "DINNER FOR ALL"][a.choice] ||
          "฿100,000",
        0,
        -63,
        16,
        gold,
      );
      if (a.choice === 2) pair(124, 74, true);
      if (a.choice === 0) label("✈", -120 + 240 * p, -37, 26);
      if (a.choice === 1) food(52, -2);
    } else {
      actor(0, 59, false, 0, 1);
      if (n === 1)
        line(
          [
            [-119, -1],
            [-66, -36],
            [-30, -24],
            [108, -86],
          ],
          gold,
          5,
        );
    }
    for (let i = 0; i < (end ? 15 : 3); i++)
      coin(123 * cos(i * 4 + t * 0.4), 76 * sin(i * 4 + t * 0.4));
  } else if (motif === "duo") {
    box(-139, 58, 278, 9, ink);
    if (n === 0 || n === 1) {
      line(
        [
          [-116, 58],
          [-86, -62],
          [82, -62],
          [117, 58],
        ],
        gold,
        5,
      );
      place(0, -62, 1, 0.2 * sin(t * 2), () => {
        for (let j of [-1, 1])
          line(
            [
              [j * 24, 0],
              [j * 24, 77],
            ],
            cream,
            2,
          );
        box(-31, 77, 62, 6, gold);
      });
    }
    if (n === 2) {
      box(-129, -94, 258, 51, ink);
      label("DEADLINE", 0, -73, 15);
      box(-105, -63, 211 * (1 - p) + 1, 9, rose);
      if (p === 1) label("CLEAR!", 0, -48, 12, gold);
    }
    if (n === 3) {
      hall(-76, 24, 0.44);
      hall(76, 24, 0.44);
      ball(35 * sin(t), 52);
    }
    if (n >= 4)
      for (let i = -2; i <= 2; i++) {
        box(i * 50 - 22, -72 - 9 * i, 44, 46, cream);
        box(i * 50 - 18, -68 - 9 * i, 36, 32, i % 2 ? blue : gold);
        star(i * 50, -52 - 9 * i, 6);
      }
    for (const j of [-1, 1]) {
      const x = j * (end ? 24 : 60) + walk * 7;
      actor(x, 57, false, n === 0 ? walk : 0, 1, end ? 1 : 0);
      label(j < 0 ? "P1" : "P2", x, -23, 14, j < 0 ? blue : gold);
    }
    if (end) {
      glow(0, 4, 50, "#ffaa56aa");
      star(0, 5, 10);
      box(-72, -86, 144, 51, ink);
      label(year, 0, -49, 33, gold);
    }
  } else {
    if (end) {
      for (let i = 0; i < 3; i++)
        star(
          106 * cos(t + 2.094 * i) * (1 - z),
          74 * sin(t + 2.094 * i) * (1 - z),
          13,
        );
      for (let i = 0; i < 42; i++) {
        const u = (i * PI) / 21;
        dot(
          z * 117 * sin(u) ** 3,
          -z * 6 * (13 * cos(u) - 5 * cos(2 * u) - 2 * cos(3 * u) - cos(4 * u)),
          2 + sin(t * 3 + i),
          rose,
        );
      }
      label(year, 0, 17, 39, gold);
    } else if (!n) {
      hall(0, 22, 1);
      actor(26 * sin(t), 62, true, walk, 0);
      for (let i = 0; i < 19; i++)
        dot(121 * sin(t * 0.5 + i), ((t * 24 + i * 89) % 162) - 81, 3, rose);
    } else if (n <= 2) {
      cloud(-77, 49);
      cloud(65, 43);
      actor(-35, 45, true, 0, 1, 1);
      star(23, -39, 14);
      for (let i = 0; i < 5; i++) {
        const x = 65 + 48 * cos(i + t),
          y = -30 + 37 * sin(t + i);
        for (let j of [-1, 1])
          dot(x + j * (4 + sin(t * 8)), y, 5, i % 2 ? rose : gold);
      }
    } else if (n === 3) {
      for (let i = 0; i < 10; i++)
        box(-61, 50 - i * 9, 122, 8, i % 2 ? cream : rose);
      place(0, -40, 1, 0.08 * sin(t), () => box(-68, -28, 136, 57, cream, 24));
      box(-82, -20, 164, 86, "#8cb7e8", 18);
      label("Z z z", 30, -37, 19, ink);
    } else {
      box(-61, 0, 122, 81, rose, 14);
      dot(0, -30, 63, "#fffaff99");
      for (let i = 0; i < 12; i++)
        dot(
          43 * cos(i * 4 + p * 6),
          -23 + 31 * sin(i * 7 + p * 6),
          11,
          i % 2 ? gold : rose,
        );
      box(-37, 39, 74, 31, ink);
      label("♥", 0, 64 + 17 * p, 26, cream);
    }
  }
  c.restore();
}
