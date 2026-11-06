from PIL import Image, ImageDraw

S = 256
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
# rounded gradient-ish square
for i in range(S):
    t = i / S
    c = (int(37 * (1 - t) + 14 * t), int(211 * (1 - t) + 165 * t), int(102 * (1 - t) + 233 * t), 255)
    d.line([(0, i), (S, i)], fill=c)
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=56, fill=255)
img.putalpha(mask)
# chat bubble
d = ImageDraw.Draw(img)
d.rounded_rectangle([46, 52, 210, 170], radius=40, fill=(255, 255, 255, 255))
d.polygon([(80, 160), (70, 210), (120, 165)], fill=(255, 255, 255, 255))
# robot eyes
for x in (100, 156):
    d.ellipse([x - 14, 96, x + 14, 124], fill=(11, 18, 32, 255))
img.save("icon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("icon.ico written")
