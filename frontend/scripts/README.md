# Scripts

## Generare date facultăți UVT din Excel

Pentru a actualiza listele de facultăți și specializări din aplicație folosind fișierul **facultatiUVT.xlsx**:

### 1. Instalare dependență (o singură dată)

```bash
cd frontend
npm install
```

### 2. Format Excel (facultatiUVT.xlsx)

Prima foaie din Excel trebuie să conțină:

- **Prima linie (opțional)**: header cu nume de coloane. Dacă există, scriptul detectează coloanele după nume.
- **Coloane așteptate** (în orice ordine, dacă există header):
  - Facultate / Faculty (RO) – numele facultății în română
  - Faculty EN / Denumire EN (opțional) – numele în engleză
  - Specializare / Specialization / Spec (RO) – specializarea în română
  - Specialization EN / Spec EN (opțional) – specializarea în engleză
  - **AN_STUD** (an de studiu) – valorile 1, 2, 3 pentru fiecare facultate. Coloana poate fi numită „AN_STUD”, „an stud”, „an_studiu”. Doar 1, 2, 3 sunt luați în calcul (nu anul academic ex. 2025).

Dacă **nu** există header, se folosesc indecșii:  
A = Facultate RO, B = Facultate EN, C = Specializare RO, D = Specializare EN, E = AN_STUD (1, 2, 3).

### 3. Rulare

Cu calea completă către Excel:

```bash
npm run generate:uvt-faculties /Users/alexutz/Downloads/facultatiUVT.xlsx
```

Sau copiază `facultatiUVT.xlsx` în folderul `frontend/` și rulează:

```bash
npm run generate:uvt-faculties
```

Scriptul generează/actualizează fișierul  
`src/Pages/Dashboard/components/postcard/postcardMUI/utils/uvtFacultiesData.js`.

### 4. După generare

Rulează din nou aplicația (ex: `npm run dev`). Restricțiile UVT (facultăți/specializări) vor folosi noile date din Excel.
