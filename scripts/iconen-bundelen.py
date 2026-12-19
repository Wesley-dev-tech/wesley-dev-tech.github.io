"""Bundelt de iconen van de interface in icons.css.

De iconen zijn losse svg-bestanden in images/icons/ui/ (Material Symbols Rounded, vol,
Apache 2.0-licentie). Dit script zet ze als masker in icons.css, zodat de site ze in één
bestand laadt, zonder lettertype van buitenaf. In de HTML is een icoon dan
<i class="ms" data-icon="naam" aria-hidden="true"></i>.

Een icoon toevoegen: zet het svg-bestand in images/icons/ui/ en voer dit script opnieuw uit
vanuit de hoofdmap:  python3 scripts/iconen-bundelen.py
"""
from pathlib import Path
from urllib.parse import quote

hoofdmap = Path(__file__).resolve().parent.parent
bron = hoofdmap / "images" / "icons" / "ui"

regels = [
    "/* Iconen van de interface: Material Symbols Rounded (vol), als masker per icoon.",
    "   Dit bestand wordt gemaakt door scripts/iconen-bundelen.py; pas het niet met de hand aan.",
    "   De opmaak van de iconen zelf (.ms) staat in style.css. */",
]

for bestand in sorted(bron.glob("*.svg")):
    svg = " ".join(bestand.read_text(encoding="utf-8").split())
    # Breedte en hoogte weg: het masker schaalt het icoon zelf
    svg = svg.replace(' width="48" height="48"', "")
    # Enkele aanhalingstekens in de svg, zodat de url zelf tussen dubbele kan staan
    data = quote(svg.replace('"', "'"), safe=" =:/'-.,")
    regels.append('.ms[data-icon="%s"] { --icoon: url("data:image/svg+xml,%s"); }' % (bestand.stem, data))

(hoofdmap / "icons.css").write_text("\n".join(regels) + "\n", encoding="utf-8")
print(len(regels) - 3, "iconen in icons.css")
