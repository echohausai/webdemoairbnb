/* ===== Nav: scroll state + mobile menu ===== */
const nav = document.getElementById('nav');
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
});
burger.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => navLinks.classList.remove('open'))
);

/* ===== Booking calendar ===== */
const MONTHS = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const grid = document.getElementById('calGrid');
const title = document.getElementById('calTitle');
const summary = document.getElementById('bookSummary');
const fAnreise = document.getElementById('fAnreise');
const fAbreise = document.getElementById('fAbreise');
const fWohnung = document.getElementById('fWohnung');

const PRICES = {
  'Studio Zugspitze': 89,
  'Wohnung Wank': 119,
  'Panorama-Suite Kreuzeck': 149,
  'Familienwohnung Alpspitz': 159
};

const today = new Date(); today.setHours(0,0,0,0);
let view = new Date(today.getFullYear(), today.getMonth(), 1);
let start = null, end = null;

/* Deterministic pseudo-random "booked" days per apartment+date,
   so availability looks realistic and stays stable while browsing. */
function isBooked(date){
  const seedStr = fWohnung.value + date.getFullYear() + '-' + date.getMonth() + '-' + date.getDate();
  let h = 0;
  for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
  return (h % 100) < 28; // ~28% of days booked
}

function sameDay(a,b){ return a && b && a.getTime() === b.getTime(); }
function inRange(d){ return start && end && d > start && d < end; }

function render(){
  grid.innerHTML = '';
  title.textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();

  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();

  for (let i = 0; i < offset; i++){
    const e = document.createElement('div');
    e.className = 'cal__cell cal__cell--empty';
    grid.appendChild(e);
  }

  for (let d = 1; d <= daysInMonth; d++){
    const date = new Date(view.getFullYear(), view.getMonth(), d);
    const cell = document.createElement('div');
    cell.className = 'cal__cell';
    cell.textContent = d;

    if (date < today){
      cell.classList.add('cal__cell--past');
    } else if (isBooked(date)){
      cell.classList.add('cal__cell--busy');
    } else {
      cell.classList.add('cal__cell--free');
      cell.addEventListener('click', () => pick(date));
    }

    if (sameDay(date,start) || sameDay(date,end)) cell.classList.add('cal__cell--sel');
    else if (inRange(date)) cell.classList.add('cal__cell--range');

    grid.appendChild(cell);
  }
}

function pick(date){
  if (!start || (start && end)){           // begin new selection
    start = date; end = null;
  } else if (date <= start){                // clicked before start -> reset start
    start = date;
  } else {
    // ensure no booked day lies inside the chosen range
    let cur = new Date(start); let clash = false;
    while (cur < date){
      cur.setDate(cur.getDate() + 1);
      if (cur < date && isBooked(cur)) { clash = true; break; }
    }
    if (clash){
      summary.textContent = 'In diesem Zeitraum liegt ein belegter Tag. Bitte anderen Zeitraum wählen.';
      summary.classList.remove('active');
      start = date; end = null;
    } else {
      end = date;
    }
  }
  update();
  render();
}

function fmt(d){ return d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}); }

function update(){
  fAnreise.value = start ? fmt(start) : '';
  fAbreise.value = end ? fmt(end) : '';

  if (start && end){
    const nights = Math.round((end - start) / 86400000);
    const total = nights * PRICES[fWohnung.value];
    summary.innerHTML = `<strong>${nights} ${nights===1?'Nacht':'Nächte'}</strong> · ${fWohnung.value}<br>` +
      `${nights} × ${PRICES[fWohnung.value]} € = <strong>${total} €</strong> <small>(zzgl. Endreinigung)</small>`;
    summary.classList.add('active');
  } else if (start){
    summary.textContent = 'Anreise: ' + fmt(start) + ' — jetzt Abreisedatum wählen.';
    summary.classList.remove('active');
  } else {
    summary.textContent = 'Bitte An- und Abreise im Kalender wählen.';
    summary.classList.remove('active');
  }
}

document.getElementById('calPrev').addEventListener('click', () => {
  const min = new Date(today.getFullYear(), today.getMonth(), 1);
  view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
  if (view < min) view = min;
  render();
});
document.getElementById('calNext').addEventListener('click', () => {
  view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
  render();
});

/* Re-render when apartment changes (availability + price depend on it) */
fWohnung.addEventListener('change', () => { start = null; end = null; update(); render(); });

/* "Verfügbarkeit prüfen" buttons on cards pre-select the apartment */
document.querySelectorAll('[data-prefill]').forEach(btn => {
  btn.addEventListener('click', () => {
    fWohnung.value = btn.dataset.prefill;
    start = null; end = null; update(); render();
  });
});

/* ===== Form submit (demo) ===== */
document.getElementById('bookForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!start || !end){
    summary.textContent = 'Bitte zuerst An- und Abreise im Kalender wählen.';
    return;
  }
  const data = new FormData(e.target);
  const nights = Math.round((end - start) / 86400000);
  const total = nights * PRICES[fWohnung.value];
  alert(
    'Vielen Dank, ' + data.get('name') + '!\n\n' +
    'Ihre unverbindliche Anfrage:\n' +
    '• ' + fWohnung.value + '\n' +
    '• ' + fmt(start) + ' – ' + fmt(end) + ' (' + nights + ' Nächte)\n' +
    '• ' + data.get('erwachsene') + ' Erw., ' + data.get('kinder') + ' Kinder\n' +
    '• Gesamt: ca. ' + total + ' € zzgl. Endreinigung\n\n' +
    'Wir bestätigen innerhalb von 24 Stunden per E-Mail.'
  );
  e.target.reset();
  start = null; end = null; update(); render();
});

/* Init */
update();
render();
