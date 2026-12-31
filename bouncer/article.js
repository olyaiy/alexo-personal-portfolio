const still = matchMedia("(prefers-reduced-motion: reduce)");
const flow = document.querySelector(".flow");
flow.querySelector(".replay").addEventListener("click", () => {
  if (still.matches) return;
  [...flow.children].slice(2).forEach((step, index) => {
    step.getAnimations().forEach((animation) => animation.cancel());
    step.animate([{ opacity: 0.2 }, { opacity: 1 }], {
      duration: 280,
      delay: index * 120,
      easing: "ease-out",
      fill: "backwards",
    });
  });
});
const dog = document.querySelector(".dog");
const ear = dog.querySelector(".dog-ear");
let petTimer, flick;
dog.addEventListener("click", () => {
  clearTimeout(petTimer);
  dog.classList.add("pet");
  petTimer = setTimeout(() => dog.classList.remove("pet"), 680);
  flick?.cancel();
  if (!still.matches) {
    flick = ear.animate(
      { transform: ["rotate(0deg)", "rotate(19deg)", "rotate(-5deg)", "rotate(0deg)"] },
      { duration: 380, easing: "ease-in-out" },
    );
  }
});

// The finished terminal output is in the HTML. This only plays it back.
const buttons = [...document.querySelectorAll("[data-run]")];
let turn = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const commands = {};
for (const r of document.querySelectorAll(".run"))
  commands[r.id] = r.querySelector(".cmd").textContent;

async function play(id) {
  const mine = ++turn;
  for (const note of document.querySelectorAll("[data-note]")) {
    note.setAttribute("aria-hidden", String(note.dataset.note !== id));
  }
  for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.run === id);
  for (const r of document.querySelectorAll(".run")) r.classList.toggle("on", r.id === id);
  const run = document.getElementById(id);
  const lines = [...run.children].slice(1);
  const cmd = run.querySelector(".cmd");
  const full = commands[id];
  for (const l of lines) l.classList.toggle("wait", !still.matches);
  if (still.matches) return void (cmd.textContent = full);

  // Untyped text stays in place, hidden, so nothing moves while it types.
  const typed = document.createTextNode("");
  const cursor = Object.assign(document.createElement("span"), { className: "cur" });
  const todo = Object.assign(document.createElement("span"), {
    className: "todo",
    textContent: full,
  });
  cmd.replaceChildren(typed, cursor, todo);
  await sleep(400);
  for (let i = 1; i <= full.length; i++) {
    if (mine !== turn) return;
    typed.data = full.slice(0, i);
    todo.textContent = full.slice(i);
    await sleep(full[i - 1] === " " ? 55 : 22);
  }
  await sleep(250);
  if (mine !== turn) return;
  cmd.textContent = full;
  for (const [i, l] of lines.entries()) {
    await sleep([120, 900, 120, 40, 60][i]);
    if (mine !== turn) return;
    l.classList.remove("wait");
  }
}
for (const b of buttons) b.addEventListener("click", () => play(b.dataset.run));
new IntersectionObserver(
  (seen, o) => {
    if (seen.some((s) => s.isIntersecting)) {
      o.disconnect();
      if (!turn) play("clean");
    }
  },
  { threshold: 0.6 },
).observe(document.querySelector(".runs"));

const command = document.getElementById("install").textContent;
const instructions = `Help me install Bouncer (https://github.com/olyaiy/bouncer). If you cannot run terminal commands on my machine, walk me through these steps. Check for Homebrew and a supported platform (Apple Silicon macOS or x86-64 Linux with glibc 2.34+). If either is missing, stop and explain.
Run ${command}
Then run bouncer status and report the watcher, shell integration and agent hooks. Leave flagged Skills and hook approvals to me. Remind me to open a new Bash or Zsh terminal, restart any running agents and check /hooks in Claude Code or Codex. In Codex, I need to review and trust the Bouncer hooks myself.`;
const status = document.getElementById("copy-status");
const fallback = document.getElementById("copy-fallback");
const field = document.getElementById("copy-text");
function bindCopy(button, value, message) {
  let timer;
  button.hidden = false;
  button.addEventListener("click", async () => {
    status.textContent = "";
    fallback.hidden = true;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      button.parentElement.after(fallback);
      field.value = value;
      fallback.hidden = false;
      field.focus();
      field.select();
      status.textContent = "Copy the selected text manually.";
      return;
    }
    clearTimeout(timer);
    button.classList.add("copied");
    status.textContent = message;
    timer = setTimeout(() => {
      button.classList.remove("copied");
    }, 1900);
  });
}
bindCopy(
  document.getElementById("agent-copy"),
  instructions,
  "Instructions copied. Paste into your agent.",
);
bindCopy(document.getElementById("copy"), command, "Terminal command copied.");
