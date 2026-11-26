"""Module 7: Streamlit dashboard - AI Resume Analyzer & Job Recommendation System."""
import pandas as pd
import streamlit as st

from resume_parser import validate_file, MAX_MB
from pipeline import analyze_resume, target_analysis, build_report_text, get_matcher
from roadmap_generator import DISCLAIMER

try:
    import plotly.express as px
except ImportError:           # the app still works without plotly
    px = None

st.set_page_config(page_title="AI Resume Analyzer", page_icon="📄", layout="wide")
st.title("📄 AI Resume Analyzer & Job Recommendation System")
st.caption("Upload your resume, pick a target role and see your match score, missing skills and a learning roadmap.")

matcher = get_matcher()
roles = list(matcher.roles)

# ---------------- Sidebar: upload + target role ----------------
with st.sidebar:
    st.header("1. Upload resume")
    uploaded = st.file_uploader("PDF or DOCX (max %d MB)" % MAX_MB, type=["pdf", "docx"])
    st.header("2. Target role")
    target_role = st.selectbox("Choose a role", roles)
    analyze = st.button("Analyze resume", type="primary", width="stretch")
    st.info("🔒 Your resume is processed in memory only and is **not stored**.")

if analyze:
    if uploaded is None:
        st.sidebar.error("Please upload a resume first.")
    else:
        ok, message = validate_file(uploaded.name, uploaded.size)
        if not ok:
            st.sidebar.error(message)
        else:
            try:
                with st.spinner("Analysing resume..."):
                    st.session_state["result"] = analyze_resume(uploaded, uploaded.name)
            except Exception as exc:
                st.session_state.pop("result", None)
                st.sidebar.error(f"Could not read this file: {exc}")

result = st.session_state.get("result")

if result is None:
    st.markdown("### How it works")
    st.markdown("1. Upload a PDF/DOCX resume  \n2. Skills are extracted with a skill dictionary  \n"
                "3. TF-IDF + cosine similarity compare your skills with each job role  \n"
                "4. See top roles, missing skills and a week-by-week roadmap")
    st.caption(DISCLAIMER)
    st.stop()

t = target_analysis(result, target_role)
st.success(f"Analysed **{result['filename']}** - {len(result['found'])} skills found.")

c1, c2, c3 = st.columns(3)
c1.metric(f"Match score: {target_role}", f"{t['score']:.0f}%")
c2.metric("Skills found", len(result["found"]))
c3.metric("Missing core skills", len(t["missing_core"]))
st.progress(min(int(t["score"]), 100), text=t["label"])

tab_skills, tab_scores, tab_roles, tab_gap, tab_report = st.tabs(
    ["🧩 Extracted skills", "📊 Match scores", "🏆 Recommended roles", "🛠️ Skill gap & roadmap", "⬇️ Report"])

with tab_skills:
    for category, skills in result["by_category"].items():
        st.markdown(f"**{category}**")
        st.write(" ".join(f"`{s}`" for s in skills))
    if result["weak"]:
        st.warning("Listed but not backed by a project/experience: " + ", ".join(result["weak"]))

with tab_scores:
    ranking = result["ranking"]
    if px is not None:
        fig = px.bar(ranking.sort_values("score"), x="score", y="role", orientation="h", range_x=[0, 100],
                     text="score", labels={"score": "Match score (%)", "role": ""})
        st.plotly_chart(fig, width="stretch")
    else:
        st.bar_chart(ranking.set_index("role")["score"])
    st.dataframe(ranking[["rank", "role", "score", "coverage", "cosine"]], hide_index=True, width="stretch")
    st.caption("Score = 60% weighted skill coverage (core skills count double) + 40% TF-IDF cosine similarity.")

with tab_roles:
    for r in result["ranking"].head(3).itertuples():
        st.markdown(f"### {r.rank}. {r.role} - {r.score:.0f}%")
        st.write(matcher.roles[r.role]["description"])
        st.write("Matched: " + (", ".join(r.matched_core + r.matched_optional) or "-"))

with tab_gap:
    left, right = st.columns(2)
    with left:
        st.subheader("✅ Skills already found")
        st.write(", ".join(t["matched"]) or "None yet")
        st.subheader("❌ Missing skills")
        st.write("**Core:** " + (", ".join(t["missing_core"]) or "none"))
        st.write("**Nice to have:** " + (", ".join(t["missing_optional"]) or "none"))
    with right:
        st.subheader("🗓️ Learning roadmap")
        if t["roadmap"]:
            st.dataframe(pd.DataFrame(t["roadmap"])[["weeks", "skill", "topic", "practice"]], hide_index=True,
                         width="stretch")
        else:
            st.write("No gaps - great match!")
    st.subheader("💡 Resume improvement tips")
    for tip in t["tips"]:
        st.write("- " + tip)

with tab_report:
    report = build_report_text(result, target_role)
    st.text(report)
    st.download_button("Download analysis report (.txt)", report, file_name="resume_analysis_report.txt")

st.divider()
st.caption(DISCLAIMER)
