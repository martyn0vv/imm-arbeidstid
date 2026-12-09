const lagringsnokkel = "imm-arbeidstid-v1";
const ansattfelt = document.querySelector("#ansatt");
const melding = document.querySelector("#melding");

const datoformat = new Intl.DateTimeFormat("nb-NO", {
  day: "2-digit", month: "2-digit", year: "numeric"
});
const tidsformat = new Intl.DateTimeFormat("nb-NO", {
  hour: "2-digit", minute: "2-digit"
});

function hentVakter() {
  const lagret = localStorage.getItem(lagringsnokkel);
  if (lagret === null) {
    return [];
  }
  return JSON.parse(lagret);
}

function finnApenVakt(vakter, navn) {
  for (let i = 0; i < vakter.length; i++) {
    const vakt = vakter[i];
    if (vakt.ansatt === navn && vakt.avgang === null) {
      return vakt;
    }
  }
  return null;
}

function lagreTid(navn, handling) {
  const vakter = hentVakter();
  const apenVakt = finnApenVakt(vakter, navn);
  const tidspunkt = Date.now();

  if (handling === "Ankomst") {
    if (apenVakt !== null) {
      melding.textContent = navn + " har allerede registrert ankomst.";
      return;
    }
    const nyVakt = { ansatt: navn, ankomst: tidspunkt, avgang: null };
    vakter.unshift(nyVakt);
  } else {
    if (apenVakt === null) {
      melding.textContent = navn + " må registrere ankomst først.";
      return;
    }
    apenVakt.avgang = tidspunkt;
  }

  localStorage.setItem(lagringsnokkel, JSON.stringify(vakter));
  melding.textContent = handling + " registrert for " + navn + " kl. " + tidsformat.format(tidspunkt) + ".";
  ansattfelt.value = "";
}

async function registrer(handling) {
  const navn = ansattfelt.value;
  if (navn === "") {
    melding.textContent = "Velg en ansatt først.";
    ansattfelt.focus();
    return;
  }

  try {
    // To åpne faner må lagre én om gangen.
    if (navigator.locks) {
      await navigator.locks.request(lagringsnokkel, function () {
        lagreTid(navn, handling);
      });
    } else {
      lagreTid(navn, handling);
    }
  } catch {
    melding.textContent = "Kunne ikke lagre registreringen i nettleseren.";
  }
}

function visOversikt() {
  const tabell = document.querySelector("#vakter");
  const tomOversikt = document.querySelector("#tom-oversikt");
  tabell.textContent = "";

  try {
    const vakter = hentVakter();
    for (let i = 0; i < vakter.length; i++) {
      const vakt = vakter[i];
      const dato = datoformat.format(vakt.ankomst);
      let avgang = "–";
      if (vakt.avgang !== null) {
        avgang = tidsformat.format(vakt.avgang);
        const sluttdato = datoformat.format(vakt.avgang);
        if (sluttdato !== dato) {
          avgang = sluttdato + " " + avgang;
        }
      }

      const rad = tabell.insertRow();
      rad.insertCell().textContent = vakt.ansatt;
      rad.insertCell().textContent = dato;
      rad.insertCell().textContent = tidsformat.format(vakt.ankomst);
      rad.insertCell().textContent = avgang;
    }

    tomOversikt.textContent = "Ingen registreringer ennå.";
    tomOversikt.hidden = vakter.length > 0;
  } catch {
    tomOversikt.textContent = "Kunne ikke lese registreringene i nettleseren.";
    tomOversikt.hidden = false;
  }
}

function visSide(flyttFokus) {
  const registrering = document.querySelector("#registrering");
  const oversikt = document.querySelector("#oversikt");
  const lenke = document.querySelector("#sidelenke");
  let side = registrering;

  if (location.hash === "#oversikt") {
    side = oversikt;
    lenke.textContent = "Til registrering";
    lenke.href = "#registrering";
    visOversikt();
  } else {
    lenke.textContent = "Se oversikt";
    lenke.href = "#oversikt";
  }

  registrering.hidden = side !== registrering;
  oversikt.hidden = side !== oversikt;
  const tittel = side.querySelector("h1");
  document.title = tittel.textContent + " | Innherred Moped og MC";
  if (flyttFokus) {
    tittel.focus();
  }
}

ansattfelt.onchange = function () {
  melding.textContent = "";
};

window.onhashchange = function () {
  visSide(true);
};

window.onstorage = function () {
  if (location.hash === "#oversikt") {
    visOversikt();
  }
};

visSide(false);
