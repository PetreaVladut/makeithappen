/**
 * Returns only the first part of firstName (until first space or hyphen).
 * e.g. "Alexandru-Mihai-Alexandrescu" -> "Alexandru"
 *      "Alexandru Mihai Alexandrescu" -> "Alexandru"
 */
export function getFirstPartOfFirstName(firstName) {
    if (!firstName || typeof firstName !== 'string') return '';
    const parts = firstName.trim().split(/[\s-]+/);
    return parts[0] || '';
}

/**
 * Returns only the initial of lastName with a period, e.g. "Nagy" -> "N."
 */
export function getLastInitial(lastName) {
    if (!lastName || typeof lastName !== 'string') return '';
    const t = lastName.trim();
    return t.length ? t[0].toUpperCase() + '.' : '';
}

/**
 * Short display name: "Alexandru N." (first part of first name + last initial).
 */
export function getShortDisplayName(firstName, lastName) {
    const first = getFirstPartOfFirstName(firstName);
    const last = getLastInitial(lastName);
    return [first, last].filter(Boolean).join(' ').trim();
}
