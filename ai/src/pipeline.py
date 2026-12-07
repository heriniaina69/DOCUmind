
from pathlib import Path
import joblib

from ai.src.ocr import extraire_texte

# Chemins du projet
BASE_DIR = Path(__file__).resolve().parents[2]
MODEL_FILE = BASE_DIR / "ai" / "models" / "classificateur.pkl"

# Charger le modèle
model = joblib.load(MODEL_FILE)


def analyser_document(chemin_fichier):
    """
    Extrait le texte d'un document avec OCR,
    puis prédit sa catégorie avec Scikit-learn.
    """

    # 1. Extraction du texte
    texte = extraire_texte(chemin_fichier)

    if not texte.strip():
        raise ValueError("Aucun texte n'a pu être extrait du document.")

    # 2. Classification
    prediction = model.predict([texte])[0]
    probabilites = model.predict_proba([texte])[0]

    # 3. Préparer les résultats
    scores = {
        categorie: round(float(probabilite) * 100, 2)
        for categorie, probabilite in zip(
            model.classes_, probabilites
        )
    }

    return {
        "fichier": Path(chemin_fichier).name,
        "texte": texte,
        "categorie": prediction,
        "probabilites": scores
    }
