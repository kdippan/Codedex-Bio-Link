(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover)").matches;
  var toast = document.getElementById("toast");
  var toastTimer;

  var year = document.getElementById("year");
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  var name = document.getElementById("name");
  if (name) {
    var words = name.textContent.trim().split(/\s+/);
    name.textContent = "";
    words.forEach(function (word, index) {
      var span = document.createElement("span");
      span.className = "word";
      span.style.setProperty("--w", index);
      span.setAttribute("aria-hidden", "true");
      span.textContent = word;
      name.appendChild(span);
    });
  }

  var canvas = document.getElementById("dots");
  var ctx = canvas.getContext("2d");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var gap = 28;
  var radius = 1.6;
  var reach = 150;
  var points = [];
  var mouse = { x: -9999, y: -9999, sx: -9999, sy: -9999 };
  var running = false;

  function build() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    points = [];
    var cols = Math.ceil(w / gap) + 1;
    var rows = Math.ceil(h / gap) + 1;
    var offX = (w - (cols - 1) * gap) / 2;
    var offY = (h - (rows - 1) * gap) / 2;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        points.push({ x: offX + c * gap, y: offY + r * gap });
      }
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    var active = false;
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      var dx = p.x - mouse.sx;
      var dy = p.y - mouse.sy;
      var d = Math.sqrt(dx * dx + dy * dy);
      var t = d < reach ? 1 - d / reach : 0;
      if (t > 0) {
        active = true;
        var e = t * t * (3 - 2 * t);
        var pull = e * 6;
        var px = p.x - (dx / (d || 1)) * pull;
        var py = p.y - (dy / (d || 1)) * pull;
        ctx.fillStyle = "rgba(110, 7, 243, " + (0.25 + e * 0.75) + ")";
        ctx.beginPath();
        ctx.arc(px, py, radius + e * 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(20, 28, 58, 0.14)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return active;
  }

  function loop() {
    mouse.sx += (mouse.x - mouse.sx) * 0.16;
    mouse.sy += (mouse.y - mouse.sy) * 0.16;
    var active = draw();
    var settled = Math.abs(mouse.x - mouse.sx) < 0.5 && Math.abs(mouse.y - mouse.sy) < 0.5;
    if (active || !settled) {
      requestAnimationFrame(loop);
    } else {
      running = false;
    }
  }

  function wake() {
    if (!running && !reduceMotion) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  build();
  window.addEventListener("resize", build);

  if (canHover && !reduceMotion) {
    window.addEventListener("pointermove", function (e) {
      if (mouse.sx === -9999) {
        mouse.sx = e.clientX;
        mouse.sy = e.clientY;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      wake();
    });
    document.addEventListener("pointerleave", function () {
      mouse.x = -9999;
      mouse.y = -9999;
      mouse.sx = -9999;
      mouse.sy = -9999;
      draw();
    });
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var input = document.createElement("textarea");
      input.value = text;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand("copy") ? resolve() : reject();
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(input);
    });
  }

  document.querySelectorAll(".link").forEach(function (link) {
    link.addEventListener("pointermove", function (e) {
      var rect = link.getBoundingClientRect();
      link.style.setProperty("--mx", e.clientX - rect.left + "px");
      link.style.setProperty("--my", e.clientY - rect.top + "px");
    });

    var email = link.getAttribute("data-email");
    if (email) {
      var copy = function (e) {
        e.preventDefault();
        copyText(email).then(function () {
          showToast("Email copied to clipboard");
        }, function () {
          showToast(email);
        });
      };
      link.addEventListener("contextmenu", copy);
      link.addEventListener("dblclick", copy);
    }
  });

  if (!reduceMotion && typeof Element.prototype.animate === "function") {
    document.addEventListener("pointerdown", function (e) {
      var count = 8;
      for (var i = 0; i < count; i++) {
        var spark = document.createElement("span");
        spark.className = "spark";
        spark.style.left = e.clientX + "px";
        spark.style.top = e.clientY + "px";
        var angle = (360 / count) * i;
        document.body.appendChild(spark);
        var anim = spark.animate(
          [
            { transform: "rotate(" + angle + "deg) translateY(-6px)", opacity: 1 },
            { transform: "rotate(" + angle + "deg) translateY(-26px) scaleY(0.4)", opacity: 0 }
          ],
          { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        anim.onfinish = (function (node) {
          return function () {
            node.remove();
          };
        })(spark);
      }
    });
  }
})();
