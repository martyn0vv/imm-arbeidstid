const lagringsnokkel = "imm-arbeidstid-v1";
const ansattfelt = document.querySelector("#ansatt");
const melding = document.querySelector("#melding");
const sidelenke = document.querySelector("#sidelenke");
const datoformat = new Intl.DateTimeFormat("nb-NO", {
  day: "2-digit", month: "2-digit", year: "numeric"
});
const tidsformat = new Intl.DateTimeFormat("nb-NO", {
  hour: "2-digit", minute: "2-digit"
});

function hentVakter() {
  return JSON.parse(localStorage.getItem(lagringsnokkel) || "[]");
}

function lagreTid(ansatt, type) {
  const vakter = hentVakter();
  const aapenVakt = vakter.find(vakt => vakt.ansatt === ansatt && !vakt.avgang);
  const naa = Date.now();

  if (type === "ankomst") {
    if (aapenVakt) {
      melding.textContent = ansatt + " har allerede registrert ankomst.";
      return;
    }
    vakter.unshift({ ansatt, ankomst: naa, avgang: null });
  } else {
    if (!aapenVakt) {
      melding.textContent = ansatt + " må registrere ankomst først.";
      return;
    }
    aapenVakt.avgang = naa;
  }

  localStorage.setItem(lagringsnokkel, JSON.stringify(vakter));
  const handling = type === "ankomst" ? "Ankomst" : "Avgang";
  melding.textContent = handling + " registrert for " + ansatt + " kl. " + tidsformat.format(naa) + ".";
  ansattfelt.value = "";
}

async function registrer(type) {
  const ansatt = ansattfelt.value;
  if (!ansatt) {
    melding.textContent = "Velg en ansatt først.";
    ansattfelt.focus();
    return;
  }
  try {
    if (navigator.locks) {
      await navigator.locks.request(lagringsnokkel, () => lagreTid(ansatt, type));
    } else {
      lagreTid(ansatt, type);
    }
  } catch {
    melding.textContent = "Kunne ikke lagre registreringen i nettleseren.";
  }
}

function visOversikt() {
  const tabell = document.querySelector("#vakter");
  const tomOversikt = document.querySelector("#tom-oversikt");
  tabell.replaceChildren();
  try {
    const vakter = hentVakter();
    for (const vakt of vakter) {
      const dato = datoformat.format(vakt.ankomst);
      let avgang = "–";
      if (vakt.avgang) {
        avgang = tidsformat.format(vakt.avgang);
        const sluttdato = datoformat.format(vakt.avgang);
        if (sluttdato !== dato) avgang = sluttdato + " " + avgang;
      }
      const rad = tabell.insertRow();
      for (const verdi of [vakt.ansatt, dato, tidsformat.format(vakt.ankomst), avgang]) {
        rad.insertCell().textContent = verdi;
      }
    }
    tomOversikt.textContent = "Ingen registreringer ennå.";
    tomOversikt.hidden = vakter.length > 0;
  } catch {
    tomOversikt.textContent = "Kunne ikke lese registreringene i nettleseren.";
    tomOversikt.hidden = false;
  }
}

function visSide() {
  const viserOversikt = location.hash === "#oversikt";
  document.querySelector("#registrering").hidden = viserOversikt;
  document.querySelector("#oversikt").hidden = !viserOversikt;
  sidelenke.href = viserOversikt ? "#registrering" : "#oversikt";
  sidelenke.textContent = viserOversikt ? "Til registrering" : "Se oversikt";
  const tittel = document.querySelector("section:not([hidden]) h1");
  document.title = tittel.textContent + " | Innherred Moped og MC";
  if (viserOversikt) visOversikt();
}

document.querySelector("#ankomst").addEventListener("click", () => registrer("ankomst"));
document.querySelector("#avgang").addEventListener("click", () => registrer("avgang"));
ansattfelt.addEventListener("change", () => { melding.textContent = ""; });
window.addEventListener("hashchange", () => {
  visSide();
  document.querySelector("section:not([hidden]) h1").focus();
});
window.addEventListener("storage", () => {
  if (location.hash === "#oversikt") visOversikt();
});
visSide();
