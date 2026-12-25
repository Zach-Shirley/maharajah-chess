from PIL import Image
s=Image.new('RGB',(1400,850))
for n,sz,at in (('hero',(960,540),(0,0)),('hero-tall',(405,540),(970,0)),('icon',(300,300),(0,545))): s.paste(Image.open(f'art/out/{n}.png').convert('RGB').resize(sz),at)
s.paste(Image.open('src/assets/board.webp').resize((300,300)),(310,545))
p=Image.open('src/assets/pieces/maharajah-white.webp').convert('RGBA')
for sz,x,y in ((200,330,560),(48,540,700),(48,580,740)): k=p.resize((sz,sz)); s.paste(k,(x,y),k)
s.save('art/out/sheet.jpg')
