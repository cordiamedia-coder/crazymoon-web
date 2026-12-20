#!/usr/bin/env python3
"""Hoja de venta de una cara — Hidromiel Crazy Moon, Tijuana.
Genera PNG (A4 300 dpi) y PDF. Uso: python3 make.py
"""
from PIL import Image, ImageDraw, ImageFont
import qrcode

W, H = 2480, 3508
M = 170  # margen

PAPER = (245, 240, 232)
NOCHE = (7, 6, 11)
LATON = (201, 162, 39)
MIEL = (216, 197, 106)
BLANCO = (247, 245, 240)
GRIS = (168, 162, 152)

FUENTES = "/home/jhona/projects/luxnova-media/brandbook/fuentes/"
import os
def F(peso, tam):
    for ext in ("ttf", "otf"):
        ruta = FUENTES + f"proximanova_{peso}.{ext}"
        if os.path.exists(ruta):
            return ImageFont.truetype(ruta, tam)
    raise FileNotFoundError(peso)

img = Image.new("RGB", (W, H), NOCHE)
d = ImageDraw.Draw(img)

# gradiente suave: halo cálido arriba a la derecha
halo = Image.new("RGB", (W, H), NOCHE)
hd = ImageDraw.Draw(halo)
for i in range(60):
    r = 2600 - i * 42
    cx, cy = int(W * 0.78), int(H * 0.02)
    hd.ellipse([cx - r, cy - r, cx + r, cy + r], outline=None,
               fill=(int(7 + i * 0.45), int(6 + i * 0.3), int(11 + i * 0.1)))
img = Image.blend(img, halo, 0.9)
d = ImageDraw.Draw(img)

def esc(texto, x, y, fnt, fill, tracking=0):
    cx = x
    for ch in texto:
        d.text((cx, y), ch, font=fnt, fill=fill)
        cx += d.textlength(ch, font=fnt) + tracking
    return cx

def ancho(texto, fnt, tracking=0):
    return sum(d.textlength(ch, font=fnt) + tracking for ch in texto) - (tracking if texto else 0)

# --- rejilla superior
esc("CRAZY MOON BREWING", M, 150, F("bold", 46), LATON, 10)
esc("TIJUANA · 2027", W - M - ancho("TIJUANA · 2027", F("bold", 46), 10), 150, F("bold", 46), GRIS, 10)
d.line([(M, 250), (W - M, 250)], fill=(60, 58, 50), width=3)

# --- eyebrow miel
esc("ORO DE LA HUASTECA", M, 330, F("bold", 44), MIEL, 12)

# --- titular
y = 430
esc("No es cerveza.", M, y, F("black", 230), BLANCO, -4)
y += 250
esc("Es hidromiel.", M, y, F("black", 230), MIEL, -4)

# --- bajada
y += 340
parra = [
    "Hidromiel Dulce · 11.5 % ABV. Miel multifloral de la",
    "Huasteca Potosina y levadura noruega Kveik.",
    "Fermentación lenta, dulzor balanceado y acidez ligera.",
]
for linea in parra:
    esc(linea, M, y, F("light", 62), BLANCO, 0)
    y += 86

# --- stats
y += 70
d.line([(M, y), (W - M, y)], fill=(60, 58, 50), width=3)
y += 60
stats = [("11.5 %", "ABV"),
         ("HUASTECA", "miel multifloral"),
         ("KVEIK", "levadura noruega")]
colw = (W - 2 * M) // 3
for i, (big, small) in enumerate(stats):
    x = M + i * colw
    tam = 150 if len(big) < 7 else 96
    esc(big, x, y, F("black", tam), LATON, 0)
    esc(small, x, y + 190, F("regular", 46), GRIS, 0)
y += 300

# --- bloque "en tu carta"
d.line([(M, y), (W - M, y)], fill=(60, 58, 50), width=3)
y += 70
esc("EN TU CARTA", M, y, F("bold", 46), LATON, 12)
y += 90
esc("Se sirve en copa de 90–120 ml, como un vino blanco dulce.", M, y, F("regular", 58), BLANCO, 0)
y += 90
esc("No compite con la cerveza: abre una categoría en la carta.", M, y, F("light", 54), GRIS, 0)

# --- maridaje
y += 130
esc("MARIDAJE", M, y, F("bold", 46), LATON, 12)
y += 86
esc("Patés · quesos suaves · carne blanca a la plancha · pasta", M, y, F("regular", 54), BLANCO, 0)

# --- precio
y += 170
d.rectangle([M, y, W - M, y + 360], fill=(18, 15, 20), outline=(90, 74, 30), width=3)
esc("$126 MXN", M + 60, y + 46, F("black", 170), MIEL, -3)
esc("por lata a barra", M + 60, y + 232, F("regular", 56), BLANCO, 0)
esc("Cada bar define su margen.", M + 60, y + 306, F("light", 44), GRIS, 0)
esc("Referencia de carta:", W - M - 60 - ancho("Referencia de carta:", F("light", 44)), y + 60, F("light", 44), GRIS, 0)
esc("$150–$200 por copa", W - M - 60 - ancho("$150–$200 por copa", F("regular", 54)), y + 120, F("regular", 54), BLANCO, 0)
esc("de 90–120 ml", W - M - 60 - ancho("de 90–120 ml", F("light", 44)), y + 190, F("light", 44), GRIS, 0)

# --- pie: QR + contacto
ybot = H - 470
qr = qrcode.QRCode(border=4, box_size=20, error_correction=qrcode.constants.ERROR_CORRECT_M)
qr.add_data("https://luxnovalab.shop/crazymoon/")
qr.make()
qimg = qr.make_image(fill_color=(11, 9, 14), back_color=(245, 240, 232)).convert("RGB").resize((320, 320), getattr(Image, 'Resampling', Image).NEAREST)
img.paste(qimg, (W - M - 320, ybot))
d.rectangle([W - M - 330, ybot - 10, W - M + 10, ybot + 330], outline=(90, 74, 30), width=3)

tx = M
esc("Escanea para ficha y formatos", tx, ybot + 6, F("bold", 50), BLANCO, 0)
esc("luxnovalab.shop/crazymoon", tx, ybot + 76, F("regular", 56), MIEL, 0)
esc("Contacto: Jhonatan · WhatsApp [por confirmar]", tx, ybot + 172, F("light", 42), GRIS, 0)
esc("Formato: lata 355 ml · caja de 24 latas", tx, ybot + 232, F("light", 42), GRIS, 0)

# --- legal
d.line([(M, H - 130), (W - M, H - 130)], fill=(45, 43, 38), width=2)
esc("Evite el consumo excesivo de alcohol. Prohibida la venta a menores de 18 años. Producto alcohólico 11.5 % ABV.",
    M, H - 96, F("light", 34), GRIS, 0)

out = "/home/jhona/projects/_shared/crazymoon-web/ventas/hoja-venta/hoja-venta"
img.save(out + ".png")
img.save(out + ".pdf", "PDF", resolution=300)
print("ok", img.size)
