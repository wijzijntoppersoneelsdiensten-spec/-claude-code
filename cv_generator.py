"""
CV Generator for wijzijntop TOP CV format.

Parses structured CV text and generates Word documents (and PDF)
in the official wijzijntop TOP CV layout.

Specs:
- Logo: 2.5 inch wide, top of document
- Font: Aptos, 10pt (body), 11pt (headers)
- Line spacing: Exact 10pt
- Tab stops: 3.8cm for all values
- Margins: 1 inch all around
- Separator lines: 6pt thick, color #002855
- Sections: Personalia -> Opleiding -> Cursussen -> Werkervaring
- Sort order: newest first (all sections)
"""

import re
import os
import subprocess
import sys
from dataclasses import dataclass, field

from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn, nsdecls
from docx.oxml import parse_xml

from fpdf import FPDF


# ──────────────────────────────────────────────
# Data classes
# ──────────────────────────────────────────────

@dataclass
class Personalia:
    naam: str = ""
    woonplaats: str = ""
    geboortedatum: str = ""
    rijbewijs: str = ""


@dataclass
class Opleiding:
    periode: str = ""
    naam: str = ""
    instituut: str = ""


@dataclass
class Cursus:
    jaar: str = ""
    naam: str = ""


@dataclass
class Werkervaring:
    periode: str = ""
    bedrijf: str = ""
    functie: str = ""
    werkzaamheden: str = ""


@dataclass
class CVData:
    personalia: Personalia = field(default_factory=Personalia)
    opleidingen: list = field(default_factory=list)
    cursussen: list = field(default_factory=list)
    werkervaring: list = field(default_factory=list)


# ──────────────────────────────────────────────
# Constants
# ──────────────────────────────────────────────

FONT_NAME = "Aptos"
FONT_SIZE_BODY = Pt(10)
FONT_SIZE_HEADER = Pt(11)
LINE_SPACING = Pt(10)
TAB_STOP_CM = Cm(3.8)
SEPARATOR_COLOR = RGBColor(0x00, 0x28, 0x55)  # #002855
SEPARATOR_SIZE = Pt(6)
LOGO_WIDTH = Inches(2.5)


# ──────────────────────────────────────────────
# Parser
# ──────────────────────────────────────────────

def parse_cv(text: str) -> CVData:
    """Parse structured CV text into a CVData object."""
    cv = CVData()
    lines = [line.strip() for line in text.strip().splitlines()]

    current_section = None
    current_werk = None
    i = 0

    while i < len(lines):
        line = lines[i]

        # Detect section headers
        upper = line.upper().strip()
        if upper == "PERSONALIA":
            current_section = "personalia"
            _flush_werk(cv, current_werk)
            current_werk = None
            i += 1
            continue
        elif upper in ("OPLEIDING", "OPLEIDINGEN"):
            current_section = "opleiding"
            _flush_werk(cv, current_werk)
            current_werk = None
            i += 1
            continue
        elif upper in ("CURSUSSEN", "CURSUS"):
            current_section = "cursussen"
            _flush_werk(cv, current_werk)
            current_werk = None
            i += 1
            continue
        elif upper in ("WERKERVARING", "WERK ERVARING"):
            current_section = "werkervaring"
            _flush_werk(cv, current_werk)
            current_werk = None
            i += 1
            continue

        if not line:
            # Blank line in werkervaring means end of current entry
            if current_section == "werkervaring" and current_werk:
                _flush_werk(cv, current_werk)
                current_werk = None
            i += 1
            continue

        # Parse based on current section
        if current_section == "personalia":
            _parse_personalia_line(cv.personalia, line)

        elif current_section == "opleiding":
            opl = _parse_opleiding_line(line)
            if opl:
                cv.opleidingen.append(opl)

        elif current_section == "cursussen":
            cur = _parse_cursus_line(line)
            if cur:
                cv.cursussen.append(cur)

        elif current_section == "werkervaring":
            current_werk = _parse_werkervaring_line(line, current_werk)

        i += 1

    # Flush last werkervaring entry
    _flush_werk(cv, current_werk)

    return cv


def _flush_werk(cv: CVData, werk):
    if werk and (werk.periode or werk.bedrijf or werk.functie):
        cv.werkervaring.append(werk)


def _parse_personalia_line(p: Personalia, line: str):
    kv = _split_kv(line)
    if not kv:
        return
    key, val = kv
    key_lower = key.lower()
    if key_lower == "naam":
        p.naam = val
    elif key_lower == "woonplaats":
        p.woonplaats = val
    elif key_lower == "geboortedatum":
        p.geboortedatum = val
    elif key_lower == "rijbewijs":
        p.rijbewijs = val


def _parse_opleiding_line(line: str):
    # Format: [JJJJ - JJJJ]: [opleiding], [instituut]
    m = re.match(r'(\d{4}\s*-\s*\d{4}|\d{4}\s*-\s*[Hh]eden)\s*:\s*(.+)', line)
    if m:
        periode = m.group(1).strip()
        rest = m.group(2).strip()
        # Split on last comma for instituut
        parts = rest.rsplit(',', 1)
        naam = parts[0].strip()
        instituut = parts[1].strip() if len(parts) > 1 else ""
        return Opleiding(periode=periode, naam=naam, instituut=instituut)
    return None


def _parse_cursus_line(line: str):
    # Format: [JJJJ]: [cursus]
    m = re.match(r'(\d{4})\s*:\s*(.+)', line)
    if m:
        return Cursus(jaar=m.group(1).strip(), naam=m.group(2).strip())
    return None


def _parse_werkervaring_line(line: str, current: Werkervaring = None):
    if current is None:
        current = Werkervaring()

    kv = _split_kv(line)
    if not kv:
        return current

    key, val = kv
    key_lower = key.lower()

    if key_lower == "periode":
        if current.periode:
            # This is a new entry, but caller handles flushing via blank lines
            pass
        current.periode = val
    elif key_lower == "bedrijf":
        current.bedrijf = val
    elif key_lower == "functie":
        current.functie = val
    elif key_lower == "werkzaamheden":
        current.werkzaamheden = val

    return current


def _split_kv(line: str):
    """Split a 'Key: Value' line."""
    idx = line.find(':')
    if idx == -1:
        return None
    return line[:idx].strip(), line[idx + 1:].strip()


# ──────────────────────────────────────────────
# Document builder
# ──────────────────────────────────────────────

def create_cv_document(cv_data: CVData, logo_path: str, output_path: str):
    """Create a Word document in the wijzijntop TOP CV format."""
    doc = Document()

    # Set default font
    style = doc.styles['Normal']
    font = style.font
    font.name = FONT_NAME
    font.size = FONT_SIZE_BODY

    # Set narrow margins (1 inch = 2.54cm)
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    # ── Logo ──
    if os.path.exists(logo_path):
        logo_para = doc.add_paragraph()
        logo_para.alignment = WD_ALIGN_PARAGRAPH.LEFT
        _set_spacing(logo_para, before=0, after=0, line=LINE_SPACING)
        run = logo_para.add_run()
        run.add_picture(logo_path, width=LOGO_WIDTH)
    else:
        print(f"Warning: Logo not found at {logo_path}")

    # ── Personalia ──
    _add_section_header(doc, "PERSONALIA")
    _add_separator(doc)

    p = cv_data.personalia
    if p.naam:
        _add_tabbed_line(doc, "Naam", p.naam)
    if p.woonplaats:
        _add_tabbed_line(doc, "Woonplaats", p.woonplaats)
    if p.geboortedatum:
        _add_tabbed_line(doc, "Geboortedatum", p.geboortedatum)
    if p.rijbewijs:
        _add_tabbed_line(doc, "Rijbewijs", p.rijbewijs)

    # ── Opleiding ──
    if cv_data.opleidingen:
        _add_section_header(doc, "OPLEIDING")
        _add_separator(doc)
        for opl in cv_data.opleidingen:
            label = opl.periode
            value = opl.naam
            if opl.instituut:
                value += f", {opl.instituut}"
            _add_tabbed_line(doc, label, value)

    # ── Cursussen ──
    if cv_data.cursussen:
        _add_section_header(doc, "CURSUSSEN")
        _add_separator(doc)
        for cur in cv_data.cursussen:
            _add_tabbed_line(doc, cur.jaar, cur.naam)

    # ── Werkervaring ──
    if cv_data.werkervaring:
        _add_section_header(doc, "WERKERVARING")
        _add_separator(doc)

        for idx, werk in enumerate(cv_data.werkervaring):
            if idx > 0:
                # Add small spacing between entries
                spacer = doc.add_paragraph()
                _set_spacing(spacer, before=0, after=0, line=LINE_SPACING)

            if werk.periode:
                _add_tabbed_line(doc, "Periode", werk.periode)
            if werk.bedrijf:
                _add_tabbed_line(doc, "Bedrijf", werk.bedrijf)
            if werk.functie:
                _add_tabbed_line(doc, "Functie", werk.functie)
            if werk.werkzaamheden:
                _add_tabbed_line(doc, "Werkzaamheden", werk.werkzaamheden)

    # Save
    os.makedirs(os.path.dirname(output_path) or '.', exist_ok=True)
    doc.save(output_path)
    print(f"Word document saved: {output_path}")
    return output_path


def _add_section_header(doc, text: str):
    """Add a bold section header (11pt)."""
    para = doc.add_paragraph()
    _set_spacing(para, before=Pt(6), after=0, line=LINE_SPACING)
    run = para.add_run(text)
    run.bold = True
    run.font.name = FONT_NAME
    run.font.size = FONT_SIZE_HEADER
    return para


def _add_separator(doc):
    """Add a horizontal separator line (6pt thick, #002855)."""
    para = doc.add_paragraph()
    _set_spacing(para, before=0, after=Pt(2), line=LINE_SPACING)

    # Create border using XML
    pPr = para._p.get_or_add_pPr()
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        f'  <w:bottom w:val="single" w:sz="48" w:space="1" w:color="002855"/>'
        f'</w:pBdr>'
    )
    pPr.append(pBdr)
    return para


def _add_tabbed_line(doc, label: str, value: str):
    """Add a line with label at left and value at 3.8cm tab stop."""
    para = doc.add_paragraph()
    _set_spacing(para, before=0, after=0, line=LINE_SPACING)
    _add_tab_stop(para, TAB_STOP_CM)

    # Label run
    label_run = para.add_run(f"{label}")
    label_run.font.name = FONT_NAME
    label_run.font.size = FONT_SIZE_BODY
    label_run.bold = True

    # Tab
    para.add_run("\t")

    # Value run
    value_run = para.add_run(value)
    value_run.font.name = FONT_NAME
    value_run.font.size = FONT_SIZE_BODY

    return para


def _add_tab_stop(para, position):
    """Add a left tab stop at the given position."""
    pPr = para._p.get_or_add_pPr()
    tabs = parse_xml(
        f'<w:tabs {nsdecls("w")}>'
        f'  <w:tab w:val="left" w:pos="{int(position.emu / 635)}"/>'
        f'</w:tabs>'
    )
    pPr.append(tabs)


def _set_spacing(para, before=None, after=None, line=None):
    """Set paragraph spacing."""
    pPr = para._p.get_or_add_pPr()
    spacing = parse_xml(f'<w:spacing {nsdecls("w")}/>')

    if before is not None:
        spacing.set(qn('w:before'), str(int(before)))
    if after is not None:
        spacing.set(qn('w:after'), str(int(after)))
    if line is not None:
        spacing.set(qn('w:line'), str(int(line)))
        spacing.set(qn('w:lineRule'), 'exact')

    pPr.append(spacing)


# ──────────────────────────────────────────────
# PDF generation (native, using fpdf2)
# ──────────────────────────────────────────────

# PDF constants (mm)
PDF_MARGIN = 25.4  # 1 inch in mm
PDF_TAB_MM = 38.0  # 3.8cm in mm
PDF_FONT_BODY = 10
PDF_FONT_HEADER = 11
PDF_LINE_HEIGHT = 4.5  # compact line height in mm
PDF_SEPARATOR_COLOR = (0, 40, 85)  # #002855
PDF_SEPARATOR_HEIGHT = 0.8  # ~6pt in mm


class TopCVPDF(FPDF):
    """Custom PDF class for TOP CV generation."""

    def __init__(self):
        super().__init__()
        self.set_auto_page_break(auto=True, margin=PDF_MARGIN)


def create_cv_pdf(cv_data: CVData, logo_path: str, output_path: str) -> str:
    """Create a PDF in the wijzijntop TOP CV format directly (no LibreOffice)."""
    pdf = TopCVPDF()
    pdf.set_margins(PDF_MARGIN, PDF_MARGIN, PDF_MARGIN)
    pdf.add_page()

    # Use a clean sans-serif font (Helvetica as Aptos substitute for PDF)
    pdf.set_font("Helvetica", size=PDF_FONT_BODY)

    # ── Logo ──
    if os.path.exists(logo_path):
        logo_width_mm = 2.5 * 25.4  # 2.5 inch in mm
        pdf.image(logo_path, x=PDF_MARGIN, y=pdf.get_y(), w=logo_width_mm)
        pdf.ln(18)  # Space after logo

    # ── Personalia ──
    _pdf_section_header(pdf, "PERSONALIA")
    _pdf_separator(pdf)
    p = cv_data.personalia
    if p.naam:
        _pdf_tabbed_line(pdf, "Naam", p.naam)
    if p.woonplaats:
        _pdf_tabbed_line(pdf, "Woonplaats", p.woonplaats)
    if p.geboortedatum:
        _pdf_tabbed_line(pdf, "Geboortedatum", p.geboortedatum)
    if p.rijbewijs:
        _pdf_tabbed_line(pdf, "Rijbewijs", p.rijbewijs)

    # ── Opleiding ──
    if cv_data.opleidingen:
        _pdf_section_header(pdf, "OPLEIDING")
        _pdf_separator(pdf)
        for opl in cv_data.opleidingen:
            label = opl.periode
            value = opl.naam
            if opl.instituut:
                value += f", {opl.instituut}"
            _pdf_tabbed_line(pdf, label, value)

    # ── Cursussen ──
    if cv_data.cursussen:
        _pdf_section_header(pdf, "CURSUSSEN")
        _pdf_separator(pdf)
        for cur in cv_data.cursussen:
            _pdf_tabbed_line(pdf, cur.jaar, cur.naam)

    # ── Werkervaring ──
    if cv_data.werkervaring:
        _pdf_section_header(pdf, "WERKERVARING")
        _pdf_separator(pdf)
        for idx, werk in enumerate(cv_data.werkervaring):
            if idx > 0:
                pdf.ln(PDF_LINE_HEIGHT)
            if werk.periode:
                _pdf_tabbed_line(pdf, "Periode", werk.periode)
            if werk.bedrijf:
                _pdf_tabbed_line(pdf, "Bedrijf", werk.bedrijf)
            if werk.functie:
                _pdf_tabbed_line(pdf, "Functie", werk.functie)
            if werk.werkzaamheden:
                _pdf_tabbed_line(pdf, "Werkzaamheden", werk.werkzaamheden)

    os.makedirs(os.path.dirname(output_path) or '.', exist_ok=True)
    pdf.output(output_path)
    print(f"PDF document saved: {output_path}")
    return output_path


def _pdf_section_header(pdf: FPDF, text: str):
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", PDF_FONT_HEADER)
    pdf.cell(0, PDF_LINE_HEIGHT + 1, text, new_x="LMARGIN", new_y="NEXT")


def _pdf_separator(pdf: FPDF):
    y = pdf.get_y()
    pdf.set_draw_color(*PDF_SEPARATOR_COLOR)
    pdf.set_line_width(PDF_SEPARATOR_HEIGHT)
    pdf.line(PDF_MARGIN, y, pdf.w - PDF_MARGIN, y)
    pdf.ln(2)


def _pdf_tabbed_line(pdf: FPDF, label: str, value: str):
    y = pdf.get_y()
    x_start = PDF_MARGIN

    # Bold label
    pdf.set_font("Helvetica", "B", PDF_FONT_BODY)
    pdf.set_xy(x_start, y)
    pdf.cell(PDF_TAB_MM, PDF_LINE_HEIGHT, label, new_x="RIGHT", new_y="TOP")

    # Normal value (may wrap)
    pdf.set_font("Helvetica", "", PDF_FONT_BODY)
    pdf.set_xy(x_start + PDF_TAB_MM, y)
    available_width = pdf.w - PDF_MARGIN - (x_start + PDF_TAB_MM)
    pdf.multi_cell(available_width, PDF_LINE_HEIGHT, value)

    # Ensure we move past the content
    if pdf.get_y() <= y + PDF_LINE_HEIGHT:
        pdf.set_y(y + PDF_LINE_HEIGHT)


def convert_to_pdf(docx_path: str, pdf_path: str = None, cv_data: CVData = None,
                   logo_path: str = None) -> str:
    """Generate PDF. Uses native generation if cv_data is provided, otherwise tries LibreOffice."""
    if pdf_path is None:
        pdf_path = docx_path.rsplit('.', 1)[0] + '.pdf'

    # Prefer native PDF generation when cv_data is available
    if cv_data and logo_path:
        return create_cv_pdf(cv_data, logo_path, pdf_path)

    # Fallback: try LibreOffice conversion from docx
    output_dir = os.path.dirname(pdf_path) or '.'
    os.makedirs(output_dir, exist_ok=True)

    try:
        result = subprocess.run(
            [
                'libreoffice', '--headless', '--convert-to', 'pdf',
                '--outdir', output_dir, docx_path
            ],
            capture_output=True,
            text=True,
            timeout=60
        )
        if result.returncode == 0:
            generated = os.path.join(
                output_dir,
                os.path.splitext(os.path.basename(docx_path))[0] + '.pdf'
            )
            if generated != pdf_path and os.path.exists(generated):
                os.rename(generated, pdf_path)
            print(f"PDF document saved: {pdf_path}")
            return pdf_path
        else:
            print(f"LibreOffice conversion failed, using native PDF generation...")
            # If we don't have cv_data, we can't generate natively
            if not cv_data:
                print("PDF conversion failed. No CV data available for native generation.")
                return None
            return create_cv_pdf(cv_data, logo_path or '', pdf_path)
    except FileNotFoundError:
        print("LibreOffice not found, using native PDF generation...")
        if not cv_data:
            print("PDF conversion failed. No CV data available for native generation.")
            return None
        return create_cv_pdf(cv_data, logo_path or '', pdf_path)
    except subprocess.TimeoutExpired:
        print("PDF conversion timed out.")
        return None
