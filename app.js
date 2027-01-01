const CODES_URL = "./codes.json";
const QUEUE_KEY = "arbertech_queue";

const codeInput = document.getElementById("codeInput");
const checkBtn = document.getElementById("checkBtn");
const backBtn = document.getElementById("backBtn");
const statusMsg = document.getElementById("statusMsg");
const stepCode = document.getElementById("step-code");
const stepDownloads = document.getElementById("step-downloads");
const pkgGrid = document.getElementById("pkgGrid");
const queueList = document.getElementById("queueList");
const queueCount = document.getElementById("queueCount");
const clearQueueBtn = document.getElementById("clearQueueBtn");

let queue = loadQueue();

function loadQueue() {
  try {
    const parsed = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveQueue() {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
  renderQueue();
}

function renderQueue() {
  queueCount.textContent = String(queue.length);
  if (queue.length === 0) {
    queueList.textContent = "Nuk ka asnjë paketë në radhë.";
    return;
  }

  queueList.innerHTML = "";
  queue.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "queue-item";

    const label = document.createElement("span");
    label.textContent = item.name || "PKG";

    const btns = document.createElement("div");
    btns.className = "actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "Kopjo";
    copyBtn.addEventListener("click", () => copyText(item.url || "", copyBtn));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "Hiq";
    delBtn.addEventListener("click", () => {
      queue.splice(idx, 1);
      saveQueue();
    });

    btns.append(copyBtn, delBtn);
    row.append(label, btns);
    queueList.appendChild(row);
  });
}

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = "U kopjua!";
    setTimeout(() => {
      btn.textContent = old;
    }, 1200);
  } catch {
    window.prompt("Kopjo linkun:", text);
  }
}

function isSafeUrl(url) {
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function verifyCode() {
  const code = codeInput.value.trim();
  if (!/^\d{15}$/.test(code)) {
    statusMsg.className = "msg err";
    statusMsg.textContent = "Kodi duhet të ketë saktësisht 15 shifra.";
    return;
  }

  statusMsg.className = "msg";
  statusMsg.textContent = "Duke kontrolluar kodin...";
  checkBtn.disabled = true;

  try {
    const res = await fetch(CODES_URL, { cache: "no-store" });
    if (!res.ok) {
      throw new Error("HTTP " + res.status);
    }

    const data = await res.json();
    const items = Object.prototype.hasOwnProperty.call(data, code) ? data[code] : null;
    if (!Array.isArray(items) || items.length === 0) {
      statusMsg.className = "msg err";
      statusMsg.textContent = "Kodi nuk është i vlefshëm ose nuk u gjet.";
      return;
    }

    pkgGrid.innerHTML = "";
    for (const item of items) {
      const safeName = String(item.name || "PKG");
      const safeUrl = isSafeUrl(String(item.url || "")) ? String(item.url) : "#";

      const card = document.createElement("div");
      card.className = "pkg-card";

      const info = document.createElement("div");
      const title = document.createElement("div");
      title.className = "pkg-title";
      title.textContent = safeName;

      const meta = document.createElement("div");
      meta.className = "pkg-meta";
      meta.textContent = [item.version, item.size].filter(Boolean).join(" • ") || "Paketë PS4";
      info.append(title, meta);

      const actions = document.createElement("div");
      actions.className = "actions";

      const dl = document.createElement("a");
      dl.className = "btn primary";
      dl.href = safeUrl;
      dl.textContent = "Shkarko";
      dl.rel = "noopener noreferrer";
      if (safeUrl === "#") {
        dl.setAttribute("aria-disabled", "true");
      }

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.textContent = "Kopjo Linkun";
      copyBtn.addEventListener("click", () => copyText(safeUrl, copyBtn));

      const qBtn = document.createElement("button");
      qBtn.type = "button";
      qBtn.textContent = "+ Në Radhë";
      qBtn.addEventListener("click", () => {
        if (!queue.some((q) => q.url === safeUrl && q.name === safeName)) {
          queue.push({ name: safeName, url: safeUrl });
          saveQueue();
        }
      });

      actions.append(dl, copyBtn, qBtn);
      card.append(info, actions);
      pkgGrid.appendChild(card);
    }

    statusMsg.textContent = "";
    stepCode.classList.add("hidden");
    stepDownloads.classList.remove("hidden");
    renderQueue();
  } catch (err) {
    statusMsg.className = "msg err";
    statusMsg.textContent = "Gabim gjatë kontrollit: " + err.message;
  } finally {
    checkBtn.disabled = false;
  }
}

checkBtn.addEventListener("click", verifyCode);
codeInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    verifyCode();
  }
});

backBtn.addEventListener("click", () => {
  stepDownloads.classList.add("hidden");
  stepCode.classList.remove("hidden");
  statusMsg.className = "msg";
  statusMsg.textContent = "";
});

clearQueueBtn.addEventListener("click", () => {
  queue = [];
  saveQueue();
});

renderQueue();
