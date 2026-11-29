#!/usr/bin/env python3
"""Map each JEE chapter to its start page inside the three uploaded booklets
(PHY.pdf / CHem.pdf / MATH.pdf) so the Formula Hub can deep-link #page=N."""
import json
import re
import subprocess
import sys

BOOKLETS = {
    "PHYSICS": "upload/PHY.pdf",
    "CHEMISTRY": "upload/CHem.pdf",
    "MATHEMATICS": "upload/MATH.pdf",
}

CHAPTERS = {
    "PHYSICS": [
        "Units, Dimensions & Measurement", "Vectors & Basic Maths", "Kinematics",
        "Laws of Motion & Friction", "Work, Power & Energy", "Circular Motion",
        "Centre of Mass & Collisions", "Rotational Mechanics", "Gravitation",
        "Simple Harmonic Motion", "Fluid Mechanics & Elasticity",
        "Thermodynamics & Kinetic Theory", "Heat Transfer & Thermal Properties",
        "Waves & Sound", "Electrostatics", "Capacitance", "Current Electricity",
        "Magnetic Effects of Current", "Electromagnetic Induction", "Alternating Current",
        "Electromagnetic Waves", "Ray Optics & Optical Instruments", "Wave Optics",
        "Modern Physics", "Semiconductors & Devices", "Physical Constants",
    ],
    "CHEMISTRY": [
        "Atomic Structure", "Stoichiometry & Mole Concept", "Gaseous State",
        "Thermodynamics & Thermochemistry", "Chemical Equilibrium", "Ionic Equilibrium",
        "Electrochemistry", "Solutions & Colligative Properties", "Solid State",
        "Chemical Kinetics & Radioactivity", "Periodic Table & Periodicity",
        "Chemical Bonding", "Coordination Compounds", "Metallurgy", "s-Block Elements",
        "p-Block Elements", "d & f-Block Elements", "Salt Analysis",
        "IUPAC Nomenclature", "Isomerism", "GOC - Electronic Effects", "Hydrocarbons",
        "Alkyl Halides & Grignard Reagent", "Alcohols, Phenols & Ethers",
        "Aldehydes & Ketones", "Carboxylic Acids & Derivatives", "Amines",
        "Aromatic Compounds", "Biomolecules & Polymers", "Practical Organic Chemistry",
    ],
    "MATHEMATICS": [
        "Straight Lines", "Circles", "Parabola", "Ellipse", "Hyperbola",
        "Limits & Continuity", "Differentiation", "Application of Derivatives",
        "Indefinite Integration", "Definite Integration", "Differential Equations",
        "Sets, Relations & Functions", "Quadratic Equations", "Sequence & Series",
        "Binomial Theorem", "Permutations & Combinations", "Probability",
        "Complex Numbers", "Vectors", "3D Geometry", "Matrices & Determinants",
        "Trigonometric Ratios & Identities", "Trigonometric Equations",
        "Inverse Trigonometric Functions", "Statistics", "Mathematical Reasoning",
    ],
}


def norm(s: str) -> str:
    s = s.lower().replace("&", " and ")
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def pages_of(path: str) -> list[str]:
    txt = subprocess.run(["pdftotext", "-layout", path, "-"],
                         capture_output=True, text=True).stdout
    return txt.split("\f")


def find_page(pages: list[str], chapter: str) -> int | None:
    """Return 1-based page of the chapter's first real heading (skip TOC pages)."""
    target = norm(chapter)
    words = target.split()
    # fallback keys: progressively shorter prefixes
    keys = [target]
    if len(words) > 2:
        keys.append(" ".join(words[:3]))
        keys.append(" ".join(words[:2]))
    hits: list[int] = []
    for i, raw in enumerate(pages):
        t = norm(raw)
        if not t:
            continue
        for k in keys:
            if k in t:
                hits.append(i + 1)
                break
        if len(hits) >= 3:
            break
    if not hits:
        return None
    if len(hits) == 1:
        return hits[0] if hits[0] > 2 else None  # lone hit inside TOC → unusable
    # first hit after the TOC pages (skip first 2 pages)
    real = [h for h in hits if h > 2]
    return real[0] if real else None


def main() -> None:
    out: dict[str, dict[str, int | None]] = {}
    for subject, path in BOOKLETS.items():
        pages = pages_of(path)
        print(f"== {subject}: {path} ({len(pages)} pages)", file=sys.stderr)
        out[subject] = {}
        for ch in CHAPTERS[subject]:
            pg = find_page(pages, ch)
            out[subject][ch] = pg
            mark = str(pg) if pg else "??"
            print(f"  {mark:>4}  {ch}", file=sys.stderr)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
