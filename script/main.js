// ── THEME TOGGLE ──────────────────────────────────────────────
(function(){
  const btn = document.querySelector('[data-theme-toggle]');
  const root = document.documentElement;
  const SUN  = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`;
  const MOON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  let dark = root.getAttribute('data-theme') === 'dark' ||
             (!root.getAttribute('data-theme') && matchMedia('(prefers-color-scheme:dark)').matches);
  const apply = d => {
    root.setAttribute('data-theme', d ? 'dark' : 'light');
    btn.innerHTML = d ? SUN : MOON;
    btn.setAttribute('aria-label', `Switch to ${d ? 'light' : 'dark'} mode`);
  };
  apply(dark);
  btn.addEventListener('click', () => { dark = !dark; apply(dark); });
})();

// ── RADAR ANIMATION ───────────────────────────────────────────
(function(){
  const canvas = document.getElementById('radar-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const SIZE = 240;
  canvas.width = SIZE; canvas.height = SIZE;
  const CX = SIZE/2, CY = SIZE/2, R = SIZE * 0.43;
  let angle = -Math.PI/2;

  // Persistent blips
  const blips = Array.from({length:9}, () => {
    const a = Math.random() * Math.PI * 2;
    const d = (Math.random() * 0.75 + 0.15) * R;
    return { x: CX + Math.cos(a)*d, y: CY + Math.sin(a)*d, alpha: 0, a };
  });

  function draw() {
    ctx.clearRect(0, 0, SIZE, SIZE);

    // Outer glow
    const outerGlow = ctx.createRadialGradient(CX, CY, R*.8, CX, CY, R*1.1);
    outerGlow.addColorStop(0, 'rgba(0,212,170,0)');
    outerGlow.addColorStop(1, 'rgba(0,212,170,0.04)');
    ctx.fillStyle = outerGlow;
    ctx.fillRect(0,0,SIZE,SIZE);

    // Rings
    [0.25,0.5,0.75,1].forEach((f,i) => {
      ctx.beginPath();
      ctx.arc(CX,CY,R*f,0,Math.PI*2);
      ctx.strokeStyle = `rgba(0,212,170,${0.08+i*0.03})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Cross hairs
    ctx.strokeStyle = 'rgba(0,212,170,0.07)';
    ctx.lineWidth = 0.5;
    [0,Math.PI/4,Math.PI/2,Math.PI*3/4].forEach(a => {
      ctx.beginPath();
      ctx.moveTo(CX+Math.cos(a)*R, CY+Math.sin(a)*R);
      ctx.lineTo(CX-Math.cos(a)*R, CY-Math.sin(a)*R);
      ctx.stroke();
    });

    // Sweep trail (wedge sectors)
    ctx.save();
    ctx.beginPath(); ctx.arc(CX,CY,R,0,Math.PI*2); ctx.clip();
    const trailAngle = Math.PI * 0.7;
    const steps = 72;
    for (let i = 0; i < steps; i++) {
      const a1 = angle - (trailAngle * i / steps);
      const a2 = angle - (trailAngle * (i+1) / steps);
      const alpha = 0.28 * Math.pow(1 - i/steps, 1.4);
      ctx.beginPath();
      ctx.moveTo(CX,CY);
      ctx.arc(CX,CY,R,a1,a2,true);
      ctx.closePath();
      ctx.fillStyle = `rgba(0,212,170,${alpha})`;
      ctx.fill();
    }
    ctx.restore();

    // Sweep arm (leading edge)
    ctx.beginPath();
    ctx.moveTo(CX,CY);
    ctx.lineTo(CX+Math.cos(angle)*R, CY+Math.sin(angle)*R);
    ctx.strokeStyle = 'rgba(0,212,170,0.95)';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = 'rgba(0,212,170,0.7)';
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Blips
    blips.forEach(b => {
      let diff = ((angle - b.a) % (Math.PI*2) + Math.PI*2) % (Math.PI*2);
      if (diff < 0.12) b.alpha = 1;
      else b.alpha = Math.max(0, b.alpha - 0.005);
      if (b.alpha > 0.02) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3.5, 0, Math.PI*2);
        ctx.fillStyle = `rgba(0,212,170,${b.alpha})`;
        ctx.shadowColor = 'rgba(0,212,170,0.9)';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
        // Ring around blip
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7, 0, Math.PI*2);
        ctx.strokeStyle = `rgba(0,212,170,${b.alpha * 0.4})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    });

    // Center pip
    ctx.beginPath(); ctx.arc(CX,CY,3,0,Math.PI*2);
    ctx.fillStyle = 'rgba(0,212,170,0.8)';
    ctx.shadowColor = 'rgba(0,212,170,0.9)'; ctx.shadowBlur = 8;
    ctx.fill(); ctx.shadowBlur = 0;

    // Outer border
    ctx.beginPath(); ctx.arc(CX,CY,R,0,Math.PI*2);
    ctx.strokeStyle = 'rgba(0,212,170,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();

    angle += 0.017;
    requestAnimationFrame(draw);
  }
  draw();
})();

// ── PUZZLE UNLOCK — AES-256-GCM ─────────────────────────────
//
// The inner circle content is AES-256-GCM encrypted with PBKDF2 key derivation.
// Viewing source only shows encrypted base64 gibberish — unreadable without the key.
//
// TO RE-ENCRYPT WITH YOUR OWN CONTENT & PASSPHRASE:
//   1. Open browser console on any page and run the encrypt() helper below.
//   2. Copy the output string and replace ENCRYPTED_CONTENT.
//   3. Update the riddle text in the HTML.
//
// encrypt() helper — run in console:
//   async function encryptContent(html, passphrase) {
//     const salt = crypto.getRandomValues(new Uint8Array(16));
//     const iv   = crypto.getRandomValues(new Uint8Array(12));
//     const km   = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
//     const key  = await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'}, km, {name:'AES-GCM',length:256}, false, ['encrypt']);
//     const ct   = await crypto.subtle.encrypt({name:'AES-GCM',iv}, key, new TextEncoder().encode(html));
//     const combined = new Uint8Array(16+12+ct.byteLength);
//     combined.set(salt,0); combined.set(iv,16); combined.set(new Uint8Array(ct),28);
//     return btoa(String.fromCharCode(...combined));
//   }
//   encryptContent('<h2>your secret html</h2>', 'yourpassphrase').then(console.log)

const ENCRYPTED_CONTENT = 'r9JCRUWGPzHzLZ5mlzoYvnGIcboLhF5dZg4s3uf91zDg62aV6E1xMyKD05UvG65hZXWznV9k+NnE1tNd9Kv29gkjWN361MgcgwZsvBrd/YUi1uJV+Jn5kpfu20ZLo/940NYknGEWO6FWEMyTiIRG2b1b4F8Y0dgYXoSV/Zlrz+1RfsdIC7k767BL1/GfGO+BedGq1/K/s+NfmfAbXJXjXZQzxo0U0zG581tFLrZkFmzhGH2x2IgU4c8OjOL3u007tTwEpCsXWSiyjWbfCx1jf57BFPlFTXKbj1EG3Uue5ctzWX+ZitU0aVWYL8CNgzGKise8yP+m/UliFW1LkGAVlieegCAqZ7aZAPo3KLwYrPQ/qys62xJnbpsmhC7wAL1JfOxAL9jEWA5RaMEHQx2c1PGcbkx3pM67IrRPG/Rtxsrc02X0mTrcoxQ9SP68qr2E3yX/caey3NtioBwyD5e5M3saYIwqNLJfgbppDWtNut45J5WSW7JrsQe8jfkTgMXG5C0X/457U2wS2MhHOmA+IayQYUykbb96QeJzvi3opPmMF5G0Z7YthbPztdv4BWhZEQReyANsGilgrxUmiZP/loEosI9TP4meP4IdalX7Ms4EeoHHRbIFxKhveEzP+MGiPIlBCQjdX/hGpzmER4CkN0egpjFpvxSIylylCr1c2Fs9+V2JX9Q7v4g4vXT24bDSgkuE4fWM71KHxwHvQ2qQogBPwJusb1iM8S1yVUTeGr8aRdT+bhuT3I0A65/BJibYKxpzDYCUSMqogngItcFNOjha7rNfEnOr9I0WJYQG3CkhWpu6YTUNz9u5pjNVlmZmUIT1ED0GZhZ3xmw3httWMb/kzXsGUEMj5lYe+hr0CssiJRk87+4pW8mgdGQPP4exQf/8/DgnZL2WsfnI1fg3/Vb0mmV1MSDKSmFMvWhZv28hIkHMCIpjWvV7yrpDyAptWVOPUqUOJyA/B2mxuUu8a2S2d6CIgF/RHbuGAoUtMQfCAdBQlNwHcpPL+MBgY2YAcUc9Lii80t3k36tpMGmUNCynj6UBoWnmy1z3hjlsftL9D5JCCfwh49QDp+r89x4GiIfRVukTXk+HOPfPe839F9O4Lmw3+MppWDeTDKNEr6VbvVB2zbmnrZbCpldDNUhhIciIew/1X4JinMZu2sXHhGzxIFeD1Lcgp6kx2REP9QCDavtDx8J+VR4pCuJ8xswkgeRNEHYeC3+JxWabk3hFiiIKoOT4i1FVLtBnN5g8nWpWvcZ6FS8YJT9w67JYTfkSdInFqlAIup4FM+yKT5lfHyb9IHXf6xbUW2VvuwzceVQG/SR02SPHkVjvmkVYszIPbOAvYvGIv5zXF25/jIu8mkE1XZqA0k2ZobbSSMDg0DTX2fE5nt6Usg07FDt/a8Z6tKLkbr/Pnfi6ITNzP5tHiBeGRDS4pXovJazPO7d7ruwF4gl+XxF6NWbkBQxXPR5m2oPpBfxWahCK67qNIiCr6sfNaDo82oE/OuRoX2OhYG+zWbLvUE85zybuEzfstrD225U9G9aEVBObY74FAwirX7GOkZ2iuhIAbB+3Tg8TACCgUi3+6ZxDAj7Nc/D1paaoAjfLYuLCL1qvTr86fYnwHvz6NclbyC5MfJujVAT8SWanLCajLKu2oiHwnPy++6EDtxWDG9nTDjQWpGR33PrxU9EQxL5PxYdjCQWKIDRLKht8UEco5+BPe1gtn3haLpvB2o4odh6FiyzGB1Z/Zx9PByrHN3Q8IwnBxSd6MBwuktmkiFghfRsBHVbq+m1i6Al2wwMr5lW7ozFrReDAsyG0';

async function deriveKey(passphrase, salt) {
  const km = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name:'PBKDF2', salt, iterations:100000, hash:'SHA-256' },
    km,
    { name:'AES-GCM', length:256 },
    false, ['decrypt']
  );
}

const inp = document.getElementById('code-input');
const btn = document.getElementById('unlock-btn');
const fb  = document.getElementById('t-feedback');
const ic  = document.getElementById('inner-circle');
let tries = 0;

const hints = [
  '→ decryption_failed. try again.',
  '→ incorrect. think: student → ??? → master',
  '→ still wrong. japanese dojo culture?',
  "→ hint: it's a japanese honorific for a senior.",
  '→ the answer is literally your own nickname.',
];

async function tryUnlock() {
  const passphrase = inp.value.trim().toLowerCase();
  if (!passphrase) return;
  fb.textContent = '→ deriving key... (100k PBKDF2 iterations)';
  fb.className   = 't-feedback';
  btn.disabled = true;
  try {
    const combined   = Uint8Array.from(atob(ENCRYPTED_CONTENT), c => c.charCodeAt(0));
    const salt       = combined.slice(0, 16);
    const iv         = combined.slice(16, 28);
    const ciphertext = combined.slice(28);
    const key        = await deriveKey(passphrase, salt);
    const plaintext  = await crypto.subtle.decrypt({ name:'AES-GCM', iv }, key, ciphertext);
    const decoded    = new TextDecoder().decode(plaintext);
    // Inject decrypted HTML — only reachable if passphrase is correct
    ic.innerHTML = decoded;
    ic.classList.add('open');
    fb.textContent  = '→ aes_gcm OK. vault OPEN. welcome.';
    fb.className    = 't-feedback ok';
    // Update vault state to unlocked
    const vaultStateEl = document.getElementById('vault-state');
    if (vaultStateEl) {
      vaultStateEl.textContent = 'UNLOCKED';
      vaultStateEl.className = 'val'; // Change from err to val class for green color
    }
    inp.disabled = true;
    setTimeout(() => {
      ic.scrollIntoView({ behavior:'smooth', block:'start' });
      launchConfetti();
    }, 300);
  } catch (_) {
    // AES-GCM auth tag mismatch = wrong key — content never touches the DOM
    tries++;
    fb.textContent = hints[Math.min(tries-1, hints.length-1)];
    fb.className   = 't-feedback err';
    inp.classList.add('shake');
    setTimeout(() => inp.classList.remove('shake'), 450);
    btn.disabled = false;
  }
}

btn.addEventListener('click', tryUnlock);
inp.addEventListener('keydown', e => { if(e.key==='Enter') tryUnlock(); });

// ── MAILTO FALLBACK ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const mailtoLinks = document.querySelectorAll('a[href^="mailto:"]');
  mailtoLinks.forEach(link => {
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      const email = link.href.replace('mailto:', '');

      try {
        // Try to copy email to clipboard
        await navigator.clipboard.writeText(email);
        // Show success feedback
        const descEl = link.querySelector('.link-desc');
        const originalText = descEl.textContent;
        descEl.textContent = '✓ Copied to clipboard!';
        descEl.style.color = 'var(--color-primary)';
        setTimeout(() => {
          descEl.textContent = originalText;
          descEl.style.color = '';
        }, 2000);
      } catch (error) {
        // Fallback: show alert with email
        alert(`Email: ${email}\n\nCopy this address and paste it into your email client.`);
      }
    });
  });
});

// ── CONFETTI ──────────────────────────────────────────────────
function launchConfetti() {
  const cv = document.getElementById('confetti-canvas');
  const cx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const pal = ['#00d4aa','#00a882','#2d8fff','#c2d4e8','#ffa94d','#28c840'];
  const ps = Array.from({length:140}, () => ({
    x: Math.random()*cv.width, y: Math.random()*cv.height - cv.height,
    w: Math.random()*9+3, h: Math.random()*4+2,
    color: pal[Math.floor(Math.random()*pal.length)],
    rot: Math.random()*Math.PI*2,
    vx: (Math.random()-.5)*3, vy: Math.random()*3.5+1.5,
    vr: (Math.random()-.5)*0.17, alpha: 1,
  }));
  (function draw() {
    cx.clearRect(0,0,cv.width,cv.height);
    let alive = false;
    ps.forEach(p => {
      p.x+=p.vx; p.y+=p.vy; p.rot+=p.vr;
      if(p.y > cv.height*.75) p.alpha -= 0.022;
      if(p.alpha > 0) { alive = true; }
      cx.save(); cx.globalAlpha=Math.max(0,p.alpha);
      cx.translate(p.x,p.y); cx.rotate(p.rot);
      cx.fillStyle=p.color; cx.fillRect(-p.w/2,-p.h/2,p.w,p.h);
      cx.restore();
    });
    if(alive) requestAnimationFrame(draw);
    else cx.clearRect(0,0,cv.width,cv.height);
  })();
}