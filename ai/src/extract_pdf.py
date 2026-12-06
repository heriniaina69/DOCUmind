
from pathlib import Path
import csv
import pymupdf

# Dossier principal du projet
BASE_DIR = Path(__file__).resolve().parents[2]

# Dossiers contenant les PDF
DATA_DIR = BASE_DIR / "ai" / "data" / "raw"

# Fichier CSV de sortie
OUTPUT_FILE = BASE_DIR / "ai" / "data" / "documents.csv"

# Les trois catégories DOCUMIND
categories = [
    "facture",
    "recu",
    "document_administratif"
]

documents = []
erreurs = []

# Parcourir les trois catégories
for category in categories:

    dossier = DATA_DIR / category

    print(f"\n========== {category.upper()} ==========")

    if not dossier.exists():
        print(f"[DOSSIER INTROUVABLE] {dossier}")
        continue

    for pdf_path in dossier.glob("*.pdf"):

        try:
            texte = ""

            # Extraction du texte PDF
            with pymupdf.open(pdf_path) as pdf:
                for page in pdf:
                    texte += page.get_text() + "\n"

            texte = texte.strip()

            if texte:
                documents.append({
                    "filename": pdf_path.name,
                    "category": category,
                    "text": texte
                })

                print(f"[OK] {pdf_path.name}")

            else:
                erreurs.append(pdf_path.name)
                print(f"[VIDE] {pdf_path.name}")

        except Exception as e:
            erreurs.append(pdf_path.name)
            print(f"[ERREUR] {pdf_path.name}: {e}")

# Création du fichier CSV
with open(OUTPUT_FILE, "w", newline="", encoding="utf-8-sig") as fichier:

    champs = ["filename", "category", "text"]

    writer = csv.DictWriter(
        fichier,
        fieldnames=champs
    )

    writer.writeheader()
    writer.writerows(documents)

# Bilan final
print("\n========== BILAN DOCUMIND ==========")

print("Nombre de documents extraits :", len(documents))
print("\nRépartition des catégories :")

for category in categories:
    nombre = sum(
        1 for doc in documents
        if doc["category"] == category
    )
    print(f"{category} : {nombre}")

print("\nErreurs ou documents vides :", len(erreurs))
print("Fichier créé :", OUTPUT_FILE)

print("\n========== FIN DE L'EXTRACTION ==========")
