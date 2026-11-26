"""Module 6: skill-gap roadmap and resume-improvement tips (rule based)."""
import pandas as pd

DISCLAIMER = ("Match scores are automated ESTIMATES for learning guidance only - they are not recruiter decisions. "
              "A missing keyword does not always mean missing ability. Gender, age, religion, nationality, marital status, "
              "photograph and disability are never used.")


def generate_roadmap(missing_core, missing_optional, skills_df, max_items=6):
    """Core gaps first, then optional ones. Returns a list of week-wise learning items."""
    info = skills_df.set_index("skill")
    items, week = [], 1
    for skill, priority in [(s, "Core") for s in missing_core] + [(s, "Nice to have") for s in missing_optional]:
        if len(items) >= max_items:
            break
        weeks = int(info.loc[skill, "weeks"])
        label = f"Week {week}" if weeks == 1 else f"Weeks {week}-{week + weeks - 1}"
        items.append({"weeks": label, "skill": skill, "priority": priority,
                      "topic": info.loc[skill, "learning_topic"], "practice": info.loc[skill, "practice"]})
        week += weeks
    return items


def improvement_tips(found, weak, sections, role_missing_core):
    """Simple, explainable resume-improvement suggestions."""
    tips = []
    if len(found) < 10:
        tips.append("Add a clear 'Technical Skills' section - only %d recognised skills were found." % len(found))
    if sections and "projects" not in sections:
        tips.append("Add a 'Projects' section describing what you built and which tools you used.")
    if sections and "experience" not in sections:
        tips.append("Add internships, freelance work or open-source contributions under 'Experience'.")
    if weak:
        tips.append("These skills are listed but not backed by a project/experience: " + ", ".join(weak[:8]) +
                    ". Show them inside a project.")
    if role_missing_core:
        tips.append("For your target role, build one project that uses: " + ", ".join(role_missing_core[:4]) + ".")
    if not tips:
        tips.append("Your resume covers the target role well. Add measurable results (accuracy, users, speed-ups).")
    return tips
