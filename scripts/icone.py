"""Gera os ícones do app: porta de masmorra aberta e, no escuro, a cabeça do robô do Android com olhos de bravo
(a IA que mestra o jogo).

O robô do Android é reproduzido ou modificado a partir de trabalho criado e compartilhado pelo Google e usado
conforme a licença Creative Commons 3.0 Attribution (a frase de atribuição está na Config do app e no README).

Uso: python3 scripts/icone.py   (precisa do Pillow: pip install pillow)
Regrava icon.png, os ícones adaptáveis do Android, o splash e o favicon em assets/images/.
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'assets' / 'images'
N = 1024   # tamanho final
SS = 2     # superamostragem: desenha 2x maior e reduz (sem serrilhado)


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def radial(S, centro, raio, paradas):
    """Gradiente radial (paradas = [(0..1, rgb), ...]) desenhado com círculos concêntricos."""
    img = Image.new('RGB', (S, S), paradas[-1][1])
    d = ImageDraw.Draw(img)
    for k in range(240, -1, -1):
        t = k / 240
        cor = paradas[-1][1]
        for (t0, c0), (t1, c1) in zip(paradas, paradas[1:]):
            if t0 <= t <= t1:
                cor = mix(c0, c1, (t - t0) / (t1 - t0 or 1))
                break
        r = raio * t
        d.ellipse([centro[0] - r, centro[1] - r, centro[0] + r, centro[1] + r], fill=cor)
    return img


def halo(S, centro, raio, cor, alfa, blur):
    g = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse([centro[0] - raio, centro[1] - raio, centro[0] + raio, centro[1] + raio], fill=cor + (alfa,))
    return g.filter(ImageFilter.GaussianBlur(blur))


def parede(S):
    random.seed(3)
    img = Image.new('RGB', (S, S), (22, 20, 19))
    d = ImageDraw.Draw(img)
    alt, larg, junta = S // 12, S // 6, S * 0.003
    for lin, y in enumerate(range(0, S, alt)):
        off = (larg // 2) * (lin % 2)
        for x in range(-larg, S + larg, larg):
            c = random.randint(40, 58)
            d.rectangle([x + off + junta, y + junta, x + off + larg - junta, y + alt - junta], fill=(c, c - 3, c - 6))
    return img


def geometria(S, e):
    """Medidas da cena; `e` encolhe tudo para o centro (a porta continua indo até o chão)."""
    return {
        'cx': S / 2,
        'r': S * 0.22 * e,              # meia largura do vão
        'topo': S / 2 - S * 0.10 * e,   # onde começa o semicírculo
        'pedra': S * 0.075 * e,         # espessura das pedras do arco
        'cabeca': (S / 2, S / 2 + S * 0.2 * e),   # meio da base reta da cabeça
        'raio': S * 0.165 * e,                     # raio da cúpula
        'tochas': [(S / 2 + lado * S * 0.36 * e, S / 2 + S * 0.02 * e) for lado in (-1, 1)],
        'e': e,
    }


def mascara_vao(S, g, extra=0.0):
    m = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(m)
    r = g['r'] + extra
    d.rectangle([g['cx'] - r, g['topo'], g['cx'] + r, S], fill=255)
    d.ellipse([g['cx'] - r, g['topo'] - r, g['cx'] + r, g['topo'] + r], fill=255)
    return m


def forma_cabeca(S, g, antenas=True):
    """Máscara da cabeça do robô: cúpula (meio círculo) com as duas antenas."""
    (cx, cy), R = g['cabeca'], g['raio']
    m = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(m)
    d.pieslice([cx - R, cy - R, cx + R, cy + R], 180, 360, fill=255)
    if antenas:
        larg = R * 0.07
        for lado in (-1, 1):
            a = math.radians(58)
            x0, y0 = cx + lado * R * math.cos(a), cy - R * math.sin(a)
            x1, y1 = x0 + lado * R * 0.33 * math.sin(math.radians(28)), y0 - R * 0.33 * math.cos(math.radians(28))
            d.line([(x0, y0), (x1, y1)], fill=255, width=int(larg))
            d.ellipse([x1 - larg / 2, y1 - larg / 2, x1 + larg / 2, y1 + larg / 2], fill=255)
    return m


def forma_olhos(S, g):
    """Olhos de bravo: círculos cortados por uma linha que desce para o meio (sobrancelha franzida)."""
    (cx, cy), R = g['cabeca'], g['raio']
    m = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(m)
    er = R * 0.13
    for lado in (-1, 1):
        ex, ey = cx + lado * R * 0.42, cy - R * 0.42
        d.ellipse([ex - er, ey - er, ex + er, ey + er], fill=255)
        fora = (ex + lado * er * 1.6, ey - er * 0.95)   # canto de fora, mais alto
        dentro = (ex - lado * er * 1.6, ey + er * 0.2)  # canto de dentro, mais baixo
        d.polygon([fora, dentro, (dentro[0], ey - er * 3), (fora[0], ey - er * 3)], fill=0)
    return m


def robo(S, g, img):
    """Cabeça verde escura quase sumindo no breu; só os olhos brilham."""
    (cx, cy), R = g['cabeca'], g['raio']
    verde = Image.new('RGB', (S, S), (0, 0, 0))
    dv = ImageDraw.Draw(verde)
    topo, base = cy - R * 1.4, cy
    for k in range(120):  # mais clara em cima (luz das tochas), some no escuro embaixo
        t = k / 119
        y0 = topo + (base - topo) * t
        dv.rectangle([0, y0, S, y0 + (base - topo) / 119 + 1], fill=mix((70, 98, 30), (10, 14, 7), t ** 0.8))
    alfa = forma_cabeca(S, g).point(lambda v: int(v * 0.85))
    img.paste(verde, (0, 0), alfa)
    olhos = forma_olhos(S, g)
    brilho = Image.new('RGBA', (S, S), (150, 255, 110, 0))
    brilho.putalpha(olhos.filter(ImageFilter.GaussianBlur(R * 0.12)).point(lambda v: min(255, v * 2)))
    img.alpha_composite(brilho)
    img.alpha_composite(halo(S, (cx, cy - R * 0.42), R * 0.75, (120, 255, 90), 45, R * 0.25))
    img.paste((236, 255, 214), (0, 0), olhos)


def tocha(S, g, img, x, y):
    e = g['e']
    img.alpha_composite(halo(S, (x, y - S * 0.06 * e), S * 0.13 * e, (255, 140, 40), 140, S * 0.045 * e))
    d = ImageDraw.Draw(img)
    d.polygon([(x - S * 0.022 * e, y), (x + S * 0.022 * e, y), (x + S * 0.011 * e, y + S * 0.13 * e), (x - S * 0.011 * e, y + S * 0.13 * e)], fill=(62, 40, 26))
    d.rectangle([x - S * 0.028 * e, y - S * 0.006 * e, x + S * 0.028 * e, y + S * 0.012 * e], fill=(95, 70, 45))
    for rx, cor in ((S * 0.032 * e, (255, 128, 28)), (S * 0.017 * e, (255, 226, 130))):  # chama em gota
        base = y - S * 0.004 * e
        d.ellipse([x - rx, base - 2 * rx, x + rx, base], fill=cor)
        d.polygon([(x - rx * 0.96, base - rx * 1.25), (x, base - rx * 3.4), (x + rx * 0.96, base - rx * 1.25)], fill=cor)


def cena(S, e):
    g = geometria(S, e)
    img = parede(S).convert('RGBA')
    d = ImageDraw.Draw(img)
    cx, r, topo, p = g['cx'], g['r'], g['topo'], g['pedra']
    junta = max(2, int(S * 0.004))
    random.seed(11)
    pedras = 11
    for i in range(pedras):  # pedras do arco
        a0, a1 = math.pi + i * math.pi / pedras, math.pi + (i + 1) * math.pi / pedras
        pts = [(cx + (r + p) * math.cos(a), topo + (r + p) * math.sin(a)) for a in (a0, a1)]
        pts += [(cx + r * math.cos(a), topo + r * math.sin(a)) for a in (a1, a0)]
        c = random.randint(78, 100)
        d.polygon(pts, fill=(c, c - 4, c - 8), outline=(18, 16, 15), width=junta)
    for lado in (-1, 1):  # pedras das laterais, até o chão
        y = topo
        while y < S:
            c = random.randint(78, 100)
            x0, x1 = sorted([cx + lado * r, cx + lado * (r + p)])
            d.rectangle([x0, y, x1, y + S * 0.1 * e], fill=(c, c - 4, c - 8), outline=(18, 16, 15), width=junta)
            y += S * 0.1 * e
    # escuridão do vão, quase preta; um fio de luz verde dos olhos e os degraus mal aparecem
    ox, oy = g['cabeca']
    vao = radial(S, (ox, oy - g['raio'] * 0.4), S * 0.5 * e, [(0, (24, 34, 18)), (0.35, (12, 13, 10)), (1, (4, 4, 4))])
    dv = ImageDraw.Draw(vao)
    for k in range(6):
        y = oy + S * 0.03 * e + (k ** 1.45) * S * 0.02 * e
        dv.line([(cx - r, y), (cx + r, y)], fill=(26, 22, 18), width=junta)
    img.paste(vao, (0, 0), mascara_vao(S, g))
    borda = ImageChops.subtract(mascara_vao(S, g, S * 0.012 * e), mascara_vao(S, g))  # luz quente na borda do arco
    img.paste((150, 70, 30), (0, 0), borda.filter(ImageFilter.GaussianBlur(S * 0.004)))
    robo(S, g, img)
    for x, y in g['tochas']:
        tocha(S, g, img, x, y)
    return img


def vinheta(img, forca):
    m = Image.radial_gradient('L').resize(img.size).point(lambda v: int(min(255, v * 1.2) * forca))
    return Image.composite(Image.new('RGBA', img.size, (0, 0, 0, 255)), img, m)


def reduzir(img):
    return img.resize((N, N), Image.LANCZOS)


def monocromatico(S, e):
    """Silhueta branca para o ícone temático do Android: arco com o vão vazado e a cabeça do robô dentro."""
    g = geometria(S, e)
    m = Image.new('L', (S, S), 0)
    m.paste(255, (0, 0), mascara_vao(S, g, g['pedra']))
    m.paste(0, (0, 0), mascara_vao(S, g))
    m.paste(255, (0, 0), forma_cabeca(S, g))
    m.paste(0, (0, 0), forma_olhos(S, g))
    img = Image.new('RGBA', (S, S), (255, 255, 255, 0))
    img.putalpha(m)
    return img


def main():
    S = N * SS
    icone = reduzir(vinheta(cena(S, 1.0), 0.55))
    icone.convert('RGB').save(SAIDA / 'icon.png')
    icone.convert('RGB').resize((48, 48), Image.LANCZOS).save(SAIDA / 'favicon.png')

    # Android adaptável: parede no fundo; na frente a cena encolhida para caber na área segura (~61% central).
    reduzir(parede(S)).save(SAIDA / 'android-icon-background.png')
    reduzir(vinheta(cena(S, 0.72), 0.4)).save(SAIDA / 'android-icon-foreground.png')
    reduzir(monocromatico(S, 0.72)).save(SAIDA / 'android-icon-monochrome.png')

    # Splash: a cena num círculo que some nas bordas, sobre o fundo escuro do app.
    splash = cena(S, 0.9)
    splash.putalpha(Image.radial_gradient('L').resize((S, S)).point(lambda v: 255 if v < 110 else max(0, int(255 - (v - 110) * 4.25))))
    reduzir(splash).save(SAIDA / 'splash-icon.png')
    print('ícones gerados em', SAIDA)


if __name__ == '__main__':
    main()
