
import pymupdf
import pytesseract
from PIL import Image
from pathlib import Path
import io

# Chemin de Tesseract sous Windows
pytesseract.pytesseract.tesseract_cmd = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe"
)

LANGUES = "fra+eng"


def extraire_texte(chemin_fichier):
    """
    Extrait le texte d'un PDF, JPG ou PNG.
    Utilise directement le texte du PDF s'il est disponible.
    Sinon, effectue une reconnaissance OCR.
    """

    chemin = Path(chemin_fichier)

    if not chemin.exists():
        raise FileNotFoundError(f"Fichier introuvable : {chemin}")

    extension = chemin.suffix.lower()

    # Cas 1 : PDF
    if extension == ".pdf":
        document = pymupdf.open(chemin)
        textes = []

        for page in document:
            texte = page.get_text().strip()

            # Si la page ne contient pas de texte, OCR
            if len(texte) < 20:
                pix = page.get_pixmap(dpi=200)
                image = Image.open(
                    io.BytesIO(pix.tobytes("png"))
                )
                texte = pytesseract.image_to_string(
                    image, lang=LANGUES
                )

            textes.append(texte)

        document.close()
        return "\n".join(textes).strip()

    # Cas 2 : Image JPG ou PNG
    elif extension in [".jpg", ".jpeg", ".png", ".tif", ".tiff"]:
        image = Image.open(chemin)
        return pytesseract.image_to_string(
            image, lang=LANGUES
        ).strip()

    else:
        raise ValueError("Format non pris en charge : " + extension)
