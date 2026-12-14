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

// El futuro se va descubriendo como humo: por donde pasa el mouse nacen volutas que se
// expanden y dejan ver la escena de años después; luego se disipan y vuelve la original.
(function () {
  var lienzo = document.querySelector("canvas.futuro"), escena = document.querySelector(".escena");
  if (!lienzo || !escena || !lienzo.getContext) return;
  var CADA = 20, BORRA = 0.05, AGUANTE = 4000, ESPERA = 22000, MAX = 70;
  var ctx = lienzo.getContext("2d"), mascara = document.createElement("canvas"), m = mascara.getContext("2d");
  var img = new Image(), lista = false, w = 0, h = 0, ux = null, uy = null, ultimo = 0, andando = false, cuadros = 0;
  var volutas = [], sellos = [];
  // Cuando se llega a revelar casi todo, la escena vuelve sola a la original y el efecto
  // descansa PAUSA ms antes de volver a responder.
  var PAUSA = 5000, descanso = false, vuelve = 0, muestra = document.createElement("canvas"), mm;
  muestra.width = 32; muestra.height = 18; mm = muestra.getContext("2d", { willReadFrequently: true });
  img.onload = function () { lista = true; };
  img.src = lienzo.getAttribute("data-src");
  // Sellos irregulares: varias manchas blandas superpuestas, como una bocanada de humo.
  function crearSello() {
    var c = document.createElement("canvas"), g = c.getContext("2d"), i, x, y, r, gr;
    c.width = c.height = 160;
    for (i = 0; i < 16; i++) {
      x = 80 + (Math.random() - 0.5) * 80; y = 80 + (Math.random() - 0.5) * 80; r = 18 + Math.random() * 26;
      gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(0,0,0,.3)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return c;
  }
  for (var s = 0; s < 4; s++) sellos.push(crearSello());
  function medir() {
    var r = lienzo.getBoundingClientRect();
    w = lienzo.width = mascara.width = Math.round(r.width);
    h = lienzo.height = mascara.height = Math.round(r.height);
  }
  function nacer(x, y) {
    if (volutas.length >= MAX) volutas.shift();
    volutas.push({ x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 50, t: 70 + Math.random() * 50,
      vx: (Math.random() - 0.6) * 0.5, vy: -0.15 - Math.random() * 0.4, giro: Math.random() * 6.28, vida: 1, sello: sellos[(Math.random() * 4) | 0] });
  }
  function cuadro(ms) {
    var i, v;
    // Mientras el mouse se mueve no se borra nada: lo descubierto queda. Recién se disipa
    // tras AGUANTE ms de quietud, o cuando ya se reveló todo.
    if (++cuadros % CADA === 0 && ms - ultimo > AGUANTE) {
      m.globalCompositeOperation = "destination-out";
      m.fillStyle = "rgba(0,0,0," + BORRA + ")"; m.fillRect(0, 0, w, h);
      m.globalCompositeOperation = "source-over";
    }
    for (i = volutas.length - 1; i >= 0; i--) {   // cada voluta crece, deriva y va abriendo la escena
      v = volutas[i];
      v.t += 1.5; v.x += v.vx; v.y += v.vy; v.giro += 0.004; v.vida -= 0.012;
      if (v.vida <= 0) { volutas.splice(i, 1); continue; }
      m.save(); m.translate(v.x, v.y); m.rotate(v.giro);
      m.globalAlpha = 0.17 * v.vida;
      m.drawImage(v.sello, -v.t, -v.t, v.t * 2, v.t * 2);
      m.restore();
    }
    if (cuadros % 30 === 0 && w) {           // ¿cuánto hay descubierto?
      var px, suma = 0, k;
      mm.clearRect(0, 0, 32, 18); mm.drawImage(mascara, 0, 0, 32, 18);
      px = mm.getImageData(0, 0, 32, 18).data;
      var llenos = 0;
      for (k = 3; k < px.length; k += 4) { suma += px[k]; if (px[k] > 150) llenos++; }
      suma /= 576 * 255;
      if (!descanso && llenos >= 576 * 0.94) { descanso = true; despierto = false; ux = uy = null; ultimo = ms; }   // todo revelado: se suelta solo
      else if (descanso && suma < 0.07 && !vuelve) { volutas.length = 0; m.clearRect(0, 0, w, h); vuelve = setTimeout(function () { descanso = false; despierto = true; vuelve = 0; }, PAUSA); }
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    if (lista && w) {
      ctx.filter = "blur(10px)"; ctx.drawImage(mascara, 0, 0); ctx.filter = "none";
      ctx.globalCompositeOperation = "source-in";
      var e = Math.max(w / img.width, h / img.height), iw = img.width * e, ih = img.height * e;
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    }
    if (ms - ultimo < ESPERA || (descanso && !vuelve)) requestAnimationFrame(cuadro);
    else { andando = false; volutas.length = 0; m.clearRect(0, 0, w, h); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, w, h); }
  }
  // Recién se activa un rato después de entrar, para no molestar mientras se lee.
  var RETRASO = 7000, despierto = false;
  setTimeout(function () { despierto = true; }, RETRASO);
  escena.addEventListener("pointermove", function (e) {
    if (!despierto) return;
    if (!w) medir();
    var r = lienzo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, d, n, i;
    if (ux === null) { ux = x; uy = y; }
    d = Math.hypot(x - ux, y - uy); n = Math.min(4, Math.max(1, Math.round(d / 45)));
    for (i = 1; i <= n; i++) nacer(ux + (x - ux) * i / n, uy + (y - uy) * i / n);
    ux = x; uy = y; ultimo = performance.now();
    if (!andando) { andando = true; requestAnimationFrame(cuadro); }
  });
  // Con el dedo: un toque abre una bocanada; arrastrar hacia los costados va descubriendo.
  escena.addEventListener("pointerdown", function (e) {
    if (!despierto || e.pointerType === "mouse" || e.target.closest("a, button")) return;
    if (!w) medir();
    var r = lienzo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i;
    for (i = 0; i < 7; i++) nacer(x, y);
    ux = x; uy = y; ultimo = performance.now();
    if (!andando) { andando = true; requestAnimationFrame(cuadro); }
  });
  escena.addEventListener("pointerleave", function () { ux = uy = null; });
  escena.addEventListener("pointercancel", function () { ux = uy = null; });
  addEventListener("resize", function () { if (w) medir(); });
})();
