/**
 * Reads facultatiUVT.xlsx and generates uvtFacultiesData.js
 *
 * Excel expected structure (first sheet):
 * - Row 1: header (optional). If present, columns are detected by name.
 * - Data rows: Faculty | Faculty EN | Specialization | ... | TIPSTUDII | AN_STUD
 *
 * Flux proiect colectiv: 1) facultate → 2) tip studii (TIPSTUDII) → 3) specializări (filtrate după tip).
 * „Toate tipurile” = toate specializările facultății. Altfel specializările sunt per TIPSTUDII (specsByStudyType).
 * Specializări: specs = toate; specsByStudyType[tipStudii] = doar cele din rândurile cu acel TIPSTUDII.
 * Valoarea (dreapta) din specs/specsByStudyType o poți înlocui manual cu engleza în uvtFacultiesData.js.
 *
 * TIPSTUDII = tip studii (e.g. Licență, Master). AN_STUD = an de studiu (1–10).
 * If no header: A = Faculty RO, B = Faculty EN, C = Spec RO, D = ..., E = TIPSTUDII, F = AN_STUD
 *
 * Usage:
 *   npx node scripts/generateUvtFaculties.js [path-to-facultatiUVT.xlsx]
 *   npm run generate:uvt-faculties
 *
 * Default path: ./facultatiUVT.xlsx (copy the file in frontend folder) or use full path.
 */

import XLSX from "xlsx";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const excelPath = process.argv[2] || path.join(__dirname, "..", "facultatiUVT.xlsx");
const outputPath = path.join(
  __dirname,
  "..",
  "src",
  "Pages",
  "Dashboard",
  "components",
  "postcard",
  "postcardMUI",
  "utils",
  "uvtFacultiesData.js"
);

function findColumnIndex(headers, ...names) {
  const row = Array.isArray(headers[0]) ? headers[0] : headers;
  for (const n of names) {
    const i = row.findIndex(
      (cell) => cell && String(cell).toLowerCase().replace(/\s/g, "").includes(String(n).toLowerCase().replace(/\s/g, ""))
    );
    if (i !== -1) return i;
  }
  return -1;
}

function normalize(s) {
  if (s == null) return "";
  return String(s).trim();
}

function main() {
  if (!fs.existsSync(excelPath)) {
    console.error("Excel file not found:", excelPath);
    console.error("Usage: node scripts/generateUvtFaculties.js [path-to-facultatiUVT.xlsx]");
    process.exit(1);
  }

  const workbook = XLSX.readFile(excelPath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

  if (!rows.length) {
    console.error("Sheet is empty.");
    process.exit(1);
  }

  const first = rows[0];
  const hasHeader =
    first.some((c) => typeof c === "string" && (c.toLowerCase().includes("facult") || c.toLowerCase().includes("specializ") || c.toLowerCase().includes("spec")));
  const dataRows = hasHeader ? rows.slice(1) : rows;

  let idxFacultyRo, idxFacultyEn, idxSpecRo, idxSpecEn, idxTipStudii, idxAnStud;
  if (hasHeader) {
    idxFacultyRo = findColumnIndex(rows, "facultate", "faculty", "facultatea");
    idxFacultyEn = findColumnIndex(rows, "faculty en", "faculty_en", "denumire en");
    idxSpecRo = findColumnIndex(rows, "specializare", "specialization", "specializare ro", "spec");
    idxSpecEn = findColumnIndex(rows, "specialization en", "spec en", "specializare en");
    idxTipStudii = findColumnIndex(rows, "tipstudii", "tip studii", "tip_studii", "study type", "studii");
    idxAnStud = findColumnIndex(rows, "an_stud", "an stud", "an_studiu", "an studiu");
  }
  if (idxFacultyRo === undefined || idxFacultyRo === -1) idxFacultyRo = 0;
  if (idxFacultyEn === undefined || idxFacultyEn === -1) idxFacultyEn = idxFacultyRo;
  if (idxSpecRo === undefined || idxSpecRo === -1) idxSpecRo = 2;
  if (idxSpecEn === undefined || idxSpecEn === -1) idxSpecEn = 3;
  if (idxTipStudii === undefined || idxTipStudii === -1) idxTipStudii = 4;
  if (idxAnStud === undefined || idxAnStud === -1) idxAnStud = 5;

  const facultiesData = {};
  const facultyStudyYearsMap = {};
  const facultyYearsMerged = {};

  function parseStudyYears(raw) {
    if (!raw) return [];
    return raw
      .split(/[,;\/\s]+/)
      .map((y) => String(parseInt(y, 10)))
      .filter((y) => y && parseInt(y, 10) >= 1 && parseInt(y, 10) <= 10);
  }

  for (const row of dataRows) {
    const facultyRo = normalize(row[idxFacultyRo]);
    const facultyEn = normalize(row[idxFacultyEn]) || facultyRo;
    const specRo = normalize(row[idxSpecRo]);
    const tipStudii = normalize(row[idxTipStudii]);
    const anStudRaw = normalize(row[idxAnStud]);

    if (!facultyRo) continue;

    if (!facultiesData[facultyRo]) {
      facultiesData[facultyRo] = { en: facultyEn, specs: {}, specsByStudyType: {} };
    }
    // specs = toate specializările (pentru "Toate tipurile"). Cheie/valoare = denumirea reală.
    if (specRo) {
      facultiesData[facultyRo].specs[specRo] = specRo;
      // specsByStudyType = specializări per TIPSTUDII (pentru filtrare: 1 facultate → 2 tip studii → 3 specializări)
      if (tipStudii) {
        if (!facultiesData[facultyRo].specsByStudyType[tipStudii]) {
          facultiesData[facultyRo].specsByStudyType[tipStudii] = {};
        }
        facultiesData[facultyRo].specsByStudyType[tipStudii][specRo] = specRo;
      }
    }

    const studyTypeKey = tipStudii || "__all__";
    if (!facultyStudyYearsMap[facultyRo]) facultyStudyYearsMap[facultyRo] = {};
    if (!facultyStudyYearsMap[facultyRo][studyTypeKey]) facultyStudyYearsMap[facultyRo][studyTypeKey] = new Set();
    if (anStudRaw) {
      const parsed = parseStudyYears(anStudRaw);
      parsed.forEach((y) => facultyStudyYearsMap[facultyRo][studyTypeKey].add(y));
    }
  }

  const UVT_FACULTY_STUDY_YEARS = {};
  const UVT_FACULTY_YEARS = {};
  for (const f of Object.keys(facultiesData)) {
    const byType = facultyStudyYearsMap[f] || {};
    UVT_FACULTY_STUDY_YEARS[f] = {};
    const allYears = new Set();
    for (const [studyType, set] of Object.entries(byType)) {
      const arr = set.size ? [...set].sort((a, b) => parseInt(a, 10) - parseInt(b, 10)) : ["1", "2", "3"];
      if (studyType !== "__all__") UVT_FACULTY_STUDY_YEARS[f][studyType] = arr;
      arr.forEach((y) => allYears.add(y));
    }
    UVT_FACULTY_YEARS[f] = allYears.size ? [...allYears].sort((a, b) => parseInt(a, 10) - parseInt(b, 10)) : ["1", "2", "3"];
  }

  const out = `// Auto-generated from facultatiUVT.xlsx - do not edit by hand.
// Run: npm run generate:uvt-faculties [path-to-facultatiUVT.xlsx]

// Ani per facultate (toți tipurile de studii combinați) – backward compat
export const UVT_FACULTY_YEARS = ${JSON.stringify(UVT_FACULTY_YEARS, null, 2)};

// Ani per facultate și TIPSTUDII (ex: Facultatea de Drept + Licență: ["1","2","3","4"])
export const UVT_FACULTY_STUDY_YEARS = ${JSON.stringify(UVT_FACULTY_STUDY_YEARS, null, 2)};

export const UVT_FACULTIES_DATA = ${JSON.stringify(facultiesData, null, 2)};

export function getFacultyLabel(roName) {
  return UVT_FACULTIES_DATA[roName]?.en ?? roName;
}

export function getSpecLabel(facultyRo, specRo) {
  return UVT_FACULTIES_DATA[facultyRo]?.specs?.[specRo] ?? specRo;
}

export function getYearsForFacultyAndStudyType(facultyRo, studyType) {
  if (!facultyRo) return [];
  const byType = UVT_FACULTY_STUDY_YEARS[facultyRo];
  if (studyType && byType && byType[studyType]) return byType[studyType];
  return UVT_FACULTY_YEARS[facultyRo] || [];
}

/** Specializări pentru facultate + tip studii. studyType null/"" = Toate tipurile → toate specializările. */
export function getSpecsForFacultyAndStudyType(facultyRo, studyType) {
  if (!facultyRo) return {};
  const faculty = UVT_FACULTIES_DATA[facultyRo];
  if (!faculty) return {};
  if (!studyType || studyType === "__all__") return faculty.specs || {};
  const byType = faculty.specsByStudyType || {};
  return byType[studyType] || faculty.specs || {};
}
`;

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, out, "utf8");
  console.log("Written:", outputPath);
  console.log("Faculties:", Object.keys(facultiesData).length);
  console.log("Faculty years (merged):", Object.keys(UVT_FACULTY_YEARS).length);
  console.log("Faculty x study type years:", Object.keys(UVT_FACULTY_STUDY_YEARS).length);
}

main();
