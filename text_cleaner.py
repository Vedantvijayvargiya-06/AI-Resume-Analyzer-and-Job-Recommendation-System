"""Module 2: text cleaning, personal-information removal and section detection."""
import re

# Personal / protected details are removed BEFORE any scoring (Responsible-AI rule).
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
URL = re.compile(r"(https?://\S+|www\.\S+|\b(?:linkedin|github)\.com/\S*)", re.I)
PHONE = re.compile(r"(?:\+\d{1,3}[\s-]?)?\b\d{5}[\s-]?\d{5}\b|\b\d{10}\b|\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b")
PROTECTED = re.compile(
    r"\b(gender|sex|age|dob|date of birth|marital status|religion|nationality|caste|"
    r"disability|father'?s name|mother'?s name)\b\s*[:\-\u2013]\s*[^\n|;,]*",
    re.I,
)

SECTION_HEADINGS = {
    "skills": {"skills", "technical skills", "key skills", "skill set", "core competencies",
               "technical proficiency", "skills summary"},
    "education": {"education", "academic background", "academic qualifications",
                  "educational qualification", "qualifications"},
    "projects": {"projects", "academic projects", "personal projects", "key projects",
                 "project work", "projects undertaken"},
    "experience": {"experience", "work experience", "professional experience", "internships",
                   "internship", "internship experience", "employment history", "work history"},
    "other": {"summary", "profile", "objective", "career objective", "professional summary",
              "certifications", "achievements", "awards", "interests", "hobbies"},
}


def redact_personal_info(text):
    """Remove e-mails, phone numbers, URLs and protected attributes (gender, age, religion ...)."""
    for pattern in (EMAIL, URL, PHONE, PROTECTED):
        text = pattern.sub(" ", text)
    return text


def clean_text(text):
    """Lower-case, remove symbols/extra spaces but KEEP C++, C#, .NET, CI/CD, scikit-learn, node.js."""
    text = redact_personal_info(text).lower()
    text = re.sub(r"[^a-z0-9+#.\-/\n\s]", " ", text)           # drop unnecessary symbols
    text = re.sub(r"[.\-/]+(?=\s|$)", " ", text)               # dangling . - / at the end of a token
    text = re.sub(r"(?:(?<=\s)|^)[\-/]+(?=\S)", " ", text, flags=re.M)  # leading - or /
    text = re.sub(r"[ \t]+", " ", text)                         # repeated spaces
    text = re.sub(r"\n\s*\n+", "\n", text)                      # blank lines
    return "\n".join(line.strip() for line in text.split("\n")).strip()


def detect_sections(cleaned_text):
    """Split a cleaned resume into skills / education / projects / experience blocks (best effort)."""
    lookup = {h: sec for sec, heads in SECTION_HEADINGS.items() for h in heads}
    sections, current = {}, None
    for line in cleaned_text.split("\n"):
        key = re.sub(r"[^a-z ]", "", line).strip()
        if key in lookup:
            current = lookup[key]
            continue
        if current and current != "other":
            sections[current] = (sections.get(current, "") + "\n" + line).strip()
    return sections
