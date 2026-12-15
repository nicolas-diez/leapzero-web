// Todo el JavaScript del sitio: video con menos movimiento y formulario de contacto.
(function () {
  // Quien pidió menos movimiento en su sistema ve la foto fija.
  var video = document.querySelector("video");
  if (video && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    video.removeAttribute("autoplay");
    video.pause();
  }

  var dialogo = document.getElementById("contacto");
  if (!dialogo || !dialogo.showModal) return; // navegador viejo: el botón queda como enlace de correo

  var form = dialogo.querySelector(".contacto-form");
  var estado = dialogo.querySelector(".contacto-estado");
  var d = form.dataset;

  function abrir() { estado.textContent = ""; estado.className = "contacto-estado"; dialogo.showModal(); }

  document.querySelectorAll("[data-abrir-contacto]").forEach(function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); abrir(); });
  });
  if (location.hash === "#contacto") abrir();

  // clic fuera del panel = cerrar
  dialogo.addEventListener("click", function (e) { if (e.target === dialogo) dialogo.close(); });

  // Desplegable propio en lugar del nativo: lista amplia, opción elegida resaltada.
  // Si este script no corre, queda el <select> normal.
  var listaAbierta = null;
  form.querySelectorAll("select").forEach(function (sel) {
    var caja = document.createElement("div"); caja.className = "lista";
    var boton = document.createElement("button");
    boton.type = "button"; boton.className = "lista-boton vacia";
    boton.setAttribute("aria-haspopup", "listbox"); boton.setAttribute("aria-expanded", "false");
    boton.textContent = sel.options[0].textContent;
    var ul = document.createElement("ul");
    ul.className = "lista-opciones"; ul.setAttribute("role", "listbox"); ul.hidden = true;
    Array.prototype.slice.call(sel.options, 1).forEach(function (o) {
      var li = document.createElement("li");
      li.setAttribute("role", "option"); li.tabIndex = -1; li.textContent = o.textContent;
      li.addEventListener("click", function () { elegir(li); });
      ul.appendChild(li);
    });
    function abrir() {
      ul.hidden = false; boton.setAttribute("aria-expanded", "true"); listaAbierta = cerrar;
      (ul.querySelector("[aria-selected=true]") || ul.firstChild).focus();
    }
    function cerrar(volver) {
      ul.hidden = true; boton.setAttribute("aria-expanded", "false"); listaAbierta = null;
      if (volver !== false) boton.focus();
    }
    function elegir(li) {
      ul.querySelectorAll("li").forEach(function (x) { x.removeAttribute("aria-selected"); });
      li.setAttribute("aria-selected", "true");
      sel.value = li.textContent; boton.textContent = li.textContent;
      boton.classList.remove("vacia");
      sel.dispatchEvent(new Event("change"));
      cerrar();
    }
    boton.addEventListener("click", function () { ul.hidden ? abrir() : cerrar(); });
    boton.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); abrir(); }
    });
    ul.addEventListener("keydown", function (e) {
      var li = document.activeElement;
      if (e.key === "ArrowDown") { e.preventDefault(); (li.nextSibling || li).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (li.previousSibling || li).focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(li); }
      else if (e.key === "Tab") { cerrar(false); }
    });
    caja.addEventListener("focusout", function (e) {
      if (caja.contains(e.relatedTarget)) return;
      if (!ul.hidden) cerrar(false);
      sel.dispatchEvent(new Event("blur"));
    });
    form.addEventListener("reset", function () {
      boton.textContent = sel.options[0].textContent; boton.classList.add("vacia");
      ul.querySelectorAll("li").forEach(function (x) { x.removeAttribute("aria-selected"); });
    });
    sel.hidden = true;
    sel.parentNode.insertBefore(caja, sel);
    caja.appendChild(boton); caja.appendChild(ul); caja.appendChild(sel);
    // el <label> que lo envuelve no debe abrir la lista al tocar el texto
    sel.closest("label").addEventListener("click", function (e) { if (e.target === this) e.preventDefault(); });
  });
  // Escape cierra primero la lista y recién después el panel
  dialogo.addEventListener("cancel", function (e) { if (listaAbierta) { e.preventDefault(); listaAbierta(); } });

  // Validación: el error de un campo aparece al salir de él; Enviar se habilita con todo completo.
  var enviar = form.querySelector("button[type=submit]");
  var campos = Array.prototype.slice.call(form.querySelectorAll("input[required], select"));
  function problema(c) {
    if (!c.value.trim()) return d.requerido;
    if (c.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.value.trim())) return d.malCorreo;
    return "";
  }
  function marcar(c) {
    var etiqueta = c.closest("label"), msg = problema(c);
    var aviso = etiqueta.querySelector(".contacto-aviso");
    if (!aviso) { aviso = document.createElement("span"); aviso.className = "contacto-aviso"; etiqueta.appendChild(aviso); }
    aviso.textContent = msg;
    etiqueta.classList.toggle("mal", !!msg);
  }
  function revisar() { enviar.disabled = campos.some(problema); }
  campos.forEach(function (c) {
    c.addEventListener("blur", function () { marcar(c); });
    c.addEventListener("input", function () { if (c.closest("label").classList.contains("mal")) marcar(c); revisar(); });
    c.addEventListener("change", function () { marcar(c); revisar(); });
  });
  form.addEventListener("reset", function () {
    form.querySelectorAll("label.mal").forEach(function (l) { l.classList.remove("mal"); });
    setTimeout(revisar, 0);
  });
  revisar();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    campos.forEach(marcar);
    if (campos.some(problema)) return;
    var f = new FormData(form);
    if (f.get("website")) return; // campo trampa: solo lo completan los bots

    if (!d.endpoint) {
      // Sin servicio de envío: se arma el correo en el programa del visitante.
      var lineas = [];
      form.querySelectorAll("label").forEach(function (l) {
        var campo = l.querySelector("input, select, textarea");
        if (campo && campo.value) lineas.push(l.firstChild.textContent.trim() + ": " + campo.value);
      });
      var cuerpo = lineas.join("\n");
      location.href = "mailto:" + d.email + "?subject=" + encodeURIComponent(d.asunto) +
        "&body=" + encodeURIComponent(cuerpo);
      estado.textContent = d.correo;
      return;
    }

    var boton = enviar;
    boton.disabled = true;
    f.delete("website");
    fetch(d.endpoint, { method: "POST", body: f, headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); })
      .then(function () { form.reset(); estado.textContent = d.gracias; })
      .catch(function () { estado.textContent = d.error; estado.className = "contacto-estado error"; })
      .finally(revisar);
  });
})();

// Cambio de dimensión en "lluvia de código": la escena está dividida en celdas chicas. Por donde
// pasa el mouse (o el dedo) cae una cascada de dígitos y símbolos de arriba hacia abajo; cada celda
// muestra un carácter brillante un instante y al apagarse deja ver el mismo lugar años después.
// Variantes guardadas en /variantes: cristales, telaraña, gotas y humo.
(function () {
  var lienzo = document.querySelector("canvas.futuro"), escena = document.querySelector(".escena");
  if (!lienzo || !escena || !lienzo.getContext) return;
  var COL = 10, FIL = 13, RADIO = 210, RETRASO = 12000, AGUANTE = 7000, PAUSA = 5000;
  var SIGNOS = "0101010123456789ABCDEF<>/{}[]=+*#";
  var ctx = lienzo.getContext("2d"), mascara = document.createElement("canvas"), m = mascara.getContext("2d");
  var img = new Image(), lista = false, w = 0, h = 0, cols = 0, fils = 0;
  var celdas = [], visibles = 1, rematado = false, ultimo = 0, andando = false, despierto = true, espera = true, descanso = false, completo = 0;
  img.onload = function () { lista = true; };
  img.src = lienzo.getAttribute("data-src");

  // Primeros segundos: solo un aura tenue acompaña al mouse, para no molestar mientras se lee.
  // Después el aura se apaga y el mouse pasa a descubrir la otra dimensión.
  var aura = document.querySelector(".aura"), ax = 0, ay = 0, atx = 0, aty = 0, amov = false;
  function auraPaso() {
    ax += (atx - ax) * 0.07; ay += (aty - ay) * 0.07;
    aura.style.transform = "translate(" + ax.toFixed(1) + "px," + ay.toFixed(1) + "px)";
    if (espera && Math.abs(atx - ax) + Math.abs(aty - ay) > 0.3) requestAnimationFrame(auraPaso); else amov = false;
  }
  if (aura) {
    escena.addEventListener("pointermove", function (e) {
      if (!espera || e.pointerType !== "mouse") return;
      var r = aura.parentNode.getBoundingClientRect();
      atx = e.clientX - r.left; aty = e.clientY - r.top;
      if (!aura.classList.contains("activa")) { ax = atx; ay = aty; aura.classList.add("activa"); }
      if (!amov) { amov = true; requestAnimationFrame(auraPaso); }
    });
    escena.addEventListener("pointerleave", function () { aura.classList.remove("activa"); });
  }
  // La espera corre mientras la pestaña está a la vista. Si la persona se va y vuelve, empieza de
  // nuevo: al volver tiene otra vez unos segundos tranquilos antes de que el mouse descubra nada.
  var reloj = 0;
  function arrancar() {
    clearTimeout(reloj); espera = true;
    reloj = setTimeout(function () { espera = false; if (aura) aura.classList.remove("activa"); }, RETRASO);
  }
  if (!document.hidden) arrancar();
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { clearTimeout(reloj); espera = true; } else arrancar();
  });

  function signo() { return SIGNOS.charAt(Math.floor(Math.random() * SIGNOS.length)); }
  function medir() {
    var r = lienzo.getBoundingClientRect(), i, k;
    w = lienzo.width = mascara.width = Math.round(r.width); h = lienzo.height = mascara.height = Math.round(r.height);
    cols = Math.ceil(w / COL); fils = Math.ceil(h / FIL); celdas = [];
    for (k = 0; k < fils; k++) for (i = 0; i < cols; i++)
      celdas.push({ x: i * COL, y: k * FIL, a: 0, obj: 0, desde: 0, s: signo(), v: 0.07 + Math.random() * 0.07,
        // solo cuentan para "ya lo descubrí todo" las celdas que de verdad se ven en pantalla
        vis: r.left + i * COL + COL / 2 > 0 && r.left + i * COL + COL / 2 < innerWidth && r.top + k * FIL + FIL / 2 > 0 && r.top + k * FIL + FIL / 2 < innerHeight });
    visibles = celdas.filter(function (c) { return c.vis; }).length || 1;
  }
  function encender(x, y, radio) {
    var i0 = Math.max(0, Math.floor((x - radio) / COL)), i1 = Math.min(cols - 1, Math.floor((x + radio) / COL));
    var k0 = Math.max(0, Math.floor((y - radio) / FIL)), k1 = Math.min(fils - 1, Math.floor((y + radio) / FIL));
    var i, k, c, salto;
    for (i = i0; i <= i1; i++) {
      salto = Math.floor(Math.random() * 10);                              // cada columna arranca a su tiempo
      for (k = k0; k <= k1; k++) {
        c = celdas[k * cols + i];
        if (c.obj || Math.hypot(c.x + COL / 2 - x, c.y + FIL / 2 - y) > radio) continue;
        c.obj = 1; c.desde = salto + Math.round((k - k0) * 1.05);          // cae de arriba hacia abajo
      }
    }
  }
  function cuadro() {
    var ms = performance.now(), quieto = ms - ultimo > AGUANTE, vivas = 0, llenas = 0, tocadas = 0, i, c, b;
    if (descanso && completo && ms - completo > 3500) quieto = true;
    m.clearRect(0, 0, w, h);
    for (i = 0; i < celdas.length; i++) {
      c = celdas[i];
      if (c.obj && c.vis) tocadas++;
      if (c.obj && quieto && Math.random() < 0.02) c.obj = 0;             // se apagan de a una, al azar
      if (c.obj && c.desde > 0) c.desde--; else if (c.obj) c.a += (1 - c.a) * c.v; else c.a += (0 - c.a) * 0.06;
      if (c.a < 0.01) continue;
      vivas++; if (c.vis && c.a > 0.9) llenas++;
      b = Math.max(0, (c.a - 0.3) / 0.7);                                  // primero el signo, después la imagen
      m.fillStyle = "rgba(0,0,0," + (b * b).toFixed(3) + ")";
      m.fillRect(c.x, c.y, COL, FIL);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    if (lista && vivas) {
      ctx.drawImage(mascara, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      var e = Math.max(w / img.width, h / img.height), iw = img.width * e, ih = img.height * e;
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      ctx.globalCompositeOperation = "source-over";
      ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (i = 0; i < celdas.length; i++) {
        c = celdas[i];
        if (c.a < 0.02 || c.a > 0.97) continue;
        if (Math.random() < 0.12) c.s = signo();
        b = Math.sin(Math.PI * c.a);
        ctx.fillStyle = c.a < 0.25 && c.obj ? "rgba(240,252,255," + Math.min(1, c.a * 6).toFixed(3) + ")"   // la cabeza, casi blanca
                                           : "rgba(120,215,255," + (b * 0.85).toFixed(3) + ")";
        ctx.fillText(c.s, c.x + COL / 2, c.y + FIL / 2);
      }
    }
    // Con casi todo descubierto, lo que falta se completa solo: no hay que cazar cada rincón.
    if (!descanso && !rematado && !quieto && tocadas >= visibles * 0.8) {
      rematado = true;
      celdas.forEach(function (c) { if (!c.obj) { c.obj = 1; c.desde = Math.floor(Math.random() * 40); } });
    }
    if (!vivas) rematado = false;
    if (!descanso && llenas >= visibles * 0.97) { descanso = true; despierto = false; completo = ms; }
    if (descanso && completo && !vivas && ms - completo > 2600) {
      completo = 0;
      setTimeout(function () { descanso = false; despierto = true; }, PAUSA);
    }
    if (vivas || ms - ultimo < AGUANTE + 500 || (descanso && completo)) requestAnimationFrame(cuadro); else andando = false;
  }
  function tocar(e, radio) {
    if (!despierto || espera) return;
    if (!w) medir();
    var r = lienzo.getBoundingClientRect();
    ultimo = performance.now();
    encender(e.clientX - r.left, e.clientY - r.top, radio);
    if (!andando) { andando = true; requestAnimationFrame(cuadro); }
  }
  escena.addEventListener("pointermove", function (e) { tocar(e, RADIO); });
  escena.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" && !e.target.closest("a, button")) tocar(e, RADIO * 1.3);
  });
  // Si cambia el tamaño real del lienzo se rearman las celdas; si no cambió, no se toca nada.
  addEventListener("resize", function () {
    if (!w) return;
    var r = lienzo.getBoundingClientRect();
    if (Math.round(r.width) !== w || Math.round(r.height) !== h) medir();
  });
})();
