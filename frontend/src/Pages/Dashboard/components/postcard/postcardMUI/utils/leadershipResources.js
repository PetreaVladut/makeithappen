export const normalizeLeadershipResources = (value) => {
    if (Array.isArray(value)) {
        return value.reduce((items, entry) => {
            if (!entry || typeof entry !== "object") return items;
            const title = String(entry.title ?? entry.label ?? entry.name ?? "").trim();
            const details = String(entry.details ?? entry.description ?? "").trim();
            if (!title && !details) return items;
            items.push({ title, details });
            return items;
        }, []);
    }

    if (value && typeof value === "object") {
        return normalizeLeadershipResources([value]);
    }

    return [];
};

export const getCompletedLeadershipResources = (value) => (
    normalizeLeadershipResources(value).filter((entry) => entry.title && entry.details)
);

export const hasPartialLeadershipResources = (value) => (
    normalizeLeadershipResources(value).some((entry) => (entry.title || entry.details) && !(entry.title && entry.details))
);