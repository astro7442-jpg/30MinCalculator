(() => {
  "use strict";

  const STORAGE_KEY = "thirtyMinuteClock.v1";
  const MAX_TICKETS = 2;
  const OFFSET_MS = 30 * 60 * 1000;

  const els = {
    weekday: document.getElementById("weekday"),
    fullDate: document.getElementById("fullDate"),
    clock: document.getElementById("clockTime"),
    start: document.getElementById("startBtn"),
    tickets: document.getElementById("tickets"),
    ticketCount: document.getElementById("ticketCount"),
    historySection: document.getElementById("historySection"),
    historyContent: document.getElementById("historyContent"),
    clear: document.getElementById("clearBtn"),
    toast: document.getElementById("toast"),
    install: document.getElementById("installBtn")
  };

  let state = loadState();
  let toastTimer = null;
  let deferredInstallPrompt = null;

  function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function safeLoad() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function loadState() {
    const today = dateKey(new Date());
    const stored = safeLoad();
    if (!stored) {
      return { currentDate: today, tickets: [], history: [] };
    }
    return {
      currentDate: typeof stored.currentDate === "string" ? stored.currentDate : today,
      tickets: Array.isArray(stored.tickets) ? stored.tickets.slice(0, MAX_TICKETS) : [],
      history: Array.isArray(stored.history) ? stored.history.slice(0, 30) : []
    };
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Si el almacenamiento no está disponible, la app sigue funcionando en memoria.
    }
  }

  function archivePreviousDayIfNeeded(now) {
    const today = dateKey(now);
    if (state.currentDate === today) return;

    // Al cambiar el día, conservar el registro del día anterior.
    if (state.tickets.length > 0) {
      const alreadyArchived = state.history.some(item => item.date === state.currentDate);
      if (!alreadyArchived) {
        state.history.unshift({
          date: state.currentDate,
          tickets: state.tickets.map(ticket => ({ ...ticket }))
        });
      }
    }

    state.history = state.history.slice(0, 30);
    state.currentDate = today;
    state.tickets = [];
    persist();
    showToast("Nuevo día: el registro anterior quedó guardado.");
    renderTickets();
    renderHistory();
  }

  function formatTime(date, withSeconds = false) {
    return new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit", minute: "2-digit",
      ...(withSeconds ? { second: "2-digit" } : {}),
      hourCycle: "h23"
    }).format(date);
  }

  function formatDateLong(date) {
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit", month: "long", year: "numeric"
    }).format(date);
  }

  function updateClock() {
    const now = new Date();
    archivePreviousDayIfNeeded(now);

    const weekday = new Intl.DateTimeFormat("es-MX", { weekday: "long" }).format(now);
    els.weekday.textContent = weekday;
    els.fullDate.textContent = formatDateLong(now);
    els.clock.textContent = formatTime(now, true);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function renderTickets() {
    els.ticketCount.textContent = String(state.tickets.length);

    if (state.tickets.length === 0) {
      els.tickets.innerHTML = `
        <div class="empty-state">
          <div class="empty-symbol">＋</div>
          <p>Todavía no hay tickets.</p>
          <span>Presiona INICIAR para crear el primero.</span>
        </div>`;
      return;
    }

    els.tickets.innerHTML = state.tickets.map((ticket, index) => {
      const target = new Date(ticket.targetTimestamp);
      const started = new Date(ticket.startedTimestamp);
      return `
        <article class="ticket">
          <div class="ticket-top">
            <span class="ticket-title">REGISTRO · +30 MINUTOS</span>
            <span class="ticket-number">TICKET 0${index + 1}</span>
          </div>
          <div class="ticket-time-label">HORA PREVISTA</div>
          <div class="ticket-time">${formatTime(target)}</div>
          <div class="ticket-date">${escapeHtml(formatDateLong(target))}</div>
          <div class="ticket-bottom">
            <span>INICIADO ${formatTime(started, true)}</span>
            <span>+ 00:30</span>
          </div>
        </article>`;
    }).join("");
  }

  function renderHistory() {
    if (!state.history.length) {
      els.historySection.classList.add("hidden");
      els.historyContent.innerHTML = "";
      return;
    }

    els.historySection.classList.remove("hidden");
    const yesterday = state.history[0];
    const [year, month, day] = yesterday.date.split("-").map(Number);
    const archivedDate = new Date(year, month - 1, day, 12, 0, 0);

    els.historyContent.innerHTML = `
      <article class="history-card">
        <div class="history-date">${escapeHtml(formatDateLong(archivedDate))}</div>
        ${yesterday.tickets.map((ticket, index) => {
          const target = new Date(ticket.targetTimestamp);
          const started = new Date(ticket.startedTimestamp);
          return `<div class="history-line">
            <span>Ticket 0${index + 1} · Iniciado ${formatTime(started, true)}</span>
            <strong>${formatTime(target)} · ${escapeHtml(formatDateLong(target))}</strong>
          </div>`;
        }).join("")}
      </article>`;
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2600);
  }

  function startTicket() {
    const now = new Date();
    archivePreviousDayIfNeeded(now);

    if (state.tickets.length >= MAX_TICKETS) {
      state.tickets = [];
      showToast("Los dos tickets se limpiaron. Se inicia un nuevo registro.");
    }

    const target = new Date(now.getTime() + OFFSET_MS);
    state.tickets.push({
      id: `${now.getTime()}-${Math.random().toString(16).slice(2, 8)}`,
      startedTimestamp: now.getTime(),
      targetTimestamp: target.getTime()
    });

    state.tickets = state.tickets.slice(0, MAX_TICKETS);
    persist();
    renderTickets();
    renderHistory();

    if (state.tickets.length === 1) {
      showToast(`Ticket registrado: ${formatTime(target)}.`);
    } else {
      showToast("Segundo ticket registrado.");
    }
  }

  function clearTodayTickets() {
    if (!state.tickets.length) {
      showToast("No hay tickets que borrar.");
      return;
    }
    const confirmed = window.confirm("¿Borrar los tickets de hoy? El registro archivado no se eliminará.");
    if (!confirmed) return;
    state.tickets = [];
    persist();
    renderTickets();
    showToast("Tickets de hoy eliminados.");
  }

  els.start.addEventListener("click", startTicket);
  els.clear.addEventListener("click", clearTodayTickets);

  window.addEventListener("pagehide", persist);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persist();
    else {
      updateClock();
      renderTickets();
      renderHistory();
    }
  });

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    els.install.classList.remove("hidden");
  });

  els.install.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    els.install.classList.add("hidden");
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  updateClock();
  renderTickets();
  renderHistory();
  persist();
  setInterval(updateClock, 250);
})();
