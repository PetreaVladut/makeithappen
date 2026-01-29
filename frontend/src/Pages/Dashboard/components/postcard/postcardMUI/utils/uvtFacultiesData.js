// Available study years per faculty (for restriction by year).
export const UVT_FACULTY_YEARS = {
    "Facultatea de Informatică": ["1", "2", "3"]
};

// Mapping: Key is Romanian (Backend/SSO), Value is English (UI)
export const UVT_FACULTIES_DATA = {
    "Facultatea de Informatică": {
        en: "Faculty of Computer Science",
        specs: {
            "Analiza volumelor mari de date - metode şi tehnologii/ Big data - Data science, Analytics and technologies": "Big data - Data science, Analytics and technologies",
            "Artificial Intelligence and Distributed Computing": "Artificial Intelligence and Distributed Computing (AIDC)",
            "Bioinformatică": "Bioinformatics",
            "Informatică": "Computer Science",
            "Informatică (în limba engleză)": "Computer Science (in English)",
            "Informatică aplicată": "Applied Computer Science",
            "Informatică-ID": "Computer Science - Distance Learning",
            "Inginerie software": "Software Engineering",
            "Inteligență artificială (în limba engleză)": "Artificial Intelligence (in English)",
            "Securitate cibernetică": "Cybersecurity RO",
            "Securitate cibernetică/ Cybersecurity": "Cybersecurity EN",
            "Software inteligent pentru roboți/ Intelligent Software Robotics": "Intelligent Software Robotics (ISR)"
        }
    }
};

export function getFacultyLabel(roName) {
    return UVT_FACULTIES_DATA[roName]?.en ?? roName;
}

export function getSpecLabel(facultyRo, specRo) {
    return UVT_FACULTIES_DATA[facultyRo]?.specs?.[specRo] ?? specRo;
}
