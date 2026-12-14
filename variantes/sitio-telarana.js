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

// Cambio de dimensión en "telaraña de agua": hay nodos sueltos por toda la escena. Por donde pasa
// el mouse (o el dedo) se teje una tela de hilos curvos entre nodos vecinos: el mismo lugar años
// después asoma primero por los hilos y después cada hilo se ensancha hasta cerrar la tela.
// Variantes guardadas en /variantes: cristales (facetas), gotas y humo.
(function () {
  var lienzo = document.querySelector("canvas.futuro"), escena = document.querySelector(".escena");
  if (!lienzo || !escena || !lienzo.getContext) return;
  var DENSIDAD = 3400, GOTA = 104, RADIO = 175, ENLACE = 125, RETRASO = 7000, AGUANTE = 4000, PAUSA = 5000;
  var AMPLITUD = 7, LONGITUD = 26, VELOCIDAD = 3.2;
  var ctx = lienzo.getContext("2d"), mascara = document.createElement("canvas"), m = mascara.getContext("2d");
  var img = new Image(), lista = false, w = 0, h = 0, mx = -9999, my = -9999, energia = 0;
  var nodos = [], ultimo = 0, andando = false, despierto = false, descanso = false, completo = 0;
  img.onload = function () { lista = true; };
  img.src = lienzo.getAttribute("data-src");

  // Primeros segundos: solo un aura tenue acompaña al mouse, para no molestar mientras se lee.
  // Después el aura se apaga y el mouse pasa a descubrir la otra dimensión.
  var aura = document.querySelector(".aura"), ax = 0, ay = 0, atx = 0, aty = 0, amov = false;
  function auraPaso() {
    ax += (atx - ax) * 0.07; ay += (aty - ay) * 0.07;
    aura.style.transform = "translate(" + ax.toFixed(1) + "px," + ay.toFixed(1) + "px)";
    if (!despierto && Math.abs(atx - ax) + Math.abs(aty - ay) > 0.3) requestAnimationFrame(auraPaso); else amov = false;
  }
  if (aura) {
    escena.addEventListener("pointermove", function (e) {
      if (despierto || descanso || e.pointerType !== "mouse") return;
      var r = aura.parentNode.getBoundingClientRect();
      atx = e.clientX - r.left; aty = e.clientY - r.top;
      if (!aura.classList.contains("activa")) { ax = atx; ay = aty; aura.classList.add("activa"); }
      if (!amov) { amov = true; requestAnimationFrame(auraPaso); }
    });
    escena.addEventListener("pointerleave", function () { aura.classList.remove("activa"); });
  }
  setTimeout(function () { despierto = true; if (aura) aura.classList.remove("activa"); }, RETRASO);

  function medir() {
    var r = lienzo.getBoundingClientRect(), n, i;
    w = lienzo.width = mascara.width = Math.round(r.width); h = lienzo.height = mascara.height = Math.round(r.height);
    nodos = [];
    n = Math.round(w * h / DENSIDAD);
    for (i = 0; i < n; i++) nodos.push({ bx: Math.random() * w, by: Math.random() * h, x: 0, y: 0, a: 0, obj: 0, desde: 0,
      fase: Math.random() * 6.28, vel: 0.15 + Math.random() * 0.35, amp: 3 + Math.random() * 7, t: 0.8 + Math.random() * 0.5 });
  }
  function mojar(x, y, radio) {
    nodos.forEach(function (n) {
      var d = Math.hypot(n.bx - x, n.by - y);
      if (d < radio && !n.obj) { n.obj = 1; n.desde = Math.round(d / 7); }   // el agua avanza desde el cursor
    });
  }
  function cuadro() {
    var ms = performance.now(), t = ms / 1000, quieto = ms - ultimo > AGUANTE, vivos = [], llenos = 0, i, k, n, o, dd, dx, dy, onda, g, r, al;
    if (descanso && completo && ms - completo > 2600) quieto = true;
    energia += ((ms - ultimo < 600 ? 1 : 0) - energia) * 0.05;
    for (i = 0; i < nodos.length; i++) {
      n = nodos[i];
      if (n.obj && quieto && Math.random() < 0.03) n.obj = 0;          // se secan de a uno, al azar
      if (n.obj && n.desde > 0) n.desde--; else if (n.obj) n.a += (1 - n.a) * 0.035; else n.a += (0 - n.a) * 0.05;
      if (n.a < 0.01) continue;
      n.x = n.bx + Math.sin(t * n.vel + n.fase) * n.amp;
      n.y = n.by + Math.cos(t * n.vel * 0.8 + n.fase) * n.amp;
      dx = n.x - mx; dy = n.y - my; dd = Math.sqrt(dx * dx + dy * dy);
      if (energia > 0.02 && dd > 0.001 && dd < 300) {                    // onda de agua: anillos que salen del cursor
        onda = Math.sin(dd / LONGITUD - t * VELOCIDAD) * AMPLITUD * Math.pow(1 - dd / 300, 2) * energia;
        n.x += dx / dd * onda; n.y += dy / dd * onda;
      }
      vivos.push(n);
      if (n.a > 0.9) llenos++;
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    if (lista && vivos.length) {
      // Pares de nodos vecinos: son los hilos de la tela.
      var hilos = [], q, cx, cy, an;
      for (i = 0; i < vivos.length; i++) {
        n = vivos[i];
        for (k = i + 1; k < vivos.length; k++) {
          o = vivos[k]; dx = o.x - n.x; dy = o.y - n.y;
          if (dx > ENLACE || dx < -ENLACE || dy > ENLACE || dy < -ENLACE) continue;
          dd = Math.sqrt(dx * dx + dy * dy); if (dd > ENLACE) continue;
          r = Math.sin(n.fase + o.fase + t * 0.4) * 0.22;                   // la panza del hilo respira
          hilos.push({ n: n, o: o, g: Math.min(n.a, o.a), cx: (n.x + o.x) / 2 - dy * r, cy: (n.y + o.y) / 2 + dx * r });
        }
      }
      // Máscara: el futuro asoma primero por los hilos finos y después el hilo se ensancha hasta cerrar la tela.
      m.clearRect(0, 0, w, h);
      m.lineCap = "round"; m.lineJoin = "round";
      for (k = 0; k < 2; k++) {
        for (i = 0; i < hilos.length; i++) {
          q = hilos[i]; an = Math.max(0, (q.g - 0.4) / 0.6);
          m.lineWidth = (1.6 + 92 * an * an) * (k ? 1 : 1.5);
          m.strokeStyle = "rgba(0,0,0," + (k ? Math.min(1, q.g * 1.6) : 0.3 * q.g).toFixed(3) + ")";
          m.beginPath(); m.moveTo(q.n.x, q.n.y); m.quadraticCurveTo(q.cx, q.cy, q.o.x, q.o.y); m.stroke();
        }
      }
      ctx.drawImage(mascara, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      var e = Math.max(w / img.width, h / img.height), iw = img.width * e, ih = img.height * e;
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      ctx.globalCompositeOperation = "lighter";                           // los hilos de luz, encima
      ctx.lineWidth = 0.9; ctx.lineCap = "round";
      for (i = 0; i < hilos.length; i++) {
        q = hilos[i]; al = (0.16 + 0.7 * Math.sin(Math.PI * Math.min(1, q.g * 1.15))) * Math.min(1, q.g * 3);
        if (al < 0.01) continue;
        ctx.strokeStyle = "rgba(200,235,255," + al.toFixed(3) + ")";
        ctx.beginPath(); ctx.moveTo(q.n.x, q.n.y); ctx.quadraticCurveTo(q.cx, q.cy, q.o.x, q.o.y); ctx.stroke();
      }
      for (i = 0; i < vivos.length; i++) {
        n = vivos[i]; al = (0.3 + 0.7 * Math.sin(Math.PI * n.a)) * Math.min(1, n.a * 3);
        ctx.fillStyle = "rgba(225,245,255," + al.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(n.x, n.y, 1.5, 0, 6.28); ctx.fill();
      }
    }
    if (!descanso && nodos.length && llenos >= nodos.length * 0.94) { descanso = true; despierto = false; completo = ms; }
    if (descanso && completo && !vivos.length && ms - completo > 2600) {
      completo = 0;
      setTimeout(function () { descanso = false; despierto = true; }, PAUSA);
    }
    if (vivos.length || ms - ultimo < AGUANTE + 500 || (descanso && completo)) requestAnimationFrame(cuadro); else andando = false;
  }
  function tocar(e, radio) {
    if (!despierto) return;
    if (!w) medir();
    var r = lienzo.getBoundingClientRect();
    ultimo = performance.now();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    mojar(mx, my, radio);
    if (!andando) { andando = true; requestAnimationFrame(cuadro); }
  }
  escena.addEventListener("pointermove", function (e) { tocar(e, RADIO); });
  escena.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" && !e.target.closest("a, button")) tocar(e, RADIO * 1.3);
  });
  // Si cambia el tamaño real del lienzo se rearman los nodos; si no cambió, no se toca nada.
  addEventListener("resize", function () {
    if (!w) return;
    var r = lienzo.getBoundingClientRect();
    if (Math.round(r.width) !== w || Math.round(r.height) !== h) medir();
  });
})();
