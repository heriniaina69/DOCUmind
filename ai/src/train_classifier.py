
from pathlib import Path

import pandas as pd
import numpy as np
import joblib

from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report, confusion_matrix


# 1. Définir les chemins
BASE_DIR = Path(__file__).resolve().parents[2]

CSV_FILE = BASE_DIR / "ai" / "data" / "documents.csv"
MODEL_FILE = BASE_DIR / "ai" / "models" / "classificateur.pkl"


# 2. Charger les données
df = pd.read_csv(CSV_FILE)

print("========== DONNÉES DOCUMIND ==========")
print("Nombre de documents :", len(df))

print("\nRépartition des catégories :")
print(df["category"].value_counts())


# 3. Préparer les données
df = df.dropna(subset=["text", "category"])

df["text"] = df["text"].astype(str).str.strip()
df = df[df["text"] != ""]

X = df["text"]
y = df["category"]

print("\nNombre de documents utilisables :", len(df))

if y.nunique() < 2:
    raise ValueError("Il faut au moins deux catégories.")

if y.value_counts().min() < 5:
    raise ValueError("Chaque catégorie doit avoir au moins 5 documents.")


# 4. Séparer les données
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.25,
    random_state=42,
    stratify=y
)


# 5. Construire le modèle
model = Pipeline([
    (
        "tfidf",
        TfidfVectorizer(
            lowercase=True,
            strip_accents="unicode",
            ngram_range=(1, 2),
            min_df=1,
            sublinear_tf=True
        )
    ),
    (
        "classifier",
        LogisticRegression(max_iter=1000)
    )
])


# 6. Entraîner le modèle
print("\n========== ENTRAÎNEMENT ==========")

model.fit(X_train, y_train)

print("Entraînement terminé.")
print("Documents d'entraînement :", len(X_train))
print("Documents de test :", len(X_test))


# 7. Évaluer le modèle
predictions = model.predict(X_test)

print("\n========== RÉSULTATS ==========")

print(classification_report(
    y_test,
    predictions,
    labels=model.classes_,
    zero_division=0
))

print("Matrice de confusion :")
print("Ordre des catégories :", model.classes_)

print(confusion_matrix(
    y_test,
    predictions,
    labels=model.classes_
))


# 8. Validation croisée
print("\n========== VALIDATION CROISÉE ==========")

scores = cross_val_score(
    model,
    X,
    y,
    cv=5,
    scoring="accuracy"
)

print("Scores :", scores)

print(f"Précision moyenne : {scores.mean() * 100:.2f} %")


# 9. Tester un exemple de chaque catégorie
exemples = {
    "facture": """
    FACTURE
    Numéro : FAC-2026-001
    Client : Rakoto
    Désignation : Maintenance informatique
    Total à payer : 150 000 Ar
    """,

    "recu": """
    RECU DE PAIEMENT
    Montant reçu : 50 000 Ar
    Paiement en espèces
    Merci pour votre achat
    """,

    "document_administratif": """
    ATTESTATION ADMINISTRATIVE
    Je soussigné certifie que le présent document
    est délivré pour servir et valoir ce que de droit.
    Date : 2026
    Signature et cachet
    """
}

print("\n========== TEST RAPIDE ==========")

for categorie_attendue, texte in exemples.items():

    prediction = model.predict([texte])[0]
    probabilites = model.predict_proba([texte])[0]

    print("\nCatégorie attendue :", categorie_attendue)
    print("Catégorie prédite :", prediction)

    for categorie, probabilite in zip(
        model.classes_,
        probabilites
    ):
        print(f"{categorie} : {probabilite * 100:.2f} %")


# 10. Afficher les mots importants par catégorie
vectorizer = model.named_steps["tfidf"]
classifier = model.named_steps["classifier"]

words = np.array(vectorizer.get_feature_names_out())

print("\n========== MOTS IMPORTANTS ==========")

for index, categorie in enumerate(classifier.classes_):

    weights = classifier.coef_[index]
    order = np.argsort(weights)

    print(f"\nCatégorie : {categorie}")

    print("Mots les plus associés :")
    print(words[order[-15:][::-1]])

    print("Mots les moins associés :")
    print(words[order[:15]])


# 11. Analyse du vocabulaire par catégorie
print("\n========== VOCABULAIRE DES CATÉGORIES ==========")

for categorie in classifier.classes_:

    print(f"\n--- {categorie} ---")

    indices = np.where(y == categorie)[0]
    textes = X.iloc[indices]

    mots = vectorizer.transform(textes)

    print(
        "Nombre de caractéristiques non nulles :",
        mots.nnz
    )

    print(
        "Nombre de termes distincts utilisés :",
        np.count_nonzero(np.asarray(mots.sum(axis=0)))
    )


# 12. Sauvegarder le modèle
MODEL_FILE.parent.mkdir(
    parents=True,
    exist_ok=True
)

joblib.dump(model, MODEL_FILE)

print("\n========== SAUVEGARDE ==========")
print("Modèle sauvegardé :", MODEL_FILE)

print("\n========== FIN DE L'ENTRAÎNEMENT ==========")
