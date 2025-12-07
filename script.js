
/* =================== GLOBAL INIT =================== */

// Tắt auto scroll restore của browser
if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

// Luôn đưa về top khi load
window.scrollTo(0, 0);

// Fix Safari / iOS bfcache
window.addEventListener("pageshow", (event) => {
  if (event.persisted) window.scrollTo(0, 0);
});

// Init các scene không phụ thuộc image
document.addEventListener("DOMContentLoaded", () => {
  initScene4();
  initScene5Gallery();
});

// Scene 1 phụ thuộc background → đợi window load
window.addEventListener("load", () => {
  window.scrollTo(0, 0);
  initScene1();

  // Backup: nếu scene1 đang trong viewport thì show sâu
  const scene1 = document.getElementById("scene1");
  const cat = scene1?.querySelector(".caterpillar");
  if (scene1 && cat) {
    const rect = scene1.getBoundingClientRect();
    const inView = rect.top < window.innerHeight && rect.bottom > 0;
    if (inView) {
      cat.style.visibility = "visible";
      cat.style.opacity = "1";
    }
  }
});

/* =================== SCENE 1 =================== */

function initScene1() {
  const section = document.getElementById("scene1");
  const panBg = document.getElementById("panBg");
  const caterpillar = section?.querySelector(".caterpillar");
  const poem = section?.querySelector(".poem-lines");

  if (!section || !panBg) return;

  let bgImageWidth = 0;
  let bgImageHeight = 0;
  let panningData = {};
  let animationId = null;
  let caterpillarVisible = false;
  
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && !caterpillarVisible) {
        caterpillarVisible = true;
        if (caterpillar) {
          caterpillar.style.visibility = "visible";
          caterpillar.style.opacity = "1";
        }
      }
    },
    { threshold: 0.1 }
  );
  observer.observe(section);

  loadBackgroundImage(() => {
    calculateDimensions();
    startAnimation();

    window.addEventListener("resize", debounce(calculateDimensions, 200));
    window.addEventListener("load", calculateDimensions);
    setTimeout(calculateDimensions, 500);
  });

  function loadBackgroundImage(callback) {
    const bgStyle = getComputedStyle(panBg).backgroundImage || "";
    const urlMatch = bgStyle.match(/url\((["']?)(.*?)\1\)/);
    const imgSrc = urlMatch ? urlMatch[2] : null;

    if (!imgSrc) {
      callback();
      return;
    }

    const img = new Image();
    img.onload = () => {
      bgImageWidth = img.naturalWidth;
      bgImageHeight = img.naturalHeight;
      callback();
    };
    img.onerror = callback;
    img.src = imgSrc;
  }

  function calculateDimensions() {
    const sectionRect = section.getBoundingClientRect();
    const viewportHeight = window.innerHeight;

    let displayedHeight = viewportHeight;
    let displayedWidth = sectionRect.width;

    if (bgImageWidth && bgImageHeight) {
      const neededHeight = Math.ceil(
        sectionRect.width * (bgImageHeight / bgImageWidth)
      );
      const MAX_HEIGHT_FACTOR = 1.5;
      const cappedHeight = Math.min(
        neededHeight,
        Math.round(viewportHeight * MAX_HEIGHT_FACTOR)
      );

      displayedHeight = Math.max(viewportHeight, cappedHeight);
      displayedWidth = Math.round(
        bgImageWidth * (displayedHeight / bgImageHeight)
      );
    }

    if (displayedWidth < sectionRect.width) displayedWidth = sectionRect.width;

    let maxShift = Math.max(0, displayedWidth - sectionRect.width);
    const MAX_SHIFT_FACTOR = 2.2;
    const shiftCap = Math.round(window.innerWidth * MAX_SHIFT_FACTOR);
    maxShift = Math.min(maxShift, shiftCap);

    panBg.style.backgroundSize = `${displayedWidth}px ${displayedHeight}px`;
    panBg.style.backgroundPosition = "0px center";
    section.style.setProperty("--pan-distance", `${maxShift}px`);

    const poemWidth = poem ? poem.offsetWidth : 300;
    const margin = Math.round(Math.min(120, sectionRect.width * 0.06));
    const poemLeftPx = Math.max(0, displayedWidth - poemWidth - margin);

    if (poem) {
      poem.style.position = "absolute";
      poem.style.left = poemLeftPx + "px";
    }

    const catWidth = caterpillar ? caterpillar.offsetWidth : 120;
    const startLeft = -catWidth / 2;
    const endLeft = Math.round(Math.max(startLeft, poemLeftPx - catWidth - 40));

    if (caterpillar) {
      caterpillar.style.position = "absolute";
      caterpillar.style.left = startLeft + "px";
      caterpillar.style.visibility = "hidden";
      caterpillar.style.opacity = "0";
      caterpillar.style.transition = "opacity 0.5s ease";
      caterpillar.style.animationDuration = "1.2s";
    }

    panningData = {
      maxShift,
      displayedWidth,
      sectionRect: {
        top: section.getBoundingClientRect().top + window.scrollY,
        height: section.offsetHeight,
        width: sectionRect.width,
      },
      poem: { width: poemWidth, left: poemLeftPx },
      caterpillar: { width: catWidth, startLeft, endLeft },
    };
  }

  function startAnimation() {
    if (animationId) cancelAnimationFrame(animationId);

    function animate() {
      const progress = calculateScrollProgress();
      const xOffset = -Math.round(panningData.maxShift * progress);
      panBg.style.backgroundPosition = `${xOffset}px center`;

      if (caterpillar && caterpillarVisible) {
        const { startLeft, endLeft } = panningData.caterpillar;
        const caterpillarProgress = Math.pow(progress, 1.5) * 0.6;
        const catLeft = Math.round(
          startLeft + (endLeft - startLeft) * caterpillarProgress
        );
        caterpillar.style.left = catLeft + "px";

        if (progress > 0.01 && progress < 0.99) {
          caterpillar.classList.add("walking");
        } else {
          caterpillar.classList.remove("walking");
        }
      }

      animationId = requestAnimationFrame(animate);
    }

    animationId = requestAnimationFrame(animate);
  }

  function calculateScrollProgress() {
    const scrollY = window.scrollY;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const sectionHeight = section.offsetHeight;

    const start = sectionTop - window.innerHeight;
    const end = sectionTop + sectionHeight;
    const progress = (scrollY - start) / (end - start);

    return Math.max(0, Math.min(1, progress));
  }
}

/* =================== SCENE 4 =================== */

function initScene4() {
  const scene4 = document.getElementById("scene4");
  const rainContainer = document.getElementById("rain");
  const flowersContainer = document.getElementById("interactive_flowers");

  if (!scene4 || !rainContainer || !flowersContainer) return;

  let rainAnimationStarted = false;

  setupDraggableFlowers();

  // Bắt đầu mưa khi scene4 vào viewport
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (
        entry.isIntersecting &&
        entry.intersectionRatio > 0.35 &&
        !rainAnimationStarted
      ) {
        rainAnimationStarted = true;
        startRainSequence();
      }
    },
    { threshold: 0.35 }
  );
  observer.observe(scene4);

  function startRainSequence() {
    scene4.classList.add("raining");
    createRaindrops(80);

    setTimeout(() => {
      scene4.classList.add("show-poem");
    }, 900);

    setTimeout(() => {
      scene4.classList.remove("raining");
      scene4.classList.add("after-rain");
      rainContainer.innerHTML = "";
    }, 4500);
  }

  function createRaindrops(count = 60) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const drop = document.createElement("div");
        drop.className = "raindrop";
        drop.style.left = (Math.random() * 100).toFixed(2) + "%";
        drop.style.setProperty(
          "--start-opacity",
          (0.4 + Math.random() * 0.6).toFixed(2)
        );
        drop.style.animationDuration = 2 + Math.random() * 2.5 + "s";
        drop.style.animationDelay = Math.random() * 0.5 + "s";
        rainContainer.appendChild(drop);

        setTimeout(() => drop.remove(), 7000);
      }, Math.random() * 1200);
    }
  }

  function setupDraggableFlowers() {
    const flowers = Array.from(flowersContainer.querySelectorAll("img"));

    flowers.forEach((flower) => {
      if (flower.dataset.dragInitialized === "true") return;

      flower.style.position = "absolute";
      flower.setAttribute("draggable", "false");
      flower.addEventListener("pointerdown", handlePointerDown);
      flower.dataset.dragInitialized = "true";
    });

    function handlePointerDown(e) {
      const flower = e.currentTarget;
      const containerRect = flowersContainer.getBoundingClientRect();
      const flowerRect = flower.getBoundingClientRect();

      const offsetX = e.clientX - flowerRect.left;
      const offsetY = e.clientY - flowerRect.top;

      flower.setPointerCapture(e.pointerId);
      flower.classList.add("dragging");

      function handlePointerMove(eMove) {
        const x = eMove.clientX - containerRect.left - offsetX;
        const y = eMove.clientY - containerRect.top - offsetY;

        const maxX = containerRect.width - flowerRect.width;
        const maxY = containerRect.height - flowerRect.height;

        flower.style.left = Math.max(0, Math.min(x, maxX)) + "px";
        flower.style.top = Math.max(0, Math.min(y, maxY)) + "px";
      }

      function handlePointerUp() {
        flower.classList.remove("dragging");
        try {
          flower.releasePointerCapture(e.pointerId);
        } catch (err) {}

        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", handlePointerUp);
      }

      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
    }
  }
}

/* =================== UTILS =================== */

function debounce(func, delay) {
  let timeout;
  return function () {
    const context = this;
    const args = arguments;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), delay);
  };
}

// Tôn trọng prefers-reduced-motion
(function checkReducedMotion() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll(".raindrop").forEach((drop) => drop.remove());
    document.querySelectorAll('[style*="animation"]').forEach((el) => {
      el.style.animation = "none";
    });
  }
})();

/* =================== SCENE 5 – GALLERY PUZZLE =================== */

function initScene5Gallery() {
  const grid = document.getElementById("gallery-grid");
  if (!grid) return;

  if (grid.dataset.galleryInitialized === "true") return;
  grid.dataset.galleryInitialized = "true";

  const originalItems = Array.from(grid.querySelectorAll(".gallery-item"));

  // Thứ tự mong muốn: 1 → 4 → 3 → 2
  const customOrder = [0, 2, 3, 1];
  const reorderedItems = customOrder.map((i) => originalItems[i]);

  grid.innerHTML = "";
  reorderedItems.forEach((item) => grid.appendChild(item));

  const items = Array.from(grid.querySelectorAll(".gallery-item"));
  let draggedItem = null;

  items.forEach((item) => {
    item.setAttribute("draggable", "true");
    item.addEventListener("dragstart", handleDragStart);
    item.addEventListener("dragover", handleDragOver);
    item.addEventListener("drop", handleDrop);
    item.addEventListener("dragend", handleDragEnd);
  });

  function handleDragStart(e) {
    draggedItem = this;
    this.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", "");
  }

  function handleDragOver(e) {
    e.preventDefault();
    const target = this;
    if (!draggedItem || target === draggedItem) return;

    const children = Array.from(grid.querySelectorAll(".gallery-item"));
    const draggedIndex = children.indexOf(draggedItem);
    const targetIndex = children.indexOf(target);

    if (draggedIndex < targetIndex) {
      grid.insertBefore(draggedItem, target.nextSibling);
    } else {
      grid.insertBefore(draggedItem, target);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    checkPuzzleCorrect();
  }

  function handleDragEnd() {
    this.classList.remove("dragging");
    draggedItem = null;
    checkPuzzleCorrect();
  }

  function checkPuzzleCorrect() {
    const currentItems = Array.from(grid.querySelectorAll(".gallery-item"));
    let correct = true;

    currentItems.forEach((item, index) => {
      const correctPos = parseInt(item.dataset.correctPosition, 10);
      if (correctPos !== index) correct = false;
    });

    if (correct) {
      grid.style.transition = "transform 0.4s ease";
      grid.style.transform = "scale(1.05)";
      setTimeout(() => {
        grid.style.transform = "scale(1)";
      }, 400);
      console.log("🎉 SCENE 5 puzzle completed!");
    }
  }
}
