// Meteen laten weten dat JavaScript werkt, nog voor de pagina getekend wordt. style.css klapt
// dan de lange teksten al in en toont de knoppen, zodat er bij het laden niets verspringt.
document.documentElement.classList.add("js");

// Houdt bij waarmee de bezoeker de site bedient. Alleen bij toetsenbordgebruik hoort er een
// focusring te staan; na een muisklik of een tik op het scherm niet, ook niet wanneer het
// script de focus daarna zelf verplaatst (zoals bij het sluiten van een venster).
document.documentElement.dataset.invoer = "aanwijzer";

document.addEventListener("keydown", function (gebeurtenis) {
    if (gebeurtenis.metaKey || gebeurtenis.ctrlKey || gebeurtenis.altKey) {
        return;
    }

    const navigatietoetsen = ["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
        "Home", "End", "PageUp", "PageDown", "Enter", " ", "Escape"];

    if (navigatietoetsen.includes(gebeurtenis.key)) {
        document.documentElement.dataset.invoer = "toetsenbord";
    }
}, true);

document.addEventListener("pointerdown", function () {
    document.documentElement.dataset.invoer = "aanwijzer";
}, true);

// Licht of donker thema, meteen toegepast zodra dit script in de head geladen wordt,
// zodat de pagina nooit eerst in het verkeerde thema verschijnt.
// Een eerder gekozen thema wint, anders start de site altijd in het donkere thema.
const themaKleur = document.querySelector('meta[name="theme-color"]');

// De kleur van de browserbalk komt uit style.css, zodat de kleuren maar op één plek staan.
// Het script staat na de stylesheet in de head, dus die is op dit moment al geladen.
function pasThemaToe(thema) {
    document.documentElement.dataset.theme = thema;
    themaKleur.setAttribute("content",
        getComputedStyle(document.documentElement).getPropertyValue("--bg-primary").trim());
}

let opgeslagenThema = null;

try {
    opgeslagenThema = localStorage.getItem("thema");
} catch (fout) {
    // Opslag geblokkeerd (bv. privévenster): dan gewoon het donkere thema
}

pasThemaToe(opgeslagenThema === "light" ? "light" : "dark");

// Kerstfoto: elk jaar vanaf de maandag van de week waarin 15 december valt, tot en met
// Driekoningen (6 januari), toont de intro mijn avatar met kerstmuts, daarna vanzelf weer de
// gewone. De datum telt in Belgische tijd, zodat de wissel voor elke bezoeker op hetzelfde
// moment gebeurt, waar ter wereld die ook zit.
function isKerstperiode(datum) {
    let jaar = datum.getFullYear();
    let maand = datum.getMonth() + 1;
    let dag = datum.getDate();

    try {
        const delen = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Europe/Brussels",
            year: "numeric",
            month: "numeric",
            day: "numeric"
        }).formatToParts(datum);

        delen.forEach(function (deel) {
            if (deel.type === "year") {
                jaar = Number(deel.value);
            }

            if (deel.type === "month") {
                maand = Number(deel.value);
            }

            if (deel.type === "day") {
                dag = Number(deel.value);
            }
        });
    } catch (fout) {
        // Browser zonder tijdzones: dan telt de datum van het toestel zelf
    }

    // De week begint op maandag: getUTCDay geeft 0 voor zondag, 1 voor maandag, ...
    const weekdag15December = new Date(Date.UTC(jaar, 11, 15)).getUTCDay();
    const eersteDag = 15 - ((weekdag15December + 6) % 7);

    return (maand === 12 && dag >= eersteDag) || (maand === 1 && dag <= 6);
}

// index.html roept dit op meteen na de foto, nog voor die getekend wordt, zodat de gewone
// foto in de kerstperiode niet eerst even te zien is. srcset eerst, anders kiest de browser
// nog uit de oude lijst. De alt-tekst wisselt mee, ook de Nederlandse (hero.avatarAltKerst).
function zetSeizoensfoto(foto) {
    if (!foto || !isKerstperiode(new Date())) {
        return;
    }

    foto.srcset = "images/wesley-bogaerts-avatar-kerst-420.webp 420w, images/wesley-bogaerts-avatar-kerst-840.webp 840w";
    foto.src = "images/wesley-bogaerts-avatar-kerst-840.webp";
    foto.alt = "Avatar of Wesley Bogaerts wearing sunglasses and a Santa hat";
    foto.setAttribute("data-i18n-alt", "hero.avatarAltKerst");
}

// Taal: Engels of Nederlands, los van het thema. De Engelse tekst staat gewoon in index.html;
// lang/nl.js bevat per sleutel (data-i18n in de HTML) de Nederlandse versie. Teksten die
// JavaScript zelf maakt, staan in lang/en.js en lang/nl.js.
// Een taal in de link (?lang=nl of ?lang=en) wint, dan een eerder gekozen taal, anders altijd
// Engels (de taal van de browser telt niet mee).
const vertalingen = { en: TAAL_EN, nl: TAAL_NL };
const SITE_ADRES = "https://wesley-dev-tech.github.io/";
const taalInLink = new URLSearchParams(window.location.search).get("lang");
let huidigeTaal = "en";

try {
    if (taalInLink === "nl" || taalInLink === "en") {
        huidigeTaal = taalInLink;
        localStorage.setItem("taal", huidigeTaal);
    } else if (localStorage.getItem("taal") === "nl") {
        huidigeTaal = "nl";
    }
} catch (fout) {
    // Opslag geblokkeerd: dan geldt alleen de taal in de link
    if (taalInLink === "nl") {
        huidigeTaal = "nl";
    }
}

// Elke taal heeft een eigen adres: Engels op SITE_ADRES, Nederlands op SITE_ADRES?lang=nl.
// Zo kun je een link in de juiste taal delen, en indexeert Google beide versies
// (de hreflang-links in index.html verwijzen naar die twee adressen).
// De canonical-link volgt de taal; hij staat bewust niet in index.html, anders zou
// Google de Nederlandse versie als kopie van de Engelse zien.
function werkTaalAdresBij() {
    const parameters = new URLSearchParams(window.location.search);

    if (huidigeTaal === "nl") {
        parameters.set("lang", "nl");
    } else {
        parameters.delete("lang");
    }

    const zoek = parameters.toString();
    const adres = window.location.pathname + (zoek ? "?" + zoek : "") + window.location.hash;

    if (adres !== window.location.pathname + window.location.search + window.location.hash) {
        history.replaceState(history.state, "", adres);
    }

    let canonical = document.querySelector('link[rel="canonical"]');

    if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.append(canonical);
    }

    canonical.href = SITE_ADRES + (huidigeTaal === "nl" ? "?lang=nl" : "");
}

document.documentElement.lang = huidigeTaal;
werkTaalAdresBij();

// Nederlands gekozen: style.css verbergt de pagina tot ze vertaald is, zodat je nooit eerst Engels ziet
if (huidigeTaal === "nl") {
    document.documentElement.classList.add("taal-laden");
}

// Tekst die JavaScript zelf maakt, in de actieve taal; ontbreekt ze, dan de Engelse
function t(sleutel) {
    const tekst = vertalingen[huidigeTaal][sleutel];
    return tekst !== undefined ? tekst : vertalingen.en[sleutel];
}

// Projecten bewaren hun teksten als { en: "...", nl: "..." }; gewone tekst blijft gewoon tekst
function inTaal(waarde) {
    if (typeof waarde === "object" && waarde !== null) {
        return waarde[huidigeTaal] || waarde.en;
    }

    return waarde;
}

// Attributen die een eigen vertaling kunnen hebben, bv. data-i18n-alt="hero.avatarAlt"
// Bij "src" hoort ook "srcset", anders kiest de browser toch de afbeelding uit srcset
const vertaalbareAttributen = ["alt", "aria-label", "title", "placeholder", "content", "src", "srcset"];

// De Engelse tekst uit index.html per element, de eerste keer bewaard zodat je ook terug kan naar Engels
const engelseTeksten = new Map();

function vertaalPagina() {
    function vertaling(sleutel, engels) {
        const nederlands = TAAL_NL[sleutel];
        return huidigeTaal === "nl" && nederlands !== undefined ? nederlands : engels;
    }

    function origineelVan(element) {
        if (!engelseTeksten.has(element)) {
            engelseTeksten.set(element, {});
        }

        return engelseTeksten.get(element);
    }

    document.querySelectorAll("[data-i18n]").forEach(function (element) {
        const origineel = origineelVan(element);

        if (origineel.tekst === undefined) {
            origineel.tekst = element.innerHTML;
        }

        element.innerHTML = vertaling(element.dataset.i18n, origineel.tekst);
    });

    vertaalbareAttributen.forEach(function (attribuut) {
        document.querySelectorAll("[data-i18n-" + attribuut + "]").forEach(function (element) {
            const origineel = origineelVan(element);

            if (origineel[attribuut] === undefined) {
                origineel[attribuut] = element.getAttribute(attribuut);
            }

            const nieuw = vertaling(element.getAttribute("data-i18n-" + attribuut), origineel[attribuut]);

            // Alleen aanpassen als het echt verandert, anders laadt bv. de kaart opnieuw
            if (element.getAttribute(attribuut) === nieuw) {
                return;
            }

            // Een iframe (de kaart) krijgt een nieuw element met het nieuwe adres. Het adres van een
            // bestaand iframe veranderen, voegt een stap toe aan de geschiedenis van de browser;
            // Safari opende daardoor bij "terug" (bv. bij het sluiten van een projectvenster)
            // de kaart als volledige pagina.
            if (element.tagName === "IFRAME" && attribuut === "src") {
                const kopie = element.cloneNode(false);

                kopie.setAttribute("src", nieuw);
                engelseTeksten.set(kopie, origineel);
                element.replaceWith(kopie);
                return;
            }

            element.setAttribute(attribuut, nieuw);
        });
    });
}

// Wat er naast de vaste teksten nog mee moet bij een taalwissel (projecten, knoppen, datum...).
// De onderdelen in DOMContentLoaded zetten hun eigen functie in deze lijst.
const bijTaalwissel = [];

// Wat er mee moet bij een themawissel, zoals de screenshot in een open projectvenster.
const bijThemawissel = [];

function wisselTaal(taal) {
    huidigeTaal = taal === "nl" ? "nl" : "en";
    document.documentElement.lang = huidigeTaal;
    werkTaalAdresBij();

    // De keuze onthouden voor een volgend bezoek; lukt dat niet, dan geldt ze alleen nu
    try {
        localStorage.setItem("taal", huidigeTaal);
    } catch (fout) {
        // Opslag geblokkeerd, bv. in een privévenster
    }

    vertaalPagina();
    bijTaalwissel.forEach(function (werkBij) {
        werkBij();
    });
}

// De Google Maps-kaart in de footer staat op loading="lazy", zodat ze het openen van de site niet
// afremt. Zodra de rest van de pagina geladen is, mag ze toch al laden: dan staat ze klaar als je
// onderaan komt, in plaats van pas dan te beginnen. (Het iframe opvragen op dat moment, want
// vertaalPagina kan het door een nieuw element vervangen hebben.)
window.addEventListener("load", function () {
    const kaart = document.querySelector(".footer-map iframe");

    if (kaart) {
        kaart.loading = "eager";
    }
});

// De rest werkt met de elementen op de pagina en wacht dus tot de HTML geladen is
document.addEventListener("DOMContentLoaded", function () {
    // Bezoekers die minder beweging willen: geen scroll-animaties en direct springen
    const voorkeurMinderBeweging = window.matchMedia("(prefers-reduced-motion: reduce)");

    function scrollGedrag() {
        return voorkeurMinderBeweging.matches ? "auto" : "smooth";
    }

    // Hamburgermenu
    // Het logo: na het tikken bij het openen (style.css) staat het stil. Tikken of met de muis
    // erover tikt WB opnieuw en trekt de streep eronder nog eens.
    const logo = document.querySelector(".logo");

    logo.addEventListener("animationend", function (gebeurtenis) {
        if (gebeurtenis.animationName === "logo-streep") {
            logo.classList.add("is-klaar");
            logo.classList.remove("is-opnieuw");
        }
    });

    function tikLogoOpnieuw() {
        // Pas na de eerste animatie, en niet met "minder beweging" (dan komt is-klaar er nooit).
        // Loopt de animatie al, dan gewoon laten uitspelen.
        if (!logo.classList.contains("is-klaar") || logo.classList.contains("is-opnieuw")) {
            return;
        }

        logo.classList.add("is-opnieuw");
    }

    logo.addEventListener("click", tikLogoOpnieuw);
    logo.addEventListener("pointerenter", function (gebeurtenis) {
        if (gebeurtenis.pointerType === "mouse") {
            tikLogoOpnieuw();
        }
    });

    const menuKnop = document.querySelector(".menu-button");
    const menuIcoon = menuKnop.querySelector("i");
    const navigatie = document.querySelector(".site-nav");
    const menuLinks = document.querySelectorAll(".nav-links a");

    // Menu openen of sluiten en de knop mee laten veranderen
    function zetMenu(open) {
        // Bij het openen ligt het glazen vlak op de actieve link (verderop: vegen door het menu)
        if (open) {
            werkMenuGlasBij();
        }

        navigatie.classList.toggle("menu-is-open", open);
        menuKnop.setAttribute("aria-expanded", open);
        menuKnop.setAttribute("aria-label", open ? t("menu.sluit") : t("menu.open"));
        menuIcoon.dataset.icon = open ? "close" : "menu";
    }

    menuKnop.addEventListener("click", function () {
        const open = !navigatie.classList.contains("menu-is-open");

        zetMenu(open);

        // De links staan in de HTML vóór de knop; zo kan je met Tab meteen verder in het menu
        if (open) {
            menuLinks[0].focus();
        }
    });

    // Menu sluiten na het kiezen van een link
    menuLinks.forEach(function (link) {
        link.addEventListener("click", function () {
            zetMenu(false);
        });
    });

    // Menu sluiten bij een klik naast het menupaneel
    document.addEventListener("click", function (event) {
        if (navigatie.classList.contains("menu-is-open")
            && !event.target.closest(".nav-links, .menu-button")) {
            zetMenu(false);
        }
    });

    bijTaalwissel.push(function () {
        zetMenu(navigatie.classList.contains("menu-is-open"));
    });

    // Menu sluiten met de Escape-toets
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && navigatie.classList.contains("menu-is-open")) {
            zetMenu(false);
            menuKnop.focus();
        }
    });

    // Themaschakelaar. Het thema zelf staat al (zie bovenaan); hier komt alleen de knop bij om te wisselen.
    // style.css schuift het bolletje mee; hier alleen de stand voor schermlezers en de tooltip.
    const themaKnop = document.querySelector(".theme-toggle");

    function zetThema(thema) {
        const licht = thema === "light";

        pasThemaToe(thema);
        themaKnop.setAttribute("aria-checked", licht);
        themaKnop.title = (licht ? t("thema.naarDonker") : t("thema.naarLicht")) + t("thema.sneltoets");
    }

    themaKnop.addEventListener("click", function () {
        const nieuwThema = document.documentElement.dataset.theme === "light" ? "dark" : "light";

        zetThema(nieuwThema);
        bijThemawissel.forEach(function (werkBij) {
            werkBij();
        });

        // De keuze onthouden voor een volgend bezoek; lukt dat niet, dan geldt ze alleen nu
        try {
            localStorage.setItem("thema", nieuwThema);
        } catch (fout) {
            // Opslag geblokkeerd, bv. in een privévenster
        }
    });

    zetThema(document.documentElement.dataset.theme);

    // Een taalwissel verandert alleen de tooltip, nooit het thema zelf
    bijTaalwissel.push(function () {
        zetThema(document.documentElement.dataset.theme);
    });

    // Vegen met je vinger door het menu: het glas volgt je vinger.
    // Het glazen vlak van de actieve link glijdt mee onder je vinger en waar je loslaat, ga je
    // naartoe. Leg je je vinger op de menuknop, dan gaat het menu al open en schuif je in één
    // beweging door naar een link. De rest van de header (logo, taal, thema) werkt met een
    // gewone tik. Alles rekent met de plaats van je vinger zelf (touchstart, touchmove,
    // touchend); met een muis of toetsenbord werkt alles zoals altijd.
    const menuLijst = document.querySelector("#nav-links");
    const VEEG_DREMPEL = 6;         // zoveel px bewegen voor het een veeg is en geen tik
    const VEEG_NAAST_MENU = 24;     // zo ver naast het menu telt je vinger nog mee

    // Het glazen vlak in het menu. Het is een <li> zonder inhoud; style.css toont het alleen
    // in het uitklapmenu op gsm en tablet.
    const menuGlas = document.createElement("li");
    menuGlas.className = "nav-indicator";
    menuGlas.setAttribute("aria-hidden", "true");
    menuGlas.setAttribute("role", "presentation");
    menuLijst.appendChild(menuGlas);
    menuLijst.classList.add("heeft-indicator");

    let veeg = null;                // de lopende aanraking

    function menuIsOpen() {
        return navigatie.classList.contains("menu-is-open");
    }

    function actieveMenulink() {
        return menuLijst.querySelector("a[aria-current]") || menuLinks[0];
    }

    // Bovenkant van een link binnen de lijst
    function linkBoven(link) {
        return link.offsetParent === menuLijst ? link.offsetTop : link.parentElement.offsetTop + link.offsetTop;
    }

    function zetMenuGlas(boven, hoogte) {
        menuGlas.style.height = hoogte + "px";
        menuGlas.style.setProperty("--y", boven + "px");
    }

    // Het glas in rust: op de actieve link
    function legMenuGlasOp(link) {
        zetMenuGlas(linkBoven(link), link.offsetHeight);
    }

    // Niets gekozen: het glas gaat terug naar de actieve link
    function laatMenuGlasLos() {
        veeg.link = null;
        menuGlas.classList.remove("is-vegend");
        legMenuGlasOp(actieveMenulink());
    }

    // Het glas volgt je vinger van boven naar beneden, tussen de eerste en de laatste link;
    // de link waar het midden van het glas op ligt, is gekozen
    function volgVinger(x, y) {
        const kader = menuLijst.getBoundingClientRect();

        // Vinger nog in de header, of naast het menu
        if (!menuIsOpen() || y < kader.top - 4
            || x < kader.left - VEEG_NAAST_MENU || x > kader.right + VEEG_NAAST_MENU) {
            laatMenuGlasLos();
            return;
        }

        const eerste = menuLinks[0];
        const laatste = menuLinks[menuLinks.length - 1];
        const hoogte = eerste.offsetHeight;
        const vinger = y - kader.top - menuLijst.clientTop + menuLijst.scrollTop;
        const boven = Math.min(Math.max(vinger - hoogte / 2, linkBoven(eerste)), linkBoven(laatste));
        const midden = boven + hoogte / 2;
        let dichtste = eerste;

        menuLinks.forEach(function (link) {
            if (Math.abs(linkBoven(link) + link.offsetHeight / 2 - midden)
                < Math.abs(linkBoven(dichtste) + dichtste.offsetHeight / 2 - midden)) {
                dichtste = link;
            }
        });

        veeg.link = dichtste;
        // Tijdens het vegen volgt het glas je vinger zonder vertraging (style.css)
        menuGlas.classList.toggle("is-vegend", veeg.bewogen);
        zetMenuGlas(boven, hoogte);
    }

    function stopVeeg() {
        menuGlas.classList.remove("is-vegend");
        veeg = null;
    }

    function opMenuknop(x, y) {
        const r = menuKnop.getBoundingClientRect();

        return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6;
    }

    navigatie.addEventListener("touchstart", function (event) {
        if (event.touches.length !== 1) {
            stopVeeg();
            legMenuGlasOp(actieveMenulink());
            return;
        }

        const vinger = event.touches[0];
        const opKnop = menuKnop.contains(event.target);
        const inMenu = menuIsOpen() && menuLijst.contains(event.target);

        // Alleen de menuknop en het menu zelf; de rest van de header krijgt een gewone tik
        if (!opKnop && !inMenu) {
            return;
        }

        // Past het menu niet op het scherm (liggende gsm), dan scrol je er gewoon door
        if (inMenu && menuLijst.scrollHeight > menuLijst.clientHeight + 1) {
            return;
        }

        veeg = { x: vinger.clientX, y: vinger.clientY, bewogen: false, menuGeopend: false, link: null };

        // Menuknop: het menu meteen openen, zodat je vinger erin kan doorschuiven
        if (opKnop && !menuIsOpen()) {
            zetMenu(true);
            veeg.menuGeopend = true;
        }

        volgVinger(vinger.clientX, vinger.clientY);
    }, { passive: true });

    // Niet passief: preventDefault houdt de pagina stil terwijl je vinger door het menu schuift
    navigatie.addEventListener("touchmove", function (event) {
        if (!veeg) {
            return;
        }

        const vinger = event.touches[0];

        event.preventDefault();

        if (!veeg.bewogen && Math.hypot(vinger.clientX - veeg.x, vinger.clientY - veeg.y) > VEEG_DREMPEL) {
            veeg.bewogen = true;
        }

        if (veeg.bewogen) {
            volgVinger(vinger.clientX, vinger.clientY);
        }
    }, { passive: false });

    navigatie.addEventListener("touchend", function (event) {
        if (!veeg) {
            return;
        }

        const link = veeg.link;
        const vinger = event.changedTouches[0];

        // Een gewone tik handelt de browser zelf af. Na een veeg of na het openen van het menu
        // kiezen we zelf; preventDefault houdt dan de klik tegen die de browser nog zou sturen.
        if (veeg.bewogen || veeg.menuGeopend) {
            event.preventDefault();

            if (link) {
                legMenuGlasOp(link);
                link.click();
            } else if (!veeg.menuGeopend && opMenuknop(vinger.clientX, vinger.clientY)) {
                // Vinger wat verschoven op de menuknop zelf: dat blijft een tik op de knop
                zetMenu(!menuIsOpen());
            }
        } else if (link) {
            legMenuGlasOp(link);
        }

        stopVeeg();
    }, { passive: false });

    navigatie.addEventListener("touchcancel", function () {
        stopVeeg();
        legMenuGlasOp(actieveMenulink());
    });

    // In rust ligt het glas op de actieve link: bij het openen van het menu, als de actieve
    // sectie verandert terwijl het menu open is, en als het scherm van maat verandert
    function werkMenuGlasBij() {
        if (!veeg) {
            legMenuGlasOp(actieveMenulink());
        }
    }

    new MutationObserver(function () {
        if (menuIsOpen()) {
            werkMenuGlasBij();
        }
    }).observe(menuLijst, { attributes: true, attributeFilter: ["aria-current"], subtree: true });

    menuKnop.addEventListener("click", werkMenuGlasBij);
    window.addEventListener("resize", werkMenuGlasBij);
    werkMenuGlasBij();

    // Taalkeuze in de header. aria-pressed toont de actieve taal ook aan schermlezers;
    // style.css maakt die vet en onderstreept, dus niet alleen met kleur.
    const taalKnoppen = document.querySelectorAll(".lang-option");

    function zetTaalknoppen() {
        taalKnoppen.forEach(function (knop) {
            knop.setAttribute("aria-pressed", knop.dataset.lang === huidigeTaal);
        });
    }

    taalKnoppen.forEach(function (knop) {
        knop.addEventListener("click", function () {
            if (knop.dataset.lang !== huidigeTaal) {
                wisselTaal(knop.dataset.lang);
            }
        });
    });

    zetTaalknoppen();
    bijTaalwissel.push(zetTaalknoppen);

    // Sneltoets T wisselt het thema, behalve tijdens het typen in een veld
    // of samen met Ctrl, Alt of Cmd (zodat bv. Ctrl+T gewoon een nieuw tabblad opent)
    document.addEventListener("keydown", function (event) {
        const typtInVeld = event.target.closest("input, textarea, select, [contenteditable]");
        const metToets = event.ctrlKey || event.altKey || event.metaKey;

        if (event.key.toLowerCase() === "t" && !typtInVeld && !metToets && !event.repeat) {
            themaKnop.click();
        }
    });

    // Begroeting in de intro volgens het uur van de bezoeker; zonder JavaScript blijft "Hi, I'm"
    const begroeting = document.querySelector(".hero-greeting");

    function zetBegroeting() {
        const uur = new Date().getHours();

        if (uur >= 5 && uur < 12) {
            begroeting.textContent = t("groet.ochtend");
        } else if (uur >= 12 && uur < 18) {
            begroeting.textContent = t("groet.middag");
        } else if (uur >= 18 && uur < 23) {
            begroeting.textContent = t("groet.avond");
        } else {
            begroeting.textContent = t("groet.nacht");
        }
    }

    zetBegroeting();
    bijTaalwissel.push(zetBegroeting);

    // Actieve link in de navigatie
    const secties = document.querySelectorAll("main section[id], footer[id]");

    // Actief is de laatste sectie die al tot het bovenste derde van het scherm gescrold is
    function werkActieveLinkBij() {
        let actieveSectie = secties[0];

        secties.forEach(function (sectie) {
            if (sectie.getBoundingClientRect().top <= window.innerHeight / 3) {
                actieveSectie = sectie;
            }
        });

        // Helemaal onderaan geraakt de contactsectie dat punt soms niet,
        // dus dan is die sowieso actief.
        const onderaanPagina = window.innerHeight + window.scrollY
            >= document.documentElement.scrollHeight - 2;

        if (onderaanPagina) {
            actieveSectie = secties[secties.length - 1];
        }

        menuLinks.forEach(function (link) {
            if (link.getAttribute("href") === "#" + actieveSectie.id) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    }

    // Lees meer: style.css toont de tekst al ingeklapt zolang de klasse is-open ontbreekt.
    // Zonder JavaScript blijft alle tekst gewoon zichtbaar.
    document.querySelectorAll(".read-more-toggle").forEach(function (knop) {
        const tekst = document.getElementById(knop.getAttribute("aria-controls"));
        const label = knop.querySelector("span");

        // Alleen na een klik op "Toon minder" de knop terug in beeld brengen
        let ingeklaptDoorBezoeker = false;

        // Na het inklappen staat de knop soms onder de header of erboven; dan terug in beeld brengen
        function brengKnopInBeeld() {
            ingeklaptDoorBezoeker = false;
            if (knop.getBoundingClientRect().top < navigatie.offsetHeight) {
                knop.scrollIntoView({ block: "center" });
            }
        }

        // Het label volgt de stand van de tekst, in de actieve taal. Ingeklapt zegt de knop wat
        // erachter zit (data-meer); zonder dat attribuut gewoon "Lees meer".
        function zetLabel() {
            label.textContent = tekst.classList.contains("is-open")
                ? t("leesMinder")
                : t(knop.dataset.meer || "leesMeer");
        }

        knop.addEventListener("click", function () {
            const open = tekst.classList.toggle("is-open");

            ingeklaptDoorBezoeker = !open;
            knop.setAttribute("aria-expanded", open);
            zetLabel();

            // De opleiding op desktop klapt zonder overgang in (style.css); dan meteen controleren
            if (ingeklaptDoorBezoeker && tekst.getAnimations().length === 0) {
                brengKnopInBeeld();
            }
        });

        zetLabel();
        bijTaalwissel.push(zetLabel);

        tekst.addEventListener("transitionend", function (event) {
            if (event.propertyName === "grid-template-rows" && ingeklaptDoorBezoeker) {
                brengKnopInBeeld();
            }
        });
    });

    // Paginering van de projecten per vier kaarten, met Vorige, paginanummers en Volgende.
    // Onder deze breedte wordt de lijst een veegbare carrousel die rond blijft draaien.
    const mobieleWeergave = window.matchMedia("(max-width: 991.98px)");
    const kaartenPerPagina = 4;

    // Projecten, van oud naar nieuw. Een nieuw project zet je gewoon onderaan de lijst,
    // met een korte teaser voor de kaart en een screenshot in images/ voor het detailvenster.
    // Heeft een project ook een lichte versie, zet die dan in afbeeldingLicht (en demoLicht).
    // Screenshots zijn 1280 x 800 (16:10); heeft er een een andere hoogte, zet dan verhouding: "1280 / hoogte".
    // slug: vaste korte naam voor de eigen link van het project (#project-slug), in beide talen gelijk.
    // Teksten in twee talen schrijf je als { en: "...", nl: "..." }, ook een screenshot per taal
    // (afbeelding en afbeeldingLicht); een naam die in beide
    // talen gelijk is (zoals "Polestar 6"), mag gewoon tekst blijven.
    // icoon: de naam van een Material Symbol (bv. directions_car) of een eigen icoon uit style.css (icon-..., zoals
    // icon-jiri, icon-bloei, icon-p-doom, icon-accessdesk en icon-kerstdorp: het logo van de app, in het koper van het icoonvak).
    const projecten = [
        {
            titel: "Polestar 6",
            slug: "polestar-6",
            teaser: {
                en: "A fictional pre-order for a roadster convertible with a drone. You can't buy it, but you can dream.",
                nl: "Een fictieve preorder voor een roadster cabrio met drone. Kopen kan niet, dromen wel."
            },
            icoon: "directions_car",
            beschrijving: {
                en: "A fictional pre-order page for the Polestar 6, and my very first course project. "
                    + "This is where Flexbox and I got to know each other. A mobile version? "
                    + "That's still in the backlog.",
                nl: "Een fictieve preorderpagina voor de Polestar 6, en meteen mijn allereerste "
                    + "opleidingsproject. Hier leerden Flexbox en ik elkaar kennen. Een mobiele versie? "
                    + "Die staat nog in de backlog."
            },
            tags: ["HTML", "CSS", "Flexbox"],
            demo: "https://wesley-dev-tech.github.io/Polestar/",
            afbeelding: "images/polestar.webp",
            code: "https://github.com/Wesley-dev-tech/Polestar"
        },
        {
            titel: { en: "Halloween sign-up page", nl: "Halloween inschrijvingspagina" },
            slug: "halloween",
            teaser: {
                en: "A fictional Halloween walk on 31 October. Pick your time slot and don't forget your costume.",
                nl: "Een fictieve Halloweentocht op 31 oktober. Kies je tijdslot en vergeet je kostuum niet."
            },
            icoon: "skull",
            beschrijving: {
                en: "A sign-up page for a fictional Halloween walk, with time slots until midnight. "
                    + "The Creepster typeface brings the chills. Bootstrap Grid keeps the ghosts in "
                    + "their place, even on your smartphone.",
                nl: "Een inschrijvingspagina voor een fictieve Halloweentocht, met tijdsloten tot "
                    + "middernacht. Het lettertype Creepster zorgt voor de rillingen. Bootstrap Grid houdt "
                    + "de spoken op hun plek, ook op je smartphone."
            },
            tags: ["HTML", "CSS", "Bootstrap Grid"],
            demo: "https://wesley-dev-tech.github.io/Halloween/",
            afbeelding: "images/halloween.webp",
            code: "https://github.com/Wesley-dev-tech/Halloween"
        },
        {
            titel: { en: "Crossword puzzle", nl: "Kruiswoordraadsel" },
            slug: "kruiswoordraadsel",
            teaser: {
                en: "A fictional crossword you'll never get stuck on. That's because you can't fill it in.",
                nl: "Een fictief kruiswoordraadsel waarop je nooit vastloopt. Invullen kan namelijk niet."
            },
            icoon: "grid_on",
            beschrijving: {
                en: "A fictional crossword of 15 rows, in which every square is a Bootstrap Grid column. "
                    + "It looks like a puzzle but works like a screenshot. Read-only, so to speak.",
                nl: "Een fictief kruiswoordraadsel van 15 rijen, waarin elk vakje een kolom van "
                    + "Bootstrap Grid is. Het ziet eruit als een puzzel, maar werkt als een screenshot. "
                    + "Read-only, zeg maar."
            },
            tags: ["HTML", "CSS", "Bootstrap Grid"],
            demo: "https://wesley-dev-tech.github.io/Crossword_puzzle/",
            afbeelding: "images/kruiswoordraadsel.webp",
            code: "https://github.com/Wesley-dev-tech/Crossword_puzzle"
        },
        {
            titel: { en: "Product page with Tailwind", nl: "Productpagina met Tailwind" },
            slug: "tailwind-productpagina",
            teaser: {
                en: "A fictional product card for the AirPods Pro 3. So honest it even lists the downsides.",
                nl: "Een fictieve productkaart voor AirPods Pro 3. Zo eerlijk dat ze zelfs de nadelen opsomt."
            },
            icoon: "headphones",
            beschrijving: {
                en: "A fictional product card for the AirPods Pro 3, honest right down to the downsides. "
                    + "The Buy now button has no event listener, so your wallet is safe. The styling is "
                    + "a hefty stack of Tailwind utility classes.",
                nl: "Een fictieve productkaart voor de AirPods Pro 3, eerlijk tot en met de nadelen. "
                    + "De knop Koop nu heeft geen event listener, dus je portemonnee is veilig. De opmaak is "
                    + "een flinke stapel utility-classes van Tailwind."
            },
            tags: ["HTML", "Tailwind", "Flexbox"],
            demo: "https://wesley-dev-tech.github.io/Tailwind_product_page/",
            afbeelding: "images/tailwind-productpagina.webp",
            code: "https://github.com/Wesley-dev-tech/Tailwind_product_page"
        },
        {
            titel: { en: "Animated browser mockup", nl: "Geanimeerde browsermock-up" },
            slug: "browser-mockup",
            teaser: {
                en: "A fictional browser with a cursor that has a mind of its own. And not a single line of JavaScript.",
                nl: "Een fictieve browser met een cursor die zijn eigen gang gaat. En dat zonder één regel JavaScript."
            },
            icoon: "web_asset",
            beschrijving: {
                en: "A fictional browser window with a cursor that floats around and a page that "
                    + "scrolls by itself. Zero lines of JavaScript, just HTML and CSS doing their best. "
                    + "Untick Play animation and the cursor goes to sleep. Tick Switch theme and the "
                    + "whole window follows along.",
                nl: "Een fictief browservenster met een cursor die rondzweeft en een pagina die "
                    + "vanzelf scrolt. Nul regels JavaScript, alleen HTML en CSS die hun best doen. Vink "
                    + "Animatie afspelen uit en de cursor gaat in slaapstand. Vink Thema wisselen aan en "
                    + "het hele venster gaat mee."
            },
            tags: ["HTML", "CSS"],
            demo: "https://wesley-dev-tech.github.io/Animated_browser_mockup/?v=3",
            demoLicht: "https://wesley-dev-tech.github.io/Animated_browser_mockup/?v=3#licht",
            afbeelding: "images/browsermockup-dark.webp",
            afbeeldingLicht: "images/browsermockup-light.webp",
            code: "https://github.com/Wesley-dev-tech/Animated_browser_mockup"
        },
        {
            titel: "Portfolio",
            slug: "portfolio",
            teaser: {
                en: "The only project here that isn't fictional, because you're right in the middle of it. "
                    + "Click How I built it for a look behind the scenes.",
                nl: "Het enige project hier dat niet fictief is, want je zit er middenin. Klik op Zo bouwde "
                    + "ik het en kijk achter de schermen."
            },
            icoon: "computer",
            beschrijving: {
                en: "No fiction this time: this is my own portfolio, built with HTML, CSS, Bootstrap and "
                    + "JavaScript, in English and Dutch. You're right in the middle of it, so this window "
                    + "is actually a project too. It works on my smartphone and desktop, and hopefully on yours too.",
                nl: "Geen fictie deze keer, dit is mijn eigen portfolio, gebouwd met HTML, CSS, Bootstrap "
                    + "en JavaScript, in het Engels en het Nederlands. Je zit er middenin, dus dit venster "
                    + "is eigenlijk ook een project. Werkt op mijn smartphone en desktop, en hopelijk ook op de jouwe."
            },
            tags: ["HTML", "CSS", "JavaScript", "Flexbox", "Bootstrap"],
            afbeelding: { en: "images/portfolio-dark-en.webp", nl: "images/portfolio-dark-nl.webp" },
            afbeeldingLicht: { en: "images/portfolio-light-en.webp", nl: "images/portfolio-light-nl.webp" },
            code: "https://github.com/Wesley-dev-tech/wesley-dev-tech.github.io"
        },
        {
            titel: { en: "Vloermeesters tile price calculator", nl: "Vloermeesters tegelprijs calculator" },
            slug: "vloermeesters",
            teaser: {
                en: "A fictional tiling company. Your quote rolls out as a PDF, but no tiler will ever ring your doorbell.",
                nl: "Een fictief tegelbedrijf. Je offerte rolt er als PDF uit, alleen belt er nooit een tegelzetter aan."
            },
            icoon: "calculate",
            beschrijving: {
                en: "A calculator for Vloermeesters, a fictional tiling company. Enter the dimensions of "
                    + "your room, choose a tile and a grout, and the estimated price rolls out as a PDF "
                    + "quote. Only the tiler was never deployed.",
                nl: "Een rekentool voor Vloermeesters, een fictief tegelbedrijf. Geef de afmetingen "
                    + "van je ruimte in, kies een tegel en een voeg, en de richtprijs rolt eruit als PDF-offerte. "
                    + "Alleen de tegelzetter is nooit gedeployd."
            },
            tags: ["HTML", "CSS", "JavaScript", "Bootstrap"],
            demo: "https://wesley-dev-tech.github.io/Flooring_price_calculator/",
            afbeelding: "images/vloermeesters.webp",
            code: "https://github.com/Wesley-dev-tech/Flooring_price_calculator"
        },
        {
            titel: { en: "Exam: Griezelnacht", nl: "Examen Griezelnacht" },
            slug: "examen-griezelnacht",
            teaser: {
                en: "A fictional spooky night at Kasteel Ravenhoek, and my exam. The ghosts went easy on me: 96 out of 100.",
                nl: "Een fictieve griezelnacht in Kasteel Ravenhoek, en mijn examen. De spoken waren mild: 96 op 100."
            },
            icoon: "school",
            beschrijving: {
                en: "My exam for the Fundamentals & tooling module: a fictional Griezelnacht (spooky night) "
                    + "at Kasteel Ravenhoek, built from a design with Bootstrap, Flexbox, CSS variables and "
                    + "Google Fonts. The moon, the little ghost, the pumpkin and the bats are separate images, "
                    + "each with its own spot. At the bottom, a subtle mist hangs above the ground.",
                nl: "Mijn examen voor de module Fundamentals & tooling: een fictieve Griezelnacht in "
                    + "Kasteel Ravenhoek, nagebouwd vanaf een ontwerp met Bootstrap, Flexbox, CSS-variabelen en "
                    + "Google Fonts. De maan, het spookje, de pompoen en de vleermuizen zijn losse afbeeldingen "
                    + "die elk hun eigen plekje kregen. Onderaan hangt een subtiel mistje boven de grond."
            },
            tags: ["HTML", "CSS", "Bootstrap", "Flexbox"],
            demo: "https://wesley-dev-tech.github.io/Examen_Griezelnacht/",
            afbeelding: "images/examen-ravenhoek.webp?v=2",
            code: "https://github.com/Wesley-dev-tech/Examen_Griezelnacht",
            // Alleen bij een examen: de score en de feedback van mijn docent (in het Engels vertaald)
            punten: "96 / 100",
            feedback: {
                en: "Wow Wesley, what a great exam! Your website looks amazing with those layered "
                    + "illustrations of the castle, the bats and that subtle mist effect at the bottom of "
                    + "the hero! Now all that's left is to master the JavaScript click and you're good to go! "
                    + "CONGRATULATIONS",
                nl: "Wauw Wesley, echt een topexamen afgeleverd! Je website ziet er geweldig uit met die "
                    + "gelaagde illustraties van het kasteel, de vleermuizen en dat subtiele mist-effectje "
                    + "onderaan de hero! Nu nog de javascript klik vinden en dan ben je vertrokken! PROFICIAT"
            }
        },
        {
            titel: { en: "North Pole on Christmas Eve", nl: "Noordpool op kerstavond" },
            slug: "noordpool-kerstavond",
            teaser: {
                en: "Three.js? Around here it's called Tree.js. A whole Christmas village in your browser, without a single 3D model.",
                nl: "Three.js? Hier heet het Tree.js. Een heel kerstdorp in je browser, zonder één 3D-model."
            },
            icoon: "park",
            beschrijving: {
                en: "What started as 'just a pole at 90° N' got slightly out of hand. The North Pole on "
                    + "Christmas Eve, built entirely in Three.js without a single 3D model or image: "
                    + "everything is shapes, procedural textures and custom shaders. Next to Santa's "
                    + "workshop lies an elf village with six houses, and those elves work harder than I "
                    + "do near a deadline: they have a snowball fight, chop wood, hang up lights and haul "
                    + "a sleigh full of presents along the path. Thanks to obstacle avoidance nobody walks "
                    + "through Santa anymore. That wasn't always the case. Click almost anything: the "
                    + "workshop door sends an elf with a present to the tree, the sleigh does a loop and "
                    + "your wish flies from the mailbox into the chimney. The northern lights, the snow "
                    + "and the sleigh bells are all generated live. No bugs found, just features wearing "
                    + "a Santa hat.",
                nl: "Wat begon als 'gewoon een paal op 90° N' liep een klein beetje uit de hand. De "
                    + "Noordpool op kerstavond, volledig in Three.js, zonder één 3D-model of afbeelding: "
                    + "alles is vormen, procedurele texturen en eigen shaders. Naast de werkplaats van de "
                    + "Kerstman ligt een elfendorp met zes huisjes, en die elfjes werken harder dan ik "
                    + "vlak voor een deadline: ze houden een sneeuwballengevecht, hakken hout, hangen "
                    + "lichtjes op en sleuren een slee vol cadeaus over het pad. Dankzij obstakelontwijking "
                    + "loopt niemand nog door de Kerstman heen. Dat was niet altijd zo. Klik op bijna "
                    + "alles: de werkplaatsdeur stuurt een elfje met een cadeau naar de kerstboom, de slee "
                    + "maakt een looping en je wens vliegt via de brievenbus de schoorsteen in. Het "
                    + "noorderlicht, de sneeuw en de sleebelletjes worden live berekend. Geen bugs "
                    + "gevonden, alleen features met een kerstmuts op."
            },
            tags: ["HTML", "CSS", "JavaScript", "Three.js"],
            demo: "https://wesley-dev-tech.github.io/noordpool-kerstavond/",
            afbeelding: "images/noordpool-kerstavond.webp",
            code: "https://github.com/Wesley-dev-tech/noordpool-kerstavond"
        },
        {
            titel: "Bloei",
            slug: "bloei-app",
            teaser: {
                en: "A diary without red numbers or guilt. Your data stays home: even I can't see it.",
                nl: "Een dagboek zonder rode cijfers of schuldgevoel. Je gegevens blijven thuis: zelfs ik kan ze niet zien."
            },
            icoon: "icon-bloei",
            beschrijving: {
                en: "Bloei holds a day together: what you eat and drink, your supplements, "
                    + "and your weight once a week. Not an app that turns red because "
                    + "you're 42 calories over, but one that also notices it was simply a good day, "
                    + "with encouraging words, badges to collect and the weather of the day. "
                    + "It's a progressive web app built with Vite: it sits on an iPhone or Android "
                    + "home screen as if it came from a store, and it keeps working in a basement with no "
                    + "signal, because everything lives locally in IndexedDB. Your diary never leaves the "
                    + "device, which does make debugging a sport. The real version runs on Vercel; "
                    + "what you see here is the demo, with Sofie and her "
                    + "invented day. Click it all to pieces, 'Opnieuw beginnen' says nothing "
                    + "ever happened. Rather have the real thing than the demo? Send me a message "
                    + "through the contact form below, on WhatsApp or on Messenger: the app is "
                    + "yours, completely free.",
                nl: "Bloei houdt een dag samen: wat je eet en drinkt, je supplementen "
                    + "en wekelijks je gewicht. Geen app die in het rood springt omdat "
                    + "je 42 calorieën te ver zit, wel eentje die ook opmerkt dat het gewoon een "
                    + "goeie dag was, met bemoedigende woorden, badges om te verzamelen en het weer "
                    + "van de dag. Het is een progressive web app gebouwd met Vite: ze staat op "
                    + "het beginscherm van je iPhone of Android-toestel alsof ze uit een store "
                    + "komt, en blijft "
                    + "werken in een kelder zonder bereik, want alles leeft lokaal in IndexedDB. Je "
                    + "dagboek gaat nooit het toestel af, wat debuggen meteen een sport maakt. De echte "
                    + "versie draait op Vercel; wat je hier ziet is de "
                    + "demo, met Sofie en haar verzonnen dag. Klik gerust alles kapot, met "
                    + "'Opnieuw beginnen' is er niets gebeurd. Liever de echte app dan de demo? "
                    + "Stuur me een bericht via het contactformulier hieronder, via WhatsApp of "
                    + "via Messenger: ze is volledig gratis."
            },
            tags: ["HTML", "CSS", "JavaScript", "IndexedDB", "PWA"],
            demo: "https://bloei-demo.vercel.app/#/vandaag",
            afbeelding: "images/bloei-app-v5-dark.webp",
            afbeeldingLicht: "images/bloei-app-v5-light.webp",
            code: "https://github.com/Wesley-dev-tech/bloei"
        },
        {
            titel: "Filmkompas",
            slug: "filmkompas",
            teaser: {
                en: "Angular? Only one angle matters here: the one from your couch. A compass that finds your next film as you type.",
                nl: "Angular? Hier telt maar één hoek: die van je zetel. Een kompas dat je volgende film vindt terwijl je typt."
            },
            icoon: "explore",
            beschrijving: {
                en: "Choosing what to watch tonight often takes longer than the film itself. Filmkompas "
                    + "(Dutch for film compass) shortens that: type a title and the results appear while "
                    + "you're still typing, or browse twelve themes, from series to binge to horror, "
                    + "lights on. Under the hood runs Angular 22, entirely on signals. The films come from "
                    + "OMDb and the Dutch plot from DeepL, but the app talks to neither of them: my own "
                    + "REST API in Node and Express sits in between, guarding the keys and remembering what "
                    + "has been asked before. It has to, because OMDb sometimes thinks about a single "
                    + "film for seven seconds. Search for 'batman' and the page count is right from the "
                    + "start. As a former accountant I can't sleep with a number that changes along the "
                    + "way. Hand out stars, save favourites and tick off what you've already seen: it "
                    + "all stays in your own browser, so I can't judge your taste in films. Who gets "
                    + "the remote is something you fight out at home. That merge conflict I'm not "
                    + "resolving.",
                nl: "Kiezen wat je vanavond kijkt duurt vaak langer dan de film zelf. Filmkompas kort "
                    + "dat in: typ een titel en de resultaten staan er terwijl je nog typt, of blader "
                    + "door twaalf thema's, van 'Series om te bingen' tot 'Horror', met het licht aan. "
                    + "Onder de motorkap draait Angular 22, volledig op signals. De films komen van OMDb "
                    + "en de Nederlandse plot van DeepL, maar de app praat met geen van beide: daar zit "
                    + "mijn eigen REST API in Node en Express tussen, die de sleutels bewaakt en onthoudt "
                    + "wat al eens gevraagd is. Nodig ook, want OMDb denkt soms zeven seconden na over "
                    + "één film. Zoek op 'batman' en het aantal pagina's klopt van bij het begin. Als "
                    + "ex-boekhouder slaap ik niet met een cijfer dat onderweg nog verandert. Deel "
                    + "sterren uit, bewaar favorieten en vink af wat je al gezien hebt: alles blijft "
                    + "in je eigen browser, dus over je filmsmaak kan ik niet oordelen. Wie de "
                    + "afstandsbediening krijgt, vecht je thuis zelf uit. Dat merge conflict los ik "
                    + "niet op."
            },
            tags: ["Angular", "TypeScript", "Node.js", "Express.js", "REST API", "PWA"],
            demo: "https://filmkompas.vercel.app/",
            afbeelding: "images/filmkompas-v2.webp",
            code: "https://github.com/Wesley-dev-tech/angular-movie-app"
        },
        {
            titel: "JiRi",
            slug: "jiri",
            teaser: {
                en: "A fortune made for you: the weather in your city and your Chinese animal. With a seal on it, as it should be.",
                nl: "Een geluksbericht op maat: het weer in je stad en je Chinese dier. Met een zegel erop, zoals het hoort."
            },
            icoon: "icon-jiri",
            beschrijving: {
                en: "Whether you need an umbrella is a question for the weather forecast. Whether it will be "
                    + "a good day is one for your Chinese zodiac animal. JiRi (吉日, Chinese for 'lucky day') "
                    + "brings the two together: enter your name, date of birth and city and you get the weather "
                    + "right now, your animal, your element, yin or yang and a saying that suits you. If you "
                    + "were born in January or February, JiRi first checks when Chinese New Year fell that "
                    + "year. That is how many a tiger found out it is actually an ox. Under the hood runs "
                    + "Angular 22, entirely on signals. The weather comes from Visual Crossing and the cities "
                    + "from Open-Meteo, but the app talks to neither of them: my own REST API in Node and "
                    + "Express sits in between, guarding the key and working out the zodiac itself. Touch the "
                    + "logo, with your mouse or your finger, and the seal with 吉 ('luck') stamps itself again. "
                    + "In the weather icons the sun turns and the rain falls, and on your phone you swipe from "
                    + "tab to tab. Your fortune sits entirely in the link, so sharing takes one tap, and your "
                    + "details are only stored on your own device. Whether it really becomes a lucky day is out "
                    + "of my hands: the sun isn't in my repo yet. A saying for the road is always included, "
                    + "though.",
                nl: "Of je een paraplu nodig hebt, weet het weerbericht. Of het een goeie dag wordt, vraag je "
                    + "beter aan je Chinese dier. JiRi (吉日, Chinees voor 'geluksdag') brengt ze samen: vul je "
                    + "naam, geboortedatum en stad in en je krijgt het weer van nu, je dier, je element, yin of "
                    + "yang en een wijsheid die bij je past. Ben je in januari of februari geboren, dan kijkt "
                    + "JiRi eerst na wanneer Chinees Nieuwjaar dat jaar viel. Zo ontdekte al menig tijger dat "
                    + "hij eigenlijk een os is. Onder de motorkap draait Angular 22, volledig op signals. Het "
                    + "weer komt van Visual Crossing en de steden van Open-Meteo, maar de app praat met geen "
                    + "van beide: daar zit mijn eigen REST API in Node en Express tussen, die de sleutel "
                    + "bewaakt en zelf de dierenriem uitrekent. Raak het logo aan, met je muis of je vinger, en "
                    + "het zegel met 吉 ('geluk') stempelt opnieuw. In de weericoontjes draait de zon en valt de "
                    + "regen, en op je gsm veeg je van tab naar tab. Je geluksbericht zit volledig in de link, "
                    + "dus delen is één tik, en je gegevens worden alleen op je eigen toestel bewaard. Of het "
                    + "ook echt een geluksdag wordt, heb ik niet in de hand: de zon zit nog niet in mijn repo. "
                    + "Een wijsheid voor onderweg krijg je er wel altijd bij."
            },
            tags: ["Angular", "TypeScript", "Node.js", "Express.js", "REST API", "PWA"],
            demo: "https://angular-app-china.vercel.app/",
            afbeelding: "images/jiri.webp",
            code: "https://github.com/Wesley-dev-tech/angular-app-china"
        },
        {
            titel: "P-Doom",
            slug: "p-doom",
            teaser: {
                en: "How much time do humans have left against AI? Together with my classmates and our teacher, I built the countdown clock.",
                nl: "Hoeveel tijd heeft de mens nog tegen AI? Samen met mijn klasgenoten en onze docent bouwde ik de aftelklok."
            },
            icoon: "icon-p-doom",
            beschrijving: {
                en: "How much time do humans have left against AI? P-Doom is the countdown clock that works "
                    + "it out. This isn't a solo project but a joint initiative by our teacher and our whole "
                    + "Full stack & AI automation developer class at SyntraPXL, and everyone did their part. "
                    + "Mine: I worked on the functional and technical exploration of the platform, with a focus"
                    + " on self-explanatory navigation and results you can understand at a glance. After all, a"
                    + " clock nobody can read doesn't warn anybody. A pipeline collects news from RSS, arXiv "
                    + "and Hacker News, throws out the duplicates, groups related stories into events and has a"
                    + " language model score every event three times, independently. From those scores, a Cox "
                    + "competing-risks model calculates four futures for the next ten years, from 'Menselijke "
                    + "Regie' (human control) to p(doom), and together they always add up to exactly 100%. As a"
                    + " former accountant, I can't help but love that. The public gets a say too: one tap on JA"
                    + " or NEE and a Bayesian model factors your opinion into the public clock. Look under the "
                    + "hood and you fly in 3D over a Three.js landscape of hills and beacons, one beacon for "
                    + "every event. The backend was built with Node and Express, and the live site itself runs "
                    + "on a PHP version of the same API, both using SQLite. Search is hybrid: by keyword and by"
                    + " meaning. Our teacher hosts the whole thing on p-doom.be. How much time we have left "
                    + "changes from day to day. Enough to finish the course, we hope.",
                nl: "Hoeveel tijd heeft de mens nog tegen AI? P-Doom is de aftelklok die het uitrekent. Dit "
                    + "is geen soloproject maar een gezamenlijk initiatief van onze docent en onze hele klas "
                    + "van de opleiding Full stack & AI automation developer bij SyntraPXL, en iedereen heeft "
                    + "er zijn steentje aan bijgedragen. Het mijne: ik werkte mee aan de functionele en "
                    + "technische verkenning van het platform, met de focus op een navigatie die voor zich "
                    + "spreekt en resultaten die je in één oogopslag begrijpt. Want een klok die niemand kan "
                    + "lezen, waarschuwt ook niemand. Een pipeline haalt nieuws op via RSS, arXiv en Hacker "
                    + "News, gooit de dubbels eruit, groepeert verwante berichten tot gebeurtenissen en laat "
                    + "een taalmodel elke gebeurtenis drie keer onafhankelijk beoordelen. Op basis van die "
                    + "scores rekent een competing-risksmodel van Cox vier toekomsten uit voor de komende tien "
                    + "jaar, van 'Menselijke Regie' tot p(doom), en samen komen ze altijd exact op 100% uit. "
                    + "Als ex-boekhouder kan ik daar alleen maar van genieten. Ook het publiek heeft een stem: "
                    + "één tik op JA of NEE en een bayesiaans model rekent je mening mee in de publieksklok. "
                    + "Wie onder de motorkap kijkt, vliegt in 3D over een met Three.js gebouwd landschap van "
                    + "heuvels en bakens, één baken per gebeurtenis. De backend is geschreven in Node en "
                    + "Express, en de live site zelf draait op een PHP-versie van dezelfde API, allebei met "
                    + "SQLite. Zoeken gaat hybride: op trefwoord en op betekenis. Onze docent host het geheel "
                    + "op p-doom.be. Hoeveel tijd we nog hebben, verschilt van dag tot dag. Genoeg om de "
                    + "opleiding af te maken, hopen we."
            },
            tags: ["JavaScript", "Node.js", "Express.js", "SQLite", "REST API", "Three.js"],
            demo: "https://p-doom.be/",
            afbeelding: "images/p-doom-v2.webp",
            code: "https://github.com/Wesley-dev-tech/pdoom"
        },
        {
            titel: { en: "Exam: AccessDesk", nl: "Examen AccessDesk" },
            slug: "examen-accessdesk",
            teaser: {
                en: "A fictional badge system for a datacenter, and my exam. Access granted: 97 out of 100.",
                nl: "Een fictief badgesysteem voor een datacenter, en mijn examen. Toegang verleend: 97 op 100."
            },
            icoon: "icon-accessdesk",
            beschrijving: {
                en: "My exam for the Backend & data fundamentals module: AccessDesk, a fictional badge system "
                    + "for a datacenter with ten sites. A REST API in Express with a MySQL database, and an Angular "
                    + "app with five roles, each with its own rights. On the login screen you walk down an animated "
                    + "3D server aisle, drawn in SVG. For this demo the database runs on Supabase and the API and "
                    + "the app are on Vercel; every night the test data comes back. Log in with the password "
                    + "Datacenter2026 and one of the five roles: superadmin@datacenter.test, noc@datacenter.test, "
                    + "security@datacenter.test, client@veldkamp.test or jan.smets@veldkamp.test.",
                nl: "Mijn examen voor de module Backend & data fundamentals: AccessDesk, een fictief badgesysteem "
                    + "voor een datacenter met tien vestigingen. Een REST API in Express met een MySQL-database, en "
                    + "een Angular-app met vijf rollen die elk hun eigen rechten hebben. Op het loginscherm loop je "
                    + "door een geanimeerde servergang in 3D, getekend in SVG. Voor deze demo draait de database op "
                    + "Supabase en staan de API en de app op Vercel; elke nacht keert de testdata terug. Log in met "
                    + "het wachtwoord Datacenter2026 en een van de vijf rollen: superadmin@datacenter.test, "
                    + "noc@datacenter.test, security@datacenter.test, client@veldkamp.test of jan.smets@veldkamp.test."
            },
            tags: ["Angular", "TypeScript", "Node.js", "Express.js", "MySQL", "REST API"],
            demo: "https://examen-accessdesk.vercel.app/",
            afbeelding: "images/accessdesk-dark.webp",
            afbeeldingLicht: "images/accessdesk-light.webp",
            code: "https://github.com/Wesley-dev-tech/Examen_AccessDesk",
            // Alleen bij een examen: de score en de feedback van mijn docent (in het Engels vertaald)
            punten: "97 / 100",
            feedback: {
                en: "What creativity! The animated 3D SVG server aisle on the screen! Wow 😉 Time to rest "
                    + "and let it all sink in now 😉 you have earned it. Enjoy the holidays and see you next year!",
                nl: "Wat een creativiteit! De geanimeerde 3D-SVG-servergang op het scherm! Amaaai zenne 😉 "
                    + "Tijd om wat te rusten en te laten bezinken nu 😉 je hebt het verdiend. Geniet van de "
                    + "feesten en tot volgend jaar!"
            }
        },
        {
            titel: { en: "Christmas village in 3D", nl: "Kerstdorp in 3D" },
            slug: "kerstdorp",
            teaser: {
                en: "'Build a Christmas village in Three.js', I asked Claude Opus 5.6. By now it has a train, a winter fair and elves who bake cookies.",
                nl: "'Bouw een kerstdorp in Three.js', vroeg ik aan Claude Opus 5.6. Intussen rijdt er een trein, draait er een kermis en bakken elfen er koekjes."
            },
            icoon: "icon-kerstdorp",
            beschrijving: {
                en: "What happens if you simply ask a new AI model for a Christmas village? I typed one short"
                    + " sentence: 'Build a Christmas village in Three.js'. Claude Opus 5.6 wrote the code, I "
                    + "watched, tested on my iPhone and had an opinion about everything. The village just kept "
                    + "growing. At the station travellers get on and off, and at the winter fair a Ferris wheel"
                    + " turns next to the sledding hill. The newest part is the elf village. Elves build toys "
                    + "there, a conveyor belt carries the presents to Santa's sleigh, and if you dare, there is"
                    + " a slide. On the market a choir sings, and through the church door you walk straight up "
                    + "to the nativity scene. Tap a villager or an elf and you get an answer. Santa reads your "
                    + "letter out loud and tells five children's stories together with Mrs. Claus. There is not"
                    + " a single 3D model in it: everything is made of shapes and custom shaders. Press Feest "
                    + "(party) and you fly through the whole village, with fireworks everywhere. Put the "
                    + "Christmas village on your home screen and it works as an app, even without internet. "
                    + "What did I learn? The code comes quickly, but someone still has to notice that a "
                    + "conveyor belt runs straight through an elf house, and that someone\u00a0was\u00a0me.",
                nl: "Wat gebeurt er als je een nieuw AI-model gewoon om een kerstdorp vraagt? Ik typte vijf "
                    + "woorden: 'Bouw een kerstdorp in Three.js'. Claude Opus 5.6 schreef de code, ik keek toe,"
                    + " testte op mijn iPhone en had overal een mening over. Het dorp bleef maar groeien. In "
                    + "het station stappen reizigers in en uit, en op de winterkermis draait een reuzenrad "
                    + "naast de sleeheuvel. Het nieuwste stuk is het elfendorp. Elfen timmeren er speelgoed, "
                    + "een rolband brengt de pakjes naar de slee van de kerstman en wie durft, gaat van de "
                    + "glijbaan. Op de markt zingt een kerstkoor, en door de kerkdeur wandel je zo tot bij de "
                    + "kerststal. Tik op een dorpeling of een elf en die zegt iets terug. De kerstman leest je "
                    + "brief voor en vertelt samen met de kerstvrouw vijf kinderverhalen. Een 3D-model komt er "
                    + "niet aan te pas: alles is opgebouwd uit vormen en eigen shaders. Druk op Feest en je "
                    + "vliegt door het hele dorp, met overal vuurwerk. Zet je het kerstdorp op je beginscherm, "
                    + "dan werkt het als app, zelfs zonder internet. Wat ik eruit leerde? De code komt vlot, "
                    + "maar iemand moet nog altijd zien dat een pakjesband dwars door een elfenhuisje loopt, en"
                    + " die iemand\u00a0was\u00a0ik."
            },
            tags: ["HTML", "CSS", "JavaScript", "Three.js", "PWA"],
            demo: "https://wesley-dev-tech.github.io/christmas_village/",
            afbeelding: "images/kerstdorp.webp?v=3",
            code: "https://github.com/Wesley-dev-tech/christmas_village"
        },
    ];

    const projectLijst = document.querySelector("#project-list");
    const projectSjabloon = document.querySelector("#project-template");
    const projectSortering = document.querySelector("#project-sort");
    const projectPaginering = document.querySelector("#project-pagination");
    const vorigeProjectpaginaKnop = document.querySelector("#project-prev");
    const volgendeProjectpaginaKnop = document.querySelector("#project-next");
    const projectPaginanummers = document.querySelector("#project-pages");

    // Technologieën als labels; gedeeld door de projectkaart en het detailvenster
    function vulTags(element, project) {
        const tags = element.querySelector(".project-tags");

        tags.replaceChildren();
        project.tags.forEach(function (tag) {
            const label = document.createElement("li");
            label.textContent = tag;
            tags.appendChild(label);
        });
    }

    // Titel en teaser van een kaart in de actieve taal; ook opnieuw bij een taalwissel
    function vulProjectteksten(kaart) {
        const project = projecten[Number(kaart.dataset.order)];

        kaart.querySelector(".project-open").textContent = inTaal(project.titel);
        kaart.querySelector("p").textContent = inTaal(project.teaser);
    }

    // Projecticoon: een eigen logo (icon-..., een masker uit style.css) of een Material Symbol
    function zetProjecticoon(icoon, naam) {
        if (naam.startsWith("icon-")) {
            icoon.className = naam;
            delete icoon.dataset.icon;
        } else {
            icoon.className = "ms";
            icoon.dataset.icon = naam;
        }
    }

    // Een kopie van het sjabloon invullen met de teaser van één project
    function maakProjectkaart(project, index) {
        const kaart = projectSjabloon.content.firstElementChild.cloneNode(true);

        // Hoe hoger het nummer, hoe nieuwer het project
        kaart.dataset.order = index;
        zetProjecticoon(kaart.querySelector(".project-icon i"), project.icoon);
        vulProjectteksten(kaart);
        vulTags(kaart, project);

        return kaart;
    }

    const projectKaarten = projecten.map(maakProjectkaart);
    let huidigeProjectpagina = 1;

    // Carrousel op mobiel die eindeloos rond blijft draaien, in beide richtingen. Hij gebruikt
    // geen scrollbalk (die heeft altijd een begin en een einde) maar een positie in kaarten:
    // 0 is het eerste project, 1 het tweede, en na het laatste project komt gewoon weer het
    // eerste. Elke kaart krijgt een transform naar haar plaats in die cirkel; een kaart die
    // rechts uit de rij gaat, komt links buiten beeld weer binnen. Vegen, naglijden en vastklikken
    // op een kaart doet dit script zelf, met transforms die de gsm vlot tekent.
    let carrouselStand = 0;
    let carrouselAnimatie = null;
    let carrouselSleep = null;
    let klikNegerenTot = 0;
    let wielTimer = null;

    function carrouselActief() {
        return mobieleWeergave.matches;
    }

    // Rest na deling die ook voor negatieve getallen tussen 0 en het aantal valt
    function inRonde(getal) {
        const aantal = projectKaarten.length;
        return ((getal % aantal) + aantal) % aantal;
    }

    // Breedte van één kaart, met de ruimte ertussen
    function kaartBreedte() {
        return projectKaarten[0].getBoundingClientRect().width;
    }

    // Elke kaart op haar plaats zetten: links van de kaart vooraan ligt er één buiten beeld klaar
    // (tijdens het vegen twee), de rest staat rechts. Zo wisselt een kaart altijd buiten beeld
    // van kant, ver rechts of links naast de rij.
    function tekenCarrousel() {
        const aantal = projectKaarten.length;
        const breedte = kaartBreedte();

        projectKaarten.forEach(function (kaart, index) {
            let plaats = inRonde(index - carrouselStand);

            if (plaats > aantal - 2) {
                plaats -= aantal;
            }
            kaart.style.transform = "translate3d(" + ((plaats - index) * breedte) + "px, 0, 0)";
        });
    }

    function stopCarrouselAnimatie() {
        if (carrouselAnimatie !== null) {
            cancelAnimationFrame(carrouselAnimatie);
            carrouselAnimatie = null;
        }
    }

    // Op mobiel de carrousel tekenen, op desktop alle transforms weg (paginering)
    function werkCarrouselBij() {
        stopCarrouselAnimatie();
        clearTimeout(wielTimer);
        carrouselSleep = null;

        if (carrouselActief()) {
            tekenCarrousel();
        } else {
            projectKaarten.forEach(function (kaart) {
                kaart.style.removeProperty("transform");
            });
        }
    }

    // Zacht naar een stand schuiven (vertragend op het einde). Daarna de stand terugbrengen
    // tussen 0 en het aantal projecten: op het scherm verandert dat niets, en zo kan je
    // eindeloos verder vegen.
    function schuifCarrouselNaar(doel) {
        stopCarrouselAnimatie();

        const begin = carrouselStand;
        const afstand = doel - begin;

        if (afstand === 0 || voorkeurMinderBeweging.matches) {
            carrouselStand = inRonde(doel);
            tekenCarrousel();
            return;
        }

        const duur = Math.min(600, 260 + Math.abs(afstand) * 110);
        const start = performance.now();

        function stap(nu) {
            const tijd = Math.min((nu - start) / duur, 1);

            carrouselStand = begin + afstand * (1 - Math.pow(1 - tijd, 3));
            if (tijd < 1) {
                tekenCarrousel();
                carrouselAnimatie = requestAnimationFrame(stap);
            } else {
                carrouselAnimatie = null;
                carrouselStand = inRonde(doel);
                tekenCarrousel();
            }
        }

        carrouselAnimatie = requestAnimationFrame(stap);
    }

    // De stand van deze kaart die het dichtst bij de huidige stand ligt (de korte weg rond)
    function standVan(kaart) {
        const index = projectKaarten.indexOf(kaart);
        const aantal = projectKaarten.length;

        return index + aantal * Math.round((carrouselStand - index) / aantal);
    }

    // Deze kaart vooraan zetten: meteen, of met een zachte beweging
    function toonInCarrousel(kaart, zacht) {
        if (!carrouselActief()) {
            return;
        }

        if (zacht) {
            schuifCarrouselNaar(standVan(kaart));
        } else {
            stopCarrouselAnimatie();
            carrouselStand = inRonde(standVan(kaart));
            tekenCarrousel();
        }
    }

    // Het project dat nu vooraan in de carrousel staat
    function huidigeCarrouselkaart() {
        return projectKaarten[inRonde(Math.round(carrouselStand))];
    }

    // Vegen met een vinger (of slepen met de muis). Verticaal scrollen blijft van de browser:
    // style.css zet touch-action: pan-y, en zodra een beweging eerder verticaal dan horizontaal
    // is, laat de carrousel ze los.
    projectLijst.addEventListener("pointerdown", function (event) {
        if (!carrouselActief() || !event.isPrimary || event.button !== 0) {
            return;
        }

        stopCarrouselAnimatie();
        klikNegerenTot = 0;
        carrouselSleep = {
            id: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startStand: carrouselStand,
            richting: null,
            punten: [{ x: event.clientX, tijd: event.timeStamp }]
        };
    });

    projectLijst.addEventListener("pointermove", function (event) {
        const sleep = carrouselSleep;

        if (!sleep || event.pointerId !== sleep.id) {
            return;
        }

        const dx = event.clientX - sleep.startX;
        const dy = event.clientY - sleep.startY;

        if (sleep.richting === null) {
            if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
                return;
            }

            sleep.richting = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
            if (sleep.richting === "y") {
                carrouselSleep = null;
                schuifCarrouselNaar(Math.round(carrouselStand));
                return;
            }

            try {
                projectLijst.setPointerCapture(event.pointerId);
            } catch (fout) {
                // Zonder capture werkt vegen ook, zolang de vinger op de carrousel blijft
            }
        }

        // Alleen de laatste 100ms bewaren, voor de snelheid bij het loslaten
        sleep.punten.push({ x: event.clientX, tijd: event.timeStamp });
        while (sleep.punten.length > 2 && event.timeStamp - sleep.punten[0].tijd > 100) {
            sleep.punten.shift();
        }

        carrouselStand = sleep.startStand - dx / kaartBreedte();
        tekenCarrousel();
    });

    // Loslaten: met de snelheid van de veeg verder glijden en vastklikken op een kaart.
    // Een duidelijke veeg gaat altijd minstens één project verder, een harde veeg tot vijf.
    function eindeVanSleep(event) {
        const sleep = carrouselSleep;

        if (!sleep || event.pointerId !== sleep.id) {
            return;
        }

        carrouselSleep = null;

        if (sleep.richting !== "x") {
            return;
        }

        // Een veeg is geen tik: een klik vlak erna opent geen project
        if (event.type === "pointerup") {
            klikNegerenTot = event.timeStamp + 400;
        }

        const eerste = sleep.punten[0];
        const laatste = sleep.punten[sleep.punten.length - 1];
        const tijd = laatste.tijd - eerste.tijd;
        const snelheid = tijd > 0 ? (laatste.x - eerste.x) / tijd : 0;
        const vertrek = Math.round(sleep.startStand);
        const verschoven = carrouselStand - sleep.startStand;
        let doel = Math.round(carrouselStand - (snelheid * 150) / kaartBreedte());

        if (doel === vertrek && (Math.abs(snelheid) > 0.3 || Math.abs(verschoven) > 0.15)) {
            doel = vertrek + (verschoven > 0 || (verschoven === 0 && snelheid < 0) ? 1 : -1);
        }
        doel = Math.min(Math.max(doel, vertrek - 5), vertrek + 5);

        schuifCarrouselNaar(doel);
    }

    projectLijst.addEventListener("pointerup", eindeVanSleep);
    projectLijst.addEventListener("pointercancel", eindeVanSleep);

    projectLijst.addEventListener("click", function (event) {
        if (event.timeStamp < klikNegerenTot) {
            klikNegerenTot = 0;
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    // Horizontaal scrollen met een trackpad of muiswiel, bv. op een smal browservenster
    projectLijst.addEventListener("wheel", function (event) {
        if (!carrouselActief() || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
            return;
        }

        event.preventDefault();
        stopCarrouselAnimatie();

        const pixels = event.deltaMode === 1 ? event.deltaX * 16 : event.deltaX;

        carrouselStand += pixels / kaartBreedte();
        tekenCarrousel();
        clearTimeout(wielTimer);
        wielTimer = setTimeout(function () {
            schuifCarrouselNaar(Math.round(carrouselStand));
        }, 120);
    }, { passive: false });

    // Met Tab naar een kaart die niet vooraan staat: de carrousel schuift ze mee in beeld
    projectLijst.addEventListener("focusin", function (event) {
        const kaart = event.target.closest("#project-list > *");

        projectLijst.scrollLeft = 0;
        if (kaart && carrouselActief() && document.documentElement.dataset.invoer === "toetsenbord") {
            toonInCarrousel(kaart, true);
        }
    });

    // naTaalwissel: alleen opnieuw sorteren (alfabetisch kan de volgorde in een andere taal
    // anders zijn); de carrousel blijft dan bij hetzelfde project staan
    function werkProjectenBij(naTaalwissel) {
        const sortering = projectSortering.value;
        const vorigeKaart = naTaalwissel && mobieleWeergave.matches ? huidigeCarrouselkaart() : null;

        projectKaarten.sort(function (eerste, tweede) {
            if (sortering === "alphabetical") {
                return eerste.querySelector("h3").textContent.localeCompare(
                    tweede.querySelector("h3").textContent,
                    huidigeTaal
                );
            }

            const verschil = Number(eerste.dataset.order) - Number(tweede.dataset.order);
            return sortering === "oldest" ? verschil : -verschil;
        });

        projectKaarten.forEach(function (kaart) {
            projectLijst.appendChild(kaart);
        });

        // Na een nieuwe sortering terug naar de eerste pagina (of het eerste project)
        toonProjectpagina(1);
        toonInCarrousel(vorigeKaart || projectKaarten[0], false);
    }

    function toonProjectpagina(pagina) {
        huidigeProjectpagina = pagina;
        const aantalPaginas = Math.ceil(projectKaarten.length / kaartenPerPagina);
        const eersteKaart = (pagina - 1) * kaartenPerPagina;

        // Op mobiel staan alle kaarten naast elkaar in de carrousel
        projectLijst.classList.toggle("is-swipeable", mobieleWeergave.matches);
        projectKaarten.forEach(function (kaart, index) {
            kaart.hidden = !mobieleWeergave.matches
                && (index < eersteKaart || index >= eersteKaart + kaartenPerPagina);
        });

        vorigeProjectpaginaKnop.disabled = pagina <= 1;
        volgendeProjectpaginaKnop.disabled = pagina >= aantalPaginas;
        werkPaginanummersBij(aantalPaginas);

        projectPaginering.hidden = mobieleWeergave.matches || aantalPaginas <= 1;
        werkCarrouselBij();
    }

    // Eén knop per pagina tussen Vorige en Volgende; de huidige pagina krijgt aria-current
    function werkPaginanummersBij(aantalPaginas) {
        if (projectPaginanummers.children.length !== aantalPaginas) {
            projectPaginanummers.replaceChildren();

            for (let pagina = 1; pagina <= aantalPaginas; pagina++) {
                const knop = document.createElement("button");
                knop.type = "button";
                knop.className = "btn btn-secondary project-page";
                knop.dataset.pagina = pagina;
                knop.textContent = pagina;
                projectPaginanummers.appendChild(knop);
            }
        }

        Array.from(projectPaginanummers.children).forEach(function (knop) {
            const pagina = Number(knop.dataset.pagina);

            knop.setAttribute("aria-label", t("projects.paginaLabel").replace("{pagina}", pagina));
            if (pagina === huidigeProjectpagina) {
                knop.setAttribute("aria-current", "page");
            } else {
                knop.removeAttribute("aria-current");
            }
        });
    }

    projectSortering.addEventListener("change", function () {
        werkProjectenBij(false);
    });
    werkProjectenBij(false);

    // Bij een taalwissel de teksten vervangen. Alfabetisch kan de volgorde veranderen
    // (bv. Crossword puzzle tegenover Kruiswoordraadsel); dan opnieuw sorteren.
    // Anders alleen de labels van de paginanummers vertalen.
    bijTaalwissel.push(function () {
        projectKaarten.forEach(vulProjectteksten);

        if (projectSortering.value === "alphabetical") {
            werkProjectenBij(true);
        } else {
            werkPaginanummersBij(projectPaginanummers.children.length);
        }
    });

    vorigeProjectpaginaKnop.addEventListener("click", function () {
        toonProjectpagina(huidigeProjectpagina - 1);
    });

    volgendeProjectpaginaKnop.addEventListener("click", function () {
        toonProjectpagina(huidigeProjectpagina + 1);
    });

    projectPaginanummers.addEventListener("click", function (event) {
        const knop = event.target.closest(".project-page");

        if (knop) {
            toonProjectpagina(Number(knop.dataset.pagina));
        }
    });

    // Bij de wissel tussen carrousel en paginering de projecten opnieuw tonen. Naar desktop:
    // de kaarten terug in hun volgorde en de pagina van het project dat vooraan in de carrousel
    // stond. Naar mobiel: de carrousel begint bij het eerste project van de huidige pagina.
    mobieleWeergave.addEventListener("change", function () {
        if (mobieleWeergave.matches) {
            toonProjectpagina(huidigeProjectpagina);
            toonInCarrousel(projectKaarten[(huidigeProjectpagina - 1) * kaartenPerPagina], false);
        } else {
            const kaart = huidigeCarrouselkaart();

            toonProjectpagina(Math.floor(projectKaarten.indexOf(kaart) / kaartenPerPagina) + 1);
        }
    });

    // Elke kaart even hoog als de hoogste in dezelfde lijst, ook op een andere pagina,
    // met in elke kaart evenveel plaats voor de tags.
    // Verborgen kaarten worden heel even getoond om ze te kunnen meten.
    function maakKaartenEvenHoog(kaarten) {
        const verborgenKaarten = kaarten.filter(function (kaart) {
            return kaart.hidden;
        });

        kaarten.forEach(function (kaart) {
            kaart.style.removeProperty("--kaart-hoogte");
            kaart.style.removeProperty("--tags-hoogte");
            kaart.hidden = false;
        });

        // Eerst de tags: elke kaart krijgt plaats voor evenveel rijen als de kaart met de meeste
        // rijen, zodat de lijn en de eerste rij tags overal op dezelfde hoogte staan
        const hoogsteTags = Math.max(...kaarten.map(function (kaart) {
            return kaart.querySelector(".project-tags").offsetHeight;
        }));

        kaarten.forEach(function (kaart) {
            kaart.style.setProperty("--tags-hoogte", hoogsteTags + "px");
        });

        const hoogste = Math.max(...kaarten.map(function (kaart) {
            return kaart.offsetHeight;
        }));

        verborgenKaarten.forEach(function (kaart) {
            kaart.hidden = true;
        });
        // Alleen de gemeten waarde; style.css gebruikt ze als min-height
        kaarten.forEach(function (kaart) {
            kaart.style.setProperty("--kaart-hoogte", hoogste + "px");
        });
    }

    function maakAlleKaartenEvenHoog() {
        maakKaartenEvenHoog(projectKaarten);
    }

    // Opnieuw meten zodra het lettertype geladen is, bij een andere schermbreedte
    // en bij een taalwissel (de teksten worden dan langer of korter).
    // Alleen als de breedte verandert: op een iPhone komt er ook een resize als de adresbalk
    // bij het scrollen verdwijnt of terugkomt, en dan blijven de kaarten even breed.
    let gemetenBreedte = window.innerWidth;

    document.fonts.ready.then(maakAlleKaartenEvenHoog);
    window.addEventListener("resize", function () {
        if (window.innerWidth !== gemetenBreedte) {
            gemetenBreedte = window.innerWidth;
            maakAlleKaartenEvenHoog();
            // Andere breedte, dus ook andere kaartbreedte in de carrousel
            if (carrouselActief()) {
                tekenCarrousel();
            }
        }
    });
    maakAlleKaartenEvenHoog();
    bijTaalwissel.push(maakAlleKaartenEvenHoog);

    // Vensters (projectdetail en privacybeleid): openen, sluiten en de focus terugzetten
    let vensterOpener = null;

    // showModal zet de focus op de sluitknop, met een koperen focusring rond het kruisje als gevolg.
    // Daarom krijgt het venster zelf de focus (tabindex="-1" in de HTML); Tab gaat dan naar het kruisje.
    // Na het sluiten gaat de focus terug naar de opener.
    function openVenster(venster, opener) {
        vensterOpener = opener;
        document.documentElement.classList.add("modal-is-open");
        venster.showModal();
        venster.focus();
    }

    document.querySelectorAll(".dialog").forEach(function (venster) {
        const sluitKnop = venster.querySelector(".dialog-close");

        sluitKnop.addEventListener("click", function () {
            venster.close();
        });

        // Lege touch-listener: zonder zet Safari op iPhone :active niet, en dat geeft het hover-effect op gsm
        sluitKnop.addEventListener("touchstart", function () {}, { passive: true });

        // Een klik op de donkere achtergrond valt op het dialog-element zelf
        venster.addEventListener("click", function (event) {
            if (event.target === venster) {
                venster.close();
            }
        });

        // Escape sluit het venster al vanzelf; ook dan opruimen
        venster.addEventListener("close", function () {
            document.documentElement.classList.remove("modal-is-open");

            if (vensterOpener) {
                vensterOpener.focus({ preventScroll: true });
            }
        });
    });

    // Privacybeleid in de footer
    const privacyKnop = document.querySelector(".privacy-open");

    privacyKnop.addEventListener("click", function () {
        openVenster(document.querySelector("#privacy-modal"), privacyKnop);
    });

    // Links in het privacybeleid. Eén listener op het venster zelf, want bij een taalwissel
    // vervangt vertaalPagina de tekst (en dus de links) door nieuwe.
    document.querySelector("#privacy-modal").addEventListener("click", function (gebeurtenis) {
        const link = gebeurtenis.target.closest(".privacy-close, .privacy-jump");

        if (!link) {
            return;
        }

        // Link naar het contactformulier: eerst het venster sluiten, daarna springt de link naar de footer
        if (link.classList.contains("privacy-close")) {
            link.closest("dialog").close();
            return;
        }

        // Links binnen het privacybeleid scrollen in het venster zelf naar het juiste stukje,
        // zonder het adres in de adresbalk te veranderen
        const doel = document.querySelector(link.getAttribute("href"));

        if (doel) {
            gebeurtenis.preventDefault();
            doel.scrollIntoView({
                behavior: scrollGedrag(),
                block: "start"
            });
        }
    });

    // Detailvenster van een project
    const projectModal = document.querySelector("#project-modal");
    const projectModalAfbeelding = projectModal.querySelector(".project-modal-image");

    const vorigProjectKnop = projectModal.querySelector(".project-modal-prev");
    const volgendProjectKnop = projectModal.querySelector(".project-modal-next");
    let huidigeProjectkaart = null;

    // De screenshot vloeit zacht in zodra hij geladen is, in plaats van plots te verschijnen
    // (style.css; zonder animatie bij "minder beweging")
    function toonScreenshot() {
        projectModalAfbeelding.classList.add("is-geladen");
    }

    projectModalAfbeelding.addEventListener("load", toonScreenshot);
    projectModalAfbeelding.addEventListener("error", toonScreenshot);

    // Scherpe, vooraf verkleinde versies van een screenshot (scripts/screenshots-verkleinen.py):
    // de browser kiest via srcset de versie die past bij de breedte en de schaal van het scherm,
    // in plaats van zelf een screenshot van 1280px te verkleinen (dat maakt kleine tekst wazig)
    function screenshotSrcset(pad) {
        const delen = pad.match(/^(.+)\.webp(\?.*)?$/);

        if (!delen) {
            return "";
        }

        return [520, 780, 960].map(function (breedte) {
            return delen[1] + "-" + breedte + ".webp" + (delen[2] || "") + " " + breedte + "w"; // het versienummer geldt ook voor de kleine versies
        }).concat(pad + " 1280w").join(", ");
    }

    // Vult het detailvenster met één project; gebruikt bij openen en bij vorige/volgende
    function vulProjectModal(kaart) {
        const project = projecten[Number(kaart.dataset.order)];
        huidigeProjectkaart = kaart;

        zetProjecticoon(projectModal.querySelector(".project-icon i"), project.icoon);
        projectModal.querySelector("#project-modal-title").textContent = inTaal(project.titel);
        projectModal.querySelector(".project-modal-description").textContent = inTaal(project.beschrijving);
        // Screenshot en demo in het thema dat nu actief is, als het project er een lichte versie van heeft
        const lichtThema = document.documentElement.dataset.theme === "light";

        function inThema(donker, licht) {
            return lichtThema && licht ? licht : donker;
        }

        const screenshotPad = inThema(inTaal(project.afbeelding), inTaal(project.afbeeldingLicht));
        const nieuweScreenshot = new URL(screenshotPad, document.baseURI).href;

        // Een eigen verhouding van de screenshot (breedte / hoogte), anders geldt 16:10 uit style.css
        if (project.verhouding) {
            projectModalAfbeelding.style.setProperty("--screenshot-verhouding", project.verhouding);
        } else {
            projectModalAfbeelding.style.removeProperty("--screenshot-verhouding");
        }

        if (projectModalAfbeelding.src !== nieuweScreenshot) {
            projectModalAfbeelding.classList.remove("is-geladen");
            projectModalAfbeelding.srcset = screenshotSrcset(screenshotPad);
            projectModalAfbeelding.src = nieuweScreenshot;

            // Al in de cache: dan meteen tonen (load komt dan soms niet meer)
            if (projectModalAfbeelding.complete && projectModalAfbeelding.naturalWidth > 0) {
                requestAnimationFrame(toonScreenshot);
            }
        }
        projectModalAfbeelding.alt = t("project.screenshot") + inTaal(project.titel);
        vulTags(projectModal, project);

        // Zonder live demo geen knop die nergens naartoe gaat
        const demoLink = projectModal.querySelector(".project-demo");
        demoLink.hidden = !project.demo;
        if (project.demo) {
            demoLink.href = inThema(project.demo, project.demoLicht);
        }

        // Zonder repository op GitHub ook geen codeknop
        const codeLink = projectModal.querySelector(".project-code");
        codeLink.hidden = !project.code;
        if (project.code) {
            codeLink.href = project.code;
        }

        // Score en feedback alleen tonen bij een project met punten
        const beoordeling = projectModal.querySelector(".project-modal-grade");
        beoordeling.hidden = !project.punten;
        if (project.punten) {
            beoordeling.querySelector(".project-modal-score").textContent = project.punten;
            toonFeedback(beoordeling.querySelector("blockquote"), inTaal(project.feedback));
        }

        // Pijltjes: in de volgorde van de kaarten (dus ook na sorteren), niet rond aan de uiteinden
        const plaats = projectKaarten.indexOf(kaart);
        vorigProjectKnop.disabled = plaats <= 0;
        volgendProjectKnop.disabled = plaats >= projectKaarten.length - 1;
    }

    // Eigen link per project: #project-slug in het adres zolang het venster open is.
    // Zo kun je een link naar één project delen; wie hem opent, krijgt meteen dat venster.
    // Openen met een klik voegt een stap toe aan de geschiedenis, zodat de terugknop
    // (ook op gsm) het venster sluit in plaats van de site te verlaten.
    const PROJECT_ANKER = "#project-";
    let projectInGeschiedenis = false;

    function ankerVan(kaart) {
        return PROJECT_ANKER + projecten[Number(kaart.dataset.order)].slug;
    }

    function adresMet(anker) {
        return window.location.pathname + window.location.search + anker;
    }

    // De feedback staat cursief, maar een emoji heeft geen cursieve versie: de browser zou hem
    // schuin trekken en dan ziet hij er vervormd uit. Daarom krijgt elke emoji een eigen span
    // die rechtop blijft (style.css). De rest van de tekst blijft gewone tekst, nooit HTML.
    function toonFeedback(citaat, tekst) {
        const emoji = /(\p{Extended_Pictographic}\uFE0F?)/u;
        const stukken = tekst.split(emoji).map(function (stuk) {
            if (!emoji.test(stuk)) {
                return document.createTextNode(stuk);
            }
            const span = document.createElement("span");
            span.className = "emoji";
            span.textContent = stuk;
            return span;
        });
        citaat.replaceChildren(...stukken);
    }

    function kaartVanAnker(anker) {
        if (!anker.startsWith(PROJECT_ANKER)) {
            return null;
        }

        const slug = decodeURIComponent(anker.slice(PROJECT_ANKER.length));

        return projectKaarten.find(function (kaart) {
            return projecten[Number(kaart.dataset.order)].slug === slug;
        }) || null;
    }

    // De kaart van een project zichtbaar maken achter het venster, zodat de focus er na het
    // sluiten op kan landen: op desktop de juiste pagina, op mobiel de carrousel verschuiven
    function maakKaartZichtbaar(kaart) {
        if (mobieleWeergave.matches) {
            toonInCarrousel(kaart, false);
            kaart.scrollIntoView({ block: "nearest", inline: "nearest" });
            projectLijst.scrollLeft = 0;
        } else {
            toonProjectpagina(Math.floor(projectKaarten.indexOf(kaart) / kaartenPerPagina) + 1);
        }
    }

    // viaAdres: het venster opent omdat het adres al naar dit project wijst (gedeelde link,
    // terug- of vooruitknop); dan niets aan de geschiedenis toevoegen
    function openProjectModal(kaart, viaAdres) {
        vulProjectModal(kaart);

        if (viaAdres) {
            projectInGeschiedenis = false;
        } else {
            history.pushState({ projectVenster: true }, "", adresMet(ankerVan(kaart)));
            projectInGeschiedenis = true;
        }

        openVenster(projectModal, kaart.querySelector(".project-open"));
    }

    // Venster dicht: het project uit het adres halen. Was het met een klik geopend, dan een stap
    // terug in de geschiedenis (de stap die het openen toevoegde), anders gewoon het anker weg.
    projectModal.addEventListener("close", function () {
        if (!kaartVanAnker(window.location.hash)) {
            return;
        }

        if (projectInGeschiedenis) {
            projectInGeschiedenis = false;
            history.back();
        } else {
            history.replaceState(history.state, "", adresMet(""));
        }
    });

    // Terug- of vooruitknop: venster openen, wisselen of sluiten volgens het adres
    // Zwevende pil naar de stemming van P-Doom. Hij vliegt binnen zodra de pagina volledig is
    // ingeladen (ook afbeeldingen en lettertypen), zodat je het invliegen echt ziet. Het kruisje
    // verbergt hem alleen voor deze keer: na een refresh of een nieuw bezoek staat hij er weer.
    // De kleine link eronder gaat naar mijn verhaal op LinkedIn.
    const pdoomPil = document.querySelector("#pdoom-pil");

    if (pdoomPil) {
        const toonPdoomPil = function () {
            // Eén beeld wachten, zodat de pagina eerst op het scherm staat en dan pas de pil invliegt
            requestAnimationFrame(function () {
                pdoomPil.hidden = false;
            });
        };

        if (document.readyState === "complete") {
            toonPdoomPil();
        } else {
            window.addEventListener("load", toonPdoomPil, { once: true });
        }

        pdoomPil.querySelector(".pdoom-pil-sluit").addEventListener("click", function () {
            pdoomPil.hidden = true;
        });

        // Een vroegere versie onthield het wegklikken; die oude waarde ruimen we op
        try {
            localStorage.removeItem("pdoomPilWeg");
        } catch (fout) {
            // Geen opslag beschikbaar: niets op te ruimen
        }
    }

    window.addEventListener("popstate", function () {
        const kaart = kaartVanAnker(window.location.hash);

        if (kaart && projectModal.open) {
            vulProjectModal(kaart);
            maakKaartZichtbaar(kaart);
        } else if (kaart) {
            maakKaartZichtbaar(kaart);
            openProjectModal(kaart, true);
        } else if (projectModal.open) {
            projectInGeschiedenis = false;
            projectModal.close();
        }
    });

    // Naar het vorige (-1) of volgende (+1) project zonder het venster te sluiten
    function toonAnderProject(stap) {
        const kaart = projectKaarten[projectKaarten.indexOf(huidigeProjectkaart) + stap];

        if (!kaart || !projectModal.open) {
            return;
        }

        vulProjectModal(kaart);
        projectModal.scrollTop = 0;

        // Het adres volgt mee, zonder extra stap in de geschiedenis
        history.replaceState(history.state, "", adresMet(ankerVan(kaart)));

        // Na het sluiten komt de focus op de kaart van het laatst bekeken project
        vensterOpener = kaart.querySelector(".project-open");
        maakKaartZichtbaar(kaart);

        // Werd de knop die de focus had uitgeschakeld (eerste of laatste project), focus dan het venster
        if (document.activeElement && document.activeElement.disabled) {
            projectModal.focus();
        }
    }

    // Wisselt het thema terwijl een project openstaat (bv. met de T), dan krijgt het venster de
    // screenshot en de demo van het nieuwe thema: licht bij licht, donker bij donker.
    bijThemawissel.push(function () {
        if (projectModal.open && huidigeProjectkaart) {
            vulProjectModal(huidigeProjectkaart);
        }
    });

    vorigProjectKnop.addEventListener("click", function () {
        toonAnderProject(-1);
    });

    volgendProjectKnop.addEventListener("click", function () {
        toonAnderProject(1);
    });

    // Pijltjestoetsen, behalve met een sneltoets erbij (bv. Alt + pijl is "terug" in de browser)
    projectModal.addEventListener("keydown", function (gebeurtenis) {
        if (gebeurtenis.altKey || gebeurtenis.ctrlKey || gebeurtenis.metaKey || gebeurtenis.shiftKey) {
            return;
        }

        if (gebeurtenis.key === "ArrowLeft" || gebeurtenis.key === "ArrowRight") {
            gebeurtenis.preventDefault();
            toonAnderProject(gebeurtenis.key === "ArrowLeft" ? -1 : 1);
        }
    });

    // Vegen op touchscreens: duidelijk horizontaal en minstens 60px, zodat gewoon scrollen
    // in het venster nooit per ongeluk van project wisselt
    let vegenStart = null;

    projectModal.addEventListener("touchstart", function (gebeurtenis) {
        const aanraking = gebeurtenis.changedTouches[0];
        vegenStart = { x: aanraking.clientX, y: aanraking.clientY };
    }, { passive: true });

    projectModal.addEventListener("touchend", function (gebeurtenis) {
        if (!vegenStart) {
            return;
        }

        const aanraking = gebeurtenis.changedTouches[0];
        const dx = aanraking.clientX - vegenStart.x;
        const dy = aanraking.clientY - vegenStart.y;
        vegenStart = null;

        if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            toonAnderProject(dx > 0 ? -1 : 1);
        }
    }, { passive: true });

    // De hele kaart is klikbaar; de titelknop zorgt voor de toetsenbordbediening
    projectLijst.addEventListener("click", function (event) {
        const kaart = event.target.closest("#project-list > *");

        if (kaart) {
            openProjectModal(kaart);
        }
    });

    // Geopend met een link naar een project (bv. .../#project-examen-griezelnacht): naar de
    // projecten scrollen en meteen dat venster openen
    const projectUitLink = kaartVanAnker(window.location.hash);

    if (projectUitLink) {
        document.querySelector("#projects").scrollIntoView({ behavior: "instant" });
        maakKaartZichtbaar(projectUitLink);
        openProjectModal(projectUitLink, true);
    }

    // Secties en kaarten animeren wanneer ze in beeld komen.
    // De kolom met de Google Maps-kaart doet niet mee: Safari en de ingebouwde browser van
    // Facebook tonen een iframe in een element met transform of opacity soms helemaal leeg.
    // Dit staat onderaan, zodat de projectkaarten al bestaan.
    if ("IntersectionObserver" in window && !voorkeurMinderBeweging.matches) {
        const scrollObserver = new IntersectionObserver(function (entries, observer) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        document.querySelectorAll(
            "#about .about-card, #education .education-card, #cv .cv-card, " +
            "#skills .skills-card, #projects .section-head-row, " +
            "#project-list > *, .footer-grid > :not(.footer-details)"
        ).forEach(function (element) {
            element.classList.add("scroll-reveal");
            scrollObserver.observe(element);
        });
    }

    // Naam boven een logo (hover of tik, style.css): staat het logo dicht bij de rand, dan zou de
    // naam buiten het kader vallen en afgekapt worden. Daarom schuift de naam net genoeg opzij
    // om volledig binnen het kader te blijven. De plaats wordt berekend op het moment dat je
    // het logo aanraakt of aanwijst, dus ze klopt bij elke schermbreedte en elke taal.
    const SKILLNAAM_MARGE = 6;      // zoveel px blijft de naam van de rand van het kader

    function houdSkillnaamBinnenKader(logo) {
        const naam = logo.querySelector(".skill-name");

        if (!naam) {
            return;
        }

        // Het kader: het paneel rond de logo's, en alles daarboven dat de inhoud afsnijdt
        const paneel = logo.closest(".cv-panel") || logo.parentElement;
        let links = paneel.getBoundingClientRect().left;
        let rechts = paneel.getBoundingClientRect().right;

        for (let ouder = logo.parentElement; ouder && ouder !== document.body; ouder = ouder.parentElement) {
            if (getComputedStyle(ouder).overflowX !== "visible") {
                const kader = ouder.getBoundingClientRect();

                links = Math.max(links, kader.left);
                rechts = Math.min(rechts, kader.right);
            }
        }

        links = Math.max(links, 0) + SKILLNAAM_MARGE;
        rechts = Math.min(rechts, document.documentElement.clientWidth) - SKILLNAAM_MARGE;

        // Zonder verschuiving staat de naam gecentreerd boven het logo
        const vak = logo.getBoundingClientRect();
        const breedte = naam.offsetWidth;
        const naamLinks = vak.left + vak.width / 2 - breedte / 2;
        let verschuif = 0;

        if (naamLinks + breedte > rechts) {
            verschuif = rechts - (naamLinks + breedte);
        }

        if (naamLinks + verschuif < links) {
            verschuif = links - naamLinks;
        }

        naam.style.setProperty("--verschuif", Math.round(verschuif) + "px");
    }

    document.querySelectorAll(".skill-icons li").forEach(function (logo) {
        logo.addEventListener("pointerenter", function () {
            houdSkillnaamBinnenKader(logo);
        });
        logo.addEventListener("touchstart", function () {
            houdSkillnaamBinnenKader(logo);
        }, { passive: true });
    });

    // Terug-naar-boven-knop
    const terugNaarBovenKnop = document.querySelector("#back-to-top");

    function werkTerugNaarBovenKnopBij() {
        terugNaarBovenKnop.hidden = window.scrollY < 400;
    }

    terugNaarBovenKnop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: scrollGedrag() });
    });

    // Badge van Jev in de footer: bij elk bezoek een nieuw adres (tijdstempel erachter), zodat de
    // browser de afbeelding altijd vers ophaalt en nooit de score van een oude scan toont.
    const slopBadge = document.querySelector("#slop-badge-beeld");

    if (slopBadge) {
        slopBadge.src = slopBadge.dataset.src + "?t=" + Date.now();
    }

    // Voortgangsbalk onder de header
    const voortgangsbalk = document.querySelector("#scroll-progress");

    function werkVoortgangsbalkBij() {
        const scrollbareHoogte = document.documentElement.scrollHeight - window.innerHeight;
        let voortgang = scrollbareHoogte > 0 ? window.scrollY / scrollbareHoogte : 0;

        // Op iPhones kan je even voorbij de rand scrollen, dus tussen 0 en 1 houden
        voortgang = Math.min(Math.max(voortgang, 0), 1);

        // Een browser stopt soms een fractie van een pixel voor het einde; dan is de balk vol
        if (scrollbareHoogte > 0 && scrollbareHoogte - window.scrollY < 2) {
            voortgang = 1;
        }
        // Alleen de waarde; style.css zet ze om in de breedte van de balk
        voortgangsbalk.style.setProperty("--voortgang", voortgang);
    }

    // Mobiele weergave: header weg bij naar beneden scrollen, terug bij een stukje omhoog.
    // Bovenaan de pagina, met het menu open of met toetsenbordfocus in de header blijft hij staan.
    const header = document.querySelector(".site-header");
    // Alleen op een liggende gsm (weinig hoogte) schuift de header nog weg; rechtop blijft hij staan
    const headerKanVerbergen = window.matchMedia("(max-width: 1199.98px) and (max-height: 500px)");
    const HEADER_START = 150;      // eerst zo ver naar beneden voor de header verdwijnt
    const HEADER_OMHOOG = 8;       // zoveel px omhoog voor hij terugkomt (geen gespring bij een schokje)
    let vorigeScrollY = window.scrollY;
    let omhoogGescrold = 0;

    function zetHeaderVerborgen(verborgen) {
        header.classList.toggle("is-verborgen", verborgen);
    }

    function werkHeaderBij() {
        const y = window.scrollY;
        const verschil = y - vorigeScrollY;
        vorigeScrollY = y;

        // Na een tik blijft de focus op bv. de menuknop staan; alleen toetsenbordfocus telt
        const toetsenbordFocus = header.contains(document.activeElement)
            && document.activeElement.matches(":focus-visible");

        if (!headerKanVerbergen.matches || y < HEADER_START || navigatie.classList.contains("menu-is-open")
            || toetsenbordFocus) {
            omhoogGescrold = 0;
            zetHeaderVerborgen(false);
        } else if (verschil > 0) {
            omhoogGescrold = 0;
            zetHeaderVerborgen(true);
        } else if (verschil < 0) {
            omhoogGescrold -= verschil;

            if (omhoogGescrold >= HEADER_OMHOOG) {
                zetHeaderVerborgen(false);
            }
        }
    }

    // Met Tab naar de header: meteen tonen
    header.addEventListener("focusin", function () {
        if (document.activeElement.matches(":focus-visible")) {
            zetHeaderVerborgen(false);
        }
    });

    // Alles wat meebeweegt met de scrollpositie, in één listener
    // P-Doom-pil: na het scrollen krimpt hij tot het klokje rechtsonder (style.css)
    const pdoomPilCompact = document.querySelector("#pdoom-pil");

    function werkPdoomPilBij() {
        if (pdoomPilCompact) {
            pdoomPilCompact.classList.toggle("is-compact", window.scrollY > 500);
        }
    }

    function werkScrollpositieBij() {
        werkPdoomPilBij();
        werkActieveLinkBij();
        werkTerugNaarBovenKnopBij();
        werkVoortgangsbalkBij();
        werkHeaderBij();
    }

    window.addEventListener("scroll", werkScrollpositieBij, { passive: true });
    window.addEventListener("resize", werkScrollpositieBij);
    werkScrollpositieBij();

    // Jaartal in de footer altijd actueel houden
    document.querySelector("#copyright-year").textContent = new Date().getFullYear();

    // Laatst bijgewerkt: GitHub Pages geeft de datum van de laatste publicatie mee,
    // dus die hoeft niemand met de hand aan te passen
    const bijgewerkt = document.querySelector("#last-updated");
    const publicatieDatum = new Date(document.lastModified);

    // In de datumnotatie van de actieve taal (31 October 2026 of 31 oktober 2026)
    function zetPublicatieDatum() {
        if (isNaN(publicatieDatum)) {
            return;
        }

        bijgewerkt.textContent = publicatieDatum.toLocaleDateString(t("datum.locale"), {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
        bijgewerkt.setAttribute("datetime", publicatieDatum.toISOString().slice(0, 10));
    }

    zetPublicatieDatum();
    bijTaalwissel.push(zetPublicatieDatum);

    // Afdrukken met Ctrl+P: style.css toont op papier alleen het cv (zoals de pdf's in cv/).
    // De titel wordt de voorgestelde bestandsnaam bij "Opslaan als pdf".
    const paginaTitel = document.title;

    window.addEventListener("beforeprint", function () {
        document.title = t("pdf.bestand") + " Wesley Bogaerts";
    });

    window.addEventListener("afterprint", function () {
        document.title = paginaTitel;
    });

    // Contactformulier: versturen zonder de pagina te verlaten.
    // Zonder JavaScript post het formulier gewoon naar Web3Forms en komt de bezoeker terug.
    const contactFormulier = document.querySelector("#contact-form");
    const contactStatus = document.querySelector("#contact-status");

    // Het berichtveld heeft een vaste hoogte en scrolt binnenin (style.css)
    const berichtVeld = document.querySelector("#contact-bericht");

    // De melding onthoudt haar sleutel, zodat ze bij een taalwissel mee vertaald wordt
    let contactStatusSleutel = "";
    let bezigMetVersturen = false;

    function toonContactStatus(sleutel, gelukt) {
        contactStatusSleutel = sleutel;
        contactStatus.textContent = sleutel ? t(sleutel) : "";
        contactStatus.classList.toggle("is-ok", gelukt);
        contactStatus.classList.toggle("is-fout", !gelukt);
    }

    const verstuurKnopTekst = contactFormulier.querySelector('button[type="submit"] span');

    bijTaalwissel.push(function () {
        verstuurKnopTekst.textContent = bezigMetVersturen ? t("form.bezig") : t("form.verstuur");
        contactStatus.textContent = contactStatusSleutel ? t(contactStatusSleutel) : "";
    });

    // Eigen foutmeldingen onder het veld, in de taal van de pagina. JavaScript neemt de controle
    // over (noValidate); zonder JavaScript blijven de gewone meldingen van de browser werken.
    contactFormulier.noValidate = true;
    const verplichteVelden = Array.from(contactFormulier.querySelectorAll("[required]"));

    // Sleutel van de melding voor een veld, of "" als het in orde is.
    // Alleen spaties telt ook als leeg.
    function foutVoor(veld) {
        if (veld.value.trim() === "") {
            return "form.verplicht";
        }

        if (veld.validity.typeMismatch) {
            return "form.ongeldigEmail";
        }

        return veld.validity.valid ? "" : "form.verplicht";
    }

    function toonVeldfout(veld, sleutel) {
        const melding = document.getElementById(veld.id + "-fout");

        melding.dataset.sleutel = sleutel;
        melding.textContent = sleutel ? t(sleutel) : "";
        melding.hidden = !sleutel;

        if (sleutel) {
            veld.setAttribute("aria-invalid", "true");
        } else {
            veld.removeAttribute("aria-invalid");
        }
    }

    verplichteVelden.forEach(function (veld) {
        // Pas controleren als de bezoeker het veld verlaat, en alleen als er al iets in stond:
        // wie met Tab door een leeg formulier gaat, krijgt nog geen rij meldingen
        veld.addEventListener("input", function () {
            veld.dataset.aangeraakt = "ja";

            // Staat er al een melding, dan verdwijnt ze zodra het veld in orde is
            if (veld.hasAttribute("aria-invalid")) {
                toonVeldfout(veld, foutVoor(veld));
            }
        });

        veld.addEventListener("blur", function () {
            if (veld.dataset.aangeraakt) {
                toonVeldfout(veld, foutVoor(veld));
            }
        });
    });

    // Tekenteller bij het bericht, altijd zichtbaar en in koper; vet vlak voor de limiet
    const tellerGetal = contactFormulier.querySelector(".contact-counter-getal");
    const teller = tellerGetal.parentElement;

    function werkTellerBij() {
        tellerGetal.textContent = berichtVeld.value.length;
        teller.classList.toggle("is-bijna", berichtVeld.value.length >= berichtVeld.maxLength * .9);
    }

    berichtVeld.addEventListener("input", werkTellerBij);
    werkTellerBij();

    bijTaalwissel.push(function () {
        verplichteVelden.forEach(function (veld) {
            const melding = document.getElementById(veld.id + "-fout");

            if (melding.dataset.sleutel) {
                melding.textContent = t(melding.dataset.sleutel);
            }
        });
    });

    contactFormulier.addEventListener("submit", async function (gebeurtenis) {
        gebeurtenis.preventDefault();

        // Eerst alle velden controleren; bij een fout de meldingen tonen en naar het eerste veld gaan
        const foutVelden = verplichteVelden.filter(function (veld) {
            const sleutel = foutVoor(veld);
            toonVeldfout(veld, sleutel);
            return sleutel !== "";
        });

        if (foutVelden.length > 0) {
            foutVelden[0].focus();
            return;
        }

        const verstuurKnop = contactFormulier.querySelector('button[type="submit"]');

        verstuurKnop.disabled = true;
        bezigMetVersturen = true;
        verstuurKnopTekst.textContent = t("form.bezig");
        toonContactStatus("", true);

        // Na 20 seconden zonder antwoord breken we af, zodat de knop nooit blijft hangen
        const afbreker = new AbortController();
        const wachtTimer = setTimeout(function () {
            afbreker.abort();
        }, 20000);

        try {
            // Web3Forms staat verzoeken van andere websites toe en antwoordt altijd met JSON
            const antwoord = await fetch(contactFormulier.action, {
                method: "POST",
                headers: { Accept: "application/json" },
                body: new FormData(contactFormulier),
                signal: afbreker.signal
            });
            const resultaat = await antwoord.json().catch(function () { return {}; });

            if (!antwoord.ok || resultaat.success !== true) {
                throw new Error(resultaat.message || "Versturen mislukt");
            }

            contactFormulier.reset();
            werkTellerBij();
            verplichteVelden.forEach(function (veld) {
                delete veld.dataset.aangeraakt;
            });
            toonContactStatus("form.gelukt", true);
        } catch (fout) {
            toonContactStatus("form.mislukt", false);
        } finally {
            clearTimeout(wachtTimer);
            verstuurKnop.disabled = false;
            bezigMetVersturen = false;
            verstuurKnopTekst.textContent = t("form.verstuur");
        }
    });

    // Alle vaste teksten in de gekozen taal zetten (ook die van de projectkaarten, die nu bestaan)
    // en de pagina weer tonen; style.css verborg ze zolang er Nederlands moest komen
    vertaalPagina();
    document.documentElement.classList.remove("taal-laden");

    // Bij Nederlands alles wat JavaScript zelf instelt ook één keer bijwerken (bv. het label van
    // de menuknop) en de kaarten opnieuw meten, want er staat nu andere tekst
    if (huidigeTaal !== "en") {
        bijTaalwissel.forEach(function (werkBij) {
            werkBij();
        });
    }
});

// Een pagina die nog openstaat, bijvoorbeeld de app op het beginscherm van een iPhone, laadt niet
// vanzelf opnieuw als je ernaar terugkeert. Dan blijven oude teksten en screenshots staan. Daarom
// kijkt de site bij elke terugkeer of er een nieuwe versie online staat, en alleen dan herlaadt ze.
// Nooit terwijl iemand een project bekijkt of iets in het contactformulier getypt heeft.
(function () {
    const script = document.querySelector('script[src*="script.js?v="]');
    const eigenVersie = script ? (script.getAttribute("src").match(/v=(\d+)/) || [])[1] : null;
    let laatst = Date.now();
    let bezig = false;

    if (!eigenVersie) {
        return;
    }

    function stoort() {
        const velden = document.querySelectorAll("form input:not([type=hidden]):not([type=checkbox]), form textarea");
        return !!document.querySelector(".modal.show, dialog[open]")
            || Array.from(velden).some(function (veld) { return veld.value.trim() !== ""; });
    }

    function kijkNaarNieuweVersie() {
        if (document.hidden || bezig || Date.now() - laatst < 20000 || !navigator.onLine) {
            return;
        }
        bezig = true;
        laatst = Date.now();
        fetch("/index.html?t=" + laatst, { cache: "no-store" }).then(function (antwoord) {
            return antwoord.ok ? antwoord.text() : "";
        }).then(function (tekst) {
            const nieuwste = (tekst.match(/script\.js\?v=(\d+)/) || [])[1];
            if (nieuwste && Number(nieuwste) > Number(eigenVersie) && !stoort()) {
                location.reload();
            }
        }).catch(function () {
            // Geen verbinding: de volgende keer opnieuw.
        }).then(function () {
            bezig = false;
        });
    }

    document.addEventListener("visibilitychange", kijkNaarNieuweVersie);
    window.addEventListener("pageshow", kijkNaarNieuweVersie);
})();

// De site als app: de service worker bewaart de pagina en haar bestanden, zodat het portfolio
// ook opent zonder internet en bezoekers het op hun beginscherm kunnen zetten. Op een gewone
// http-pagina laat de browser dit niet toe, vandaar de controle.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    // Geen automatische herlaadbeurt meer als een nieuwe service worker het overneemt: dat gaf een
    // harde refresh vlak na het openen. Het is ook niet nodig, want sw.js haalt pagina's altijd eerst
    // van het net, en index.html laadt de css en js met een nieuw versienummer (?v=...). Wie de site
    // opent, krijgt dus meteen de nieuwste versie, zonder dat de pagina zichzelf herlaadt.
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(function (fout) {
            console.warn("Service worker niet geregistreerd:", fout);
        });
    });
}
