document.addEventListener('DOMContentLoaded', () => {

  const END = new Date('2026-12-05T15:59:00Z'); 
  const TOWER_END = new Date('2026-12-05T15:59:00Z');
  
  const shareBtn = document.getElementById('shareBtn');
  
  const drivers = [
    'jay',
    'jungwon',
    'tzuyu',
    'sana',
    'winter',
    'ning ning',
    'jungkook',
    'jimin',
    'rose',
    'lisa',
    'anna',
    'ella',
    'ahyeon',
    'chiquita',
    'sullyoon',
    'jiwoo',
    'chaewon',
    'yunjin',
    'wonyoung',
    'yujin',
    'bang chan',
    'felix'
  ];

  // Convert display names into image filenames
  function driverFile(name) {
    return name.toLowerCase();
  }
  
  let selected = null;
  
  const grid = document.getElementById('grid');
  const countdown = document.getElementById('countdown');
  const towerCountdown = document.getElementById('towerCountdown');
  const towerData = document.getElementById('towerData');
  
/* GRID */
drivers.forEach(name => {
  const d = document.createElement('div');
  d.className = 'card';

  const img = document.createElement('img');
  img.src = `media/driver-photos/${driverFile(name)}.png`;
  img.alt = name;
  img.loading = 'lazy';

  d.appendChild(img);

  d.onclick = () => {
    document.querySelectorAll('.card').forEach(c => {
      c.classList.remove('selected');
    });

    d.classList.add('selected');
    selected = name;

    document.getElementById('voteBtn').style.display = 'block';
  };

  grid.appendChild(d);
});
  
  /* COUNTDOWN */
  function renderCountdown() {
    const t = END - new Date();
    if (t <= 0) {
      countdown.innerHTML = 'VOTING CLOSED';
      towerCountdown.innerHTML = 'VOTING CLOSED';
      return;
    }
  
    const d = Math.floor(t / 86400000);
    const h = Math.floor(t / 3600000) % 24;
    const m = Math.floor(t / 60000) % 60;
    const s = Math.floor(t / 1000) % 60;
  
    const html = `
      <span class="countdown-unit"><div class="countdown-value">${d}</div><div class="countdown-label">days</div></span> :
      <span class="countdown-unit"><div class="countdown-value">${h}</div><div class="countdown-label">hours</div></span> :
      <span class="countdown-unit"><div class="countdown-value">${m}</div><div class="countdown-label">minutes</div></span> :
      <span class="countdown-unit"><div class="countdown-value">${s}</div><div class="countdown-label">seconds</div></span>
    `;
  
    countdown.innerHTML = html;
  }
  
  setInterval(renderCountdown, 1000);
  renderCountdown();
  
  const towerCountdownEl = document.getElementById('towerCountdownSimple');
  function updateTowerCountdown() {
    if (!towerCountdownEl) return;
    const now = new Date();
    let diff = TOWER_END - now;
  
    if (diff <= 0) {
      towerCountdownEl.textContent = 'VOTING CLOSED';
      return;
    }
  
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor(diff / 3600000) % 24;
    const minutes = Math.floor(diff / 60000) % 60;
    const seconds = Math.floor(diff / 1000) % 60;
  
    towerCountdownEl.innerHTML = `
      <div class="countdown-line">
        <span>${days}</span><span class="label">days</span> :
        <span>${hours}</span><span class="label">hours</span>
      </div>
      <div class="countdown-line">
        <span>${minutes}</span><span class="label">minutes</span> :
        <span>${seconds}</span><span class="label">seconds</span>
      </div>
    `;
  }
  
  updateTowerCountdown();
  setInterval(updateTowerCountdown, 1000);


  /* GREY BACKDROP — 40% opacity, sits below the completion image, closes overlay on tap */
  const overlayBackdrop = document.createElement('div');
  overlayBackdrop.id = 'overlayBackdrop';
  overlayBackdrop.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    z-index: 99;
    display: none;
  `;
  overlayBackdrop.onclick = () => closeOverlay();
  document.body.appendChild(overlayBackdrop);

  
  /* VOTE */
  const voteBtn = document.getElementById('voteBtn');

  voteBtn.onclick = async () => {
    console.log('CLICKED');
  
    if (!selected) {
      console.log('No selection');
      return;
    }
  
    try {
      const res = await fetch('/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driver: selected })
      });
  
      console.log('Response:', res);
  
      document.getElementById('overlayImg').src =
        `media/completion-photos/${selected}.png`;

      // Hide vote button to prevent repeat votes
      voteBtn.style.display = 'none';

      // Show backdrop then overlay
      overlayBackdrop.style.display = 'block';
      document.getElementById('overlay').style.display = 'flex';
  
      loadStats();
  
    } catch (err) {
      console.error('Vote error:', err);
    }
  };

  /* SHARE — stopPropagation so tapping share doesn't bubble to backdrop and close the overlay */
  if (shareBtn) {
    shareBtn.onclick = async (e) => {
      e.stopPropagation();
      if (!selected) return;
  
      const imageUrl = `media/completion-photos/${selected}.png`;
      const response = await fetch(imageUrl);
      const blob = await response.blob();
  
      const file = new File([blob], `${selected}.png`, { type: blob.type });
  
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          text: `I voted for ${selected}! Vote now at totallyascientist.com/vote`,
          url: 'https://totallyascientist.com/vote'
        });
      } else {
        alert('Sharing images is not supported on this device.');
      }
    };
  }
  
  function closeOverlay() {
    document.getElementById('overlay').style.display = 'none';
    overlayBackdrop.style.display = 'none';
  }
  
  /* TOWER */
  async function loadStats() {
    const res = await fetch('/stats', { cache: 'no-store' });
    let votes = await res.json();
  
    renderTower(votes);
  }
  
  function renderTower(votes) {
    towerData.innerHTML = '';

    const entries = drivers.map(name => [
      name,
      Number(votes[name]) || 0
    ]);

    const totalVotes = entries.reduce(
      (sum, [, count]) => sum + count,
      0
    );

    let scaled = entries.map(([name, count]) => {
      const pct = totalVotes > 0
        ? (count / totalVotes) * 100
        : 0;

      return [name, pct];
    });

    const allZero = scaled.every(e => e[1] === 0);

    if (allZero) {
      scaled.sort(() => Math.random() - 0.5);
    } else {
      scaled.sort((a, b) => b[1] - a[1]);
    }

    // Dynamically calculate space required for all drivers
    const rowHeight = 48;
    const startPosition = 142;

    towerData.style.position = 'relative';
    towerData.style.height =
      `${startPosition + scaled.length * rowHeight + 20}px`;

    scaled.forEach(([name, percentage], i) => {
      const row = document.createElement('div');
      row.className = 'towerRow';

      row.style.top = `${startPosition + i * rowHeight}px`;

      const img = document.createElement('img');
      img.src = `media/driver-names/${driverFile(name)}.png`;
      img.alt = name;

      const pct = document.createElement('span');
      pct.textContent = `${percentage.toFixed(2)}%`;

      row.appendChild(img);
      row.appendChild(pct);

      towerData.appendChild(row);
    });
  }
  
  loadStats();
  setInterval(loadStats, 3000);
});
