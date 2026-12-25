import { year } from "./config.js";
export const specials = {
  courtcode: ["#051635", "#2258a7", "#ff9c56", "#10244b"],
  clubcode: ["#0a0926", "#522a99", "#ff58ac", "#191337"],
  legend: ["#092722", "#447055", "#ffbf62", "#18312b"],
  insider: ["#112424", "#47604b", "#e9bb57", "#192828"],
  treats: ["#51213a", "#ac5763", "#ffcb88", "#593142"],
};
const { sin, cos, PI, abs } = Math;
export function special({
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
  path,
}) {
  const a = c.canvas.action || {},
    n = Math.round(take.frame),
    end = take.end,
    sw = sin(PI * take.push),
    phase = a.at ? curve(a.still ? 1 : (performance.now() - a.at) / 700) : 0,
    gold = "#ffcd69",
    pink = "#ff7dbb",
    cyan = "#6cefff",
    green = "#8cffaa",
    orange = "#ff863b",
    sides = [-1, 1];
  function ring(x, y, r, col, w = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function badge(text, y, col = gold, size = 13) {
    const w = Math.min(300, text.length * size * 0.69 + 26);
    box(-w / 2, y - size - 4, w, size + 11, ink, 5);
    label(text, 0, y, size, col);
  }
  function sparks(col, r = 115) {
    for (let j = 1; j < 27; j++) {
      let u = (j * 0.319 + t * 0.42) % 1;
      dot(
        r * u * cos(j * 9),
        r * 0.75 * u * sin(j * 9),
        2 * (1 - u) + 0.4,
        col,
      );
    }
  }
  function crowd(y) {
    for (let i = -2; i <= 2; i++)
      actor(i * 43, y + sin(t * 3 + i) * 3, i % 2 === 1, 0, 1, 0, 1);
    box(-122, y - 33, 244, 9, "#975637");
    for (let j = -2; j <= 2; j++) box(j * 41, y - 47, 8, 14, gold);
  }
  function code(x, y) {
    box(x - 46, y - 33, 92, 65, ink);
    for (let j = 0; j < 7; j++)
      box(
        x - 37 + (j % 3) * 5,
        y - 25 + j * 7,
        24 + 18 * sin(j + t * 2) + 17,
        3,
        [pink, cyan, green][j % 3],
      );
    box(x - 6, y + 32, 12, 10, ink);
  }
  function ball(x, y, r) {
    place(x, y, r / 19, t * 2, () => {
      dot(0, 0, 19, orange);
      ring(0, 0, 19, ink, 2);
      for (const j of sides) {
        line(
          [
            [-18, 0],
            [18, 0],
          ],
          ink,
          1.5,
        );
        line(
          [
            [0, -18],
            [0, 18],
          ],
          ink,
          1.5,
        );
        line(
          [
            [j * 13, -13],
            [j * 8, -6],
            [j * 8, 6],
            [j * 13, 13],
          ],
          ink,
          1.5,
        );
      }
    });
  }
  function snack(i, x, y) {
    place(x, y, 1, sin(t + i) * 0.2, () => {
      if (!i) {
        dot(0, 0, 17, gold);
        for (let j = 0; j < 6; j++)
          dot(cos(j * 4) * 11, sin(j * 4) * 10, 2.6, "#592637");
      } else if (i === 2) {
        box(-14, -19, 28, 38, "#56212d");
        for (let j = 0; j < 6; j++)
          box(
            -12 + (j % 2) * 13,
            -17 + 12 * Math.floor(j / 2),
            11,
            10,
            "#ab5b36",
          );
      } else if (i === 3) {
        path("M-9 0L-23 -10V10ZM9 0L23 -10V10Z", cream);
        dot(0, 0, 12, pink);
        star(0, 0, 6);
      } else {
        box(-14, -19, 28, 38, i === 1 ? orange : cyan);
        dot(0, 0, 9, cream);
        star(0, 0, 5);
        for (const j of sides) box(-14, j * 16 - 1, 28, 2, cream);
      }
    });
  }
  function anchor(el, x, y) {
    if (!el || !el.isConnected) return;
    const matrix = c.getTransform(),
      pt = matrix.transformPoint({ x, y });
    const ratio = c.canvas.clientWidth / c.canvas.width;
    a.unit = ratio * matrix.a || 1;
    el.style.left = pt.x * ratio + "px";
    el.style.top = pt.y * ratio + "px";
    el.style.visibility =
      pt.y * ratio < 0 ? "hidden" : "visible";
  }
  c.save();
  // Keep the illustration above the copy while the reader scrolls a long scene.
  if (innerWidth <= 740 && innerHeight >= innerWidth && scrollY > 0) {
    const unit = c.getTransform().a * c.canvas.clientWidth / c.canvas.width;
    if (unit > 0) c.translate(0, -scrollY / unit);
  }
  if (motif === "courtcode") {
    c.translate(15 * sw, -8 * sw);
    if (!end && n === 3 && take.push < 0.94 && !a.still) {
      const approach = curve(take.push);
      for (let j = -4; j <= 4; j++) {
        const x = j * 32 * (1 + approach * 0.38),
          height = 48 + 71 * abs(sin(j * 7 + 1));
        box(x - 14, 54 - height, 28, height, ink);
        for (let i = 1; i < height / 13; i++)
          box(x - 9, 56 - i * 13, 18, 5, i % 2 ? cyan : gold);
      }
      label("INTERNSHIP", 0, 80, 15, cream);
    } else if (end || n === 0 || n === 3) {
      for (const j of sides) {
        line(
          [
            [j * 135, 66],
            [j * 104, 2],
            [-j * 104, 2],
          ],
          cream,
          1,
        );
        glow(j * 109, -67, 52, "#6cefff88");
        box(j * 109 - 17, -70, 34, 5, cream);
      }
      line(
        [
          [-135, 66],
          [135, 66],
        ],
        cream,
        1,
      );
      if (n === 0 && !end) {
        pair(82, 44, true);
        ball(65 * sin(t * 2), 4 + 32 * abs(cos(t * 4)), 13);
      } else {
        const q = end ? curve(z * 1.8) : 0;
        if (!end) {
          anchor(a.ballHit, -47, 23);
          badge("ลากลูกบาสขึ้นเพื่อชู้ต", 90, cream, 12);
        }
        box(58, -87, 67, 46, ink);
        box(63, -83, 57, 38, cream);
        for (let i = 0; i <= 5; i++)
          line(
            [
              [69 + i * 8, -51],
              [78 + i * 4, -23],
            ],
            cream,
            1.5,
          );
        actor(-82, 51, false, 0, 1, 1);
        if (q < 1)
          ball(
            -47 + 136 * q + (a.dx || a.launch?.[0] || 0) * (1 - q),
            23 -
              47 * q -
              80 * sin(PI * q) +
              (a.dy || a.launch?.[1] || 0) * (1 - q),
            18,
          );
        box(66, -54, 48, 5, orange);
        if (q > 0.65) {
          glow(88, -48, 61, "#ff873488");
          sparks(orange);
          badge(year + "  +3", -26);
        }
      }
    } else if (n === 1) {
      for (const j of sides) {
        code(j * 53, -12);
        actor(j * 114, 62, false, 0, 1, 0, 1);
      }
      box(-111, 30, 222, 10, ink);
    } else {
      box(-128, -83, 256, 166, ink, 9);
      label("EDIT MODE   /   MESH", 0, -61, 11, cyan);
      const v = curve((take.frame - 1.5) * 2);
      for (let j = -4; j <= 4; j++) {
        let pts = [];
        for (let i = 0; i <= 20; i++) {
          const u = (i * PI) / 10 + t * 0.45,
            r = 47 - abs(j) * 4 + 12 * v * cos(3 * u + j * 0.4);
          pts.push([r * cos(u), j * 12 + 10 * sin(u)]);
        }
        line(pts, j === 0 ? orange : cyan, 1.4);
      }
    }
    if (sw > 0.25) ball(270 * (take.push - 0.5), 0, 70 * sw);
  } else if (motif === "clubcode") {
    if (end || n === 1) {
      const pose = a.dance || 0,
        b = t * 5 + pose;
      for (let i = -4; i <= 4; i++)
        line(
          [
            [0, -86],
            [145 * sin(t + i), 75],
          ],
          i % 2 ? "#6cefff88" : "#ff7dbb99",
          3,
        );
      glow(0, -64, 54, "#ff7dbb88");
      dot(0, -64, 21, cream);
      for (let i = -2; i <= 2; i++)
        line(
          [
            [-16, -64 + i * 6],
            [16, -64 + i * 6],
          ],
          i % 2 ? cyan : pink,
          3,
        );
      for (let j of sides)
        place(
          j * (59 + 12 * cos(b)),
          60 - abs(11 * sin(b)),
          1,
          j * 0.23 * cos(b),
          () => {
            actor(0, 0, false, sin(b), 0, 0, 0, true);
            for (let k of sides)
              line(
                [
                  [0, -51],
                  [k * 22, -51 + 13 * cos(b + k + pose)],
                  [k * (25 + 13 * sin(b)), -53 + 26 * sin(b + k * pose + j)],
                ],
                ink,
                6,
              );
          },
        );
      sparks(pink);
      if (!end && take.frame < 0.96)
        badge(take.frame < 0.72 ? "FATAL ERROR" : "PARTY MODE", -18, cyan);
      if (end) badge(year, -58, cyan, 20);
    } else if (n === 2) {
      dot(62, -50, 32, gold);
      pair(49, 55, true, 1);
      box(-69, 25, 138, 9, ink);
      for (let j of sides)
        place(j * (12 + 7 * cos(t * 3)), 11, 1, j * 0.3, () =>
          box(-6, -16, 12, 26, gold),
        );
    } else if (!n) {
      code(-52, -17);
      code(52, -17);
      pair(78, 67, true, 1);
      box(-126, 25, 252, 8, ink);
    } else {
      dot(0, -41, 46, gold);
      code(0, 4);
      for (let i = 0; i < 6; i++)
        if (take.frame < 2.55 + i * 0.085) {
          box(i * 29 - 115, i * 17 - 82, 84, 36, ink);
          label("ERROR ×", i * 29 - 73, i * 17 - 60, 13, pink);
        }
    }
  } else if (motif === "legend") {
    if (end || !n) {
      glow(0, -41, 108, "#ffb63aaa");
      dot(0, -37, 40, gold);
      path("M-150 80L-72 26L-34 21L0 8L47 25L73 25L150 80Z", ink);
      actor(0, 12, false, 0, 0);
      if (end) {
        for (let j of sides) actor(j * 46, 26, false, 0, 1);
        for (let i = 0; i < 54; i++) {
          const u = t * 2 - i * 0.05;
          dot(
            119 * sin(u),
            -35 + 37 * cos(u) + 7 * sin(u * 6),
            6 - i * 0.1,
            gold,
          );
        }
        sparks(gold);
        badge(year, 57);
      } else badge("THE SILENT LEGEND", 58);
    } else if (n === 1) {
      crowd(54);
      badge(Math.round(999 * curve((take.frame - 0.5) * 2)) + "%", -49);
    } else if (n === 2) {
      for (let j = 0; j < 3; j++) ring(0, 0, 59 + j * 14, gold);
      glow(0, 0, 85, "#ffb82cac");
      actor(0, 39, false, 0, 0);
      if (a.at) box(-88, -72 + 144 * sin(phase * PI), 176, 3, green);
      badge(a.at && phase === 1 ? "? ? ?" : "LEGENDARY", -72);
    } else {
      crowd(58);
      for (let i = -5; i <= 5; i++) {
        dot(i * 24, -56 - i * i, 3, gold);
        glow(i * 24, -56 - i * i, 16, "#ffc35899");
      }
    }
  } else if (motif === "insider") {
    if (end) {
      sparks(gold);
      place(0, 0, 0.7 + 0.3 * z, (1 - z) * PI * 2, () => {
        box(-103, -72, 206, 144, cream);
        label("BREAKING NEWS", 0, -43, 19, ink);
        box(-91, -32, 182, 3, ink);
        label(year, -40, 21, 39, ink);
        for (let i = 0; i < 10; i++)
          box(14, -17 + i * 7, 72 - (i % 3) * 9, 3, ink);
      });
    } else if (!n) {
      hall(0, 32, 1);
      pair(36, 63, true);
      place(61, -50, 1, -0.2, () => badge("FIRST CONTACT", 0, gold, 11));
    } else if (n === 1) {
      box(-101, -52, 202, 124, "#bf8435");
      box(-83, -45 - phase * 46, 166, 110, cream);
      box(-103, -32, 206, 108 - 39 * phase, gold);
      place(0, 0, 1, -0.18, () =>
        badge(phase ? "CLASSIFIED" : "TOP SECRET", 13),
      );
    } else if (n === 2) {
      dot(0, 0, 95, ink);
      for (const r of [29, 57, 90]) ring(0, 0, r, green);
      for (let j = 0; j < 14; j++)
        line(
          [
            [0, 0],
            [90 * cos(t * 2 - j * 0.026), 90 * sin(t * 2 - j * 0.026)],
          ],
          "#7effab38",
          2,
        );
      const loc = [
        [-57, 26],
        [0, -57],
        [64, 32],
      ];
      loc.forEach(([x, y], i) => {
        anchor(a.hits?.[i], x, y);
        dot(x, y, 8, a.visited?.has(i) ? gold : green);
        label(i + 1, x, y + 4, 11, ink);
      });
      if (a.choice != null) {
        const [x, y] = loc[a.choice];
        place(x * phase, y * phase, 0.55, 0, () =>
          actor(0, 0, false, 1 - phase, 1),
        );
      }
    } else {
      crowd(58);
      for (let i = -2; i <= 2; i++)
        place(i * 55, -49 + 6 * sin(i + t), 1, 0.13 * i, () => {
          box(-22, -25, 44, 53, cream);
          box(-19, -22, 38, 39, "#447055");
          dot(0, -5, 8, gold);
        });
    }
  } else {
    if (end) {
      box(-54, 4, 108, 68, pink);
      box(-8, 4, 16, 68, gold);
      place(0, 1 - 81 * z, 1, -z * 0.22, () => box(-62, -12, 124, 17, cream));
      for (let i = 0; i < 10; i++)
        place(121 * z * cos(i * 4 + t), -75 * z * sin(i * 4 + t), 0.63, 0, () =>
          snack(i % 5, 0, 0),
        );
      badge(year, 46);
    } else if (!n) {
      actor(0, 47, true, sin(t * 4), 1);
      box(5, -8, 32, 39, pink, 9);
      glow(19, 3, 36, "#ffba69aa");
      place(37, 31 + 36 * sin(t), 0.52, t, () => snack(0, 0, 0));
    } else if (n === 1) {
      for (let j of sides)
        for (let i = 0; i < 4; i++)
          dot(j * (70 + i * 19), 49 + 9 * sin(i), 19, "#ffdedf");
      for (let i = 0; i < 5; i++) {
        let x = (i - 2) * 55,
          y = -42 + 12 * abs(i - 2) + 5 * sin(t + i);
        if (!a.visited?.has(i)) {
          anchor(a.hits?.[i], x, y);
          snack(i, x, y);
        } else if (a.hits?.[i]) a.hits[i].style.visibility = "hidden";
        if (a.visited?.has(i) && i === a.choice && phase < 1) {
          line(
            [
              [0, 110],
              [x * (1 - phase), y + 148 * phase],
            ],
            "#ffbc8b",
            24,
          );
          snack(i, x * (1 - phase), y + 148 * phase);
        }
      }
    } else if (n === 2) {
      actor(0, 45, true, 0, 1, 1);
      box(-122, 15, 244, 19, ink);
      place(34, -43 - 25 * abs(sin(t * 3)), 1, t * 5, () => {
        box(-9, -13, 18, 34, green);
        box(-4, -25, 8, 16, green);
      });
      actor(-85, 50, false, 0, 1);
      box(-68, -52, 3, 61, ink);
      box(-65, -52, 32, 20, cream);
    } else {
      box(62, -43, 12, 93, ink);
      for (let i = -1; i <= 1; i++) dot(69 + i * 26, -49, 38, "#6d8370");
      actor(19, 49, true, 0, 0, 0, 1);
      for (let i = -7; i < 8; i++) {
        const x = i * 19,
          y = 49 + 12 * sin(i + t * 0.4);
        line(
          [
            [x, 73],
            [x, y],
          ],
          green,
          2,
        );
        dot(x, y, 5, cream);
        dot(x, y, 2, gold);
      }
    }
  }
  if (!end && a.message && a.visited?.size && (motif==='insider'||motif==='treats')) {
    badge(a.message, motif==='insider'?99:84, cream, 12);
  }
  c.restore();
}
