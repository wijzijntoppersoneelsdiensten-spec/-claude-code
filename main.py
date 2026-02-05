#!/usr/bin/env python3
"""
main.py - wijzijntop TOP CV Generator

Usage:
    python main.py <cv-bestand>
    python main.py --text <geformatteerde-cv-tekst>

Converts a structured CV text file into a professional wijzijntop TOP CV
in both Word (.docx) and PDF format.

Input format (text file):
    PERSONALIA
    Naam: Jan
    Woonplaats: Groningen
    Geboortedatum: 15-03-1990
    Rijbewijs: B

    OPLEIDING
    2016 - 2020: HBO Technische Bedrijfskunde, Hanzehogeschool
    2012 - 2016: HAVO, Gomarus College

    CURSUSSEN
    2023: VCA Basis
    2022: LEAN Green Belt

    WERKERVARING
    Periode: 01-2022 - Heden
    Bedrijf: Acme BV, Groningen
    Functie: Productieplanner
    Werkzaamheden: Plannen van productieprocessen

    Periode: 06-2020 - 12-2021
    Bedrijf: TechCorp, Assen
    Functie: Junior Planner
    Werkzaamheden: Ondersteunen bij planning
"""

import sys
import os

from cv_generator import parse_cv, create_cv_document, convert_to_pdf


LOGO_PATH = os.path.join(os.path.dirname(__file__), 'assets', 'wijzijntop-logo.png')
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), 'output')


def main():
    if len(sys.argv) < 2:
        print("Gebruik: python main.py <cv-bestand.txt>")
        print("         python main.py --text 'geformatteerde CV tekst'")
        sys.exit(1)

    # Read input
    if sys.argv[1] == '--text':
        if len(sys.argv) < 3:
            print("Fout: geef CV tekst mee na --text")
            sys.exit(1)
        cv_text = sys.argv[2]
    else:
        input_file = sys.argv[1]
        if not os.path.exists(input_file):
            print(f"Fout: bestand '{input_file}' niet gevonden")
            sys.exit(1)
        with open(input_file, 'r', encoding='utf-8') as f:
            cv_text = f.read()

    # Parse CV
    print("CV data verwerken...")
    cv_data = parse_cv(cv_text)

    # Validate
    if not cv_data.personalia.naam:
        print("Waarschuwing: Geen naam gevonden in CV data")

    # Determine output filename
    naam = cv_data.personalia.naam or "onbekend"
    safe_name = naam.lower().replace(' ', '-')
    docx_path = os.path.join(OUTPUT_DIR, f'cv-{safe_name}.docx')
    pdf_path = os.path.join(OUTPUT_DIR, f'cv-{safe_name}.pdf')

    # Create Word document
    print("Word document genereren...")
    create_cv_document(cv_data, LOGO_PATH, docx_path)

    # Convert to PDF (native generation with cv_data)
    print("PDF genereren...")
    result = convert_to_pdf(docx_path, pdf_path, cv_data=cv_data, logo_path=LOGO_PATH)

    # Summary
    print("\n" + "=" * 50)
    print("TOP CV gegenereerd!")
    print("=" * 50)
    print(f"  Word: {docx_path}")
    if result:
        print(f"  PDF:  {pdf_path}")
    else:
        print(f"  PDF:  (overgeslagen - LibreOffice niet beschikbaar)")
    print()


if __name__ == '__main__':
    main()
