// HIRHIZ 3D: klavye, fare ve dokunmatik giriş
// Klavye: WASD/oklar yürü, Shift hızlı koş, Boşluk zıpla, F/J balyoz, R el bombası, E/K kalkan (basılı tut), Q/C yuvarlan, Enter çay at,
//  G goril, P/Esc duraklat. Tuşlar ayarlardan değişir (KEYS, bindKey; localStorage hirhiz3dTus); ekrandaki adları keyLabel() verir.
// Fare: oyuna tıklayınca imleç kilitlenir, fareyle kamera ve nişan; sol tık ateş (çay / rüşvet; balyoz savurmaz), sağ tık kalkan
// Telefon: ekranın solunda parmak nereye değerse orada oyun kolu açılır; sağda sürükleyince kamera döner; düğmeler sağ altta (solak düzende ters: input.lefty)
// Oyun kolu (PS / Xbox, standart düzen): sol çubuk yürü, sağ çubuk kamera, ✕ zıpla, ○ balyoz, □/R2 çay, △/L2 kalkan, L1 el bombası, R1 goril, L3 hızlı koş,
//  R3 ya da yön tuşu aşağı yuvarlan, Start duraklat. Menülerde yön tuşları / sol çubuk gezer, ✕ seçer, ○ geri (input.nav, padOk, padBack: kolmenu.js)
import { tr } from './i18n.js?v=1.45';
export const input = {
    mx: 0, my: 0,                 // hareket (-1..1), my +1 = ileri
    camDX: 0, camDY: 0,           // bu karedeki kamera dönüşü (piksel)
    jumpPressed: false, jumpHeld: false,
    hammerPressed: false, throwPressed: false, grenadePressed: false, gorillaPressed: false, rollPressed: false, skipPressed: false, shieldHeld: false, sprint: false,
    pausePressed: false, restartPressed: false,
    touch: false, camTouched: 0,  // son kamera dokunuşundan beri geçen süre (otomatik takip için)
    lefty: false,                 // solak düzen: oyun kolu sağda, düğmeler solda (settings.js)
    pad: false, padOk: false, padBack: false, padStart: false,   // oyun kolu kullanılıyor mu; menüler için ✕, ○ ve Start basışları (main.js her kare siler)
    nav: ''                       // menüde gezinme: 'up' | 'down' | 'left' | 'right' (kolun yön tuşları / sol çubuğu, klavye okları)
};
const keys = new Set();

// --- KLAVYE DÜZENİ ---
// e.code kullanılır: tuşun yeri sabittir, AZERTY'de de WASD'nin yerindeki tuşlar (ZQSD) çalışır
const DEF_KEYS = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', jump: 'Space', sprint: 'ShiftLeft', hammer: 'KeyF', throw: 'Enter', shield: 'KeyE', roll: 'KeyQ', grenade: 'KeyR', gorilla: 'KeyG', pause: 'KeyP' };
const ALT_KEYS = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], sprint: ['ShiftRight'], hammer: ['KeyJ'], shield: ['KeyK'], roll: ['KeyC'], pause: ['Escape'] };   // yedek tuşlar: başka bir eyleme verilmedikçe hep çalışır
export const KEYS = { ...DEF_KEYS };
try {
    const k = JSON.parse(localStorage.getItem('hirhiz3dTus') || '{}') || {};
    for (const a in DEF_KEYS) if (typeof k[a] === 'string' && /^[A-Za-z0-9]{2,20}$/.test(k[a])) KEYS[a] = k[a];
    if (new Set(Object.values(KEYS)).size !== Object.keys(KEYS).length) Object.assign(KEYS, DEF_KEYS);   // bozuk kayıt: iki eylem aynı tuşta
} catch (e) {}
const actOf = code => { for (const a in KEYS) if (KEYS[a] === code) return a; for (const a in ALT_KEYS) if (ALT_KEYS[a].includes(code)) return a; return null; };
const held = a => keys.has(KEYS[a]) || (ALT_KEYS[a] || []).some(k => keys.has(k) && actOf(k) === a);
// Bir eylemin tuşunu değiştir; tuş başka bir eylemdeyse ikisi yer değiştirir. action verilmezse hepsi varsayılana döner
export function bindKey(action, code) {
    if (!action) Object.assign(KEYS, DEF_KEYS);
    else { const other = Object.keys(KEYS).find(a => KEYS[a] === code); if (other) KEYS[other] = KEYS[action]; KEYS[action] = code; }
    try { localStorage.setItem('hirhiz3dTus', JSON.stringify(KEYS)); } catch (e) {}
}
let capture = null;
export function captureKey(fn) { capture = fn; }   // sıradaki basış fn(kod)'a gider (Esc: fn(null)); fn yoksa vazgeçilir
// Tuşun ekrandaki adı: klavyenin kendi düzenindeki harf (Chrome söyler, ötekilerde tuşa basıldıkça öğrenilir)
const LABEL = {}, NAMES = { ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL', ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT', Enter: 'ENTER', Tab: 'TAB', Escape: 'ESC', Backspace: '⌫', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((v, k) => { LABEL[k] = v.toLocaleUpperCase('en'); })).catch(() => {}); } catch (e) {}
export const keyLabel = a => { const c = KEYS[a] || a; return c === 'Space' ? tr('BOŞLUK') : NAMES[c] || LABEL[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'NUM '); };

// Yürüme tuşları tek yazı: WASD (AZERTY'de ZQSD), harf değillerse aralarında boşluk
export const moveKeys = () => { const k = ['up', 'left', 'down', 'right'].map(keyLabel); return k.join(k.every(x => x.length === 1) ? '' : ' '); };

let canvasEl = null, onAnyInput = null;
export function initInput(canvas, anyInput) {
    canvasEl = canvas; onAnyInput = anyInput;
    addEventListener('keydown', e => {
        if (capture) { const f = capture; capture = null; e.preventDefault(); if (e.key && e.key.length === 1) LABEL[e.code] = e.key.toLocaleUpperCase('en'); f(e.code === 'Escape' ? null : e.code); return; }
        if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !(e.target.type === 'range' && /^Arrow(Up|Down)$/.test(e.code))) return;   // yazı kutusuna (isim, oda kodu) yazarken oyun tuşu sayılmaz
        const play = !anyInput || anyInput(), arrow = /^Arrow(Up|Down|Left|Right)$/.exec(e.code);
        if (!play && arrow) { input.nav = arrow[1].toLowerCase(); e.preventDefault(); return; }   // menüde oklar gezer (kolmenu.js)
        if (play && (arrow || e.code === 'Space' || e.code === 'Tab')) e.preventDefault();
        if (e.repeat) return;
        if (e.key && e.key.length === 1 && e.key !== ' ' && !e.shiftKey && !e.altKey && !e.ctrlKey) LABEL[e.code] = e.key.toLocaleUpperCase('en');
        keys.add(e.code); clearPad();
        const a = actOf(e.code);
        if (a === 'jump') { input.jumpPressed = true; input.jumpHeld = true; }
        else if (a === 'hammer') input.hammerPressed = true;
        else if (a === 'throw') input.throwPressed = true;
        else if (a === 'grenade') input.grenadePressed = true;
        else if (a === 'gorilla') input.gorillaPressed = true;
        else if (a === 'roll') input.rollPressed = true;
        else if (a === 'pause') input.pausePressed = true;
        else if (!a && e.code === 'KeyT') input.skipPressed = true;   // öğreticiyi atla (ogretici.js)
    });
    addEventListener('keyup', e => {
        keys.delete(e.code);
        if (actOf(e.code) === 'jump') input.jumpHeld = false;
    });
    addEventListener('blur', () => { keys.clear(); input.jumpHeld = false; });

    // Fare: imleç kilidi
    canvas.addEventListener('mousedown', e => {
        if (input.touch) return;
        clearPad();
        if (document.pointerLockElement !== canvas) { if (anyInput && anyInput()) canvas.requestPointerLock?.(); return; }
        if (e.button === 0) input.throwPressed = true;   // sol tık: çay at (nişanlı)
        if (e.button === 2) mouseShield = true;
    });
    addEventListener('mouseup', e => { if (e.button === 2) mouseShield = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => {
        if (document.pointerLockElement === canvas) { input.camDX += e.movementX; input.camDY += e.movementY; if (e.movementX || e.movementY) clearPad(); }
    });

    initTouch(canvas);
    if (matchMedia('(pointer: coarse)').matches) setTouch();   // telefon ve tablet: düğmeler ilk dokunuşu beklemeden görünsün
}
let mouseShield = false;
export function releasePointer() { if (document.pointerLockElement) document.exitPointerLock?.(); }

// --- DOKUNMATİK ---
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, look = { id: null, x: 0, y: 0 };
let touchShield = false;
function initTouch(canvas) {
    const base = document.getElementById('joy'), knob = document.getElementById('joy-knob');
    const R = 60;
    canvas.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse') { clearTouch(); return; }   // dokunmatik ekranlı dizüstü: fareye dönünce fare yine çalışsın
        setTouch(); clearPad();
        if ((input.lefty ? e.clientX > innerWidth * 0.58 : e.clientX < innerWidth * 0.42) && joy.id === null) {
            joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = 0; joy.y = 0;
            base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on');
            knob.style.transform = 'translate(-50%,-50%)';
        } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
        canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
        if (e.pointerId === joy.id) {
            let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
            const d = Math.hypot(dx, dy);
            if (d > R) { dx *= R / d; dy *= R / d; }
            joy.x = dx / R; joy.y = -dy / R;
            knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        } else if (e.pointerId === look.id) {
            input.camDX += (e.clientX - look.x) * 1.6; input.camDY += (e.clientY - look.y) * 1.6;
            look.x = e.clientX; look.y = e.clientY; input.camTouched = 0;
        }
    });
    const end = e => {
        if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; base.classList.remove('on'); }
        if (e.pointerId === look.id) look.id = null;
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    // Düğmeler
    const btn = (id, down, up) => {
        const el = document.getElementById(id);
        el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setTouch(); el.classList.add('down'); down(); });
        const u = e => { el.classList.remove('down'); up && up(); };
        el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u);
    };
    // Telefonda kısa dokunuş da yüksek zıplasın: düğme en az 0.22 sn basılı sayılır
    let jumpDownAt = 0, jumpUpTimer = null;
    btn('b-jump', () => { clearTimeout(jumpUpTimer); jumpDownAt = performance.now(); input.jumpPressed = true; input.jumpHeld = true; },
        () => { clearTimeout(jumpUpTimer); jumpUpTimer = setTimeout(() => { input.jumpHeld = false; }, Math.max(0, 220 - (performance.now() - jumpDownAt))); });
    btn('b-hammer', () => { input.hammerPressed = true; });
    btn('b-bribe', () => { input.throwPressed = true; });
    btn('b-grenade', () => { input.grenadePressed = true; });
    btn('b-gorilla', () => { input.gorillaPressed = true; });
    btn('b-roll', () => { input.rollPressed = true; });
    btn('b-shield', () => { touchShield = true; }, () => { touchShield = false; });
}
function setTouch() {
    if (input.touch) return;
    input.touch = true; document.body.classList.add('touch');
}
function clearTouch() {
    if (!input.touch) return;
    input.touch = false; document.body.classList.remove('touch');
    joy.id = look.id = null; joy.x = joy.y = 0; touchShield = false; document.getElementById('joy').classList.remove('on');
}

// --- OYUN KOLU (Gamepad API) ---
// Kol kullanılınca input.touch açılmaz; body.pad sınıfı dokunmatik düğmeleri gizler. Klavye, fare ya da dokunuş kaldırır.
const PAD_DZ = 0.18;
let padPrev = [], padShield = false, padSprint = false;
function setPad() { if (!input.pad) { input.pad = true; document.body.classList.add('pad'); } }
function clearPad() { if (input.pad) { input.pad = false; document.body.classList.remove('pad'); } }
// Ölü bölge: dokunmatik oyun koluyla aynı ölçek
function deadZone(x, y) {
    const d = Math.hypot(x, y);
    if (d <= PAD_DZ) return [0, 0];
    const k = Math.min(1, (d - PAD_DZ) / 0.72) / d;
    return [x * k, y * k];
}
function firstPad() {
    try {
        const list = navigator.getGamepads ? navigator.getGamepads() : null;
        if (list) for (const g of list) if (g && g.connected !== false) return g;
    } catch (e) { }
    return null;
}
// pollInput içinden: basışlar yalnızca düğmenin basılmaya başladığı okumada tetiklenir (kenar algılama)
function readPad() {
    const gp = firstPad();
    if (!gp) { padPrev = []; padShield = padSprint = false; return [0, 0]; }
    const now = gp.buttons.map(b => !!b && (b.pressed || b.value > 0.5));
    const down = i => !!now[i], edge = i => !!now[i] && !padPrev[i];
    const ax = i => gp.axes[i] || 0;
    const [lx, ly] = deadZone(ax(0), -ax(1));   // yukarı = ileri
    const [rx, ry] = deadZone(ax(2), ax(3));
    if (now.some(Boolean) || lx || ly || rx || ry) setPad();
    if (edge(0)) { input.jumpPressed = true; input.jumpHeld = true; input.padOk = true; }
    else if (!down(0) && padPrev[0]) input.jumpHeld = false;
    if (edge(1)) { input.hammerPressed = true; input.padBack = true; }
    if (edge(11) || edge(13)) input.rollPressed = true;
    if (edge(2) || edge(7)) input.throwPressed = true;
    if (edge(4)) input.grenadePressed = true;
    if (edge(5)) input.gorillaPressed = true;
    if (edge(8)) input.skipPressed = true;   // Select
    if (edge(9)) { input.pausePressed = true; input.padStart = true; }
    if (edge(10)) padSprint = !padSprint;   // L3: hızlı koş; çubuk bırakılınca biter
    if (!lx && !ly) padSprint = false;
    padShield = down(3) || down(6);
    input.camDX += rx * 14; input.camDY += ry * 14;   // fareden yavaş, dokunmatikten akıcı
    // menüde gezinme: basılı tutunca yineler
    const nx = (down(15) ? 1 : 0) - (down(14) ? 1 : 0) || (Math.abs(lx) > 0.6 ? Math.sign(lx) : 0), ny = (down(13) ? 1 : 0) - (down(12) ? 1 : 0) || (Math.abs(ly) > 0.6 ? -Math.sign(ly) : 0);
    const d = ny ? (ny > 0 ? 'down' : 'up') : nx ? (nx > 0 ? 'right' : 'left') : '', t = performance.now();
    if (d !== navDir) { navDir = d; navT = t + 380; if (d) input.nav = d; } else if (d && t > navT) { navT = t + 130; input.nav = d; }
    padPrev = now;
    return [lx, ly];
}
let navDir = '', navT = 0;

// Her sabit adımın başında çağrılır: tuşlardan hareket vektörü
export function pollInput() {
    let x = 0, y = 0;
    if (held('left')) x -= 1;
    if (held('right')) x += 1;
    if (held('up')) y += 1;
    if (held('down')) y -= 1;
    const [px, py] = readPad();
    x += px; y += py;
    if (joy.id !== null) {
        const d = Math.hypot(joy.x, joy.y);
        if (d > 0.18) { const k = Math.min(1, (d - 0.18) / 0.72) / d; x += joy.x * k; y += joy.y * k; }
    }
    const d = Math.hypot(x, y);
    if (d > 1) { x /= d; y /= d; }
    input.mx = x; input.my = y;
    input.shieldHeld = held('shield') || mouseShield || touchShield || padShield;
    input.sprint = held('sprint') || padSprint;
}
// Basışlar sabit adımda kullanılınca silinir
export function consumePresses() {
    input.jumpPressed = input.hammerPressed = input.throwPressed = input.grenadePressed = input.gorillaPressed = input.rollPressed = input.skipPressed = false;
}
export function clearAll() {
    consumePresses(); input.pausePressed = input.restartPressed = false;
    input.camDX = input.camDY = 0; mouseShield = touchShield = false;
    input.padOk = input.padBack = input.padStart = false; input.nav = '';
}
