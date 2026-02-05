/**
 * Fixed mapping: faculty name (as in UVT data) → logo filename in src/Assets/faculty-logos/
 * Fără restricție de facultate → uvt.png (sigla universitatii).
 */
export const FACULTY_LOGO_FILES = {
  ERASMUS: 'uvt.png',
  'Facultatea de Arte şi Design': 'fad.png',
  'Facultatea de Chimie, Biologie, Geografie': 'cbg.png',
  'Facultatea de Drept': 'fd.png',
  'Facultatea de Economie și de Administrare a Afacerilor': 'feaa.png',
  'Facultatea de Educaţie Fizică şi Sport': 'fefs.png',
  'Facultatea de Fizică și Matematică': 'ffm.png',
  'Facultatea de Informatică': 'info.png',
  'Facultatea de Litere, Istorie, Filosofie și Teologie': 'lift.png',
  'Facultatea de Muzică și Teatru': 'fmt.png',
  'Facultatea de Psihologie şi Științe ale Educației': 'fpse.png',
  'Facultatea de Sociologie și Asistenţă Socială': 'fsas.png',
  'Facultatea de Științe ale Guvernării și Comunicării': 'fsgc.png',
};

/** Logo for categories without faculty restriction (sigla universitatii). */
export const DEFAULT_LOGO_FILE = 'uvt.png';

/**
 * Returns the logo filename for a category: faculty logo if restricted to a faculty, else university logo.
 */
export function getCategoryLogoFilename(category) {
  if (!category) return DEFAULT_LOGO_FILE;
  if (category.restriction_faculty && FACULTY_LOGO_FILES[category.restriction_faculty]) {
    return FACULTY_LOGO_FILES[category.restriction_faculty];
  }
  return DEFAULT_LOGO_FILE;
}

const logoModules = import.meta.glob('../Assets/faculty-logos/*', { eager: true, query: '?url', import: 'default' });

const filenameToUrl = (() => {
  const map = {};
  for (const [key, value] of Object.entries(logoModules)) {
    const name = key.split('/').pop() || key;
    const url = value?.default ?? value;
    if (url) map[name] = url;
  }
  return map;
})();

/**
 * Resolves a logo filename to the bundled asset URL from src/Assets/faculty-logos/.
 */
export function getFacultyLogoUrl(path) {
  if (!path || typeof path !== 'string') return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  const filename = trimmed.split('/').pop() || trimmed;
  if (filenameToUrl[filename]) return filenameToUrl[filename];
  return trimmed;
}
