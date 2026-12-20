document.addEventListener("DOMContentLoaded", () => {

  /* =========================================
     ELEMENT REFERENCES
     ========================================= */

  const curtainOverlay =
    document.getElementById("curtain-overlay");

  const invitationContainer =
    document.getElementById("invitation-container");

  const replayBtn =
    document.getElementById("replay-curtain-btn");

  const slips = document.querySelectorAll(".slip");

  if (!curtainOverlay || !invitationContainer) {
    console.error("Invitation elements not found.");
    return;
  }

  let isClosing = false;
  let lastOpenTime = 0;
  let lastCloseTime = 0;
  let closeTimer = null;

    /* Per-page animation scheduler. Timers are cancelled when a page exits. */
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pageTimers = new Map();
    slips.forEach((slip) => {
      const inner = slip.querySelector(".card-inner");
      if (!inner) return;
      Array.from(inner.children).forEach((child) => {
        child.classList.add("sequence-block");
        if (child.matches(".slip-kicker, .event-title, .groom-name, .weds-emblem, .person-block") || child.querySelector(".groom-name, .parent-name")) {
          child.classList.add("reveal-zoom");
        } else if (child.matches(".arabic-bismillah, .transliteration, .quran-ayah, .closing-dua, .arabic-jazakallah, .arabic-ayah, .english-ayah, .jazakallah-sub")) {
          child.classList.add("reveal-fade");
        } else if (child.matches(".ornament-divider")) {
          child.classList.add("reveal-silk");
        }
      });
    });
    function resetPage(slip) {
      (pageTimers.get(slip) || []).forEach(clearTimeout);
      pageTimers.delete(slip);
      slip.classList.remove("in-view", "scene-active");
      slip.querySelectorAll(".sequence-block").forEach((block) =>
        block.classList.remove("sequence-visible")
      );
    }
    function playPage(slip) {
      if (slip.classList.contains("in-view")) return;
      resetPage(slip);
      slip.classList.add("in-view");
      const blocks = Array.from(slip.querySelectorAll(".card-inner > .sequence-block"));
      const timers = [];
      pageTimers.set(slip, timers);
      if (reduceMotion.matches) {
        blocks.forEach((block) => block.classList.add("sequence-visible"));
        slip.classList.add("scene-active");
        return;
      }
      let time = 350;
      const page = slip.dataset.slip;
      blocks.forEach((block) => {
        const scene = block.classList.contains("couple-infographic");
        timers.push(setTimeout(() => {
          block.classList.add("sequence-visible");
          if (scene) slip.classList.add("scene-active");
        }, time));
        if (scene && (page === "2" || page === "3" || page === "5")) {
          time += page === "5" ? 2150 : page === "2" ? 3400 : 3250;
        } else {
          time += 850;
        }
      });
    }

  /* =========================================
     OPEN INVITATION
     ========================================= */

  function openInvitation() {

    if (
      curtainOverlay.classList.contains("opened") ||
      isClosing
    ) {
      return;
    }

    // Cancel any pending close timer
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }

    lastOpenTime = Date.now();

    // Start at the first page
    invitationContainer.scrollTop = 0;

    // Open curtain
    curtainOverlay.classList.add("opened");

    // Show invitation
    invitationContainer.classList.add("visible");

    invitationContainer.setAttribute(
      "aria-hidden",
      "false"
    );

    // Trigger first slip animation
    if (slips.length > 0) {
      playPage(slips[0]);
    }
  }

  /* =========================================
     CLOSE INVITATION
     ========================================= */

  function closeInvitation() {

    if (
      !curtainOverlay.classList.contains("opened") ||
      isClosing
    ) {
      return;
    }

    isClosing = true;

    lastCloseTime = Date.now();

    // Reset scroll instantly
    // Temporarily disable smooth scrolling
    const previousScrollBehavior =
      invitationContainer.style.scrollBehavior;

    invitationContainer.style.scrollBehavior = "auto";

    invitationContainer.scrollTop = 0;

    invitationContainer.style.scrollBehavior =
      previousScrollBehavior;

    // Close curtain
    curtainOverlay.classList.remove("opened");

    // Hide invitation
    invitationContainer.classList.remove("visible");

    invitationContainer.setAttribute(
      "aria-hidden",
      "true"
    );

    // Reset all slip animations
    slips.forEach(resetPage);

    // Allow curtain animation to finish
    closeTimer = setTimeout(() => {
      isClosing = false;
      closeTimer = null;
    }, 1450);
  }

  /* =========================================
     CURTAIN CLICK / KEYBOARD HANDLERS
     ========================================= */

  curtainOverlay.addEventListener(
    "click",
    openInvitation
  );

  curtainOverlay.addEventListener(
    "keydown",
    (event) => {

      if (
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openInvitation();
      }

    }
  );

  /* =========================================
     REPLAY COVER BUTTON
     ========================================= */

  if (replayBtn) {

    replayBtn.addEventListener("click", () => {

      if (isClosing) return;

      // Use the same close logic
      closeInvitation();

    });

  }

  /* =========================================
     SLIP SCROLL-REVEAL ANIMATIONS
     ========================================= */

  const observer = new IntersectionObserver(
    (entries) => {

      entries.forEach((entry) => {

        // Do not restart animations during closing
        if (
          isClosing ||
          !curtainOverlay.classList.contains("opened")
        ) {
          return;
        }

        if (entry.isIntersecting) {

          // Play animation
          playPage(entry.target);

        } else {

          // Reset animation so it can replay
          resetPage(entry.target);

        }

      });

    },
    {
      root: invitationContainer,
      threshold: 0.45
    }
  );

  slips.forEach((slip) => {
    observer.observe(slip);
  });

  /* =========================================
     CLOSE ON EXTRA UPWARD SCROLL
     DESKTOP / TRACKPAD
     ========================================= */

  invitationContainer.addEventListener(
    "wheel",
    (event) => {

      const atFirstPage =
        invitationContainer.scrollTop <= 2;

      const scrollingUp =
        event.deltaY < -8;

      const curtainOpened =
        curtainOverlay.classList.contains("opened");

      const enoughTimeSinceOpening =
        Date.now() - lastOpenTime > 1500;

      const enoughTimeSinceClosing =
        Date.now() - lastCloseTime > 1500;

      if (
        atFirstPage &&
        scrollingUp &&
        curtainOpened &&
        !isClosing &&
        enoughTimeSinceOpening &&
        enoughTimeSinceClosing
      ) {

        event.preventDefault();

        closeInvitation();

      }

    },
    { passive: false }
  );

  /* =========================================
     CLOSE ON MOBILE SWIPE DOWN
     ========================================= */

  let touchStartY = 0;
  let touchStartedAtTop = false;

  invitationContainer.addEventListener(
    "touchstart",
    (event) => {

      if (!event.touches.length) return;

      touchStartY =
        event.touches[0].clientY;

      touchStartedAtTop =
        invitationContainer.scrollTop <= 2;

    },
    { passive: true }
  );

  invitationContainer.addEventListener(
    "touchend",
    (event) => {

      if (!event.changedTouches.length) return;

      const touchEndY =
        event.changedTouches[0].clientY;

      const swipeDownDistance =
        touchEndY - touchStartY;

      const atFirstPage =
        invitationContainer.scrollTop <= 2;

      const curtainOpened =
        curtainOverlay.classList.contains("opened");

      const enoughTimeSinceOpening =
        Date.now() - lastOpenTime > 1500;

      const enoughTimeSinceClosing =
        Date.now() - lastCloseTime > 1500;

      if (
        touchStartedAtTop &&
        atFirstPage &&
        swipeDownDistance > 65 &&
        curtainOpened &&
        !isClosing &&
        enoughTimeSinceOpening &&
        enoughTimeSinceClosing
      ) {

        closeInvitation();

      }

      touchStartedAtTop = false;

    },
    { passive: true }
  );

  /* =========================================
     SUBTLE ROSE-GOLD SHIMMER PARTICLES
     ========================================= */

  const canvas =
    document.getElementById("shimmer-canvas");

  if (canvas) {

    const ctx = canvas.getContext("2d");

    if (ctx) {

      let particles = [];

      function resizeCanvas() {

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

      }

      window.addEventListener(
        "resize",
        resizeCanvas
      );

      resizeCanvas();

      // Create shimmer particles
      for (let i = 0; i < 250; i++) {

        particles.push({

          x: Math.random() * canvas.width,

          y: Math.random() * canvas.height,

          r: Math.random() * 2.2 + 0.8,

          dx: (Math.random() - 0.5) * 0.25,

          dy: Math.random() * 0.35 + 0.12,

          alpha: Math.random() * 0.45 + 0.15

        });

      }

      function animateShimmer() {

        ctx.clearRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        particles.forEach((p) => {

          ctx.beginPath();

          ctx.arc(
            p.x,
            p.y,
            p.r,
            0,
            Math.PI * 2
          );

          ctx.fillStyle =
            `rgba(183, 110, 121, ${p.alpha})`;

          ctx.fill();

          p.x += p.dx;
          p.y += p.dy;

          if (p.y > canvas.height) {

            p.y = -5;

            p.x =
              Math.random() * canvas.width;

          }

          if (p.x > canvas.width) {
            p.x = 0;
          }

          if (p.x < 0) {
            p.x = canvas.width;
          }

        });

        requestAnimationFrame(animateShimmer);

      }

      animateShimmer();

    }
  }

  /* =========================================
     RESPONSIVE INVITATION CARD SCALING
     ========================================= */

  function fitInvitationCards() {

    const cards = Array.from(
      document.querySelectorAll(".card-frame")
    );

    if (!cards.length) return;

    const BASE_WIDTH = 440;
    const BASE_HEIGHT = 820;
    const EXTRA_MARGIN = 8;

    // Reset previous measurements
    cards.forEach((card) => {

      card.style.transform = "none";

      card.style.width =
        BASE_WIDTH + "px";

      card.style.height =
        BASE_HEIGHT + "px";

    });

    let commonScale = 1;

    let maxContentHeight = BASE_HEIGHT;

    // Find tallest content
    cards.forEach((card) => {

      const inner =
        card.querySelector(".card-inner");

      if (!inner) return;

      const style = getComputedStyle(card);

      const extras =
        parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom) +
        parseFloat(style.borderTopWidth) +
        parseFloat(style.borderBottomWidth);

      maxContentHeight = Math.max(
        maxContentHeight,
        inner.scrollHeight + extras
      );

    });

    // Give every card the same natural height
    cards.forEach((card) => {

      card.style.height =
        maxContentHeight + "px";

    });

    // Calculate common scale
    cards.forEach((card) => {

      const slip = card.closest(".slip");

      if (!slip) return;

      const style = getComputedStyle(slip);

      const availableWidth =
        slip.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight) -
        EXTRA_MARGIN * 2;

      const availableHeight =
        slip.clientHeight -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom) -
        EXTRA_MARGIN * 2;

      commonScale = Math.min(
        commonScale,
        availableWidth / BASE_WIDTH,
        availableHeight / maxContentHeight
      );

    });

    commonScale = Math.max(
      0.1,
      Math.min(commonScale, 1)
    );

    // Apply identical scaling
    cards.forEach((card) => {

      card.style.transform =
        `scale(${commonScale})`;

    });

  }

  /* =========================================
     AUTOMATIC CARD FITTING
     ========================================= */

  window.addEventListener(
    "load",
    fitInvitationCards
  );

  window.addEventListener(
    "resize",
    fitInvitationCards
  );

  // Fit after custom fonts load
  if (document.fonts) {

    document.fonts.ready.then(
      fitInvitationCards
    );

  }

  // Fit after images load
  document.querySelectorAll(
    ".card-frame img"
  ).forEach((img) => {

    if (!img.complete) {

      img.addEventListener(
        "load",
        fitInvitationCards
      );

    }

  });

  // Initial fit
  fitInvitationCards();

});