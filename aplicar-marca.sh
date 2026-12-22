#!/bin/sh
# Genera index.html (inglés), es/index.html, pt/index.html y CNAME.pendiente a partir de marca.conf
# y plantillas/pagina.html. No necesita nada instalado (sh + perl, que macOS trae).
set -eu
cd "$(dirname "$0")"
. ./marca.conf

# Textos que cambian por idioma: en marca.conf van como ES_<nombre> y EN_<nombre>.
TEXTOS="VOLANTA TITULAR BAJADA BOTON PIE DESCRIPCION ALT F_TITULO F_INTRO F_NOMBRE F_APELLIDO F_CARGO F_EMAIL F_EMPRESA F_INDUSTRIA F_ELEGIR F_INDUSTRIAS F_MENSAJE F_ENVIAR F_GRACIAS F_CORREO F_ERROR F_CERRAR F_REQUERIDO F_MAL_CORREO F_EJ_CARGO F_EJ_CORREO C_ROTULO C_1 C_2 C_3"

generar() { # $1 = prefijo de idioma (ES|EN), $2 = archivo de salida
  p=$1
  for v in $TEXTOS; do eval "export $v=\"\$${p}_$v\""; done
  case "$p" in
    EN) IDIOMA=en RUTA="" BASE="" ;;
    ES) IDIOMA=es RUTA="es/" BASE="../" ;;
    PT) IDIOMA=pt RUTA="pt/" BASE="../" ;;
  esac
  # Selector de idiomas: el actual va marcado
  SELECTOR=""
  for l in en es pt; do
    case "$l" in en) destino="${BASE:-./}" ;; *) destino="${BASE}$l/" ;; esac
    rotulo=$(printf '%s' "$l" | tr a-z A-Z)
    if [ "$l" = "$IDIOMA" ]; then SELECTOR="$SELECTOR<a href=\"$destino\" hreflang=\"$l\" lang=\"$l\" aria-current=\"page\">$rotulo</a>"
    else SELECTOR="$SELECTOR<a href=\"$destino\" hreflang=\"$l\" lang=\"$l\">$rotulo</a>"; fi
  done
  F_OPCIONES=$(printf '%s' "$F_INDUSTRIAS" | perl -pe 's{([^|]+)\|?}{<option>$1</option>}g')
  export F_OPCIONES
  export NOMBRE DOMINIO EMAIL FORM_ENDPOINT IDIOMA RUTA BASE SELECTOR
  perl -pe 's/\{\{(\w+)\}\}/exists $ENV{$1} ? $ENV{$1} : die "Falta la variable $1\n"/ge' \
    plantillas/pagina.html > "$2"
  echo "ok  $2"
}

mkdir -p es pt
generar EN index.html
generar ES es/index.html
generar PT pt/index.html

# Si ya existe CNAME (dominio activo) se actualiza; si no, queda como .pendiente
if [ -f CNAME ]; then printf '%s\n' "$DOMINIO" > CNAME; echo "ok  CNAME"
else printf '%s\n' "$DOMINIO" > CNAME.pendiente; echo "ok  CNAME.pendiente (renombrar a CNAME al conectar el dominio)"
fi

case "$EMAIL" in *example.com) echo "AVISO: el correo de contacto sigue siendo el placeholder ($EMAIL)";; esac
[ -n "$FORM_ENDPOINT" ] || echo "AVISO: sin FORM_ENDPOINT el formulario abre el programa de correo del visitante en vez de enviar solo"
