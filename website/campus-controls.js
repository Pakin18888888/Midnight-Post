export function controls({ canvas, scene, target, s, last, next, reduced }) {
  const action = (canvas.action = { title: s.heroTitle || "", still: reduced });
  const group = document.createElement("div"),
    status = document.createElement("output");
  group.className = "campus-controls";
  status.setAttribute("aria-live", "polite");
  const begin = () => {
    action.at = performance.now();
    group.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  };
  function add(text, run) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = (e) => {
      e.stopPropagation();
      begin();
      run();
    };
    group.append(b);
  }
  function steps(items) {
    status.replaceChildren();
    items.forEach((v, i) => {
      const row = document.createElement("div");
      row.textContent = v;
      status.append(row);
      if (!reduced)
        row.animate(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 260, delay: i * 270, fill: "backwards" },
        );
    });
  }
  action.visited = new Set();
  if (s.legend) {
    const stats = s.legend.stats.map((row) => row.join("  ")),
      info = document.createElement("div");
    info.className = "legend-stats";
    info.textContent = [s.legend.title, ...stats].join("\n");
    group.append(info);
    let pending;
    add(s.legend.button, () => {
      clearTimeout(pending);
      status.textContent = "กำลังตรวจสอบ…";
      pending = setTimeout(
        () => {
          if (group.isConnected && canvas.action === action)
            steps(s.legend.message.split("\n"));
        },
        reduced ? 0 : s.legend.delayMs,
      );
    });
  }
  if (s.dossier) add(s.dossier.button, () => steps([s.dossier.message]));
  for (const note of [s.mission, s.award, s.terminal?.join("\n")])
    if (note) {
      const el = document.createElement("div");
      el.className = "legend-stats";
      el.textContent = note;
      group.append(el);
    }
  s.choices?.forEach((item, i) =>
    add(item.label, () => {
      action.choice = i;
      if (s.receipt || s.radarResult) {
        action.visited.add(i);
        action.message = item.response || "";
        const done = action.visited.size === s.choices.length;
        const message = done
          ? s.receipt || s.radarResult
          : action.visited.size + " / " + s.choices.length;
        steps([item.response, ...message.split("\n")]);
        group
          .querySelectorAll("button")
          [i].setAttribute("aria-pressed", "true");
        return;
      }
      action.message = item.response || "";
      status.textContent = item.response || "ทักกลับแล้ว!";
    }),
  );
  for (const extra of [s.cut, s.rewind])
    if (extra) add(extra.button, () => steps(extra.message.split("\n")));
  if (s.gacha) add("หมุนตู้คำอวยพร", () => steps(s.gacha));
  if (s.boss)
    s.boss.choices.forEach((text, i) =>
      add(text, () => {
        action.choice = i;
        steps([
          s.boss.title + " · " + s.boss.time,
          ["P1 + P2 · ทำงานคู่", "HP −10 · SPEED ×2", "ENTER ×2"][i],
          s.boss.result,
        ]);
      }),
    );
  if (s.evolution) {
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = 0;
    slider.max = 100;
    slider.value = 50;
    slider.setAttribute("aria-label", "เลื่อนจากปีหนึ่งถึงปีสาม");
    slider.oninput = () => {
      action.level = +slider.value / 100;
      status.textContent = s.evolution.stats
        .map(
          ([key, a, b]) =>
            key +
            " " +
            (b === "∞" && action.level === 1
              ? "∞"
              : Math.round(a + ((b === "∞" ? 100 : b) - a) * action.level) +
                "%"),
        )
        .join(" · ");
    };
    group.append("ปี 1", slider, "ปี 3");
    slider.oninput();
  }
  if (s.scan)
    add(s.scan.button, () =>
      steps([
        ...s.scan.stats.map(([k, v]) => k + "   " + v + "%"),
        s.scan.warning,
      ]),
    );
  if (s.mvp) add("ใครแบกโปรเจกต์ VR?", () => steps(s.mvp));
  if (s.secret) {
    const copy = target.querySelector("p");
    const lines = s.text.split("\n\n");
    copy.textContent = lines.shift();
    add("เปิดเผยภารกิจลับ", () => steps(lines));
  }
  if (group.childNodes.length) {
    group.append(status);
    group.onkeydown = (e) => e.stopPropagation();
    group.ontouchstart = group.ontouchend = (e) => e.stopPropagation();
    target.append(group);
  }
  if (s.receipt || s.radarResult) {
    action.hits = [...group.querySelectorAll("button")].map((button) => {
      const hit = document.createElement("button");
      hit.type = "button";
      hit.tabIndex = -1;
      hit.setAttribute("aria-label", button.textContent);
      hit.className = "picture-hit";
      hit.onclick = () => button.click();
      scene.append(hit);
      return hit;
    });
  }
  if (last && ["hoops", "palms", "courtcode"].includes(s.motif)) {
    const hit = document.createElement("button");
    hit.type = "button";
    hit.className = "campus-hit";
    hit.setAttribute("aria-label", s.motif === "palms" ? "แตะมือ" : "ปัดลูกบาสขึ้น");
    const mobile = innerWidth <= 740 && innerHeight >= innerWidth;
    hit.style.left = mobile
      ? "50%"
      : canvas.take.frame >= 0
        ? ["73%", "27%", "50%"][+target.dataset.index % 3]
        : "50%";
    hit.style.top = mobile
      ? "29%"
      : ["42.5%", "46%", "26.5%"][+target.dataset.index % 3];
    let x, y;
    hit.onpointerdown = (e) => {
      x = e.clientX;
      y = e.clientY;
      hit.setPointerCapture(e.pointerId);
    };
    if (s.motif === "courtcode") {
      action.ballHit = hit;
      hit.onpointermove = (e) => {
        if (hit.hasPointerCapture(e.pointerId)) {
          action.dx = Math.max(
            -60,
            Math.min(95, (e.clientX - x) / action.unit),
          );
          action.dy = Math.max(
            -81,
            Math.min(12, (e.clientY - y) / action.unit),
          );
        }
      };
      hit.onpointercancel = () => {
        action.dx = action.dy = 0;
      };
    }
    hit.onpointerup = (e) => {
      if (
        ["hoops", "courtcode"].includes(s.motif) &&
        y - e.clientY > 18 &&
        hit.isConnected
      )
        next();
    };
    hit.onclick = () => {
      if (hit.isConnected) next();
    };
    hit.ontouchstart = hit.ontouchend = (e) => e.stopPropagation();
    scene.append(hit);
  }
}
