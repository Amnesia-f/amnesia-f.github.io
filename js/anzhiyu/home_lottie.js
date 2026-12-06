/**
 * AnZhiYu · 首页「今日推荐」卡片 Lottie 动画
 *
 * 让 home_top.banner 用一段 Lottie 动画（如手写体 hello）代替静态封面图。
 * 动画容器由 layout/includes/top/top.pug 输出：
 *   <div id="todayCard-lottie" class="todayCard-lottie" data-lottie-src="..." />
 *
 * 特性：
 *   - lottie-web 按需加载，多 CDN 依次回退，全部失败时自动退回 banner.image
 *   - 兼容 pjax：切页时销毁实例，进入首页时重建
 *   - 尊重 prefers-reduced-motion：仅显示最终帧
 */
(function () {
  "use strict";

  if (window.__anzhiyuHomeLottie) return;
  window.__anzhiyuHomeLottie = true;

  var LAYER_SELECTOR = "#todayCard-lottie";
  var LIB_VERSION = "5.12.2";

  /* 兜底 CDN：window.HELLO_LOTTIE.lib（主题 CDN 配置）会排在最前面 */
  var FALLBACK_LIBS = [
    "https://npm.elemecdn.com/lottie-web@" + LIB_VERSION + "/build/player/lottie.min.js",
    "https://cdn.jsdelivr.net/npm/lottie-web@" + LIB_VERSION + "/build/player/lottie.min.js",
    "https://unpkg.com/lottie-web@" + LIB_VERSION + "/build/player/lottie.min.js",
    "https://cdn.cbd.int/lottie-web@" + LIB_VERSION + "/build/player/lottie.min.js",
  ];

  var state = {
    animation: null,
    libPromise: null,
  };

  function libSources() {
    var cfg = window.HELLO_LOTTIE || {};
    var list = [];
    if (cfg.lib) list.push(cfg.lib);
    if (cfg.libs && cfg.libs.length) list = list.concat(cfg.libs);
    return list.concat(FALLBACK_LIBS);
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = function () {
        el.onload = el.onerror = null;
        resolve();
      };
      el.onerror = function () {
        el.onload = el.onerror = null;
        if (el.parentNode) el.parentNode.removeChild(el);
        reject(new Error("lottie-web 加载失败: " + src));
      };
      document.head.appendChild(el);
    });
  }

  function loadLib() {
    if (window.lottie) return Promise.resolve(window.lottie);
    if (state.libPromise) return state.libPromise;

    /* 逐个尝试，直到 window.lottie 真正可用（某些 CDN 会以 200 返回报错页） */
    function trySource(src) {
      return loadScript(src).then(function () {
        if (!window.lottie) throw new Error("lottie-web 未挂载到 window: " + src);
        return window.lottie;
      });
    }

    var chain = Promise.reject(new Error("lottie-web 无可用地址"));
    libSources().forEach(function (src) {
      chain = chain.catch(function () {
        return trySource(src);
      });
    });

    state.libPromise = chain.catch(function (err) {
      state.libPromise = null; // 下次进入首页时允许重试
      throw err;
    });

    return state.libPromise;
  }

  function fetchAnimation(src) {
    if (!window.fetch) return Promise.reject(new Error("当前浏览器不支持 fetch"));
    return window.fetch(src, { credentials: "same-origin" }).then(function (res) {
      if (!res.ok) throw new Error("动画数据请求失败: HTTP " + res.status);
      return res.json();
    });
  }

  function destroy() {
    if (state.animation) {
      try {
        state.animation.destroy();
      } catch (e) {
        /* 已被 pjax 移除的节点，忽略 */
      }
      state.animation = null;
    }
  }

  /** 动画不可用时退回封面图，并恢复卡片原本的白色文字 */
  function revertToCover(layer) {
    if (!layer) return;
    layer.setAttribute("data-lottie-failed", "1");
    var card = layer.closest ? layer.closest(".todayCard") : null;
    if (card) card.classList.remove("has-lottie");
    var cover = layer.getAttribute("data-lottie-fallback");
    if (cover) {
      layer.style.backgroundImage = 'url("' + cover.replace(/"/g, "%22") + '")';
      layer.style.backgroundSize = "cover";
      layer.style.backgroundPosition = "center";
    }
  }

  function mount() {
    var layer = document.querySelector(LAYER_SELECTOR);
    if (!layer) {
      destroy();
      return;
    }
    if (layer.getAttribute("data-lottie-mounted") === "1") return;
    layer.setAttribute("data-lottie-mounted", "1");

    var src = layer.getAttribute("data-lottie-src");
    if (!src) {
      revertToCover(layer);
      return;
    }

    loadLib()
      .then(function (lottie) {
        return fetchAnimation(src).then(function (data) {
          return { lottie: lottie, data: data };
        });
      })
      .then(function (res) {
        /* fetch 期间可能已经 pjax 到别的页面 */
        if (!document.body.contains(layer)) return;

        destroy();

        var reduce =
          window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var autoplay = layer.getAttribute("data-lottie-autoplay") !== "0" && !reduce;

        var anim = res.lottie.loadAnimation({
          container: layer,
          renderer: layer.getAttribute("data-lottie-renderer") || "svg",
          loop: layer.getAttribute("data-lottie-loop") === "1",
          autoplay: autoplay,
          animationData: res.data,
          rendererSettings: {
            preserveAspectRatio: "xMidYMid meet",
            progressiveLoad: false,
          },
        });

        var speed = parseFloat(layer.getAttribute("data-lottie-speed"));
        if (speed > 0 && speed !== 1) anim.setSpeed(speed);

        if (reduce) {
          anim.addEventListener("DOMLoaded", function () {
            anim.goToAndStop(Math.max(anim.totalFrames - 1, 0), true);
          });
        }

        anim.addEventListener("data_failed", function () {
          revertToCover(layer);
        });

        state.animation = anim;
      })
      .catch(function () {
        revertToCover(layer);
      });
  }

  document.addEventListener("pjax:send", destroy);
  document.addEventListener("pjax:complete", mount);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
