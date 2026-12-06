from pathlib import Path
import xml.etree.ElementTree as ET

dossier = Path("ai/data/raw/facture")

fichiers = sorted(dossier.glob("*_ocr.xml"))

for fichier in fichiers:

    root = ET.parse(fichier).getroot()

    textes = []

    for element in root.iter():
        if element.tag.endswith("Unicode") and element.text:
            texte = element.text.strip()

            if texte:
                textes.append(texte)

    texte_complet = " ".join(textes)

    print("\n" + "=" * 80)
    print("DOCUMENT :", fichier.name)
    print("=" * 80)
    print(texte_complet[:1200])