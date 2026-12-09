const storageKey = "imm-arbeidstid-v1";
const employee = document.querySelector("#employee");
const message = document.querySelector("#message");
const home = document.querySelector("#home");
const log = document.querySelector("#log");

const dateFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "2-digit", month: "2-digit", year: "numeric"
});
const timeFormat = new Intl.DateTimeFormat("nb-NO", {
  hour: "2-digit", minute: "2-digit"
});

// Older copies of the site use these Norwegian names in storage.
function loadShifts() {
  const saved = localStorage.getItem(storageKey);
  if (saved === null) {
    return [];
  }

  const shifts = [];
  for (const row of JSON.parse(saved)) {
    shifts.push({ name: row.ansatt, start: row.ankomst, end: row.avgang });
  }
  return shifts;
}

function saveShifts(shifts) {
  const rows = [];
  for (const shift of shifts) {
    rows.push({ ansatt: shift.name, ankomst: shift.start, avgang: shift.end });
  }
  localStorage.setItem(storageKey, JSON.stringify(rows));
}

function findOpenShift(shifts, name) {
  for (let i = 0; i < shifts.length; i++) {
    const shift = shifts[i];
    if (shift.name === name && shift.end === null) {
      return shift;
    }
  }
  return null;
}

function saveTime(name, action) {
  const shifts = loadShifts();
  const openShift = findOpenShift(shifts, name);
  const now = Date.now();
  let label;

  if (action === "in") {
    if (openShift !== null) {
      message.textContent = name + " har allerede registrert ankomst.";
      return;
    }
    shifts.unshift({ name: name, start: now, end: null });
    label = "Ankomst";
  } else {
    if (openShift === null) {
      message.textContent = name + " må registrere ankomst først.";
      return;
    }
    openShift.end = now;
    label = "Avgang";
  }

  saveShifts(shifts);
  message.textContent = label + " registrert for " + name + " kl. " + timeFormat.format(now) + ".";
  employee.value = "";
}

async function clock(action) {
  const name = employee.value;
  if (name === "") {
    message.textContent = "Velg en ansatt først.";
    employee.focus();
    return;
  }

  try {
    // If two tabs are open, let one save at a time.
    if (navigator.locks) {
      await navigator.locks.request(storageKey, function () {
        saveTime(name, action);
      });
    } else {
      saveTime(name, action);
    }
  } catch {
    message.textContent = "Kunne ikke lagre registreringen i nettleseren.";
  }
}

function showLog() {
  const table = document.querySelector("#shifts");
  const emptyLog = document.querySelector("#empty-log");
  table.textContent = "";

  try {
    const shifts = loadShifts();
    for (const shift of shifts) {
      const date = dateFormat.format(shift.start);
      let endTime = "–";
      if (shift.end !== null) {
        endTime = timeFormat.format(shift.end);
        const endDate = dateFormat.format(shift.end);
        // Show the date too if the shift ended on another day.
        if (endDate !== date) {
          endTime = endDate + " " + endTime;
        }
      }

      const row = table.insertRow();
      row.insertCell().textContent = shift.name;
      row.insertCell().textContent = date;
      row.insertCell().textContent = timeFormat.format(shift.start);
      row.insertCell().textContent = endTime;
    }

    emptyLog.textContent = "Ingen registreringer ennå.";
    emptyLog.hidden = shifts.length > 0;
  } catch {
    emptyLog.textContent = "Kunne ikke lese registreringene i nettleseren.";
    emptyLog.hidden = false;
  }
}

function showPage(focusTitle) {
  const link = document.querySelector("#page-link");
  let page = home;

  // Old bookmarks use #oversikt.
  if (location.hash === "#log" || location.hash === "#oversikt") {
    page = log;
    link.textContent = "Til registrering";
    link.href = "#home";
    showLog();
  } else {
    link.textContent = "Se oversikt";
    link.href = "#log";
  }

  home.hidden = page !== home;
  log.hidden = page !== log;
  const title = page.querySelector("h1");
  document.title = title.textContent + " | Innherred Moped og MC";
  if (focusTitle) {
    title.focus();
  }
}

employee.onchange = function () {
  message.textContent = "";
};

window.onhashchange = function () {
  showPage(true);
};

window.onstorage = function () {
  if (!log.hidden) {
    showLog();
  }
};

showPage(false);
