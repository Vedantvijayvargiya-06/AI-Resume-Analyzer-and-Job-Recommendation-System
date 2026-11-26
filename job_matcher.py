"""Module 5: resume <-> job-role matching with TF-IDF + cosine similarity and weighted skill coverage."""
import re
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

CORE_WEIGHT, OPTIONAL_WEIGHT = 2, 1      # core skills count double
W_COVERAGE, W_COSINE = 0.6, 0.4          # final score = 60% coverage + 40% TF-IDF cosine


def slug(skill):
    s = skill.lower().replace("+", "plus").replace("#", "sharp").replace(".", "dot")
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")


def _split(value):
    return [v.strip() for v in str(value).split("|") if v.strip() and v.strip().lower() != "nan"]


class JobMatcher:
    def __init__(self, roles_csv, skills_csv):
        self.roles_df = pd.read_csv(roles_csv)
        skills = pd.read_csv(skills_csv)["skill"].tolist()
        vocab = [slug(s) for s in skills]
        assert len(set(vocab)) == len(vocab), "skill slugs must be unique"
        self.roles = {r.role: {"core": _split(r.core_skills), "optional": _split(r.optional_skills),
                               "description": r.description}
                      for r in self.roles_df.itertuples()}
        for name, rd in self.roles.items():
            unknown = [s for s in rd["core"] + rd["optional"] if s not in skills]
            assert not unknown, f"{name}: skills not in dictionary: {unknown}"
        # TF-IDF is fitted on the job-role documents: rare skills (e.g. YOLO) get a higher weight than common ones (Python)
        self.vectorizer = TfidfVectorizer(vocabulary=vocab, token_pattern=r"\S+", lowercase=False)
        self.vectorizer.fit([self._role_doc(rd) for rd in self.roles.values()])

    @staticmethod
    def _role_doc(rd):
        return " ".join([slug(s) for s in rd["core"]] * CORE_WEIGHT + [slug(s) for s in rd["optional"]])

    def score_role(self, found_skills, role_def, role_name="Custom"):
        found = set(found_skills)
        core, opt = role_def["core"], role_def["optional"]
        mc, mo = [s for s in core if s in found], [s for s in opt if s in found]
        total_w = CORE_WEIGHT * len(core) + OPTIONAL_WEIGHT * len(opt)
        coverage = (CORE_WEIGHT * len(mc) + OPTIONAL_WEIGHT * len(mo)) / total_w if total_w else 0.0
        resume_vec = self.vectorizer.transform([" ".join(slug(s) for s in found)])
        role_vec = self.vectorizer.transform([self._role_doc(role_def)])
        cosine = float(cosine_similarity(resume_vec, role_vec)[0, 0])
        return {"role": role_name,
                "score": round(100 * (W_COVERAGE * coverage + W_COSINE * cosine), 1),
                "coverage": round(100 * coverage, 1), "cosine": round(100 * cosine, 1),
                "matched_core": mc, "matched_optional": mo,
                "missing_core": [s for s in core if s not in found],
                "missing_optional": [s for s in opt if s not in found]}

    def rank_roles(self, found_skills):
        rows = [self.score_role(found_skills, rd, name) for name, rd in self.roles.items()]
        df = pd.DataFrame(rows).sort_values("score", ascending=False, kind="stable").reset_index(drop=True)
        df.insert(0, "rank", df.index + 1)
        return df

    def top_roles(self, found_skills, n=3):
        return self.rank_roles(found_skills).head(n)


def score_label(score):
    if score >= 75:
        return "Strong match"
    if score >= 50:
        return "Moderate match - some gaps"
    return "Developing - significant gaps"
