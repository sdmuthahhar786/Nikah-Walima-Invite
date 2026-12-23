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

  /* =========================================
     ONE CONTINUOUS BACKGROUND AUDIO TRACK
     ========================================= */
  const weddingAudio = document.getElementById("wedding-audio");
  const audioToggle = document.getElementById("audio-toggle");
  const audioWaves = document.getElementById("audio-waves");
  const audioOffIcon = document.getElementById("audio-off-icon");
  let musicStarted = false;

  function updateAudioButton() {
    if (!weddingAudio || !audioToggle || !audioWaves || !audioOffIcon) return;
    const audible = !weddingAudio.paused && !weddingAudio.muted;
    // Toggle a class on the HTML button, not `hidden` on SVG elements.
    // Some browsers do not reliably reflect SVGElement.hidden.
    audioToggle.classList.toggle("is-muted", !audible);
    audioToggle.setAttribute("aria-label", audible ? "Mute music" : "Play music");
    audioToggle.setAttribute("aria-pressed", String(!audible));
    audioToggle.title = audible ? "Mute music" : "Play music";
  }

  // Call directly within the visitor's curtain-opening gesture.
  function startWeddingMusic() {
    if (!weddingAudio) return;
    if (audioToggle) audioToggle.hidden = false;
    if (musicStarted) return;
    musicStarted = true;
    weddingAudio.currentTime = 0;
    weddingAudio.muted = false;
    const attempt = weddingAudio.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch((error) => {
        // The visitor can use the button if playback is blocked or fails.
        console.warn("Music could not start:", error);
        updateAudioButton();
      });
    }
    updateAudioButton();
  }

  // Move the one control into whichever invitation card is visible.
  function placeAudioButton(slip) {
    if (!audioToggle || !slip) return;
    const frame = slip.querySelector(".card-frame");
    if (frame && audioToggle.parentElement !== frame) frame.appendChild(audioToggle);
  }

  function stopWeddingMusic() {
    if (!weddingAudio) return;
    weddingAudio.pause();
    weddingAudio.currentTime = 0;
    weddingAudio.muted = false;
    musicStarted = false;
    if (audioToggle) audioToggle.hidden = true;
    updateAudioButton();
  }

  if (audioToggle && weddingAudio) {
    audioToggle.addEventListener("click", () => {
      if (weddingAudio.paused) {
        weddingAudio.muted = false;
        const attempt = weddingAudio.play();
        if (attempt && typeof attempt.catch === "function") {
          attempt.catch((error) => console.warn("Music playback failed:", error));
        }
      } else {
        // Muting keeps the track advancing; unmuting resumes at the same point.
        weddingAudio.muted = !weddingAudio.muted;
      }
      updateAudioButton();
    });
    weddingAudio.addEventListener("play", updateAudioButton);
    weddingAudio.addEventListener("pause", updateAudioButton);
    weddingAudio.addEventListener("volumechange", updateAudioButton);
    weddingAudio.addEventListener("error", () => {
      console.warn("Check that assets/wedding-music.mp3 exists and is playable.");
      updateAudioButton();
    });
  }

    /* One real-time clock, fixed to the event's IST offset regardless of guest location. */
    const countdown = document.getElementById("wedding-countdown");
    const countdownAnchor = document.getElementById("countdown-anchor");
    const permanentFrame = document.getElementById("permanent-frame");

    let activeIndex = 0;
    let changingPage = false;
    let pageChangeTimer = null;
    function syncPermanentFrame() {
      if (!permanentFrame || !slips.length) return;
      const rect = slips[0].querySelector(".card-frame").getBoundingClientRect();
      permanentFrame.style.left = `${rect.left}px`;
      permanentFrame.style.top = `${rect.top}px`;
      permanentFrame.style.width = `${rect.width}px`;
      permanentFrame.style.height = `${rect.height}px`;
    }
    function setPage(index, immediate = false) {
      if (index < 0 || index >= slips.length || (changingPage && !immediate)) return;
      if (index === activeIndex && !immediate) return;
      if (pageChangeTimer) clearTimeout(pageChangeTimer);
      changingPage = true;
      const old = slips[activeIndex];
      if (old) { old.classList.remove("page-active"); resetPage(old); }
      activeIndex = index;
      const next = slips[activeIndex];
      next.classList.add("page-active");
      placeAudioButton(next);
      // The frame and countdown never move; the contents softly crossfade.
      pageChangeTimer = setTimeout(() => {
        playPage(next);
        changingPage = false;
      }, immediate ? 0 : 320);
    }
    const eventTime = Date.parse("2027-01-21T17:00:00+05:30");
    function updateCountdown() {
      if (!countdown) return;
      const remaining = Math.max(0, eventTime - Date.now());
      const seconds = Math.floor(remaining / 1000);
      const values = {
        days: Math.floor(seconds / 86400),
        hours: Math.floor(seconds / 3600) % 24,
        minutes: Math.floor(seconds / 60) % 60,
        seconds: seconds % 60
      };
      Object.entries(values).forEach(([unit, value]) => {
        const node = countdown.querySelector(`[data-count="${unit}"]`);
        if (node) node.textContent = String(value).padStart(2, "0");
      });
      countdown.querySelector(".countdown-units").hidden = remaining === 0;
      countdown.querySelector(".countdown-complete").hidden = remaining !== 0;
    }
    // The cover timer is anchored to the cover layout. After opening, its
    // destination is fixed in the viewport and NEVER follows the scroll cards.
    function positionCountdown(compact, animate = true) {
      if (!countdown || !countdownAnchor) return;
      const anchor = countdownAnchor.getBoundingClientRect();
      const targetLeft = compact ? window.innerWidth / 2 : anchor.left + anchor.width / 2;
      const frameRect = permanentFrame ? permanentFrame.getBoundingClientRect() : null;
      const targetTop = compact && frameRect
  ? frameRect.top + 12 + countdown.offsetHeight / 2
  : anchor.top + anchor.height / 2;
      if (!animate) countdown.classList.add("no-countdown-motion");
      countdown.style.left = `${targetLeft}px`;
      countdown.style.top = `${targetTop}px`;
      countdown.classList.toggle("is-compact", compact);
      if (!animate) requestAnimationFrame(() => {
        requestAnimationFrame(() => countdown.classList.remove("no-countdown-motion"));
      });
    }
    updateCountdown();
    setInterval(updateCountdown, 1000);
    positionCountdown(false, false);
    window.addEventListener("resize", () => positionCountdown(curtainOverlay.classList.contains("opened"), false));
    /* Refresh after fonts and card scaling have settled. */
    window.addEventListener("load", () => positionCountdown(curtainOverlay.classList.contains("opened"), false));
    if (document.fonts) document.fonts.ready.then(() => positionCountdown(curtainOverlay.classList.contains("opened"), false));
    let isClosing = false;
  let lastOpenTime = 0;
  let lastCloseTime = 0;
  let closeTimer = null;

    /* Per-page animation scheduler. Timers are cancelled when a page exits. */
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TIMING = {
    cover: 3,
    pages: [
      { duration: 18, blocks: [
        {name:"Arabic Bismillah",at:1.5},
        {name:"Bismillah translation",at:3.5},
        {name:"Upper divider",at:5.0},
        {name:"Quran verse, translation and citation",at:6.5,parts:[{selector:".arabic-ayah",at:6.5},{selector:".english-ayah",at:9.0},{selector:"cite",at:11.5}]},
        {name:"Lower divider",at:13.0},
        {name:"Formal invitation paragraph",at:15.5}
      ]},
      { duration: 15, blocks: [
        {name:"The Blessed Union heading",at:0.5},
        {name:"Walking couple image animation",at:1.5},
        {name:"Bride family details",at:5.0},
        {name:"Weds emblem",at:6.5},
        {name:"Groom family details",at:8.0},
        {name:"Presence and blessings",at:10.0},
        {name:"Celebration message",at:12.0}
      ]},
      { duration: 12, blocks: [
        {name:"Save The Date",at:0.5},
        {name:"Nikah Ceremony heading",at:2.0},
        {name:"Seated couple image animation",at:3.5},
        {name:"Nikah date",at:7.0},
        {name:"Nikah time and venue",at:9.0}
      ]},
      { duration: 9, blocks: [
        {name:"Celebration Feast heading",at:0.5},
        {name:"Dinner Follows heading",at:2.0},
        {name:"Dinner date",at:3.5},
        {name:"Divider",at:4.5},
        {name:"Dinner time and venue",at:6.5}
      ]},
      { duration: 11, blocks: [
        {name:"Sunnah Reception heading",at:0.5},
        {name:"Dawat-e-Walima heading",at:2.0},
        {name:"Reception couple image animation",at:4.0},
        {name:"Walima date",at:6.0},
        {name:"Walima time and venue",at:8.0}
      ]},
      { duration: 13, blocks: [
        {name:"With Warm Regards",at:0.5},
        {name:"Arabic JazakAllah",at:1.5},
        {name:"JazakAllah Khair",at:1.5},
        {name:"Upper divider",at:2.5},
        {name:"Spacing 1",at:2.5},
        {name:"Gifts and blessings note",at:3.5},
        {name:"Lower divider",at:5.5},
        {name:"Arabic closing Dua",at:7.0},
        {name:"English closing Dua",at:9.0},
        {name:"Spacing 2",at:9.0},
        {name:"Compliments",at:10.5}
      ]}
    ]
  };
    // Only the block offsets are used. Page durations never trigger navigation.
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
    // Manual clicks/scrolls reveal immediately. Automatic reveals follow the
    // absolute offsets from the start of the currently active page.
    const revealStates = new Map();
    function resetPage(slip) {
      const state = revealStates.get(slip);
      if (state) {
        if (state.timer !== null) clearTimeout(state.timer);
        if (state.cueTimer !== null) clearTimeout(state.cueTimer);
        state.partTimers.forEach(clearTimeout);
      }
      slip.classList.remove("cue-ready");
      revealStates.delete(slip);
      slip.classList.remove("in-view", "scene-active");
      slip.querySelectorAll(".sequence-block").forEach(block => block.classList.remove("sequence-visible"));
      slip.querySelectorAll(".ayah-part-visible").forEach(el => el.classList.remove("ayah-part-visible"));
    }
    function scheduleNext(slip) {
      const state = revealStates.get(slip);
      if (!state || state.index >= state.blocks.length) return;
      const entry = state.schedule.blocks[state.index];
      const at = entry ? entry.at * 1000 : state.index * 850;
      const remaining = Math.max(0, at - (Date.now() - state.startedAt));
      state.timer = setTimeout(() => revealNext(slip), reduceMotion.matches ? 0 : remaining);
    }
    function revealNext(slip, manual = false) {
      const state = revealStates.get(slip);
      if (!state || state.index >= state.blocks.length) return false;
      if (state.timer !== null) clearTimeout(state.timer);
      state.timer = null;
      const i = state.index++;
      const block = state.blocks[i];
      const entry = state.schedule.blocks[i];
      block.classList.add("sequence-visible");
      if (block.classList.contains("couple-infographic")) slip.classList.add("scene-active");
      // Preserve the staggered Quran verse parts from the new timing script.
      if (entry && entry.parts) entry.parts.forEach(part => {
        const element = block.querySelector(part.selector);
        if (!element) return;
        if (reduceMotion.matches) {
          element.classList.add("ayah-part-visible");
        } else {
          const remaining = Math.max(0, part.at * 1000 - (Date.now() - state.startedAt));
          state.partTimers.push(setTimeout(() => {
            if (revealStates.get(slip) === state) element.classList.add("ayah-part-visible");
          }, remaining));
        }
      });
      state.lastReveal = Date.now();
      if (state.index < state.blocks.length) {
        scheduleNext(slip);
      } else {
        state.cueTimer = setTimeout(() => {
          if (revealStates.get(slip) === state) slip.classList.add("cue-ready");
        }, reduceMotion.matches ? 0 : 950);
      }
      return true;
    }
    function playPage(slip) {
      placeAudioButton(slip);
      if (slip.classList.contains("in-view")) return;
      resetPage(slip);
      slip.classList.add("in-view");
      const blocks = Array.from(slip.querySelectorAll(".card-inner > .sequence-block"));
      const pageIndex = Array.from(slips).indexOf(slip);
      const schedule = TIMING.pages[pageIndex] || { blocks: [] };
      if (schedule.blocks.length !== blocks.length) {
        console.warn(`Page ${pageIndex + 1}: ${blocks.length} HTML blocks, ${schedule.blocks.length} timing entries. Check alignment.`);
      }
      const state = { blocks, schedule, index: 0, timer: null, cueTimer: null,
        partTimers: [], startedAt: Date.now(), lastReveal: Date.now() };
      revealStates.set(slip, state);
      if (reduceMotion.matches) {
        while (revealNext(slip)) { /* reveal immediately */ }
      } else {
        scheduleNext(slip);
      }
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

      // Start at the first page, including after replay.
      slips.forEach((slip, index) => slip.classList.toggle("page-active", index === 0));
      activeIndex = 0;
      changingPage = false;
      if (pageChangeTimer) clearTimeout(pageChangeTimer);
    invitationContainer.scrollTop = 0;

    // Put the control within the first card before showing the invitation.
    placeAudioButton(slips[0]);
    startWeddingMusic();
      syncPermanentFrame();
      positionCountdown(true);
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
      if (pageChangeTimer) clearTimeout(pageChangeTimer);
      changingPage = false;
    stopWeddingMusic();

    lastCloseTime = Date.now();

    // Reset scroll instantly
    // Temporarily disable smooth scrolling
    const previousScrollBehavior =
      invitationContainer.style.scrollBehavior;

    invitationContainer.style.scrollBehavior = "auto";

    invitationContainer.scrollTop = 0;

    invitationContainer.style.scrollBehavior =
      previousScrollBehavior;

      positionCountdown(false);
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
     FIXED-FRAME PAGE NAVIGATION
     ========================================= */
  // Click/tap reveals the next item, but never changes pages.
  invitationContainer.addEventListener("click", (event) => {
    if (!curtainOverlay.classList.contains("opened") || isClosing || changingPage) return;
    if (event.target.closest("button, a, input, select, textarea, [role='button']")) return;
    const state = revealStates.get(slips[activeIndex]);
    if (state && state.index < state.blocks.length) revealNext(slips[activeIndex]);
  });

  let lastNavigation = 0;
  function navigate(direction) {
    if (!curtainOverlay.classList.contains("opened") || isClosing || changingPage) return;
    if (Date.now() - lastNavigation < 400) return;
    const current = slips[activeIndex];
    const state = revealStates.get(current);
    if (!state) return;

    if (direction > 0) {
      if (state.index < state.blocks.length) {
        lastNavigation = Date.now();
        revealNext(current);
        return;
      }
      // Keep the original final-reveal settling time.
      if (Date.now() - state.lastReveal < 950) return;
    }
    if (direction < 0 && activeIndex === 0) {
      lastNavigation = Date.now();
      if (Date.now() - lastOpenTime > 1600) closeInvitation();
      return;
    }
    const target = activeIndex + direction;
    if (target >= 0 && target < slips.length) {
      lastNavigation = Date.now();
      setPage(target);
    }
  }
  invitationContainer.addEventListener("wheel", event => {
    if (Math.abs(event.deltaY) < 9) return;
    event.preventDefault();
    navigate(event.deltaY > 0 ? 1 : -1);
  }, { passive: false });
  let touchY = null;
  invitationContainer.addEventListener("touchstart", event => {
    if (event.touches.length) touchY = event.touches[0].clientY;
  }, { passive: true });
  invitationContainer.addEventListener("touchend", event => {
    if (touchY === null || !event.changedTouches.length) return;
    const delta = touchY - event.changedTouches[0].clientY;
    touchY = null;
    if (Math.abs(delta) > 45) navigate(delta > 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener("keydown", event => {
    if (!curtainOverlay.classList.contains("opened")) return;
    if (["ArrowDown", "PageDown", "ArrowRight"].includes(event.key)) {
      event.preventDefault(); navigate(1);
    } else if (["ArrowUp", "PageUp", "ArrowLeft"].includes(event.key)) {
      event.preventDefault(); navigate(-1);
    }
  });
  slips[0].classList.add("page-active");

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
      for (let i = 0; i < 50; i++) {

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
    positionCountdown(false, false);

});