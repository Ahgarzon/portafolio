"""Hace las copias de la página para cada red: sólo cambia de dónde dice que viene la persona.

python boro/_copias.py             las escribe
python boro/_copias.py --comprobar dice si alguna quedó vieja
"""
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
REDES = {"instagram": "Instagram", "tiktok": "TikTok", "youtube": "YouTube", "facebook": "Facebook"}
ORIGEN = "Vi%20la%20p%C3%A1gina%20de%20Boro."
VISTA = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
AFUERA = r"(?!https?:|mailto:|tel:|#|/|\.\./)"  # lo que ya es una dirección completa no se toca


def cambia(texto, viejo, nuevo, veces=None):
    hay = texto.count(viejo)
    if not hay or (veces and hay != veces):
        raise SystemExit(f"En index.html esperaba {veces or 'al menos una vez'} y hay {hay}: {viejo.strip()[:60]}")
    return texto.replace(viejo, nuevo)


def copia(texto, red):
    texto = cambia(texto, ORIGEN, f"Vi%20la%20p%C3%A1gina%20de%20Boro%20en%20{red}.")
    texto = cambia(texto, "?utm_source=boro", f"?utm_source={red.lower()}")
    texto = cambia(texto, 'href="datos/"', f'href="../datos/#{red.lower()}"')  # para volver a esta misma página
    # La copia vive una carpeta más adentro: los archivos se buscan en /boro/.
    texto = re.sub(rf'\b(href|src|poster)="{AFUERA}', r'\1="../', texto)
    texto = re.sub(r'\b(srcset)="([^"]+)"', lambda m: m[1] + '="' + ", ".join("../" + p.strip() for p in m[2].split(",")) + '"', texto)
    # noindex: en los buscadores sólo aparece la página principal.
    return cambia(texto, VISTA, VISTA + '<meta name="robots" content="noindex">\n', 1)


original, viejas = (AQUI / "index.html").read_text("utf-8"), []
for carpeta, red in REDES.items():
    destino, nuevo = AQUI / carpeta / "index.html", copia(original, red)
    if destino.is_file() and destino.read_text("utf-8") == nuevo:
        continue
    viejas.append(carpeta)
    if "--comprobar" not in sys.argv:
        destino.parent.mkdir(exist_ok=True)
        destino.write_text(nuevo, "utf-8", newline="\n")
print(("Quedaron viejas: " if "--comprobar" in sys.argv else "Escritas: ") + ", ".join(viejas) if viejas else "Las copias están al día.")
sys.exit(1 if viejas and "--comprobar" in sys.argv else 0)
