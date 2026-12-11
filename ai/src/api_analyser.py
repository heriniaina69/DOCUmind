import sys
import json
from pathlib import Path

# Ajouter la racine du projet au chemin Python
RACINE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RACINE))

from ai.src.pipeline import analyser_document

try:
    chemin = sys.argv[1]
    resultat = analyser_document(chemin)

    print(json.dumps(resultat, ensure_ascii=False))

except Exception as e:
    print(json.dumps({
        "erreur": str(e)
    }, ensure_ascii=False))
    sys.exit(1)