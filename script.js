// -------------------------------
// VARIABLES & ELEMENTS
// -------------------------------

// Camera & canvas elements
const videoEl = document.getElementById("input-video");
const canvasEl = document.getElementById("output-canvas");
const ctx = canvasEl.getContext("2d");

// Theme toggle button
const toggleBtn = document.getElementById("theme-toggle");

// Currently selected clothing item
let selectedCloth = null;

// Preload clothing images
const clothImages = {
  tshirt: new Image(),
  jacket: new Image(),
  dress: new Image(),
};

clothImages.tshirt.src = "tshirt.png";
clothImages.jacket.src = "jacket.png";
clothImages.dress.src = "dress.png";


// -------------------------------
// CAMERA INITIALIZATION
// -------------------------------

async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" } // Better for phones
    });
    videoEl.srcObject = stream;
  } catch (err) {
    alert("Camera access denied or unavailable.");
  }
}


// -------------------------------
// MEDIAPIPE HOLOLISTIC INITIALIZATION
// -------------------------------

// Loads ML models from CDN
const holistic = new Holistic({
  locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`
});

// Model configuration
holistic.setOptions({
  modelComplexity: 1,
  smoothLandmarks: true,
  refineFaceLandmarks: true
});

// MAIN AR LOOP: every frame MediaPipe returns pose data
holistic.onResults(results => {

  // Adjust canvas to match video size
  canvasEl.width = videoEl.videoWidth;
  canvasEl.height = videoEl.videoHeight;

  ctx.save();
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

  // Draw camera feed
  ctx.drawImage(results.image, 0, 0, canvasEl.width, canvasEl.height);

  // Draw clothing overlay if selected
  if (selectedCloth && results.poseLandmarks) {
    const lm = results.poseLandmarks;
    const left = lm[11];
    const right = lm[12];

    if (left && right) {
      const x1 = left.x * canvasEl.width;
      const y1 = left.y * canvasEl.height;
      const x2 = right.x * canvasEl.width;
      const y2 = right.y * canvasEl.height;

      // Clothing position & scale
      const centerX = (x1 + x2) / 2;
      const width = Math.abs(x2 - x1) * 2.2;
      const height = width * 1.3;

      const img = clothImages[selectedCloth];
      if (img.complete) {
        ctx.drawImage(
          img,
          centerX - width / 2,
          y1 - height * 0.15,
          width,
          height
        );
      }
    }
  }

  ctx.restore();
});


// Camera utility that sends video frames to MediaPipe
const camera = new Camera(videoEl, {
  onFrame: async () => {
    await holistic.send({ image: videoEl });
  },
  width: 640,
  height: 480
});

camera.start();


// -------------------------------
// UI INTERACTIONS
// -------------------------------

// Apply clothing
document.getElementById("apply-clothing").addEventListener("click", () => {
  selectedCloth = document.getElementById("clothing-options").value;
});

// Light/dark mode theme logic
function applyTheme(isDark) {
  document.body.classList.toggle("light-mode", !isDark);
  toggleBtn.textContent = isDark ? "☀️" : "🌙";
}

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
applyTheme(prefersDark.matches);
prefersDark.addEventListener("change", e => applyTheme(e.matches));

toggleBtn.addEventListener("click", () => {
  const currentlyDark = !document.body.classList.contains("light-mode");
  applyTheme(!currentlyDark);
});

// Start camera last
startCamera();
