"""Module 1 & 2 (part): resume upload validation and text extraction (PDF + DOCX)."""
import io
from pathlib import Path

from pypdf import PdfReader
from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph

MAX_MB = 5
ALLOWED_EXTENSIONS = {".pdf", ".docx"}


def validate_file(filename, size_bytes, max_mb=MAX_MB):
    """Check file type and size. Returns (is_valid, message)."""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        return False, f"Unsupported file type '{ext}'. Please upload a PDF or DOCX resume."
    if size_bytes <= 0:
        return False, "The uploaded file is empty."
    if size_bytes > max_mb * 1024 * 1024:
        return False, f"File is too large ({size_bytes / 1024 / 1024:.1f} MB). Maximum allowed size is {max_mb} MB."
    return True, "OK"


def extract_pdf_text(source):
    """Extract text from every page of a PDF (path or file-like object)."""
    reader = PdfReader(source)
    pages = [(page.extract_text() or "") for page in reader.pages]
    return "\n".join(pages)


def _iter_docx_blocks(doc):
    """Yield paragraphs and table rows in document order."""
    for child in doc.element.body.iterchildren():
        if child.tag.endswith("}p"):
            yield Paragraph(child, doc).text
        elif child.tag.endswith("}tbl"):
            table = Table(child, doc)
            for row in table.rows:
                seen, cells = set(), []
                for cell in row.cells:
                    if id(cell._tc) in seen:      # merged cells repeat
                        continue
                    seen.add(id(cell._tc))
                    cells.append(cell.text.strip())
                yield " | ".join(c for c in cells if c)


def extract_docx_text(source):
    """Extract text from every paragraph and table of a DOCX (path or file-like object)."""
    doc = Document(source)
    return "\n".join(_iter_docx_blocks(doc))


def extract_text(source, filename=None):
    """Extract raw text from a PDF/DOCX given as a path or a file-like object."""
    if isinstance(source, (str, Path)):
        filename = filename or Path(source).name
    else:
        filename = filename or getattr(source, "name", "resume")
        if isinstance(source, (bytes, bytearray)):
            source = io.BytesIO(source)
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        text = extract_pdf_text(source)
    elif ext == ".docx":
        text = extract_docx_text(source)
    else:
        raise ValueError(f"Unsupported file type '{ext}'. Use PDF or DOCX.")
    if len(text.strip()) < 30:
        raise ValueError("No readable text found. The file may be a scanned image - please upload a text-based PDF or DOCX.")
    return text
