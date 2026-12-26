// HIRHIZ 3D: 3D sürüme özel hikâye değişiklikleri (story2d.js'ten SONRA yüklenir; story2d.js otomatik üretildiği için ona dokunulmaz).
//   8. bölüm: polis yok, ABİLER var (kitap, tesbih, takke); çiftlik evinin bahçesi
//   9. bölüm: Selo dağa kaçar; yolda keleşli teröristler, bombacılar, mayınlar, canlı bombalar
//   11. bölüm (yalnız 3D'de): seçim gecesi, trafoya kedi girer, elektrikler gider
// Yeni karakterler elle çizilmiş 8x8 piksel yüzlerdir (lisans gerekmez).
Object.assign(PIX_FACES, {
    abi:    { pal: { h: '#1c1917', s: '#e0ac69', e: '#111827', m: '#1c1917', w: '#f8fafc' },
              rows: ['.hhhhhh.', 'hhhhhhhh', 'hssssssh', 'sesssess', 'ssssssss', 'smmmmmms', 'ssssssss', '.wwwwww.'] },
    takke:  { pal: { h: '#f8fafc', s: '#d9a27c', e: '#111827', m: '#292524', b: '#292524' },
              rows: ['.hhhhhh.', 'hhhhhhhh', 'ssssssss', 'sesssess', 'ssssssss', 'sbmmmmbs', 'sbbbbbbs', '.bbbbbb.'] },
    terror: { pal: { k: '#111827', s: '#c68642', e: '#f8fafc', r: '#7f1d1d' },
              rows: ['kkkkkkkk', 'kkkkkkkk', 'kkrkkrkk', 'ksesseks', 'kkkkkkkk', 'kkkkkkkk', 'kkrkkrkk', '.kkkkkk.'] }
});
Object.assign(STORY_CAST, {
    abi:    { pix: 'abi', suit: '#1f2937', arm: '#1f2937', leg: '#111827', shoe: '#000', hand: '#e0ac69', tie: '#111827' },
    takke:  { pix: 'takke', suit: '#3f3f46', arm: '#3f3f46', leg: '#1f2937', shoe: '#000', hand: '#d9a27c' },
    terror: { pix: 'terror', suit: '#4d5b2a', arm: '#4d5b2a', leg: '#3f3f1f', shoe: '#1c1917', hand: '#c68642' }
});
Object.assign(STORY_BG, {
    // Çiftlik evinin bahar bahçesi: çimen, çiçekler, beyaz çit, ahşap ev
    garden(c, time) {
        storySky(c, ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#e0f2fe']);
        c.fillStyle = '#fde047'; c.fillRect(820, 40, 56, 56);
        // ahşap çiftlik evi
        c.fillStyle = '#92400e'; c.fillRect(560, 230, 320, 210);
        for (let y = 236; y < 440; y += 16) { c.fillStyle = '#a16207'; c.fillRect(560, y, 320, 6); }
        for (let k = 0; k < 6; k++) { c.fillStyle = '#365314'; c.fillRect(548 + k * 24, 230 - k * 18, 344 - k * 48, 18); }
        c.fillStyle = '#e0f2fe'; [600, 780].forEach(x => { c.fillRect(x, 280, 60, 50); c.fillStyle = '#f8fafc'; c.fillRect(x + 28, 280, 4, 50); c.fillStyle = '#e0f2fe'; });
        c.fillStyle = '#78350f'; c.fillRect(690, 340, 60, 100);
        c.fillStyle = '#14532d'; c.font = 'bold 13px monospace'; c.textAlign = 'center'; c.fillText('GOLDEN GENERATION', 720, 262);
        // ağaçlar
        [[60, 250], [200, 270], [420, 240]].forEach(([x, y]) => { c.fillStyle = '#6b4423'; c.fillRect(x + 28, y + 60, 16, 140); c.fillStyle = '#4d7c0f'; c.fillRect(x, y, 72, 72); c.fillStyle = '#65a30d'; c.fillRect(x + 8, y - 16, 56, 24); c.fillStyle = '#ef4444'; c.fillRect(x + 14, y + 20, 8, 8); c.fillRect(x + 46, y + 40, 8, 8); });
        storyGround(c, '#4d7c0f', '#3f6212');
        // beyaz çit ve çiçekler
        for (let x = 0; x < STORY_W; x += 40) { c.fillStyle = '#f8fafc'; c.fillRect(x + 6, 396, 10, 44); }
        c.fillStyle = '#f8fafc'; c.fillRect(0, 408, STORY_W, 6); c.fillRect(0, 426, STORY_W, 6);
        for (let i = 0; i < 40; i++) { c.fillStyle = ['#f43f5e', '#facc15', '#a855f7', '#f8fafc'][i % 4]; c.fillRect((storyHash(i) * STORY_W) | 0, 446 + ((storyHash(i + 9) * 60) | 0), 8, 8); }
    },
    // Dağ: karlı zirveler, kayalıklar, mağara, kamp çadırları
    mountain(c, time) {
        storySky(c, ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe']);
        const peak = (x, w, h, col) => { for (let k = 0; k * 16 < h; k++) { const ww = w * (1 - k * 16 / h); c.fillStyle = k * 16 > h * 0.72 ? '#f8fafc' : col; c.fillRect(x + (w - ww) / 2, STORY_GROUND - 40 - k * 16, ww, 16); } };
        peak(-60, 420, 300, '#64748b'); peak(260, 520, 360, '#475569'); peak(640, 420, 280, '#64748b');
        // kayalıklar ve mağara
        for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#78716c' : '#57534e'; c.fillRect(i * 84, STORY_GROUND - 70 - (i % 3) * 18, 80, 70 + (i % 3) * 18); }
        c.fillStyle = '#0c0a09'; c.fillRect(420, STORY_GROUND - 64, 90, 64); c.fillRect(434, STORY_GROUND - 78, 62, 14);
        // çadırlar ve kamp ateşi
        [[120, '#4d5b2a'], [700, '#57534e']].forEach(([x, col]) => { for (let k = 0; k < 5; k++) { c.fillStyle = col; c.fillRect(x + k * 12, STORY_GROUND - 20 - k * 16, 120 - k * 24, 16); } c.fillStyle = '#1c1917'; c.fillRect(x + 48, STORY_GROUND - 34, 24, 34); });
        const f = Math.sin(time * 12) > 0;
        c.fillStyle = '#78350f'; c.fillRect(580, STORY_GROUND - 8, 40, 8);
        c.fillStyle = f ? '#f97316' : '#facc15'; c.fillRect(588, STORY_GROUND - 28, 24, 20); c.fillStyle = '#fde047'; c.fillRect(596, STORY_GROUND - (f ? 40 : 34), 8, 12);
        storyGround(c, '#78716c', '#57534e');
    }
});
// 8. bölüm: abiler
STORIES[8] = [
    { bg: 'garden', say: { key: 's8a' }, actors: [{ who: 'feto', x: 600, dir: -1 }, { who: 'abi', x: 360, dir: 1 }, { who: 'takke', x: 470, dir: 1 }] },
    { bg: 'garden', say: { who: 'feto', key: 's8b' }, actors: [{ who: 'feto', x: 600, dir: -1, talk: true, wave: true }, { who: 'abi', x: 360, dir: 1 }, { who: 'takke', x: 470, dir: 1, jump: true }] },
    { bg: 'garden', say: { who: 'abi', key: 's8d' }, actors: [{ who: 'abi', x: 420, dir: -1, talk: true }, { who: 'takke', x: 540, dir: -1, jump: true }, { who: 'abi', x: 660, dir: -1 }] },
    { bg: 'garden', props: ['rain'], say: { who: 'recep', key: 's8c' },
      actors: [{ who: 'recep', x: -100, to: 260, dir: 1, talk: true }, { who: 'abi', x: 480, dir: -1, jump: true }, { who: 'feto', x: 640, dir: -1, jump: true }] },
    { bg: 'card', card: { title: 'm8t', text: 'm8' } }
];
// 9. bölüm: Selo dağa kaçar
STORIES[9] = [
    STORIES[9][0], STORIES[9][1], STORIES[9][2],
    { bg: 'mountain', say: { key: 's9m' }, actors: [{ who: 'selo', x: 480, dir: 1, wave: true }, { who: 'terror', x: 620, dir: -1 }, { who: 'terror', x: 740, dir: -1, jump: true }] },
    { bg: 'mountain', say: { who: 'recep', key: 's9n' }, actors: [{ who: 'recep', x: -100, to: 240, dir: 1, talk: true }, { who: 'terror', x: 620, dir: -1, jump: true }, { who: 'selo', x: 760, dir: -1 }] },
    { bg: 'card', card: { title: 'm9t', text: 'm9' } }
];
const STORY3D_TEXT = {
    tr: { abi: 'ABİ', takke: 'ABİ', terror: 'TERÖRİST',
          s8a: 'Pensilvanya, Saylorsburg. FETÖ çiftlik evinin bahçesinde; etrafı abilerle dolu...',
          s8d: 'Hocaefendi rahatsız edilmesin! Kitap, tesbih, takke... hepsi hazır!',
          m8: 'Çiftlik evinin bahçesinde abileri geç: kitap atarlar, tesbih boynuna asılıp patlar, takke bomba gibi düşer! Sonra FETÖ\'yle son kez karşılaş!',
          s9m: 'Selo dağa çıktı! Yollar keleşli teröristlerle, bombacılarla ve mayınlarla dolu...',
          s9n: 'Dağ taş demem, gelirim! Mayınlara basmadan, canlı bombaya yakalanmadan!',
          m9t: 'GÖREV 9: DAĞDA SELO', m9: 'Keleşliler barikatın arkasından kalkıp ateş eder, bombacılar çukurdan bomba atar, canlı bombalar bağırarak koşar: yaklaşmadan durdur! Mayınlar bip bip öter: hemen uzaklaş! Sonra SELO\'yu yen ve hücreye tık!' },
    en: { abi: 'ABI', takke: 'ABI', terror: 'TERRORIST',
          s8a: 'Saylorsburg, Pennsylvania. FETÖ is in the farmhouse garden, surrounded by his "abis"...',
          s8d: 'Do not disturb Hocaefendi! Books, prayer beads, skullcaps... all ready!',
          m8: 'Get past the abis in the farmhouse garden: they throw books, prayer beads hang on your neck and explode, skullcaps fall like bombs! Then face FETÖ one last time!',
          s9m: 'Selo fled to the mountains! The paths are full of armed terrorists, bombers and mines...',
          s9n: 'Mountains won\'t stop me! No stepping on mines, no getting caught by a suicide bomber!',
          m9t: 'MISSION 9: SELO IN THE MOUNTAINS', m9: 'Riflemen pop up from barricades and fire, bombers throw from foxholes, suicide bombers run screaming: stop them before they reach you! Mines beep: get away fast! Then beat SELO and lock him up!' },
    fr: { abi: 'ABI', takke: 'ABI', terror: 'TERRORISTE',
          s8a: 'Saylorsburg, Pennsylvanie. FETÖ est dans le jardin de la ferme, entouré de ses « abis »...',
          s8d: 'Ne dérangez pas Hocaefendi ! Livres, chapelets, calottes... tout est prêt !',
          m8: 'Passe les abis dans le jardin : ils lancent des livres, le chapelet s\'accroche à ton cou et explose, la calotte tombe comme une bombe ! Puis affronte FETÖ une dernière fois !',
          s9m: 'Selo a fui dans les montagnes ! Les chemins sont pleins de terroristes armés, de poseurs de bombes et de mines...',
          s9n: 'Les montagnes ne m\'arrêteront pas ! Pas de mine, pas de kamikaze !',
          m9t: 'MISSION 9 : SELO DANS LA MONTAGNE', m9: 'Les tireurs surgissent des barricades, les poseurs de bombes lancent depuis leurs trous, les kamikazes courent en criant : arrête-les avant ! Les mines bipent : éloigne-toi ! Puis bats SELO et enferme-le !' },
    nl: { abi: 'ABI', takke: 'ABI', terror: 'TERRORIST',
          s8a: 'Saylorsburg, Pennsylvania. FETÖ is in de tuin van de boerderij, omringd door zijn "abi\'s"...',
          s8d: 'Stoor Hocaefendi niet! Boeken, gebedskralen, keppeltjes... alles klaar!',
          m8: 'Kom langs de abi\'s in de tuin: ze gooien boeken, gebedskralen hangen om je nek en ontploffen, keppeltjes vallen als bommen! Versla dan FETÖ voor de laatste keer!',
          s9m: 'Selo is de bergen in gevlucht! De paden zitten vol gewapende terroristen, bommengooiers en mijnen...',
          s9n: 'Geen berg houdt mij tegen! Niet op mijnen stappen, geen zelfmoordterrorist!',
          m9t: 'MISSIE 9: SELO IN DE BERGEN', m9: 'Schutters duiken op achter barricades, bommengooiers gooien vanuit kuilen, zelfmoordterroristen rennen schreeuwend: stop ze op tijd! Mijnen piepen: snel weg! Versla dan SELO en sluit hem op!' },
    de: { abi: 'ABI', takke: 'ABI', terror: 'TERRORIST',
          s8a: 'Saylorsburg, Pennsylvania. FETÖ ist im Garten des Farmhauses, umringt von seinen „Abis"...',
          s8d: 'Stört Hocaefendi nicht! Bücher, Gebetsketten, Kappen... alles bereit!',
          m8: 'Komm an den Abis im Garten vorbei: Sie werfen Bücher, Gebetsketten hängen sich um deinen Hals und explodieren, Kappen fallen wie Bomben! Dann stell dich FETÖ ein letztes Mal!',
          s9m: 'Selo ist in die Berge geflohen! Die Wege sind voller bewaffneter Terroristen, Bombenwerfer und Minen...',
          s9n: 'Kein Berg hält mich auf! Nicht auf Minen treten, keinen Selbstmordattentäter heranlassen!',
          m9t: 'MISSION 9: SELO IN DEN BERGEN', m9: 'Schützen tauchen hinter Barrikaden auf, Bombenwerfer werfen aus Erdlöchern, Selbstmordattentäter rennen schreiend heran: halte sie vorher auf! Minen piepen: schnell weg! Dann besiege SELO und sperr ihn ein!' },
    ru: { abi: 'АБИ', takke: 'АБИ', terror: 'ТЕРРОРИСТ',
          s8a: 'Сейлорсберг, Пенсильвания. ФЕТÖ в саду фермы, вокруг него «аби»...',
          s8d: 'Не беспокоить Ходжаэфенди! Книги, чётки, тюбетейки... всё готово!',
          m8: 'Пройди аби в саду: они кидают книги, чётки повисают на шее и взрываются, тюбетейки падают как бомбы! Потом сразись с ФЕТÖ в последний раз!',
          s9m: 'Село сбежал в горы! На тропах террористы с автоматами, гранатомётчики и мины...',
          s9n: 'Горы меня не остановят! Не наступать на мины, не подпускать смертника!',
          m9t: 'МИССИЯ 9: СЕЛО В ГОРАХ', m9: 'Стрелки встают из-за баррикад, гранатомётчики бросают из окопов, смертники бегут с криком: останови их заранее! Мины пищат: скорее прочь! Потом победи СЕЛО и запри его!' }
};
for (const L in STORY3D_TEXT) if (STORY_TEXT[L]) Object.assign(STORY_TEXT[L], STORY3D_TEXT[L]);

// ===== 11. BÖLÜM: TRAFO KEDİSİ =====
// Seçim gecesi, uydurma partiler ve uydurma spiker; "trafoya kedi girdi" → karanlık; HIRHIZ'ın para sayma makinesi durur; kediyi elektrik çarpar, büyür.
Object.assign(PIX_FACES, {
    spiker: { pal: { h: '#3b2314', s: '#e8b48f', e: '#1c1917', w: '#fff', m: '#b45367', g: '#1c1917' },
              rows: ['.hhhhhh.', 'hhhhhhhh', 'hsssssh.', 'gegsgegs', 'ssssssss', 'ssssssss', 'sswmmwss', '.ssssss.'] }
});
Object.assign(STORY_CAST, { spiker: { pix: 'spiker', suit: '#312e81', arm: '#312e81', leg: '#1e1b4b', shoe: '#000', hand: '#e8b48f', tie: '#dc2626' } });
// Blok kedi: gövde rengi, göz rengi ve boy (birim: PX kare)
function storyCat(c, x, y, u, fur, eye, time, spiky) {
    const B = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x + a * u), Math.round(y - b * u), Math.ceil(w * u), Math.ceil(h * u)); }, wag = Math.round(Math.sin(time * 3) * 2);
    B(15 + wag, 17, 2, 9, fur); B(14, 9, 2, 6, fur); B(2, 11, 13, 7, fur); [2, 5, 10, 13].forEach(a => B(a, 4, 2, 4, fur));
    B(-4, 18, 9, 8, fur); B(-4, 21, 2, 3, fur); B(3, 21, 2, 3, fur); if (spiky) for (let i = 0; i < 7; i++) B(4 + i * 1.7, 12 + (i % 2) + Math.round(Math.abs(Math.sin(time * 20 + i))), 1, 2, fur);
    if (Math.floor(time * 0.7) % 5 || spiky) { B(-2.5, 16, 2, 2, eye); B(1.5, 16, 2, 2, eye); B(-1.8, 16, 0.7, 2, '#0b0f19'); B(2.2, 16, 0.7, 2, '#0b0f19'); }
    B(0, 13, 1, 1, '#f9a8d4');
}
function storyBolt(c, x, y, h, seed) { let px = x; c.fillStyle = '#e0f2fe'; for (let k = 0; k < h; k += 14) { const nx = px + Math.round((storyHash(seed + k) - 0.5) * 6) * 6; c.fillRect(Math.min(px, nx), y + k, Math.abs(nx - px) + 6, 6); c.fillRect(nx, y + k, 6, 14); px = nx; } }
Object.assign(STORY_BG, {
    // Seçim gecesi stüdyosu: arkada değişip duran sayım tablosu
    sayim(c, time) {
        c.fillStyle = '#0f1b4c'; c.fillRect(0, 0, STORY_W, STORY_H); for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#14235f' : '#0f1b4c'; c.fillRect(i * 72, 0, 72, STORY_GROUND); }
        blockRect(c, 470, 176, 430, 210, '#020617'); c.fillStyle = '#dc2626'; c.fillRect(470, 176, 430, 34); c.fillStyle = '#fff'; c.font = 'bold 20px monospace'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(storyT('b11a'), 685, 200);
        [['#f97316', 'b11k'], ['#22c55e', 'b11t'], ['#a855f7', 'b11m']].forEach(([col, key], i) => { const v = 33 + Math.round(Math.sin(time * 0.9 + i * 2.1) * 3), y = 230 + i * 50; c.fillStyle = '#fff'; c.font = 'bold 16px monospace'; c.textAlign = 'left'; c.fillText(storyT(key), 484, y + 22); c.fillStyle = '#1e293b'; c.fillRect(620, y, 210, 30); c.fillStyle = col; c.fillRect(620, y, v * 6, 30); c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText(lang === 'tr' ? '%' + v : v + '%', 890, y + 22); });
        c.fillStyle = '#fbbf24'; c.fillRect(0, STORY_GROUND - 34, STORY_W, 34); c.fillStyle = '#111827'; c.font = 'bold 20px monospace'; c.textAlign = 'center'; c.fillText(storyT('b11s'), 480, STORY_GROUND - 11);
        storyGround(c, '#1e293b', '#0f172a');
    },
    // Aynı stüdyo, ışıklar giderken
    kesinti(c, time) {
        STORY_BG.sayim(c, time); const f = Math.floor(time * 9) % 7, on = f === 2 || f === 5; c.fillStyle = on ? 'rgba(2,6,23,0.35)' : 'rgba(2,4,12,0.93)'; c.fillRect(0, 0, STORY_W, STORY_H);
        if (!on) { for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(148,163,184,${storyHash(i + Math.floor(time * 20)) * 0.4})`; c.fillRect(472 + Math.floor(storyHash(i * 3 + Math.floor(time * 20)) * 106) * 4, 178 + Math.floor(storyHash(i * 7 + Math.floor(time * 20)) * 51) * 4, 8, 4); } storyBolt(c, 700, 60, 120, Math.floor(time * 10)); }
    },
    // Elektriği kesik sokak: tek tük mum, direkler, sarkan teller, damlarda parlayan gözler
    karanliksokak(c, time) {
        storySky(c, ['#01030a', '#030814', '#070d1e', '#0b1228']); blockStars(c, time); blockMoon(c, 826, 36);
        for (let i = 0; i < 12; i++) { const x = i * 80, h = 150 + Math.floor(storyHash(i * 5 + 2) * 6) * 28; c.fillStyle = i % 2 ? '#0c1018' : '#11161f'; c.fillRect(x, STORY_GROUND - h, 77, h);
            for (let wy = STORY_GROUND - h + 18, r = 0; wy < STORY_GROUND - 30; wy += 32, r++) for (let k = 0; k < 3; k++) { const q = storyHash(i * 17 + r * 5 + k) > 0.9; c.fillStyle = q ? (Math.sin(time * 9 + i + k) > -0.6 ? '#b45309' : '#92400e') : '#05070c'; c.fillRect(x + 10 + k * 22, wy, 13, 16); }
            if (i % 4 === 1 && Math.floor(time * 0.8 + i) % 5) { c.fillStyle = '#a3e635'; c.fillRect(x + 30, STORY_GROUND - h - 8, 5, 5); c.fillRect(x + 42, STORY_GROUND - h - 8, 5, 5); } }
        [90, 420, 750].forEach((x, i) => { c.fillStyle = '#2a2622'; c.fillRect(x, 150, 10, STORY_GROUND - 150); c.fillRect(x - 34, 164, 78, 8); c.fillStyle = '#1b1f27'; c.fillRect(x + 40, 190, 34, 8); if (i < 2) for (let k = 0; k <= 20; k++) { c.fillStyle = '#05060a'; [0, 26].forEach(d => c.fillRect(x + 6 + k * 16.4, 164 + d * 0.5 + Math.sin(k / 20 * Math.PI) * (26 + d), 17, 3)); } });
        storyGround(c, '#1c1f26', '#12141a');
    }
});
Object.assign(STORY_PROPS, {
    parasayma(c, time) {   // durmuş para sayma makinesi, çevresinde para dağları
        const y = STORY_GROUND; [[560, 5], [700, 7], [820, 4]].forEach(([x, n]) => { for (let r = 0; r < n; r++) { c.fillStyle = r % 2 ? '#15803d' : '#16a34a'; c.fillRect(x + (r % 2) * 6, y - 16 - r * 16, 84, 15); c.fillStyle = '#bbf7d0'; c.fillRect(x + 32 + (r % 2) * 6, y - 16 - r * 16, 18, 15); } });
        blockRect(c, 600, y - 186, 170, 100, '#475569'); c.fillStyle = '#94a3b8'; c.fillRect(620, y - 206, 130, 22); c.fillStyle = '#020617'; c.fillRect(616, y - 170, 96, 38); c.fillStyle = Math.floor(time * 2) % 2 ? '#ef4444' : '#3f0d0d'; c.font = 'bold 26px monospace'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('- - -', 664, y - 142); c.fillStyle = '#1e293b'; c.fillRect(620, y - 112, 130, 14); c.fillRect(728, y - 168, 26, 26);
    },
    devkedi(c, time) {   // apartmanların ardında büyüyen dev kedi, çevresinde yıldırımlar
        const g = 0.35 + 0.65 * Math.min(1, (time % 6) / 2.4), u = 15 * g; if (Math.floor(time * 7) % 3 === 0) { c.fillStyle = 'rgba(125,211,252,0.16)'; c.fillRect(0, 0, STORY_W, STORY_GROUND); }
        storyCat(c, 520 - 60 * g, STORY_GROUND, u, '#5b4126', '#67e8f9', time, true); for (let i = 0; i < 3; i++) if (Math.floor(time * 8 + i * 2) % 4 === 0) storyBolt(c, 420 + i * 130, STORY_GROUND - 330 * g, 150, i * 9 + Math.floor(time * 12));
    },
    pisi(c, time) { storyCat(c, 780, STORY_GROUND, 5, '#5b4126', '#bef264', time, false); },
    elfeneri(c) {   // HIRHIZ'ın elindeki fenerin hüzmesi
        c.fillStyle = 'rgba(226,240,255,0.13)'; c.beginPath(); c.moveTo(330, 330); c.lineTo(960, 210); c.lineTo(960, 470); c.closePath(); c.fill(); c.fillStyle = 'rgba(226,240,255,0.12)'; c.beginPath(); c.moveTo(330, 330); c.lineTo(960, 270); c.lineTo(960, 430); c.closePath(); c.fill(); blockRect(c, 300, 322, 34, 16, '#facc15');
    }
});
STORIES[11] = [
    { bg: 'sayim', say: { key: 's11a' }, actors: [{ who: 'spiker', x: 260, dir: 1, talk: true }] },
    { bg: 'kesinti', say: { who: 'spiker', key: 's11b' }, actors: [{ who: 'spiker', x: 260, dir: 1, talk: true, jump: true }] },
    { bg: 'karanliksokak', props: ['parasayma'], say: { who: 'recep', key: 's11c' }, actors: [{ who: 'recep', x: 330, dir: 1, talk: true, jump: true }] },
    { bg: 'karanliksokak', props: ['devkedi'], say: { key: 's11d' }, actors: [] },
    { bg: 'karanliksokak', props: ['elfeneri', 'pisi'], say: { who: 'recep', key: 's11e' }, actors: [{ who: 'recep', x: 240, dir: 1, talk: true }] },
    { bg: 'card', card: { title: 'm11t', text: 'm11' } }
];
const KEDI_STORY = {
    tr: { spiker: 'SPİKER', b11a: 'SEÇİM GECESİ', b11s: 'SAYIM SÜRÜYOR... SAYIM SÜRÜYOR...', b11k: 'KEDİ P.', b11t: 'TRAFO P.', b11m: 'MUM',
          s11a: 'Seçim gecesi. Sandıklar kapandı, oylar sayılıyor. Bütün mahalle ekran başında...',
          s11b: 'Sayın seyirciler, Kedi Partisi öne geçi... Bir dakika! Trafoya kedi girdi! Elektrikler gidi—',
          s11c: 'Para sayma makinem durdu! Bu kadar parayı elle mi sayacağım ben?!',
          s11d: 'Trafodaki kediyi elektrik çarptı... ve kedi büyüdü, büyüdü, BÜYÜDÜ!',
          s11e: 'Fenerim hazır. Gel pisi pisi... Sigortaları da bulurum, seni de!',
          m11t: 'GÖREV 11: TRAFO KEDİSİ', m11: 'Karanlıkta 10 sigortayı bul, sokakları aydınlat! Kablo hırsızı ışıktan kaçar; sarkan tellerden uzak dur. Dev kediye balyoz işlemez ama IŞIĞA ATLAR: fenerini trafoya tut, kısa devre yapınca vur!' },
    en: { spiker: 'NEWSREADER', b11a: 'ELECTION NIGHT', b11s: 'COUNTING CONTINUES... COUNTING CONTINUES...', b11k: 'CAT P.', b11t: 'POWER P.', b11m: 'CANDLE',
          s11a: 'Election night. The polls are closed and the votes are being counted. The whole neighbourhood is glued to the screen...',
          s11b: 'Viewers, the Cat Party is taking the le... Wait! A cat got into the transformer! Power is go—',
          s11c: 'My money counter has stopped! Am I supposed to count all this cash by hand?!',
          s11d: 'The cat in the transformer got zapped... and it grew, and grew, and GREW!',
          s11e: 'My flashlight is ready. Here, kitty kitty... I\'ll find the fuses, and you too!',
          m11t: 'MISSION 11: THE TRANSFORMER CAT', m11: 'Find 10 fuses in the dark and light up the streets! Cable thieves flee from light; mind the dangling wires. The hammer can\'t hurt the giant cat, but it JUMPS AT LIGHT: shine on a transformer, then hit it when it shorts!' },
    fr: { spiker: 'PRÉSENTATEUR', b11a: 'SOIR D\'ÉLECTION', b11s: 'LE DÉPOUILLEMENT CONTINUE...', b11k: 'P. CHAT', b11t: 'P. TRANSFO', b11m: 'BOUGIE',
          s11a: 'Soir d\'élection. Les bureaux sont fermés, on compte les voix. Tout le quartier est devant l\'écran...',
          s11b: 'Le Parti des Chats prend la tê... Attendez ! Un chat est dans le transfo ! Le courant va cou—',
          s11c: 'Ma compteuse de billets s\'est arrêtée ! Je vais compter tout cet argent à la main ?!',
          s11d: 'Le chat du transfo a pris le courant... et il a grandi, grandi, GRANDI !',
          s11e: 'Ma lampe est prête. Minou, minou... Je trouverai les fusibles, et toi avec !',
          m11t: 'MISSION 11 : LE CHAT DU TRANSFO', m11: 'Trouve 10 fusibles et rallume les rues ! Les voleurs de câbles fuient la lumière ; gare aux fils qui pendent. Le marteau ne fait rien au chat géant, mais il SAUTE SUR LA LUMIÈRE : éclaire un transfo et frappe au court-circuit !' },
    nl: { spiker: 'NIEUWSLEZER', b11a: 'VERKIEZINGSAVOND', b11s: 'HET TELLEN GAAT DOOR...', b11k: 'KATTENP.', b11t: 'TRAFOP.', b11m: 'KAARS',
          s11a: 'Verkiezingsavond. De stembureaus zijn dicht, de stemmen worden geteld. De hele buurt zit voor het scherm...',
          s11b: 'De Kattenpartij neemt de lei... Wacht! Er zit een kat in de transformator! De stroom valt ui—',
          s11c: 'Mijn geldtelmachine is gestopt! Moet ik al dit geld met de hand tellen?!',
          s11d: 'De kat in de transformator kreeg een schok... en groeide, en groeide, en GROEIDE!',
          s11e: 'Mijn zaklamp is klaar. Poes, poes, poes... Ik vind de zekeringen, en jou ook!',
          m11t: 'MISSIE 11: DE TRAFOKAT', m11: 'Vind 10 zekeringen in het donker en verlicht de straten! Kabeldieven vluchten voor licht; pas op voor hangende draden. De hamer doet de reuzenkat niets, maar ze SPRINGT NAAR LICHT: schijn op een trafo en sla bij kortsluiting!' },
    de: { spiker: 'SPRECHER', b11a: 'WAHLABEND', b11s: 'DIE AUSZÄHLUNG LÄUFT...', b11k: 'KATZENP.', b11t: 'TRAFOP.', b11m: 'KERZE',
          s11a: 'Wahlabend. Die Wahllokale sind zu, die Stimmen werden gezählt. Das ganze Viertel sitzt vor dem Bildschirm...',
          s11b: 'Die Katzenpartei geht in Füh... Moment! Eine Katze ist im Trafo! Der Strom fällt au—',
          s11c: 'Meine Geldzählmaschine steht still! Soll ich das ganze Geld von Hand zählen?!',
          s11d: 'Die Katze im Trafo bekam einen Schlag... und sie wuchs und wuchs und WUCHS!',
          s11e: 'Meine Taschenlampe ist bereit. Miez, miez, miez... Ich finde die Sicherungen, und dich auch!',
          m11t: 'MISSION 11: DIE TRAFOKATZE', m11: 'Finde 10 Sicherungen und bring Licht in die Straßen! Kabeldiebe fliehen vor Licht; Vorsicht vor hängenden Drähten. Der Hammer schadet der Riesenkatze nicht, aber sie SPRINGT INS LICHT: Leuchte auf einen Trafo, schlag beim Kurzschluss zu!' },
    ru: { spiker: 'ДИКТОР', b11a: 'НОЧЬ ВЫБОРОВ', b11s: 'ПОДСЧЁТ ПРОДОЛЖАЕТСЯ...', b11k: 'П. КОТОВ', b11t: 'П. ТОКА', b11m: 'СВЕЧА',
          s11a: 'Ночь выборов. Участки закрыты, голоса считают. Весь квартал сидит у экранов...',
          s11b: 'Дорогие зрители, Кошачья партия вырывается впе... Минутку! В трансформатор залез кот! Свет гасн—',
          s11c: 'Моя счётная машинка встала! Мне что, все эти деньги вручную считать?!',
          s11d: 'Кота в трансформаторе ударило током... и он рос, рос и ВЫРОС!',
          s11e: 'Фонарь готов. Кис-кис-кис... Найду и предохранители, и тебя!',
          m11t: 'МИССИЯ 11: КОТ ИЗ ТРАНСФОРМАТОРА', m11: 'Найди 10 предохранителей и освети улицы! Воры кабеля боятся света; берегись висящих проводов. Молот гигантскому коту не страшен, но он ПРЫГАЕТ НА СВЕТ: свети на трансформатор и бей при замыкании!' }
};
for (const L in KEDI_STORY) if (STORY_TEXT[L]) Object.assign(STORY_TEXT[L], KEDI_STORY[L]);

// Görev kartı: uzun yazı BAŞLA düğmesinin üstüne binmesin diye harfler küçülür, satırlar yukarı kayar
drawStoryCard = function (c, sc, el) {
    const zoom = Math.min(1, el * 2.5), text = storyFullText(sc), title = storyT(sc.card.title);
    let fs = 40; c.save(); c.translate(STORY_W / 2, 200); c.scale(zoom, zoom); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#7c2d12'; c.fillStyle = '#fbbf24';
    do { c.font = `bold ${fs}px monospace`; fs -= 2; } while (c.measureText(title).width > STORY_W - 60 && fs > 18);
    c.strokeText(title, 0, 0); c.fillText(title, 0, 0); c.restore();
    let f = 26, w = STORY_W - 160, n; for (;;) { c.font = `bold ${f}px monospace`; n = wrapLines(c, text, w).length; if (n <= 4 || f <= 20) break; f -= 2; w = STORY_W - 110; }
    const lh = f * 1.38, y0 = Math.min(300, 418 - (n - 1) * lh); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; wrapLines(c, text.slice(0, story.shown), w).forEach((ln, i) => c.fillText(ln, STORY_W / 2, y0 + i * lh));
    if (story.shown >= text.length) {
        const pulse = 1 + Math.sin(performance.now() / 200) * 0.04; c.save(); c.translate(STORY_W / 2, 460); c.scale(pulse, pulse); blockRect(c, -120, -30, 240, 60, '#fbbf24'); c.fillStyle = '#000'; c.font = 'bold 28px monospace'; c.textBaseline = 'middle'; c.fillText(storyT(sc.card.go || 'go'), 0, 2); c.restore();
    }
};
