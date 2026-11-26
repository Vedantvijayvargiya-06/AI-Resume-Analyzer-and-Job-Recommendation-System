"""Module 3: dictionary-based skill extraction and grouping by category."""
import re
from collections import OrderedDict
import pandas as pd


class SkillExtractor:
    def __init__(self, skills_csv):
        self.df = pd.read_csv(skills_csv)
        self.category = dict(zip(self.df["skill"], self.df["category"]))
        self.patterns = OrderedDict()
        for row in self.df.itertuples():
            aliases = {row.skill.lower()} | {a.strip().lower() for a in str(row.aliases).split("|") if a.strip()}
            alternatives = "|".join(re.escape(a) for a in sorted(aliases, key=len, reverse=True))
            # Word-boundary style rules that also work for C++, C#, .NET:
            #   'java' must not match 'javascript', 'sql' must not match 'mysql' (handled by aliases)
            self.patterns[row.skill] = re.compile(rf"(?<![a-z0-9_])(?:{alternatives})(?![a-z0-9_+#])")

    def extract(self, cleaned_text):
        """Return {skill: number_of_mentions} for every dictionary skill found."""
        text = re.sub(r"\s+", " ", cleaned_text)
        found = OrderedDict()
        for skill, pattern in self.patterns.items():
            hits = pattern.findall(text)
            if hits:
                found[skill] = len(hits)
        return found

    def group_by_category(self, skills):
        groups = OrderedDict()
        for skill in skills:
            groups.setdefault(self.category.get(skill, "Other"), []).append(skill)
        return groups
