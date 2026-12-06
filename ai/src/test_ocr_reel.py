
from pathlib import Path
import pymupdf
import pytesseract
import joblib
from PIL import Image
import io

# Configuration de Tesseract
pytesseract.pytesseract.tesseract_cmd = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe"
)

# Chemins DOCUMIND
BASE_DIR = Path(__file__).resolve().parents[2]

PDF_FILE = BASE_DIR / "ai/data/test_reel/télécharger-_3_.pdf"
MODEL_FILE = BASE_DIR / "ai/models/classificateur.pkl"

print("========== TEST OCR DOCUMIND ==========")

# Accumuler le texte OCR
texte_complet = ""

with pymupdf.open(PDF_FILE) as pdf:
    for numero, page in enumerate(pdf, start=1):

        pix = page.get_pixmap(matrix=pymupdf.Matrix(2, 2))
        image = Image.open(io.BytesIO(pix.tobytes("png")))

        texte = pytesseract.image_to_string(
            image,
            lang="fra+eng",
            config="--psm 4"
        )

        texte_complet += texte + "\n"

        print(f"\n--- PAGE {numero} ---")
        print(texte)

# Vérifier le texte obtenu
if not texte_complet.strip():
    print("\nAucun texte reconnu par l'OCR.")
    raise SystemExit

# Charger le modèle existant
model = joblib.load(MODEL_FILE)

# ANALYSE DU VOCABULAIRE TF-IDF
vectorizer = model.named_steps["tfidf"]

mots_ocr = vectorizer.transform([texte_complet])

print("\n========== ANALYSE TF-IDF ==========")

print(
    "Nombre de caractéristiques non nulles :",
    mots_ocr.nnz
)

print(
    "Nombre total de mots et groupes de mots appris :",
    len(vectorizer.get_feature_names_out())
)

# Afficher les mots connus présents dans le ticket
vocabulaire = vectorizer.get_feature_names_out()
indices = mots_ocr.indices

mots_connus = vocabulaire[indices]

print("\nMots connus retrouvés dans le ticket :")
print(mots_connus)

# CLASSIFICATION
prediction = model.predict([texte_complet])[0]
probabilites = model.predict_proba([texte_complet])[0]

print("\n========== CLASSIFICATION DOCUMIND ==========")
print("Document :", PDF_FILE.name)
print("Catégorie prédite :", prediction)

print("\nProbabilités estimées :")

for categorie, probabilite in zip(model.classes_, probabilites):
    print(f"{categorie} : {probabilite * 100:.2f} %")

print("\n========== FIN DU TEST ==========")
