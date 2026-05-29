/* ============================================================
   会話型アニメーションLP / script.js
   - スクロールでセクションをフェードイン
   - 追従する3D風マスコット狐（待機／走り／クリックで相談／吹き出し案内）
   外部ライブラリなし（素のJavaScriptのみ）

   ★ 3Dモデル差し替えについて：
     将来 assets/models/fox.glb を使う場合は tryInit3DMascot() を実装。
     GLBが無い／読み込み失敗／低スペック時は、この疑似3D（CSS+JS）が自動で動く。
============================================================ */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 低スペック端末の簡易判定（コア数・メモリ）。該当時は重い演出を抑える
  var lowSpec =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2);

  var liteMode = reduceMotion || lowSpec; // 走り・傾き等の追加演出を抑えるモード


  /* ---------- 1) スクロールで .reveal をフェードイン ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }


  /* ---------- 2) セクション案内の吹き出し（軽く出して自動で引っ込む） ---------- */
  var guideBubble = document.getElementById("guideBubble");
  var guideSections = document.querySelectorAll("[data-guide]");
  var currentMsg = "";
  var bubbleTimer = null;

  function showBubble(msg) {
    if (!guideBubble || !msg || msg === currentMsg) return;
    currentMsg = msg;
    guideBubble.textContent = msg;
    guideBubble.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      guideBubble.classList.remove("show");   // 数秒で引っ込む（出しっぱなしにしない）
    }, 3600);
  }

  if ("IntersectionObserver" in window && guideBubble) {
    var guideObserver = new IntersectionObserver(function (entries) {
      var best = null;
      entries.forEach(function (entry) {
        if (entry.isIntersecting &&
            (!best || entry.intersectionRatio > best.intersectionRatio)) {
          best = entry;
        }
      });
      if (best) showBubble(best.target.getAttribute("data-guide"));
    }, { threshold: [0.35, 0.6] });
    guideSections.forEach(function (sec) { guideObserver.observe(sec); });
  }


  /* ---------- 3) マスコットの表示制御 ----------
     ヒーロー（大きい2匹）表示中とフッターでは隠し、その間だけ右下に出て追従   */
  var guide = document.getElementById("guide");
  var hero = document.getElementById("hero");
  var footer = document.querySelector(".footer");
  var heroVisible = true, footerVisible = false;

  function updateGuideVisibility() {
    if (!guide) return;
    var show = !heroVisible && !footerVisible;
    guide.style.opacity = show ? "1" : "0";
    guide.style.transform = show ? "translateY(0)" : "translateY(16px)";
  }

  if (guide && "IntersectionObserver" in window) {
    if (hero) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { heroVisible = e.isIntersecting && e.intersectionRatio > 0.3; });
        updateGuideVisibility();
      }, { threshold: [0, 0.3, 0.6] }).observe(hero);
    }
    if (footer) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { footerVisible = e.isIntersecting; });
        updateGuideVisibility();
      }, { threshold: 0.2 }).observe(footer);
    }
    updateGuideVisibility();
  }


  /* ---------- 4) マスコットの動き（走り・傾き）とクリック相談 ---------- */
  var guideFoxes = document.getElementById("guideFoxes");
  var guideCard = document.getElementById("guideCard");
  var guideCardClose = document.getElementById("guideCardClose");

  // 4-a) スクロールで「走る」＋進行方向へ軽く傾く。止まると待機へ戻る
  //      （GLB表示に切り替わった場合・低スペック・動き軽減時はスキップ）
  if (!tryInit3DMascot() && guideFoxes && !liteMode) {
    var lastY = window.scrollY || window.pageYOffset;
    var targetGX = 0, targetGY = 0, curGX = 0, curGY = 0;
    var lastScrollTs = 0;

    window.addEventListener("scroll", function () {
      var y = window.scrollY || window.pageYOffset;
      var dv = y - lastY; lastY = y;
      targetGX = Math.max(-9, Math.min(9, dv * 0.45));   // 進行方向へ前傾
      targetGY = Math.max(-10, Math.min(10, dv * 0.30)); // 軽く左右に振れる
      lastScrollTs = performance.now();
      guideFoxes.classList.add("running");               // 走りモーション
    }, { passive: true });

    (function loop() {
      curGX += (targetGX - curGX) * 0.12;
      curGY += (targetGY - curGY) * 0.12;
      targetGX *= 0.88; targetGY *= 0.88;                // 止まると中立へ戻る
      guideFoxes.style.setProperty("--gx", curGX.toFixed(2) + "deg");
      guideFoxes.style.setProperty("--gy", curGY.toFixed(2) + "deg");
      if (performance.now() - lastScrollTs > 160) {
        guideFoxes.classList.remove("running");          // 一定時間スクロールが無ければ待機へ
      }
      requestAnimationFrame(loop);
    })();
  }

  // 4-b) クリックで「無料相談」カードを開閉（＋ちょっと跳ねる）
  function toggleCard(open) {
    if (!guideCard) return;
    var willOpen = (typeof open === "boolean") ? open : guideCard.hasAttribute("hidden");
    if (willOpen) guideCard.removeAttribute("hidden");
    else guideCard.setAttribute("hidden", "");
  }

  if (guideFoxes) {
    guideFoxes.addEventListener("click", function () {
      if (!liteMode) {
        guideFoxes.classList.add("pop");
        setTimeout(function () { guideFoxes.classList.remove("pop"); }, 460);
      }
      toggleCard();
    });
  }
  if (guideCardClose) {
    guideCardClose.addEventListener("click", function () { toggleCard(false); });
  }
  // カード外をタップ／クリックしたら閉じる
  document.addEventListener("click", function (e) {
    if (!guideCard || guideCard.hasAttribute("hidden")) return;
    if (guide && !guide.contains(e.target)) toggleCard(false);
  });


  /* ---------- 5) 将来の3Dモデル（GLB）差し替え口 ----------
     assets/models/fox.glb を用意したら、ここで Three.js 等を動的に読み込み、
     #guideFoxes 内の <img> を <canvas> に差し替える実装を追加する。
     例)
       window.MASCOT_GLB = "assets/models/fox.glb";
       import("https://unpkg.com/three@0.160.0/build/three.module.js").then(...)
     正常に初期化できたら true を返す（→ 上の疑似3Dはスキップされる）。
     GLB未配置・読み込み失敗・低スペック時は false を返し、疑似3Dにフォールバック。 */
  function tryInit3DMascot() {
    // 現状はGLB未配置のため疑似3D（CSS+JS）を使用
    return false;
  }

})();
