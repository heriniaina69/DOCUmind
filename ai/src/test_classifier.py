
from pathlib import Path
import pymupdf
import joblib

# 1. Définir les chemins
BASE_DIR = Path(__file__).resolve().parents[2]

MODEL_FILE = BASE_DIR / "ai" / "models" / "classificateur.pkl"
TEST_DIR = BASE_DIR / "ai" / "data" / "test"

# 2. Charger le modèle
model = joblib.load(MODEL_FILE)

print("========== TEST GLOBAL DOCUMIND ==========")

# 3. Parcourir tous les PDF du dossier test
for PDF_FILE in TEST_DIR.glob("*.pdf"):

    texte = ""

    # 4. Extraire le texte du PDF
    with pymupdf.open(PDF_FILE) as pdf:
        for page in pdf:
            texte += page.get_text() + "\n"

    print("\n--------------------------------")
    print("Document :", PDF_FILE.name)

    if not texte.strip():
        print("Aucun texte trouvé dans le PDF.")
        continue

    # 5. Prédiction
    prediction = model.predict([texte])[0]
    probabilites = model.predict_proba([texte])[0]

    print("Catégorie prédite :", prediction)

    print("Probabilités estimées :")

    for categorie, probabilite in zip(
        model.classes_, probabilites
    ):
        print(f"{categorie} : {probabilite * 100:.2f} %")

print("\n========== FIN DES TESTS ==========")
