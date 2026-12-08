// Milliseconds between frames. 100 means paint runs about 10 times a second.
const TICK_MS = 100;
// Keep in sync with the #page transition in style.css.
const FADE_MS = 400;
const STORAGE_KEY = "ascii-gutters";

const leftGutter = document.querySelector("#ascii-left");
const rightGutter = document.querySelector("#ascii-right");
const gutters = [leftGutter, rightGutter];
const page = document.querySelector("#page");
const toggle = document.querySelector("#ascii-toggle");

let running = true;

function makeLine(row, cols) {
  return {
    row,
    col: Math.random() * cols,
    speed: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.55),
    length: 3 + Math.floor(Math.random() * 5),
    glyph: Math.random() < 0.3 ? "~" : "-",
    wraps: running,
    gone: !running
  };
}

function makeLines(rows, cols) {
  const lines = [];
  const usedRows = new Set();
  const count = Math.min(rows, Math.max(8, Math.round(rows * 0.4)));

  function addRow(row) {
    if (usedRows.has(row)) {
      return;
    }
    usedRows.add(row);
    lines.push(makeLine(row, cols));
  }

  addRow(0);
  addRow(rows - 1);

  while (lines.length < count) {
    addRow(Math.floor(Math.random() * rows));
  }

  return lines;
}

function columnCount(pre) {
  const styles = window.getComputedStyle(pre);
  const fontSize = parseFloat(styles.fontSize) || 14;
  return Math.max(8, Math.floor(pre.clientWidth / (fontSize * 0.6)));
}

function makeField(pre, saved) {
  const styles = window.getComputedStyle(pre);
  const lineHeight = parseFloat(styles.lineHeight) || 16.8;
  const rows = Math.max(8, Math.floor((pre.clientHeight || window.innerHeight) / lineHeight));
  const cols = columnCount(pre);

  if (saved && saved.rows === rows && saved.cols === cols) {
    return { pre, rows, cols, lines: saved.lines };
  }

  return {
    pre,
    rows,
    cols,
    lines: makeLines(rows, cols)
  };
}

function blankGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(" "));
}

function wrap(value, max) {
  return ((value % max) + max) % max;
}

// The edge a line comes in from, based on which way it moves.
function entryCol(line, cols) {
  return line.speed > 0 ? -line.length : cols;
}

function hasLeft(line, cols) {
  return line.speed > 0 ? line.col >= cols : line.col + line.length <= 0;
}

function isInside(line, cols) {
  return line.col >= 0 && line.col + line.length <= cols;
}

// A wrapped line can be drawn partly on both sides; keep only the part heading off.
function stopWrapping(line, cols) {
  if (line.speed < 0 && line.col + line.length > cols) {
    line.col -= cols;
  }
  line.wraps = false;
}

function advance(line, cols, steps) {
  if (line.gone) {
    if (!running) {
      return;
    }
    line.gone = false;
    line.col = entryCol(line, cols);
  }

  if (line.wraps) {
    line.col = wrap(line.col + line.speed * steps, cols);
    return;
  }

  line.col += line.speed * steps;
  if (hasLeft(line, cols)) {
    line.gone = true;
  } else if (running && isInside(line, cols)) {
    line.wraps = true;
  }
}

function paint(field) {
  const grid = blankGrid(field.rows, field.cols);

  field.lines.forEach((line) => {
    advance(line, field.cols, 1);
    if (line.gone) {
      return;
    }

    const start = Math.floor(line.col);
    for (let i = 0; i < line.length; i += 1) {
      let col = start + i;
      if (line.wraps) {
        col = wrap(col, field.cols);
      } else if (col < 0 || col >= field.cols) {
        continue;
      }
      if (grid[line.row][col] === " ") {
        grid[line.row][col] = line.glyph;
      }
    }
  });

  field.pre.textContent = grid.map((row) => row.join("")).join("\n");
}

function guttersAreVisible() {
  return gutters.every((pre) => pre && window.getComputedStyle(pre).display !== "none");
}

let fields = [];
let timer = null;

function stop() {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
}

function start(saved = null) {
  stop();
  if (!guttersAreVisible()) {
    fields.forEach((field) => {
      field.pre.textContent = "";
    });
    return;
  }

  fields = gutters.map((pre, i) => makeField(pre, saved && saved[i]));
  fields.forEach(paint);
  timer = window.setInterval(() => {
    fields.forEach(paint);
  }, TICK_MS);
}

function setRunning(value) {
  running = value;
  if (!running) {
    fields.forEach((field) => {
      field.lines.forEach((line) => {
        if (line.wraps) {
          stopWrapping(line, field.cols);
        }
      });
    });
  }
  if (toggle) {
    toggle.textContent = running ? "stop animation" : "start animation";
  }
}

if (toggle) {
  toggle.addEventListener("click", () => setRunning(!running));
}

// Storage can be unavailable (private windows, some browsers on file://); the animation then just starts fresh.
function saveFields() {
  if (fields.length === 0) {
    return;
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      time: Date.now(),
      running,
      fields: fields.map(({ rows, cols, lines }) => ({ rows, cols, lines }))
    }));
  } catch {
    // ignore
  }
}

function loadSaved() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (!saved || !Array.isArray(saved.fields)) {
      return null;
    }
    setRunning(saved.running !== false);
    const steps = Math.floor((Date.now() - saved.time) / TICK_MS);
    saved.fields.forEach((field) => {
      field.lines.forEach((line) => advance(line, field.cols, steps));
    });
    return saved.fields;
  } catch {
    return null;
  }
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function leadsToAnotherPage(anchor, event) {
  if (event.defaultPrevented || event.button !== 0) {
    return false;
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  if (anchor.target && anchor.target !== "_self") {
    return false;
  }
  if (anchor.hasAttribute("download")) {
    return false;
  }

  const url = new URL(anchor.href, window.location.href);
  if (url.protocol !== window.location.protocol || url.host !== window.location.host) {
    return false;
  }
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return false;
  }

  return true;
}

document.addEventListener("click", (event) => {
  if (event.target.closest("button")) {
    return;
  }

  const anchor = event.target.closest("a[href]");

  if (!anchor) {
    fields.forEach((field) => {
      field.lines.forEach((line) => {
        line.speed *= -1;
      });
    });
    return;
  }

  if (!page || prefersReducedMotion() || !leadsToAnotherPage(anchor, event)) {
    return;
  }

  event.preventDefault();
  page.classList.add("is-leaving");
  window.setTimeout(() => {
    window.location.href = anchor.href;
  }, FADE_MS);
});

window.addEventListener("pagehide", saveFields);

// Going Back can restore a page from memory while it is still faded out.
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) {
    return;
  }
  if (page) {
    page.classList.remove("is-leaving");
  }
  start(loadSaved());
});

window.addEventListener("resize", () => start());
start(loadSaved());
