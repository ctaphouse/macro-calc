const CAL_PER_GRAM = { fat: 9, protein: 4, carbs: 4 };
const MACROS = ['fat', 'protein', 'carbs'];

const els = {
  fat: {
    slider: document.getElementById('fat-slider'),
    sliderRow: document.getElementById('fat-slider-row'),
    grams: document.getElementById('fat-grams'),
    cals: document.getElementById('fat-cals'),
    pct: document.getElementById('fat-pct'),
    card: document.getElementById('card-fat'),
  },
  protein: {
    slider: document.getElementById('protein-slider'),
    sliderRow: document.getElementById('protein-slider-row'),
    grams: document.getElementById('protein-grams'),
    cals: document.getElementById('protein-cals'),
    pct: document.getElementById('protein-pct'),
    card: document.getElementById('card-protein'),
  },
  carbs: {
    slider: document.getElementById('carbs-slider'),
    sliderRow: document.getElementById('carbs-slider-row'),
    grams: document.getElementById('carbs-grams'),
    cals: document.getElementById('carbs-cals'),
    pct: document.getElementById('carbs-pct'),
    card: document.getElementById('card-carbs'),
  },
  calories: {
    slider: document.getElementById('calories-slider'),
    sliderRow: document.getElementById('calories-slider-row'),
    value: document.getElementById('calories-value'),
    card: document.getElementById('card-calories'),
  },
};

let calcMode = 'calories';

function getCalcMode() {
  return document.querySelector('input[name="calcMode"]:checked').value;
}

function updateSliderTrack(slider) {
  const pct = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
  slider.style.setProperty('--pct', pct + '%');
}

function recalculate() {
  calcMode = getCalcMode();

  // Show/hide sliders and calculated state
  for (const macro of MACROS) {
    const isCalc = calcMode === macro;
    els[macro].sliderRow.classList.toggle('hidden', isCalc);
    els[macro].card.classList.toggle('calculated', isCalc);
  }
  const calIsCalc = calcMode === 'calories';
  els.calories.sliderRow.classList.toggle('hidden', calIsCalc);
  els.calories.card.classList.toggle('calculated', calIsCalc);

  if (calcMode === 'calories') {
    let total = 0;
    for (const macro of MACROS) {
      const g = Number(els[macro].slider.value);
      total += g * CAL_PER_GRAM[macro];
    }

    for (const macro of MACROS) {
      const g = Number(els[macro].slider.value);
      const cal = g * CAL_PER_GRAM[macro];
      const pct = total > 0 ? Math.round((cal / total) * 100) : 0;
      els[macro].grams.textContent = g + 'g';
      els[macro].cals.textContent = cal + ' kcal';
      els[macro].pct.textContent = pct + '%';
      updateSliderTrack(els[macro].slider);
    }

    els.calories.value.textContent = Math.round(total) + ' kcal';
    els.calories.slider.value = Math.round(total);
    updateSliderTrack(els.calories.slider);
  } else {
    const totalCal = Number(els.calories.slider.value);
    const otherMacros = MACROS.filter(m => m !== calcMode);

    let otherCals = 0;
    for (const macro of otherMacros) {
      otherCals += Number(els[macro].slider.value) * CAL_PER_GRAM[macro];
    }

    const remainingCal = Math.max(0, totalCal - otherCals);
    const calculatedGrams = Math.round(remainingCal / CAL_PER_GRAM[calcMode]);

    els[calcMode].slider.value = calculatedGrams;

    for (const macro of MACROS) {
      const g = macro === calcMode ? calculatedGrams : Number(els[macro].slider.value);
      const cal = g * CAL_PER_GRAM[macro];
      const pct = totalCal > 0 ? Math.round((cal / totalCal) * 100) : 0;
      els[macro].grams.textContent = g + 'g';
      els[macro].cals.textContent = cal + ' kcal';
      els[macro].pct.textContent = pct + '%';
      updateSliderTrack(els[macro].slider);
    }

    els.calories.value.textContent = totalCal + ' kcal';
    updateSliderTrack(els.calories.slider);
  }
}

// --- +/- Button Hold-to-Repeat ---
function adjustSlider(target, dir) {
  const slider = target === 'calories' ? els.calories.slider : els[target].slider;
  const min = Number(slider.min);
  const max = Number(slider.max);
  const newVal = Math.max(min, Math.min(max, Number(slider.value) + dir));
  slider.value = newVal;
  recalculate();
}

let holdTimer = null;
let holdInterval = null;

function startHold(target, dir) {
  stopHold();
  adjustSlider(target, dir);

  // After 400ms delay, start repeating at 100ms, accelerating to 30ms
  let repeatDelay = 100;
  holdTimer = setTimeout(function repeat() {
    adjustSlider(target, dir);
    repeatDelay = Math.max(30, repeatDelay - 5);
    holdInterval = setTimeout(repeat, repeatDelay);
  }, 400);
}

function stopHold() {
  clearTimeout(holdTimer);
  clearTimeout(holdInterval);
  holdTimer = null;
  holdInterval = null;
}

document.querySelectorAll('.adj-btn').forEach(btn => {
  const target = btn.dataset.target;
  const dir = Number(btn.dataset.dir);

  // Pointer events for unified mouse + touch
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    startHold(target, dir);
  });
  btn.addEventListener('pointerup', stopHold);
  btn.addEventListener('pointerleave', stopHold);
  btn.addEventListener('pointercancel', stopHold);

  // Prevent context menu on long press
  btn.addEventListener('contextmenu', e => e.preventDefault());
});

// --- Tappable Direct Entry ---
document.querySelectorAll('.tappable').forEach(el => {
  el.addEventListener('click', () => {
    const target = el.dataset.target;
    if (target === calcMode) return; // can't edit calculated value

    const slider = target === 'calories' ? els.calories.slider : els[target].slider;
    const currentVal = Number(slider.value);
    const max = Number(slider.max);
    const suffix = target === 'calories' ? ' kcal' : 'g';

    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'inline-input';
    input.value = currentVal;
    input.min = 0;
    input.max = max;
    input.inputMode = 'numeric';
    input.pattern = '[0-9]*';

    el.style.display = 'none';
    el.parentNode.insertBefore(input, el);
    input.focus();
    input.select();

    function commit() {
      const val = Math.max(0, Math.min(max, Math.round(Number(input.value) || 0)));
      slider.value = val;
      el.style.display = '';
      input.remove();
      recalculate();
    }

    input.addEventListener('blur', commit);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') input.blur();
      if (e.key === 'Escape') {
        input.value = currentVal;
        input.blur();
      }
    });
  });
});

// --- Slider & Mode Listeners ---
document.querySelectorAll('input[name="calcMode"]').forEach(radio => {
  radio.addEventListener('change', recalculate);
});

for (const macro of MACROS) {
  els[macro].slider.addEventListener('input', recalculate);
}
els.calories.slider.addEventListener('input', recalculate);

// Initial state
recalculate();

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
