// The interface in the hero: same box, three software states.
{
  const text = {
    en: {
      abandoned: "It powers up and every circuit works, but the last driver was written for an older system. To your computer, this box is not there.",
      driver: "Sound goes in and out on the first pair. The other outputs, the headphone mix and the front knob stay out of reach, because they were only ever set from the maker’s control panel.",
      panel: "Every input, output and knob answers again. Turn the level: drag it, or use the arrow keys. Nothing inside the box was changed.",
      percent: "percent",
    },
    pt: {
      abandoned: "Ela liga e por dentro está tudo funcionando, mas o último driver foi feito pra um sistema mais antigo. Pro seu computador, é como se ela nem estivesse ali.",
      driver: "O som entra e sai, mas só pelo primeiro par. As outras saídas, a mix do fone e o knob da frente continuam fora do seu alcance, porque só dava pra mexer neles pelo painel de controle do fabricante.",
      panel: "Todas as entradas, saídas e knobs voltam a responder. Pode girar o Level: arraste ou use as setas do teclado. Dentro da caixa, ninguém mexeu em nada.",
      percent: "por cento",
    },
  }[document.documentElement.lang.slice(0, 2)];
  const SEGMENTS = 12;
  const unit = document.getElementById("unit");
  const bars = document.getElementById("bars");
  const caption = document.getElementById("caption");
  const knob = document.getElementById("level");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const columns = Array.from({ length: 8 }, () => {
    const column = document.createElement("div");
    const lights = Array.from({ length: SEGMENTS }, (_, i) => {
      const light = document.createElement("i");
      if (i < 2) light.className = "hot";
      column.append(light);
      return light;
    });
    bars.append(column);
    return { lights: lights.reverse(), value: 0 };
  });

  let state = "abandoned";
  let level = 70;
  let visible = true;
  let timer = 0;

  // Which of In 1-4 and Out 1-4 carry sound in each state.
  const live = {
    abandoned: [0, 0, 0, 0, 0, 0, 0, 0],
    driver: [1, 1, 0, 0, 1, 1, 0, 0],
    panel: [1, 1, 1, 1, 1, 1, 1, 1],
  };
  const parts = [
    (t) => pulse(t, 0.6, 5),
    (t) => pulse(t + 0.3, 0.6, 7) * 0.85,
    (t) => 0.55 + 0.2 * Math.sin(t * 1.7),
    (t) => 0.5 + 0.22 * Math.sin(t * 1.3 + 2),
  ];
  function pulse(t, period, decay) {
    return Math.exp(-((t % period) * decay) / 1.6);
  }

  function draw() {
    const t = still.matches ? 0.12 : performance.now() / 1000;
    columns.forEach((column, i) => {
      let target = live[state][i] * (0.12 + 0.75 * parts[i % 4](t));
      // The driver alone leaves the outputs at full level; the panel puts the knob in charge.
      if (i > 3 && state === "panel") target *= level / 75;
      column.value = still.matches ? target : Math.max(target, column.value - 0.07);
      if (state === "abandoned") column.value = 0;
      const lit = Math.min(SEGMENTS, Math.round(column.value * SEGMENTS));
      column.lights.forEach((light, n) => light.classList.toggle("on", n < lit));
    });
  }
  function run() {
    clearInterval(timer);
    timer = 0;
    draw();
    if (visible && state !== "abandoned" && !still.matches) timer = setInterval(draw, 50);
  }

  function setLevel(next) {
    level = Math.round(Math.min(100, Math.max(0, next)));
    knob.style.setProperty("--turn", `${-135 + level * 2.7}deg`);
    knob.setAttribute("aria-valuenow", level);
    knob.setAttribute("aria-valuetext", `${level} ${text.percent}`);
    if (!timer) draw();
  }
  function setState(next) {
    state = next;
    unit.dataset.state = next;
    caption.textContent = text[next];
    knob.tabIndex = next === "panel" ? 0 : -1;
    knob.setAttribute("aria-disabled", String(next !== "panel"));
    run();
  }

  for (const input of document.querySelectorAll("input[name=sw]")) {
    input.addEventListener("change", () => setState(input.value));
    if (input.checked) state = input.value;
  }

  let drag = null;
  knob.addEventListener("pointerdown", (e) => {
    if (state !== "panel") return;
    drag = { x: e.clientX, y: e.clientY, level };
    knob.setPointerCapture(e.pointerId);
  });
  knob.addEventListener("pointermove", (e) => {
    if (drag) setLevel(drag.level + (e.clientX - drag.x + drag.y - e.clientY) * 0.6);
  });
  for (const end of ["pointerup", "pointercancel"]) knob.addEventListener(end, () => { drag = null; });
  knob.addEventListener("keydown", (e) => {
    const step = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100 }[e.key];
    if (state !== "panel" || !step) return;
    e.preventDefault();
    setLevel(level + step);
  });

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(unit);
  still.addEventListener("change", run);
  setLevel(level);
  setState(state);
}
