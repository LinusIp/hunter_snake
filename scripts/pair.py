"""Puts a concept image and a render side by side: python3 scripts/pair.py concept render out"""
import sys
from PIL import Image, ImageDraw

concept, render, out = sys.argv[1:4]
a = Image.open(concept).convert('RGB')
b = Image.open(render).convert('RGB')
h = 640
a = a.resize((round(a.width * h / a.height), h))
b = b.resize((round(b.width * h / b.height), h))
im = Image.new('RGB', (a.width + b.width + 12, h + 34), '#ffffff')
im.paste(a, (0, 34))
im.paste(b, (a.width + 12, 34))
d = ImageDraw.Draw(im)
d.text((8, 10), 'concept', fill='#333333')
d.text((a.width + 20, 10), 'procedural model', fill='#333333')
im.save(out, quality=82)
