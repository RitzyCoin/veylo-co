# Veylo_co

Wizytówka studia street photography + AI — oferta, galeria uliczna, kontakt.

## Uruchomienie

```bash
cd portfolio-foto
npm install
npm run dev
```

Otwórz adres z terminala (domyślnie `http://localhost:5173`).

## Dostosowanie

- **Zdjęcia** — wrzuć pliki do `public/images/` i dodaj wpisy w tablicy `GALLERY` w `src/main.js`.
- **Teksty** — zmień imię, opis i kontakt w `index.html`.
- **Własne pliki** — wrzuć zdjęcia do `public/images/` i podaj ścieżki `/images/nazwa.jpg`.

## Kategorie filtrów

`portret`, `krajobraz`, `ulica`, `czarno-biale` — muszą zgadzać się z polem `category` w `PHOTOS`.

## Build produkcyjny

```bash
npm run build
npm run preview
```

Wynik trafia do folderu `dist/`.
