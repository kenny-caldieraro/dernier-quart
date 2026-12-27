// L'ouverture : l'étoile, l'ombrelle et la lumière. La peinture est découpée en couches, la lumière est calculée.
(function () {
  "use strict";
  var W = 2048, H = 2848, HX = 1153, HY = 1851, SX = 1545, SY = 1582, SR = 826, SOL = 2352;
  // lames relevées sur la peinture : case de l'atlas, angle de début, angle de fin, longueur
  var REL = [[-0.8202, 0.4375, 558], [0.3086, 0.9789, 917.7], [0.9144, 1.4366, 1102], [1.368, 1.9269, 1185], [1.8706, 2.5608, 965.6], [2.4997, 3.0374, 918]];
  var LAMES = [5.42, 5.0, 4.58, 4.14, 3.7, 3.25].map(function (c) { return [5, c - .269, c + .269]; }).concat([5, 4, 3, 2, 1, 0].map(function (k) { return [k, REL[k][0], REL[k][1]]; }));
  var ENV = [[-2.6, 830], [-1.6, 560], [-.75, 520], [-.19, 558], [.644, 918], [1.175, 1102], [1.647, 1185], [2.216, 966], [2.77, 918], [3.25, 900], [3.683, 830]];
  function env(a) { while (a > 3.683) a -= 6.2832; while (a < -2.6) a += 6.2832; for (var k = 1; k < ENV.length; k++) if (a <= ENV[k][0]) { var p = ENV[k - 1], q = ENV[k], t = (a - p[0]) / (q[0] - p[0]); t = t * t * (3 - 2 * t); return p[1] + (q[1] - p[1]) * t; } return 830; }
  var NU = 6, NV = 12;

  var VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var OUT = "precision highp float;varying vec2 v;uniform vec4 cad;uniform float t;vec2 img(){return cad.xy+vec2(v.x,1.-v.y)*cad.zw;}";
  // 1. l'espace et l'étoile, qui bout doucement. L'alpha garde ce qui éclaire.
  var F1 = OUT + "uniform sampler2D fond,fen;uniform float force;" +
    "void main(){vec2 q=img();vec2 d=q-vec2(1545.,1582.);float r=length(d);float f=smoothstep(1130.,700.,r);float s=smoothstep(840.,700.,r);" +
    "vec2 w=vec2(sin(q.y*.021+t*.55)+.6*sin(q.y*.047-t*.8+q.x*.01),cos(q.x*.019-t*.5)+.6*sin(q.x*.043+t*.7+q.y*.012));" +
    "q+=w*(3.+5.*s)*f;q-=normalize(d)*f*(1.-s)*9.*sin(t*.9+atan(d.y,d.x)*9.);" +
    "vec2 u=q/vec2(2048.,2848.),u0=img()/vec2(2048.,2848.);float m=texture2D(fen,u0).r;vec3 c=mix(texture2D(fond,u0).rgb,texture2D(fond,u).rgb,smoothstep(.9,1.,texture2D(fen,u).r)*smoothstep(.9,1.,texture2D(fen,u+vec2(.006,0.)).r));" +
    "float l=dot(c,vec3(.5,.4,.1));float e=smoothstep(.22,.85,l)*smoothstep(1000.,800.,r);" +
    "c*=mix(1.,.9+.1*force,f);gl_FragColor=vec4(c,e*m);}";
  // 2. les lames
  var VL = "attribute vec4 a;uniform vec4 cad;varying vec2 u;varying vec2 q;void main(){u=a.zw;q=a.xy;vec2 n=(a.xy-cad.xy)/cad.zw;gl_Position=vec4(n.x*2.-1.,1.-n.y*2.,0.,1.);}";
  var FL = "precision highp float;varying vec2 u;varying vec2 q;uniform sampler2D lames;uniform float jour;void main(){vec4 c=texture2D(lames,u);float a=smoothstep(.35,.65,c.a);float o=max(0.,dot(c.rgb,vec3(1.,.2,-1.2)));gl_FragColor=vec4(c.rgb*(.62+.4*jour)*mix(1.,.45+.65*jour,clamp(o*3.,0.,1.)),a);}";
  // 3. les rayons : on remonte vers l'étoile en comptant la lumière qui passe
  var F2 = OUT + "uniform sampler2D sc;void main(){vec2 c=(vec2(1545.,1582.)-cad.xy)/cad.zw;c.y=1.-c.y;vec2 p=v,d=(c-v)/44.*.94;" +
    "float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));p+=d*n;float s=0.,w=1.;" +
    "for(int i=0;i<44;i++){vec2 k=clamp(p,vec2(.002),vec2(.998));s+=texture2D(sc,k).a*w*step(abs(p.x-.5),.5)*step(abs(p.y-.5),.5);p+=d;w*=.972;}" +
    "gl_FragColor=vec4(vec3(s/26.),1.);}";
  // 4. la pièce, le reflet au sol, le tout
  var F3 = OUT + "uniform sampler2D sc,ray,fond,fen;uniform float jour,force;uniform vec2 px;uniform vec4 rai;" +
    "float R(vec2 k){return texture2D(ray,k).r;}" +
    "void main(){vec2 q=img(),u=q/vec2(2048.,2848.);vec3 dehors=texture2D(sc,v).rgb,p=texture2D(fond,u).rgb;float m=texture2D(fen,u).r;" +
    "float r=(R(v)*2.+R(v+px*vec2(1.,.6))+R(v-px*vec2(1.,-.6))+R(v+px*vec2(-.6,1.))+R(v-px*vec2(-.6,1.)))/6.;" +
    "float lum=dot(p,vec3(.3,.5,.2));vec3 nuit=p*vec3(.36,.42,.62);vec3 dedans=mix(nuit,p*1.06,jour);" +
    "float lampe=smoothstep(.55,.95,p.r)*smoothstep(.12,.4,p.r-p.b);dedans=mix(dedans,p,lampe*.85);" +
    "float sol=smoothstep(2350.,2400.,q.y);vec2 mi=vec2(q.x,2352.-(q.y-2352.)*1.45-240.);vec2 k=(mi-cad.xy)/cad.zw;k.y=1.-k.y;" +
    "float g=0.;for(int i=0;i<7;i++){float o=float(i)-3.;g+=texture2D(sc,clamp(k+vec2(o*.006*(1.+sin(q.y*.09)*.4),o*.021),.002,.998)).a;}g/=7.;" +
    "float brosse=.35+1.5*lum+.22*sin(q.y*.21+sin(q.x*.013)*3.);dedans+=vec3(1.,.66,.26)*g*sol*brosse*(.5+.5*force);" +
    "dedans+=p*vec3(1.35,.95,.5)*r*1.9*force;" +
    "float e=texture2D(sc,v).a;vec3 c=mix(dedans,dehors,m);vec3 h=vec3(1.,.6,.22)*r*mix(.5,.85,m)*force*(1.-.93*e*m);c=1.-(1.-min(c,1.))*(1.-min(h,.95));" +
    "c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/150.;" +
    // le rayon qui passe par la grande fente : il traverse la pièce, puis se couche sur le sol
    "float h1=(q.y-rai.y)/(2352.-rai.y),bx=mix(rai.x,rai.z,min(h1,1.))-max(h1-1.,0.)*70.*(rai.z-rai.x)/600.;" +
    "float air=step(0.,h1)*step(h1,1.),la=mix(9.,30.,clamp(h1,0.,1.));float bo=abs(q.x-bx);" +
    "float b=air*(exp(-bo*bo/(la*la))*.62+exp(-bo/(la*3.6))*.2)*smoothstep(0.,.06,h1);" +
    "float on=sin(q.y*.34+sin(q.y*.05)*3.)*.5+sin(q.y*.13+q.x*.03)*.5,ls=(26.+max(q.y-2352.,0.)*.08)*(1.+.3*on),bs=abs(q.x-bx+on*7.);" +
    "float tapis=smoothstep(1130.,1000.,q.x+(q.y-2560.)*.55)*step(2540.,q.y);" +
    "b+=step(1.,h1)*(exp(-bs*bs/(ls*ls))*(.62+.2*on)+exp(-bs/(ls*3.))*.26)*(1.-.45*clamp((q.y-2352.)/496.,0.,1.))*(1.-.6*tapis);" +
    "float gl=exp(-length((q-rai.xy)*vec2(1.,.8))/46.);" +
    "vec3 j=mix(vec3(1.,.62,.2),vec3(1.,.9,.6),clamp(b*1.2-.4,0.,1.))*b*rai.w+vec3(1.,.72,.34)*gl*rai.w*.9;" +
    "c=1.-(1.-min(c,1.))*(1.-min(j,1.));gl_FragColor=vec4(c,1.);}";

  function depart(toile, hero) {
    var gl; try { gl = toile.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" }); } catch (e) { gl = null; }
    if (!gl) return Promise.reject(new Error("webgl"));
    function image(n) {
      return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { if (/avif$/.test(i.src)) i.src = "img/" + n + ".webp"; else ko(new Error(n)); }; i.src = "img/" + n + (n === "fenetre" ? ".webp" : ".avif"); });
    }
    return Promise.all([image("fond"), image("lames"), image("fenetre")]).then(function (im) { return monte(gl, toile, hero, im); });
  }

  function monte(gl, toile, hero, im) {
    function prog(v, f) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("lien");
      var c = {}; p.u = function (n) { return n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n)); }; return p;
    }
    var p1 = prog(VS, F1), pl = prog(VL, FL), p2 = prog(VS, F2), p3 = prog(VS, F3);
    function tex(src, w, h) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); }); return t;
    }
    var fond = tex(im[0]), lames = tex(im[1]), fen = tex(im[2]);
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var nb = LAMES.length, som = new Float32Array((nb + 1) * (NU + 1) * (NV + 1) * 4), idx = [];
    for (var b = 0; b <= nb; b++) for (var j = 0; j < NV; j++) for (var i = 0; i < NU; i++) { var o = b * (NU + 1) * (NV + 1) + j * (NU + 1) + i; idx.push(o, o + 1, o + NU + 1, o + 1, o + NU + 2, o + NU + 1); }
    var bs = gl.createBuffer(), bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    var A = null, B = null, cw = 0, ch = 0, cad = [0, 0, W, H], qual = 1;
    function cible(w, h) { var t = tex(null, w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; }
    function jette(c) { if (c) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); } }
    function taille() {
      var r = hero.getBoundingClientRect(), w = r.width, h = r.height, d = Math.min(window.devicePixelRatio || 1, 2) * qual; d = Math.min(d, Math.sqrt(2.7e6 / (w * h)));
      cw = Math.round(w * d); ch = Math.round(h * d); toile.width = cw; toile.height = ch;
      var s = Math.max(w / W, h / H), vw = w / s, vh = h / s; cad = [Math.max(0, Math.min(W - vw, 1215 - vw / 2)), H - vh * (w < h ? .955 : 1), vw, vh];
      jette(A); jette(B); A = cible(cw, ch); B = cible(Math.max(90, cw >> 2), Math.max(90, ch >> 2));
    }
    function maille(e) {   // e : angle, ferme (1 = éclipse), ouvre (lames plus fines)
      var n = 0, s = 1 + .42 * e.ferme - .42 * e.ouvre;
      for (var b = 0; b < nb; b++) {
        var L = LAMES[b], k = L[0], t0 = REL[k][0], t1 = REL[k][1], ct = (t0 + t1) / 2, c = (L[1] + L[2]) / 2, eb = env(ct);
        if (k === 0) { ct = c = .05; eb = 558; }
        var ff = Math.max(0, Math.min(1, e.ferme * 1.5 - .5 * ((b * 5) % nb) / nb));
        for (var j = 0; j <= NV; j++) for (var i = 0; i <= NU; i++) {
          var u = i / NU, v = j / NV, a = t0 + u * (t1 - t0) - ct, th = c + a * s + e.angle, R = REL[k][2] * v * (env(th) / (k === 5 && L[1] > 3 ? eb : env(ct + a)));
          R = R * (1 - ff) + v * 1290 * REL[k][2] / env(ct + a) * ff;
          som[n++] = HX + R * Math.cos(th); som[n++] = HY - R * Math.sin(th); som[n++] = (k + .004 + u * .992) / 6; som[n++] = v * .998;
        }
      }
      for (var y = 0; y <= NV; y++) for (var x = 0; x <= NU; x++) {   // le moyeu
        var rr = 80 * x / NU, an = y / NV * 6.2832 + e.angle; som[n++] = HX + rr * Math.cos(an); som[n++] = HY + rr * Math.sin(an); som[n++] = (4.5 + .3 * x / NU * Math.cos(an)) / 6; som[n++] = .3 + .06 * x / NU * Math.sin(an);
      }
    }
    function lie(p, l) { l.forEach(function (x, k) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x[1]); gl.uniform1i(p.u(x[0]), k); }); }
    function plein(p, c, l, e) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.f : null); gl.viewport(0, 0, c ? c.w : cw, c ? c.h : ch); gl.useProgram(p); gl.disable(gl.BLEND); lie(p, l);
      gl.uniform4fv(p.u("cad"), cad); gl.uniform1f(p.u("t"), e.t); gl.uniform1f(p.u("jour"), e.jour); gl.uniform1f(p.u("force"), e.force); gl.uniform2f(p.u("px"), 1 / B.w, 1 / B.h);
      var ga = .945 + e.angle, gr = 505 * env(ga) / env(.945), gx = HX + gr * Math.cos(ga), gy = HY - gr * Math.sin(ga), dd = Math.hypot(gx - SX, gy - SY) / SR;
      gl.uniform4f(p.u("rai"), gx, gy, 1262 - e.angle * 1150, Math.max(0, Math.min(1, (1 - dd) * 5)) * Math.pow(Math.max(0, 1 - e.ferme * 1.6), 2) * Math.min(1.1, e.force));
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); var a = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function dessine(e) {
      plein(p1, A, [["fond", fond], ["fen", fen]], e);
      maille(e); gl.useProgram(pl); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); lie(pl, [["lames", lames]]); gl.uniform4fv(pl.u("cad"), cad); gl.uniform1f(pl.u("jour"), e.jour);
      gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.bufferData(gl.ARRAY_BUFFER, som, gl.DYNAMIC_DRAW); var a = gl.getAttribLocation(pl, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      plein(p2, B, [["sc", A.t]], e); plein(p3, null, [["sc", A.t], ["ray", B.t], ["fond", fond], ["fen", fen]], e);
    }
    taille();
    return { dessine: dessine, taille: taille, allege: function () { if (qual > .5) { qual *= .75; taille(); } } };
  }
  window.Ombrelle = { depart: depart };
})();
