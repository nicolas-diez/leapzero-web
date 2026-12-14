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

// Cambio de dimensión en cristales: la escena está partida en facetas, como un diamante.
// Por donde pasa el mouse (o el dedo) las facetas se encienden con un destello y dejan ver
// el mismo lugar años después. Al revelar todo, vuelve sola a la original y descansa.
(function () {
  var lienzo = document.querySelector("canvas.futuro"), escena = document.querySelector(".escena");
  if (!lienzo || !escena || !lienzo.getContext) return;
  var LADO = 64, RADIO = 170, RETRASO = 7000, AGUANTE = 4000, PAUSA = 5000;
  var ctx = lienzo.getContext("2d"), img = new Image(), lista = false, w = 0, h = 0;
  var facetas = [], ultimo = 0, andando = false, despierto = false, descanso = false, completo = 0;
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
    var r = lienzo.getBoundingClientRect(), cols, filas, p = [], f, c, q;
    w = lienzo.width = Math.round(r.width); h = lienzo.height = Math.round(r.height);
    cols = Math.ceil(w / LADO) + 2; filas = Math.ceil(h / LADO) + 2;
    for (f = 0; f <= filas; f++) for (p[f] = [], c = 0; c <= cols; c++)
      p[f][c] = [(c - 0.5) * LADO + (Math.random() - 0.5) * LADO * 0.7, (f - 0.5) * LADO + (Math.random() - 0.5) * LADO * 0.7];
    facetas = [];
    function faceta(a, b, d) { facetas.push({ p: [a, b, d], x: (a[0] + b[0] + d[0]) / 3, y: (a[1] + b[1] + d[1]) / 3, a: 0, obj: 0, desde: 0 }); }
    for (f = 0; f < filas; f++) for (c = 0; c < cols; c++) {
      q = [p[f][c], p[f][c + 1], p[f + 1][c + 1], p[f + 1][c]];
      if (Math.random() < 0.5) { faceta(q[0], q[1], q[2]); faceta(q[0], q[2], q[3]); }
      else { faceta(q[0], q[1], q[3]); faceta(q[1], q[2], q[3]); }
    }
  }
  function trazo(f) { ctx.beginPath(); ctx.moveTo(f.p[0][0], f.p[0][1]); ctx.lineTo(f.p[1][0], f.p[1][1]); ctx.lineTo(f.p[2][0], f.p[2][1]); ctx.closePath(); }
  function encender(x, y, radio, ahora) {
    facetas.forEach(function (f) {
      var d = Math.hypot(f.x - x, f.y - y);
      if (d < radio && !f.obj) { f.obj = 1; f.desde = Math.round(d / 9); }   // se propaga en cascada desde el cursor
    });
  }
  function cuadro() {
    var ms = performance.now();   // mismo reloj que usa "ultimo"
    var vivas = 0, llenas = 0, quieto = ms - ultimo > AGUANTE, i, f, g;
    if (descanso && completo && ms - completo > 2600) quieto = true;
    for (i = 0; i < facetas.length; i++) {
      f = facetas[i];
      if (f.obj && quieto && Math.random() < 0.035) f.obj = 0;     // se apagan de a una, al azar
      if (f.obj && f.desde > 0) f.desde--;                         // espera su turno en la cascada (en cuadros)
      else if (f.obj) f.a += (1 - f.a) * 0.13; else f.a += (0 - f.a) * 0.07;
      if (f.a > 0.01) vivas++;
      if (f.a > 0.9) llenas++;
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    if (lista && vivas) {
      for (i = 0; i < facetas.length; i++) { f = facetas[i]; if (f.a > 0.01) { trazo(f); ctx.fillStyle = "rgba(0,0,0," + f.a.toFixed(3) + ")"; ctx.fill(); } }
      ctx.globalCompositeOperation = "source-in";
      var e = Math.max(w / img.width, h / img.height), iw = img.width * e, ih = img.height * e;
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      ctx.globalCompositeOperation = "lighter";      // destello de cristal mientras la faceta cambia
      ctx.lineWidth = 1;
      for (i = 0; i < facetas.length; i++) {
        f = facetas[i]; if (f.a < 0.02) continue;
        g = Math.sin(Math.PI * f.a);
        trazo(f);
        if (g > 0.03) { ctx.fillStyle = "rgba(190,230,255," + (0.42 * g).toFixed(3) + ")"; ctx.fill(); }
        ctx.strokeStyle = "rgba(255,255,255," + (0.07 * f.a + 0.75 * g).toFixed(3) + ")"; ctx.stroke();
      }
    }
    if (!descanso && facetas.length && llenas >= facetas.length * 0.94) { descanso = true; despierto = false; completo = ms; }
    if (descanso && completo && !vivas && ms - completo > 2600) {
      completo = 0;
      setTimeout(function () { descanso = false; despierto = true; }, PAUSA);
    }
    if (vivas || ms - ultimo < AGUANTE + 500 || (descanso && completo)) requestAnimationFrame(cuadro); else andando = false;
  }
  function tocar(e, radio) {
    if (!despierto) return;
    if (!w) medir();
    var r = lienzo.getBoundingClientRect();
    ultimo = performance.now();
    encender(e.clientX - r.left, e.clientY - r.top, radio, ultimo);
    if (!andando) { andando = true; requestAnimationFrame(cuadro); }
  }
  escena.addEventListener("pointermove", function (e) { tocar(e, RADIO); });
  escena.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" && !e.target.closest("a, button")) tocar(e, RADIO * 1.3);
  });
  // Si cambia el tamaño real del lienzo se rearman las facetas; si no cambió, no se toca nada.
  addEventListener("resize", function () {
    if (!w) return;
    var r = lienzo.getBoundingClientRect();
    if (Math.round(r.width) !== w || Math.round(r.height) !== h) medir();
  });
})();
