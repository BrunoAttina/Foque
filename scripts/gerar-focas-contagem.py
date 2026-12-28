# Gera as focas paradas da contagem na tela bloqueada, a partir dos GIFs do app.
# uv run --no-project --with pillow python scripts/gerar-focas-contagem.py
from PIL import Image, ImageDraw

DESTINO = 'modules/foco-tela/android/src/main/res/drawable-nodpi'
# O Ninja medita de olhos fechados quando foca; parado, ele encara.
POSES = {'padrao': 'focando', 'bebe': 'focando', 'careca': 'focando', 'ninja': 'parada', 'princesa': 'focando'}

for nome, pose in POSES.items():
    foca = Image.open(f'assets/foque/{nome}/{pose}.gif').convert('RGBA')
    if nome == 'padrao':
        # Tira a bola: acima da testa fica só o que está dentro do círculo da cabeça.
        mascara = Image.new('L', foca.size, 0)
        d = ImageDraw.Draw(mascara)
        d.ellipse((107, 77, 293, 263), fill=255)
        d.rectangle((0, 110, 400, 400), fill=255)
        limpa = Image.new('RGBA', foca.size, (0, 0, 0, 0))
        limpa.paste(foca, (0, 0), mascara)
        foca = limpa
    foca = foca.crop(foca.getchannel('A').getbbox())
    foca.save(f'{DESTINO}/foque_contagem_{nome}.png', optimize=True)
    print(nome, foca.size)
