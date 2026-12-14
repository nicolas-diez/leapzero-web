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

// Malla sutil sobre toda la escena: un tejido que se curva hacia el mouse.
// En prueba: solo se activa abriendo el archivo local o agregando ?lente a la dirección.
(function () {
  var lienzo = document.querySelector("canvas.malla"), escena = document.querySelector(".escena");
  if (!lienzo || !escena || !lienzo.getContext) return;
  if (location.protocol !== "file:" && location.search.indexOf("lente") < 0) return;
  if (!matchMedia("(hover: hover)").matches) return;
  var quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = lienzo.getContext("2d"), w = 0, h = 0;
  var x = 0, y = 0, tx = 0, ty = 0, dentro = false, andando = false, fuerza = 0;
  var PASO = 46, TRAMO = 23, RADIO = 240;
  function medir() {
    var r = lienzo.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    lienzo.width = w * d; lienzo.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  // Cada punto se corre hacia el mouse (pozo) y ondula apenas con el tiempo.
  function punto(px, py, t) {
    var dx = px - x, dy = py - y, c = Math.exp(-(dx * dx + dy * dy) / (RADIO * RADIO));
    var k = 0.42 * c * fuerza;
    return [px - dx * k + Math.sin(py * 0.012 + t) * 2.2, py - dy * k + Math.cos(px * 0.011 + t * 0.8) * 2.2, c * fuerza];
  }
  function linea(x0, y0, x1, y1, t) {
    var n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / TRAMO), a = punto(x0, y0, t), b, i;
    for (i = 1; i <= n; i++) {
      b = punto(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t);
      ctx.strokeStyle = "rgba(175,228,255," + (0.05 + 0.3 * (a[2] + b[2]) / 2).toFixed(3) + ")";
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      a = b;
    }
  }
  function cuadro(ms) {
    var t = quieto ? 0 : ms / 1400, i;
    x += (tx - x) * 0.12; y += (ty - y) * 0.12;
    fuerza += ((dentro ? 1 : 0) - fuerza) * 0.06;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    for (i = -PASO; i <= w + PASO; i += PASO) linea(i, -PASO, i, h + PASO, t);
    for (i = -PASO; i <= h + PASO; i += PASO) linea(-PASO, i, w + PASO, i, t);
    if (dentro || fuerza > 0.01) requestAnimationFrame(cuadro); else andando = false;
  }
  escena.addEventListener("pointermove", function (e) {
    var r = lienzo.getBoundingClientRect();
    tx = e.clientX - r.left; ty = e.clientY - r.top;
    if (!dentro) { dentro = true; if (!w) medir(); if (fuerza < 0.01) { x = tx; y = ty; } lienzo.classList.add("activa"); }
    if (!andando) { andando = true; requestAnimationFrame(cuadro); }
  });
  escena.addEventListener("pointerleave", function () { dentro = false; lienzo.classList.remove("activa"); });
  addEventListener("resize", medir);
})();
