from weasyprint import HTML
import os

# Määritellään uusi sisältö Vaihtoehto B:n mukaan
md_content_v2 = """# Projektisuunnitelma V2: MapNameGuesser (Vaihtoehto B)

Tämä versio on optimoitu toimimaan **OpenStreetMap (OSM)** -pohjaisten karttojen kanssa. Vaihtoehto B on teknisesti suositeltavin, koska karttatiedot on jaettu tasoihin (layers), jolloin nimien piilottaminen on 100 % luotettavaa.

## 1. Toimintaperiaate
Laajennus etsii karttasivustolta (esim. OpenStreetMap.org) tasot, jotka sisältävät tekstiä, ja muuttaa niiden läpinäkyvyyden nollaksi, kun käyttäjä haluaa harjoitella.

## 2. Tiedostorakenne
* `manifest.json`: Asetukset ja luvat.
* `content.js`: Logiikka, joka tunnistaa karttatasot ja piilottaa ne.
* `popup.html` & `popup.js`: Käyttöliittymä (yksinkertainen kytkin).
* `styles.css`: Tyylit, joilla nimet häivytetään pehmeästi.

## 3. Tekninen toteutus

### manifest.json (V2)
```json
{
  "manifest_version": 3,
  "name": "Map Quizzer Pro (OSM Edition)",
  "version": "2.0",
  "permissions": ["activeTab", "scripting"],
  "action": {
    "default_popup": "popup.html"
  },
  "content_scripts": [
    {
      "matches": ["[https://www.openstreetmap.org/](https://www.openstreetmap.org/)*"],
      "js": ["content.js"],
      "css": ["styles.css"]
    }
  ]
}