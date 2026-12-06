
from pathlib import Path
import pymupdf
import joblib
import pytesseract
from PIL import Image
import io

# Configuration OCR
pytesseract.pytesseract.tesseract_cmd = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe"
)

# Chemins du projet
BASE_DIR = Path(__file__).resolve().parents[2]

DOSSIER_ADMIN = BASE_DIR / "ai/data/raw/document_administratif"
MODEL_FILE = BASE_DIR / "ai/models/classificateur.pkl"

# Charger le modèle
model = joblib.load(MODEL_FILE)

print("========== TEST DES DOCUMENTS ADMINISTRATIFS ==========")

resultats = []

# Parcourir les PDF
for pdf_path in sorted(DOSSIER_ADMIN.glob("*.pdf")):

    texte_complet = ""

    try:
        with pymupdf.open(pdf_path) as pdf:

            for page in pdf:

                # Extraction directe du texte
                texte = page.get_text()

                # OCR si la page ne contient pas de texte
                if not texte.strip():
                    pix = page.get_pixmap(matrix=pymupdf.Matrix(2, 2))
                    image = Image.open(io.BytesIO(pix.tobytes("png")))

                    texte = pytesseract.image_to_string(
                        image,
                        lang="fra+eng"
                    )

                texte_complet += texte + "\n"

        if not texte_complet.strip():
            print(f"\n[VIDE] {pdf_path.name}")
            continue

        # Prédiction
        prediction = model.predict([texte_complet])[0]
        probabilites = model.predict_proba([texte_complet])[0]

        resultats.append(prediction == "document_administratif")

        print("\n--------------------------------")
        print("Document :", pdf_path.name)
        print("Catégorie prédite :", prediction)

        for categorie, probabilite in zip(model.classes_, probabilites):
            print(f"{categorie} : {probabilite * 100:.2f} %")

    except Exception as e:
        print(f"\n[ERREUR] {pdf_path.name} : {e}")

# Bilan
print("\n========== BILAN FINAL ==========")
print("Documents correctement classés :",
      sum(resultats), "/", len(resultats))
print("Documents mal classés :",
      len(resultats) - sum(resultats))
print("\n========== FIN DU TEST ==========")
