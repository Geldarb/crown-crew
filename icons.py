from PIL import Image, ImageDraw
def icon(size, maskable=False):
    im = Image.new('RGBA', (size, size), (43, 74, 122, 255))
    d = ImageDraw.Draw(im)
    s = size / 512
    pad = 60*s if maskable else 0
    d.ellipse([20*s, 20*s, 492*s, 492*s], fill=(60, 100, 160, 255))
    # crown
    pts = [(110,300),(110,150),(190,230),(256,110),(322,230),(402,150),(402,300)]
    d.polygon([(x*s, y*s) for x,y in pts], fill=(242, 182, 50, 255), outline=(122,74,12,255))
    d.rectangle([110*s, 300*s, 402*s, 350*s], fill=(224, 150, 30, 255))
    for x in (110, 256, 402):
        d.ellipse([(x-22)*s, (128 if x==256 else 168)*s - 22*s, (x+22)*s, (128 if x==256 else 168)*s + 22*s], fill=(214, 51, 47, 255))
    # three peasants heads
    for i, x in enumerate((170, 256, 342)):
        d.ellipse([(x-34)*s, 380*s, (x+34)*s, 448*s], fill=(241, 195, 154, 255))
        d.polygon([((x-46)*s, 392*s), (x*s, 356*s), ((x+46)*s, 392*s)], fill=(216, 178, 90, 255))
        d.rectangle([(x-40)*s, 448*s, (x+40)*s, 500*s], fill=(47, 111, 224, 255))
    return im
icon(192).save('public/icons/icon-192.png')
icon(512).save('public/icons/icon-512.png')
icon(512, True).save('public/icons/icon-maskable-512.png')
icon(180).save('public/icons/apple-touch-icon.png')
