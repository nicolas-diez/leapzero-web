#!/usr/bin/env python3
"""Arma la versión B (igual a la A, pero con el logo "Despegue" animado en el encabezado y en la pestaña) en b/, b/es/ y b/pt/ a partir de las páginas
ya generadas por aplicar-marca.sh. No toca la versión A. Correr después de aplicar-marca.sh."""
import os, re
AQUI = os.path.dirname(os.path.abspath(__file__))
MINI = ('<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><circle class="b-cero" cx="32" cy="25" r="15" fill="none" '
        'stroke="#f7efe0" stroke-width="7.5"/><line class="b-piso" x1="12" y1="56" x2="52" y2="56" stroke="#f6a63a" '
        'stroke-width="5.5" stroke-linecap="round"/></svg>')
for origen, destino, sube in (("index.html", "b/index.html", "../"), ("es/index.html", "b/es/index.html", "../../"),
                              ("pt/index.html", "b/pt/index.html", "../../")):
    h = open(os.path.join(AQUI, origen), encoding="utf-8").read()
    viejo = "../assets/" if origen != "index.html" else "assets/"
    h = re.sub(r'(["\'(])' + re.escape(viejo), r"\1" + sube + "assets/", h)          # los recursos quedan un nivel más arriba
    h, n1 = re.subn(r'<svg class="logo".*?</svg>', MINI, h, count=1, flags=re.S)       # logo del encabezado
    h, n3 = re.subn(r'<link rel="icon"[^>]*>', '<link rel="icon" href="%sb/favicon-b.svg?v=1" type="image/svg+xml">' % sube, h, count=1)
    h, n4 = re.subn(r'(<link rel="stylesheet"[^>]*>)', r'\1\n<link rel="stylesheet" href="%sb/estilos-b.css">' % sube, h, count=1)
    h = h.replace("</head>", '<meta name="robots" content="noindex">\n</head>', 1)     # es una prueba: que no la indexen
    assert (n1, n3, n4) == (1, 1, 1), (origen, n1, n3, n4)
    os.makedirs(os.path.dirname(os.path.join(AQUI, destino)), exist_ok=True)
    open(os.path.join(AQUI, destino), "w", encoding="utf-8").write(h)
    print("ok ", destino)
