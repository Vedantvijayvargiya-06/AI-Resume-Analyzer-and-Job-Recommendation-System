"""End-to-end pipeline used by the notebook AND the Streamlit app."""
from pathlib import Path
import pandas as pd

from resume_parser import extract_text
from text_cleaner import clean_text, detect_sections
from skill_extractor import SkillExtractor
from job_matcher import JobMatcher, score_label
from roadmap_generator import generate_roadmap, improvement_tips, DISCLAIMER

DATA = Path(__file__).resolve().parent / "data"
_cache = {}


def get_extractor():
    if "ex" not in _cache:
        _cache["ex"] = SkillExtractor(DATA / "skill_dictionary.csv")
    return _cache["ex"]


def get_matcher():
    if "m" not in _cache:
        _cache["m"] = JobMatcher(DATA / "job_roles.csv", DATA / "skill_dictionary.csv")
    return _cache["m"]


def get_skills_df():
    return pd.read_csv(DATA / "skill_dictionary.csv")


def analyze_text(raw_text, filename="resume"):
    """Raw resume text -> cleaned text, sections, skills, ranking of every job role."""
    ex, matcher = get_extractor(), get_matcher()
    clean = clean_text(raw_text)
    sections = detect_sections(clean)
    found = ex.extract(clean)
    evidence_text = (sections.get("projects", "") + "\n" + sections.get("experience", "")).strip()
    weak = sorted(set(found) - set(ex.extract(evidence_text))) if evidence_text else []
    return {"filename": filename, "raw_text": raw_text, "clean_text": clean, "sections": sections,
            "found": dict(found), "by_category": dict(ex.group_by_category(found)),
            "weak": weak, "ranking": matcher.rank_roles(set(found))}


def analyze_resume(source, filename=None):
    """PDF/DOCX (path or file object) -> analysis result."""
    raw = extract_text(source, filename)
    name = filename or getattr(source, "name", None) or str(source)
    return analyze_text(raw, Path(str(name)).name)


def target_analysis(result, role, max_roadmap_items=6):
    """Skill-gap analysis + roadmap for one selected target role."""
    row = result["ranking"].set_index("role").loc[role]
    roadmap = generate_roadmap(row["missing_core"], row["missing_optional"], get_skills_df(), max_roadmap_items)
    role_skills = set(row["matched_core"]) | set(row["matched_optional"])
    weak_for_role = [s for s in result["weak"] if s in role_skills]
    tips = improvement_tips(result["found"], weak_for_role, result["sections"], row["missing_core"])
    return {"role": role, "score": float(row["score"]), "label": score_label(float(row["score"])),
            "matched": list(row["matched_core"]) + list(row["matched_optional"]),
            "missing_core": list(row["missing_core"]), "missing_optional": list(row["missing_optional"]),
            "weak": weak_for_role, "roadmap": roadmap, "tips": tips}


def build_report_text(result, role):
    """Plain-text analysis report (same layout as the example output in the project brief)."""
    t = target_analysis(result, role)
    L = [f"AI RESUME ANALYZER - ANALYSIS REPORT", "=" * 44, f"Resume file : {result['filename']}",
         f"Target Role : {role}", f"Resume Match Score: {t['score']:.0f}%  ({t['label']})", "", "Skills Found:"]
    for cat, skills in result["by_category"].items():
        L.append(f"  [{cat}] " + ", ".join(skills))
    L += ["", "Skills matching the target role:"] + [f"  - {s}" for s in t["matched"]]
    L += ["", "Missing Skills (core):"] + ([f"  - {s}" for s in t["missing_core"]] or ["  (none)"])
    L += ["Missing Skills (nice to have):"] + ([f"  - {s}" for s in t["missing_optional"]] or ["  (none)"])
    if t["weak"]:
        L += ["", "Weak skills (listed but no project/experience evidence):"] + [f"  - {s}" for s in t["weak"]]
    L += ["", "Recommended Roles:"]
    for r in result["ranking"].head(3).itertuples():
        L.append(f"  {r.rank}. {r.role} - {r.score:.0f}%")
    L += ["", "Suggested Roadmap:"]
    L += [f"  {i['weeks']}: {i['topic']}  (practice: {i['practice']})" for i in t["roadmap"]] or ["  Nothing missing - great!"]
    L += ["", "Resume Improvement Tips:"] + [f"  - {x}" for x in t["tips"]]
    L += ["", "NOTE: " + DISCLAIMER]
    return "\n".join(L)
