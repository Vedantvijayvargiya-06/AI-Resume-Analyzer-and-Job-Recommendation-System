# AI Resume Analyzer and Job Recommendation System

**Major Project – Unlox Academy**  
**Student:** Vedant Vijay  
**Batch:** September AI

An NLP-based Streamlit application that analyses a PDF or DOCX resume, extracts skills, compares them with eight predefined job roles, recommends the top three roles, identifies skill gaps, and generates a rule-based learning roadmap.

## Features

- Upload PDF or DOCX resumes with file type and size validation.
- Extract text from PDF and DOCX files, including DOCX tables.
- Clean resume text while preserving technical terms such as C++, C#, .NET and CI/CD.
- Extract skills using a controlled dictionary of 70 skills across 11 categories.
- Compare the resume against eight predefined job roles.
- Calculate match scores using weighted skill coverage and TF-IDF cosine similarity.
- Show top-three role recommendations.
- Identify matched, missing and weak skills.
- Generate a week-by-week learning roadmap and downloadable analysis report.
- Process uploaded resumes in memory; the application does not save uploaded resumes.

## Technology Stack

- Python
- Streamlit
- pandas and NumPy
- scikit-learn (TF-IDF and cosine similarity)
- pypdf and python-docx
- Plotly and Matplotlib

## How the matching score works

The project combines two components:

`Match score = 60% weighted skill coverage + 40% TF-IDF cosine similarity`

Core skills receive twice the weight of optional skills in the weighted coverage component. Scores are estimates for learning guidance, not hiring decisions.

## Project Structure

```text
AI-Resume-Analyzer/
├── app.py
├── pipeline.py
├── resume_parser.py
├── text_cleaner.py
├── skill_extractor.py
├── job_matcher.py
├── roadmap_generator.py
├── requirements.txt
├── README.md
├── .gitignore
├── .env.example
├── data/
│   ├── job_roles.csv
│   └── skill_dictionary.csv
├── sample_resumes/
│   └── Synthetic/anonymised sample resumes
├── tests/
│   └── test_cases.csv
├── reports/
│   ├── evaluation_summary.json
│   ├── workflow_diagram.png
│   └── role_match_heatmap.png
└── docs/
    ├── AI_Resume_Analyzer_1_Page_Summary.pdf
    └── AI_Resume_Analyzer_Major_Project.ipynb
```

## Run Locally

1. Install Python 3.10 or newer.
2. Clone this repository and open its folder.
3. (Recommended) Create and activate a virtual environment.
4. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

5. Start the Streamlit application:

   ```bash
   streamlit run app.py
   ```

6. Open the local URL shown in the terminal, upload a PDF/DOCX resume, select a target role and click **Analyze resume**.

## Sample Data and Privacy

The included sample resumes are intended for testing and are anonymised/synthetic. Do not upload real resumes or personal information to a public repository. Uploaded resumes in the app are processed in memory and are not stored by the application.

## Evaluation Snapshot

The supplied project evaluation reports seven anonymised sample resumes, with 100% top-1 and top-3 accuracy on that small sample set. These results are optimistic because the samples are synthetic and do not establish performance on real-world resumes. See `reports/evaluation_summary.json` for the recorded metrics.

## Responsible AI

This application is intended only for career-learning guidance. It must not be used to hire, reject or rank candidates for employment. Gender, age, religion, nationality, marital status, photograph and disability are not used in scoring. A missing keyword does not necessarily mean a person lacks that ability.

## Limitations and Future Work

- Keyword-based matching can miss synonyms and context.
- Scanned/image-only PDFs require OCR, which is not included.
- The current dictionary covers 70 skills and eight job roles.
- Future improvements listed in the project summary include semantic matching, job-description upload, a FastAPI backend, Docker support and feedback-based dictionary expansion.

## Author

**Vedant Vijay**  
Major Project – Unlox Academy
