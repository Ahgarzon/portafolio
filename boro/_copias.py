"""Hace las copias de la página para cada red: sólo cambia de dónde dice que viene la persona.

python boro/_copias.py             las escribe
python boro/_copias.py --comprobar dice si alguna quedó vieja
"""
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
REDES = {"instagram": "Instagram", "tiktok": "TikTok", "youtube": "YouTube"}
ORIGEN = "Vi%20la%20p%C3%A1gina%20de%20Boro."
VISTA = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'


def cambia(texto, viejo, nuevo):
    if texto.count(viejo) != 1:
        raise SystemExit(f"Esperaba una sola vez en index.html: {viejo.strip()[:60]}")
    return texto.replace(viejo, nuevo)


def copia(texto, red):
    texto = cambia(texto, ORIGEN, f"Vi%20la%20p%C3%A1gina%20de%20Boro%20en%20{red}.")
    texto = cambia(texto, "?utm_source=boro", f"?utm_source={red.lower()}")
    texto = cambia(texto, 'href="datos/"', f'href="datos/#{red.lower()}"')  # para volver a esta misma página
    # base: los archivos se buscan en /boro/. noindex: en los buscadores sólo aparece la página principal.
    return cambia(texto, VISTA, VISTA + '<base href="../">\n<meta name="robots" content="noindex">\n')


original, viejas = (AQUI / "index.html").read_text("utf-8"), []
for carpeta, red in REDES.items():
    destino, nuevo = AQUI / carpeta / "index.html", copia(original, red)
    if destino.is_file() and destino.read_text("utf-8") == nuevo:
        continue
    viejas.append(carpeta)
    if "--comprobar" not in sys.argv:
        destino.parent.mkdir(exist_ok=True)
        destino.write_text(nuevo, "utf-8", newline="\n")
print(("Quedaron viejas: " if "--comprobar" in sys.argv else "Escritas: ") + ", ".join(viejas) if viejas else "Las tres copias están al día.")
sys.exit(1 if viejas and "--comprobar" in sys.argv else 0)
