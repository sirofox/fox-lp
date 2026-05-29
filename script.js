/* ============================================================
   会話型アニメーションLP / script.js
   - スクロールでセクションをフェードイン
   - 案内役の黒狐の吹き出しを、表示中のセクションに合わせて変える
   外部ライブラリなし（素のJavaScriptのみ）
============================================================ */

(function () {
  "use strict";

  /* ---------- 1) スクロールで .reveal をフェードイン ---------- */
  var revealEls = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    // 非対応ブラウザは全部表示
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }


  /* ---------- 2) 案内役の黒狐の吹き出しをスクロールで切り替え ---------- */
  // 各セクションの data-guide 属性に書いた文言を表示する
  var guideBubble = document.getElementById("guideBubble");
  var guideSections = document.querySelectorAll("[data-guide]");
  var currentMsg = "";

  function setGuideMessage(msg) {
    if (!guideBubble || msg === currentMsg) return;
    currentMsg = msg;
    guideBubble.classList.add("swap");      // 一度フェードアウト
    setTimeout(function () {
      guideBubble.textContent = msg;
      guideBubble.classList.remove("swap");  // フェードイン
    }, 220);
  }

  if ("IntersectionObserver" in window && guideBubble) {
    var guideObserver = new IntersectionObserver(
      function (entries) {
        // 画面中央に最も近いセクションを採用
        var best = null;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        });
        if (best) {
          setGuideMessage(best.target.getAttribute("data-guide"));
        }
      },
      { threshold: [0.35, 0.6] }
    );
    guideSections.forEach(function (sec) { guideObserver.observe(sec); });
  }


  /* ---------- 3) 追従する2匹の表示制御 ----------
     ヒーロー表示中（大きい2匹が見えている）と最下部フッターでは隠し、
     その間のスクロール中だけ右下に小さな2匹が出てついてくる            */
  var guide = document.getElementById("guide");
  var hero = document.getElementById("hero");
  var footer = document.querySelector(".footer");
  var heroVisible = true;   // 最初はヒーローが見えている
  var footerVisible = false;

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


  /* ---------- 4) スクロールに反応する軽い3D傾き ----------
     スクロール量に応じて進行方向へ前傾＋軽く左右に振れ、止まると中立に戻る。
     transformのみ更新でGPU処理なのでスマホでも軽い                     */
  var guideFoxes = document.getElementById("guideFoxes");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (guideFoxes && !reduceMotion) {
    var lastY = window.scrollY || window.pageYOffset;
    var targetGX = 0, targetGY = 0, curGX = 0, curGY = 0;

    window.addEventListener("scroll", function () {
      var y = window.scrollY || window.pageYOffset;
      var dv = y - lastY; lastY = y;
      targetGX = Math.max(-9, Math.min(9, dv * 0.45));   // 進行方向へ前傾
      targetGY = Math.max(-10, Math.min(10, dv * 0.30)); // 軽く左右に振れる
    }, { passive: true });

    (function tiltLoop() {
      curGX += (targetGX - curGX) * 0.12;
      curGY += (targetGY - curGY) * 0.12;
      targetGX *= 0.88; targetGY *= 0.88;                // 止まると中立へ戻る
      guideFoxes.style.setProperty("--gx", curGX.toFixed(2) + "deg");
      guideFoxes.style.setProperty("--gy", curGY.toFixed(2) + "deg");
      requestAnimationFrame(tiltLoop);
    })();
  }

})();
