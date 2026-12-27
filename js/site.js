(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calme = matchMedia("(prefers-reduced-motion: reduce)"), borne = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, doux = function (t) { return t * t * (3 - 2 * t); };
  function visible(el, f, m) { if (!("IntersectionObserver" in window)) return f(true); new IntersectionObserver(function (l) { f(l[l.length - 1].isIntersecting); }, { rootMargin: m || "0px" }).observe(el); }

  /* ---- glisser d'un côté à l'autre, sans gêner le défilement */
  function glisse(el, bouge, etat) {
    var x = null;
    el.addEventListener("pointerdown", function (e) { if (e.button || e.target.closest("button,a")) return; x = e.clientX; el.setPointerCapture(e.pointerId); etat && etat(true); });
    el.addEventListener("pointermove", function (e) { if (x === null) return; bouge(e.clientX - x); x = e.clientX; });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { el.addEventListener(n, function () { if (x === null) return; x = null; etat && etat(false); }); });
  }

  /* ---- l'ouverture */
  var hero = $("#debut"), toile = $("#scene"), geste = $("#geste"), logo = $(".ouverture h1"), scene = null, vu = true, but = 0, angle = 0, t0 = 0, touche = false, analyse = null, pouls = 0, rafale = 0;
  var DUREE = 3400;
  function etat(now) {
    var k = calme.matches ? 1 : borne((now - t0 - 350) / DUREE, 0, 1), o = 1 - Math.pow(1 - k, 3), t = calme.matches ? 0 : (now - t0) / 1000;
    var d = borne(scrollY / (hero.offsetHeight * .75), 0, 1);
    return { t: t, angle: angle + (1 - o) * -.75 + (calme.matches ? 0 : .035 * Math.sin(t * .4) * k), ferme: 1 - o, ouvre: .32 * doux(d), jour: borne(o * .92 + .1 * d, 0, 1), force: o * (.92 + .25 * d) + pouls };
  }
  function dessine(now) {
    if (analyse) { analyse.getByteFrequencyData(analyse.b); for (var s = 0, i = 1; i < 14; i++) s += analyse.b[i]; pouls += ((musique.paused ? 0 : Math.pow(s / 13 / 255, 2) * .75) - pouls) * .18; }
    angle += (but - angle) * .1; var e = etat(now); scene.dessine(e); logo.style.setProperty("--eclat", (.42 + .58 * Math.min(1, e.jour * 1.1)).toFixed(3));
  }
  var avant = 0, lent = 0, boucleOn = false;
  function boucle(now) {
    boucleOn = false; if (!scene || !vu || document.hidden) { avant = 0; return; }
    if (avant && now - avant > 30 && now - avant < 200) { if (++lent > 24) { lent = 0; scene.allege(); } } else if (lent) lent -= .5;
    avant = now; dessine(now); if (!calme.matches || Math.abs(but - angle) > .001) relance();
  }
  function relance() { if (!boucleOn) { boucleOn = true; requestAnimationFrame(boucle); } }
  function secours() { var i = document.createElement("img"); i.className = "secours"; i.alt = ""; i.src = "img/affiche.webp"; toile.replaceWith(i); geste.remove(); hero.style.cursor = "default"; }
  try {
    Ombrelle.depart(toile, hero).then(function (s) {
      scene = s; t0 = performance.now(); dessine(t0); toile.classList.add("pret"); relance(); setTimeout(function () { if (!touche) geste.classList.add("la"); }, calme.matches ? 0 : 3600);
      visible(hero, function (v) { vu = v; if (v) relance(); }); document.addEventListener("visibilitychange", relance);
      var l = innerWidth, h = hero.offsetHeight; addEventListener("resize", function () { if (innerWidth === l && Math.abs(hero.offsetHeight - h) < 4) return; l = innerWidth; h = hero.offsetHeight; scene.taille(); dessine(performance.now()); });
      calme.addEventListener && calme.addEventListener("change", relance);
      toile.addEventListener("webglcontextlost", function (e) { e.preventDefault(); scene = null; secours(); });
      glisse(hero, function (dx) { but = borne(but - dx / Math.min(innerWidth, 900) * 1.25, -.62, .62); if (!touche) { touche = true; geste.classList.remove("la"); } relance(); }, function (v) { hero.classList.toggle("tient", v); });
      addEventListener("keydown", function (e) { var d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d && vu && !e.target.closest("[tabindex]")) { but = borne(but + d * .09, -.62, .62); relance(); } });
    }).catch(secours);
  } catch (e) { secours(); }

  /* ---- la musique, seulement si on la demande */
  var musique = $("#musique"), sons = $$(".son"), coin = $(".coin");
  function majSon() { var on = !musique.paused; sons.forEach(function (b) { b.setAttribute("aria-pressed", on); var s = $("span", b); if (s) s.textContent = on ? "Couper la musique" : "Écouter la musique"; }); coin.classList.toggle("la", on); }
  sons.forEach(function (b) {
    b.addEventListener("click", function () {
      if (!musique.paused) return musique.pause();
      if (!analyse && !calme.matches && location.protocol !== "file:") try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), a = c.createAnalyser(); a.fftSize = 256; a.b = new Uint8Array(a.frequencyBinCount); c.createMediaElementSource(musique).connect(a); a.connect(c.destination); a.c = c; analyse = a; } catch (e) { analyse = null; }
      if (analyse) analyse.c.resume(); var p = musique.play(); if (p) p.catch(majSon);
    });
  });
  ["play", "pause", "error"].forEach(function (n) { musique.addEventListener(n, majSon); });

  /* ---- les extraits du jeu */
  var ecran = $("#ecran"), extraits = $$(".extraits button"), pause = $(".pause"), film = null, arret = calme.matches, voit = false;
  function carre() { var c = $(".jeu"), d = devicePixelRatio || 1, large = innerWidth >= 900, l = large ? Math.min(c.clientWidth * .6, 1280) : innerWidth - 24, h = innerHeight * .78 * 320 / 224; ecran.style.width = Math.max(1, Math.floor(Math.min(l, h) * d / 320)) * 320 / d + "px"; }
  function joue() { if (voit && !arret && film) { var p = ecran.play(); if (p) p.catch(function () {}); } else ecran.pause(); }
  function met(n) { film = n; ecran.poster = "img/" + n + ".webp"; ecran.src = "video/" + n + ".mp4"; extraits.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.film === n); $("i", b).style.transform = ""; }); joue(); }
  function majPause() { pause.textContent = arret ? "Lire" : "Pause"; }
  extraits.forEach(function (b) { b.addEventListener("click", function () { arret = false; majPause(); met(b.dataset.film); }); });
  pause.addEventListener("click", function () { arret = !arret; majPause(); if (!film) met("visite"); joue(); });
  ecran.addEventListener("timeupdate", function () { var b = $(".extraits [aria-pressed=true] i"); if (b && ecran.duration) b.style.transform = "scaleX(" + ecran.currentTime / ecran.duration + ")"; });
  ecran.addEventListener("ended", function () { var k = extraits.findIndex(function (b) { return b.dataset.film === film; }); met(extraits[(k + 1) % extraits.length].dataset.film); });
  visible(ecran, function (v) { voit = v; if (v && !film && !arret) met("visite"); joue(); }, "0px 0px -20% 0px"); carre(); majPause();

  /* ---- le vaisseau, pièce par pièce. Tout est en points du jeu. */
  var P = 488, S = function (c, y) { return [c * P + 4, y, 312, 192]; }, T = function (k, y, h) { return [k * P + 282, y, 244, h]; };
  var LIEUX = [["Passerelle", "Le poste de pilotage.", S(0, 144)], ["Galerie", "La plus belle vue.", T(0, 8, 464)], ["Cabine d’Irène", "Frapper avant d’entrer.", S(1, 0)], ["Atelier", "Le coin d’Anselme.", S(1, 288)], ["Boyau", "La tuyauterie.", T(1, 288, 192)], ["Réserve", "Le matériel.", T(1, 0, 192)], ["Réfectoire", "On mange à huit heures.", S(2, 0)], ["Machines", "Le moteur principal.", S(2, 288)], ["Citerne", "L’eau du bord.", T(2, 304, 176)], ["Pont de verre", "Entre les deux étages.", T(2, 160, 160)], ["Bibliothèque", "Le coin lecture.", T(2, 0, 176)], ["Infirmerie", "Le bureau de Noor.", S(3, 0)], ["Serre", "L’air et les légumes.", S(3, 288)], ["Vestiaire", "Les combinaisons.", T(3, 8, 464)], ["Quartiers", "Les lits et le terminal.", S(4, 144)], ["Sas froid", "L’entrée de la soute.", T(4, 144, 192)], ["Soute", "Les caissons des dormeurs.", S(5, 144)]];
  var vaisseau = $("#vaisseau"), plan = $("#plan"), feuille = $("#feuille"), nom = $("#nom"), mot = $("#mot"), ici = -1, clair = null, zoom = 0;
  $("#lieux").innerHTML = LIEUX.map(function (l) { return "<li>" + l[0] + ". " + l[1] + "</li>"; }).join("");
  function trou(r) {   // la tache de lumière, en marches de 8 points comme dans le jeu
    var x = r[0], y = r[1], X = x + r[2], Y = y + r[3], m = 8, q = [[x + 3 * m, y], [X, y], [X, Y - 4 * m], [X - m, Y - 4 * m], [X - m, Y - 2 * m], [X - 2 * m, Y - 2 * m], [X - 2 * m, Y], [x, Y], [x, y + 4 * m], [x + m, y + 4 * m], [x + m, y + 2 * m], [x + 3 * m, y + 2 * m]];
    return "polygon(" + q.map(function (p) { return (p[0] * zoom).toFixed(1) + "px " + (p[1] * zoom).toFixed(1) + "px"; }).join(",") + ")";
  }
  function planVu(v) {
    if (!v || clair) return;
    [["ombre", "plan_ombre"], ["clair", "plan"]].forEach(function (d) { var c = d[0], i = new Image(); i.className = c; i.alt = ""; i.onerror = function () { i.onerror = null; i.src = "img/" + d[1] + ".webp"; }; i.src = "img/" + d[1] + ".avif"; feuille.appendChild(i); if (c === "clair") clair = i; }); ici = -1; defile();
  }
  visible(vaisseau, planVu, "900px");
  function camera(y) {
    var h = vaisseau.offsetHeight - plan.clientHeight, p = borne((y - vaisseau.offsetTop) / h, 0, 1) * (LIEUX.length - 1), k = Math.min(LIEUX.length - 2, Math.floor(p)), f = doux(borne((p - k - .18) / .64, 0, 1)), a = LIEUX[k][2], b = LIEUX[k + 1][2];
    var cx = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * f, cy = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * f, w = plan.clientWidth, H = plan.clientHeight;
    var z = Math.min(w / 292, H * .72 / 240), n = f > .5 ? k + 1 : k; if (z !== zoom) { zoom = z; ici = -1; feuille.style.width = 2760 * z + "px"; feuille.style.height = 480 * z + "px"; }
    feuille.style.transform = "translate3d(" + (w / 2 - cx * z).toFixed(1) + "px," + (H * .46 - cy * z).toFixed(1) + "px,0)";
    if (n !== ici) { ici = n; nom.textContent = LIEUX[n][0]; mot.textContent = LIEUX[n][1]; if (clair) clair.style.clipPath = trou(LIEUX[n][2]); }
    return LIEUX[n][0].toUpperCase();
  }

  /* ---- la boîte */
  var tourne = $("#tourne"), objet = $("#objet"), ry = 26, vy = 0, tient = false, bEn = false, bVu = false;
  function pose() { objet.style.transform = "rotateX(-5deg) rotateY(" + ry.toFixed(2) + "deg)"; }
  function anime() { bEn = false; if (!bVu) return; if (!tient) { ry += vy; vy *= .95; } pose(); if (Math.abs(vy) > .02 || tient) suite(); }
  function suite() { if (!bEn) { bEn = true; requestAnimationFrame(anime); } }
  glisse(tourne, function (dx) { vy = dx * .55; ry += vy; suite(); }, function (v) { tient = v; if (v) vy = 0; suite(); });
  tourne.addEventListener("keydown", function (e) { var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); vy = d * 4; suite(); } });
  var deja = false; visible(tourne, function (v) { bVu = v; if (v && !deja && !calme.matches) { deja = true; ry = -150; vy = 8.85; suite(); } }, "0px 0px -25% 0px"); pose();

  /* ---- la lumière qui entre, en marches */
  var marches = $("#marches"), mc = marches.getContext("2d"), jour = $("#infos"), derM = -1;
  function lumiere() {
    var n = Math.ceil(innerWidth / 16), m = 20; if (marches.width !== n) { marches.width = n; marches.height = m; derM = -1; }
    var k = Math.round(borne((innerHeight * 1.05 - marches.getBoundingClientRect().bottom + 200) / (innerHeight * .8), 0, 1) * 40); if (k === derM) return; derM = k; mc.clearRect(0, 0, n, m);
    for (var x = 0; x < n; x++) { var u = x / n, v = Math.sin(u * 5.1 + .6) * .3 + Math.sin(u * 13 + 2) * .16 + .5, h = Math.round(borne(v * k / 40 * 1.05, .05, 1) * m); h -= h % 2; mc.fillStyle = "#e58a55"; mc.fillRect(x, m - h - 2, 1, 2); mc.fillStyle = "#f6dfa6"; mc.fillRect(x, m - h, 1, h); }
  }

  /* ---- la ligne du bas : l'endroit, le tour, le temps */
  var hl = $("#h-lieu"), ht = $("#h-temps"), hn = $("#h-tour"), parts = $$("[data-lieu]"), tour = 1, attend = false;
  function defile() {
    attend = false; var y = scrollY, fin = jour.offsetTop - innerHeight * .45, s = Math.ceil(480 * (1 - borne(y / fin, 0, 1))); ht.textContent = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2);
    var m = y + innerHeight * .5, p = parts[0]; parts.forEach(function (q) { if (q.offsetTop <= m) p = q; }); var l = p.dataset.lieu;
    if (y > vaisseau.offsetTop - innerHeight && y < vaisseau.offsetTop + vaisseau.offsetHeight) { var c = camera(y); if (p === vaisseau) l = c; } hl.textContent = l;
    if (y > jour.offsetTop - innerHeight * 2.5) lumiere();
  }
  addEventListener("scroll", function () { if (!attend) { attend = true; requestAnimationFrame(defile); } }, { passive: true });
  addEventListener("resize", function () { ici = -1; carre(); defile(); }); addEventListener("load", defile); defile();

  /* ---- on reprend */
  var eclair = $("#eclair");
  function debut() { scrollTo({ top: 0, behavior: "instant" }); hn.textContent = "N." + (++tour); but = angle = 0; t0 = performance.now(); relance(); defile(); $("#debut .son").focus({ preventScroll: true }); }
  $("#reprendre").addEventListener("click", function () {
    if (calme.matches || !eclair.animate) return debut();
    eclair.style.visibility = "visible"; eclair.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, fill: "forwards", easing: "steps(8)" }).onfinish = function () { debut(); eclair.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 350, fill: "forwards", easing: "steps(8)" }).onfinish = function () { eclair.style.visibility = ""; }; };
  });
})();
