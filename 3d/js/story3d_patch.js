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

// ===== 12. BÖLÜM: GARANTİLİ GEÇİŞ =====
// Uydurma köprü ve uydurma müteahhit: açılış töreni, bomboş köprü, "geçmeyen araç" faturası, makam arabası.
Object.assign(PIX_FACES, {
    muteahhit: { pal: { b: '#facc15', y: '#ca8a04', s: '#dca983', e: '#1c1917', w: '#fff', h: '#3f3f46', m: '#7f1d1d' },
                 rows: ['..bbbb..', '.bbbbbb.', 'yyyyyyyy', 'ssssssss', 'sessssse', 'sshhhhss', 'ssmwwmss', '.ssssss.'] }
});
Object.assign(STORY_CAST, { muteahhit: { pix: 'muteahhit', suit: '#7c5a3a', arm: '#7c5a3a', leg: '#3f3f46', shoe: '#111827', hand: '#dca983', tie: '#facc15', gold: true } });
// Blok köprü: tabliyesi y'de; kuleler, halatlar
function storyBridge(c, y, k, time) {
    c.fillStyle = '#e5e7eb'; [300, 700].forEach(x => { c.fillRect(x, y - 190 * k, 14, 190 * k + 90); c.fillRect(x + 34, y - 190 * k, 14, 190 * k + 90); c.fillRect(x, y - 150 * k, 48, 10); c.fillStyle = '#dc2626'; c.fillRect(x, y - 190 * k, 14, 22); c.fillRect(x + 34, y - 190 * k, 14, 22); c.fillStyle = '#e5e7eb'; });
    c.fillStyle = '#f8fafc'; for (let x = 0; x < STORY_W; x += 8) { const u = x < 324 ? (324 - x) / 330 : x < 724 ? Math.abs((x - 524) / 200) : (x - 724) / 330, h = x < 324 || x > 724 ? 180 * k * Math.pow(1 - Math.min(1, u), 1.4) : 26 + 154 * k * u * u; c.fillRect(x, y - h, 9, 5); if (x % 32 === 0) { c.fillStyle = 'rgba(248,250,252,0.55)'; c.fillRect(x + 3, y - h, 2, h); c.fillStyle = '#f8fafc'; } }
    c.fillStyle = '#cbd5e1'; c.fillRect(0, y, STORY_W, 12); c.fillStyle = '#94a3b8'; c.fillRect(0, y + 12, STORY_W, 10);
}
// Küçük blok araba; s: yön (1 sağa)
function storyCar(c, x, y, u, col, s = 1) { const B = (a, b, w, h, k) => { c.fillStyle = k; c.fillRect(Math.round(x + (s > 0 ? a : 16 - a - w) * u), Math.round(y - b * u), Math.ceil(w * u), Math.ceil(h * u)); }; B(0, 6, 16, 4, col); B(3, 9, 9, 3, col); B(4, 8.4, 3, 2.4, '#1e293b'); B(8, 8.4, 3, 2.4, '#1e293b'); B(2, 3, 3, 3, '#0b0f19'); B(11, 3, 3, 3, '#0b0f19'); B(15.2, 5.4, 0.8, 1.4, '#fef3c7'); }
Object.assign(STORY_BG, {
    // Açılış töreni: köprü, balonlar, bayraklar, kurdele
    acilis(c, time) {
        storySky(c, ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe']); [[90, 60], [430, 96], [760, 50]].forEach(([x, y], i) => { const q = (x + time * 6 * (1 + i * 0.3)) % (STORY_W + 160) - 80; c.fillStyle = '#fff'; c.fillRect(q, y, 120, 26); c.fillRect(q + 24, y - 18, 64, 20); });
        c.fillStyle = '#0ea5e9'; c.fillRect(0, 350, STORY_W, STORY_GROUND - 350); for (let i = 0; i < 26; i++) { c.fillStyle = '#7dd3fc'; c.fillRect((i * 83 + Math.floor(time * 12)) % STORY_W, 360 + (i * 29) % 70, 26, 3); } storyBridge(c, 330, 1, time);
        for (let i = 0; i < 13; i++) { const x = 30 + i * 76, y = 232 + Math.sin(time * 2 + i) * 6 + (i % 3) * 14; c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(x + 11, y + 30, 2, 60); blockRect(c, x, y, 26, 32, ['#ef4444', '#facc15', '#22c55e', '#a855f7', '#f97316'][i % 5]); }
        storyGround(c, '#6b7280', '#4b5563'); c.fillStyle = '#dc2626'; c.fillRect(0, STORY_GROUND - 74, STORY_W, 14); [180, 520, 860].forEach(x => { c.fillStyle = '#d4d4d8'; c.fillRect(x, STORY_GROUND - 96, 10, 96); });
        blockRect(c, 610, 172, 320, 58, '#1d4ed8'); c.fillStyle = '#fff'; c.font = 'bold 25px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 25; while (c.measureText(storyT('b12k')).width > 296 && f > 12) { f--; c.font = `bold ${f}px monospace`; } c.fillText(storyT('b12k'), 770, 202);
    },
    // Bir ay sonra: köprü bomboş, sayaç sıfır, sahil yolu tıklım tıklım
    boskopru(c, time) {
        storySky(c, ['#475569', '#64748b', '#94a3b8', '#cbd5e1']); c.fillStyle = '#0369a1'; c.fillRect(0, 290, STORY_W, STORY_GROUND - 290); c.fillStyle = '#4d7c0f'; c.fillRect(0, 330, STORY_W, 40); c.fillStyle = '#374151'; c.fillRect(0, 344, STORY_W, 18);
        for (let i = 0; i < 25; i++) storyCar(c, (i * 41 + time * 9) % (STORY_W + 60) - 50, 361, 1.9, ['#ef4444', '#f8fafc', '#facc15', '#3b82f6', '#22c55e', '#f97316'][i % 6]); c.fillStyle = '#0369a1'; c.fillRect(0, 370, STORY_W, STORY_GROUND - 370); storyBridge(c, STORY_GROUND - 22, 1.55, time);
        storyGround(c, '#4b5563', '#374151'); for (let x = 20; x < STORY_W; x += 120) { c.fillStyle = '#e5e7eb'; c.fillRect(x, STORY_GROUND + 36, 60, 8); }
        blockRect(c, 330, 168, 380, 92, '#0b1220'); c.strokeStyle = '#facc15'; c.lineWidth = 5; c.strokeRect(336, 174, 368, 80); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e2e8f0'; c.font = 'bold 20px monospace'; c.fillText(storyT('b12g'), 520, 194); c.fillStyle = Math.floor(time * 1.6) % 2 ? '#fde047' : '#a16207'; c.font = 'bold 42px monospace'; c.fillText('0000000', 520, 230);
    }
});
Object.assign(STORY_PROPS, {
    calitopu(c, time) {   // boş köprüde yuvarlanan çalı topu
        const x = STORY_W + 60 - (time * 150) % (STORY_W + 160), y = STORY_GROUND - 34 - Math.abs(Math.sin(time * 5)) * 34; c.save(); c.translate(x, y); c.rotate(-time * 6); c.fillStyle = '#a16207'; for (let i = 0; i < 9; i++) { c.save(); c.rotate(i * 0.7); c.fillRect(-28, -3, 56, 5); c.fillRect(-20, -14, 6, 28); c.restore(); } c.restore();
    },
    kursu(c) { blockRect(c, 300, STORY_GROUND - 112, 96, 112, '#7c2d12'); blockRect(c, 288, STORY_GROUND - 126, 120, 18, '#9a3412'); c.fillStyle = '#111827'; c.fillRect(340, STORY_GROUND - 166, 6, 42); c.fillRect(332, STORY_GROUND - 178, 22, 16); c.fillStyle = '#facc15'; c.fillRect(330, STORY_GROUND - 84, 36, 36); },
    uzunfatura(c, time) {   // müteahhidin elinden sarkıp yeri dolaşan fatura
        const n = Math.min(22, Math.floor((time % 7) * 9)); for (let i = 0; i < n; i++) { const a = i < 6, x = a ? 590 - i * 3 : 572 - (i - 6) * 36, y = a ? STORY_GROUND - 150 + i * 22 : STORY_GROUND - 16 - Math.abs(Math.sin(i * 1.1 + time * 2)) * 8, w = a ? 62 : 37, h = a ? 23 : 18; c.fillStyle = i % 2 ? '#fffdf5' : '#f4efe0'; c.fillRect(x, y, w, h); c.fillStyle = '#9ca3af'; if (a) { c.fillRect(x + 8, y + 8, 30, 4); c.fillStyle = '#dc2626'; c.fillRect(x + 42, y + 8, 14, 5); } else c.fillRect(x + 8, y + 7, 22, 3); }
        blockRect(c, 556, STORY_GROUND - 196, 106, 40, '#dc2626'); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 24; c.font = `bold ${f}px monospace`; while (c.measureText(storyT('b12f')).width > 92 && f > 10) { f--; c.font = `bold ${f}px monospace`; } c.fillText(storyT('b12f'), 609, STORY_GROUND - 175);
    },
    makam(c, time) {   // siyah makam arabası, çakarı yanıp söner; HIRHIZ tavanından çıkar
        const x = 430, y = STORY_GROUND + 22, on = Math.floor(time * 7) % 2, u = 19, B = (a, b, w, h, k) => { c.fillStyle = k; c.fillRect(Math.round(x + a * u), Math.round(y - b * u + Math.sin(time * 26) * 1), Math.ceil(w * u), Math.ceil(h * u)); }; c.fillStyle = on ? 'rgba(239,68,68,0.20)' : 'rgba(59,130,246,0.22)'; c.fillRect(0, 0, STORY_W, STORY_GROUND);
        B(0, 5.4, 21, 3.7, '#0b0d12'); B(5, 8.4, 11, 3.1, '#0b0d12'); B(5.8, 7.9, 4.4, 2.3, '#334155'); B(10.9, 7.9, 4.4, 2.3, '#334155'); B(0, 4.1, 21, 0.3, '#cbd5e1'); [3, 15].forEach(a => { B(a, 2.6, 3.2, 3.2, '#111'); B(a + 1, 1.6, 1.2, 1.2, '#9ca3af'); }); B(20.3, 5, 0.8, 1.2, '#fef3c7'); B(0, 5, 0.6, 1.2, '#ef4444');
        B(13.2, 9.1, 1.5, 0.8, on ? '#ef4444' : '#450a0a'); B(14.7, 9.1, 1.5, 0.8, on ? '#172554' : '#3b82f6'); B(17.6, 7.4, 0.2, 2.2, '#e5e7eb'); B(17.8, 7.4, 1.5, 0.9, '#dc2626');
    }
});
STORIES[12] = [
    { bg: 'acilis', props: ['kursu'], say: { key: 's12a' }, actors: [{ who: 'recep', x: 240, dir: 1, wave: true }, { who: 'muteahhit', x: 700, dir: -1 }] },
    { bg: 'acilis', props: ['kursu'], say: { who: 'recep', key: 's12b' }, actors: [{ who: 'recep', x: 240, dir: 1, talk: true, jump: true }, { who: 'muteahhit', x: 700, dir: -1, wave: true }] },
    { bg: 'boskopru', props: ['calitopu'], say: { key: 's12c' }, actors: [] },
    { bg: 'boskopru', props: ['uzunfatura'], say: { who: 'muteahhit', key: 's12d' }, actors: [{ who: 'recep', x: 220, dir: 1 }, { who: 'muteahhit', x: 700, dir: -1, talk: true }] },
    { bg: 'boskopru', props: ['makam'], say: { who: 'recep', key: 's12e' }, actors: [{ who: 'recep', x: 250, dir: 1, talk: true, jump: true }] },
    { bg: 'card', card: { title: 'm12t', text: 'm12' } }
];
const KOPRU_STORY = {
    tr: { muteahhit: 'MÜTEAHHİT', b12k: 'GARANTİLİ KÖPRÜ', b12g: 'GEÇEN ARAÇ', b12f: 'FATURA',
          s12a: 'Garantili Köprü açılıyor! Balonlar, kurdele, kürsü... ve kürsüde HIRHIZ.',
          s12b: 'Buradan günde BİR MİLYON araç geçecek! Geçmezse farkını biz öderiz!',
          s12c: 'Bir ay sonra... Köprü bomboş. Herkes bedava sahil yolunda, sayaç hâlâ sıfır.',
          s12d: 'Geçmeyen 1.000.000 aracın faturası! Bu bugünkü. Yarın yine getiririm.',
          s12e: 'Kimse geçmiyorsa BEN geçerim! Makam arabasını getirin, çakarları yakın!',
          m12t: 'GÖREV 12: GARANTİLİ GEÇİŞ', m12: 'Gaza bas, tur at! Yolunu kesen 15 aracı rüşvetle teslim al; molozdan kaç, faturayı kalkanla çevir, ÇAKAR\'la hızlan. DEV GİŞE\'nin yeşil geçidinden tam gaz geç: kasası açılır, o zaman vur!' },
    en: { muteahhit: 'CONTRACTOR', b12k: 'GUARANTEED BRIDGE', b12g: 'CARS PASSED', b12f: 'INVOICE',
          s12a: 'The Guaranteed Bridge is opening! Balloons, a ribbon, a podium... and HIRHIZ behind it.',
          s12b: 'ONE MILLION cars will cross here every day! If they don\'t, we\'ll pay the difference!',
          s12c: 'A month later... The bridge is empty. Everyone takes the free coast road and the counter still says zero.',
          s12d: 'The bill for 1,000,000 cars that didn\'t cross! That was today. See you tomorrow.',
          s12e: 'If nobody crosses, I will! Bring my official car and turn on the siren!',
          m12t: 'MISSION 12: GUARANTEED CROSSING', m12: 'Hit the gas and do laps! Make 15 vehicles surrender with bribes; dodge rubble, block bills with the shield, speed up with the SIREN. Race through the GIANT TOLLBOOTH\'s green gate: its safe opens, then hit it!' },
    fr: { muteahhit: 'ENTREPRENEUR', b12k: 'PONT GARANTI', b12g: 'VOITURES', b12f: 'FACTURE',
          s12a: 'Le Pont Garanti ouvre ! Des ballons, un ruban, une tribune... et HIRHIZ au micro.',
          s12b: 'UN MILLION de voitures par jour passeront ici ! Sinon, on paie la différence !',
          s12c: 'Un mois plus tard... Le pont est vide. Tout le monde prend la route côtière gratuite, compteur à zéro.',
          s12d: 'La facture du million de voitures qui ne sont pas passées ! Et à demain !',
          s12e: 'Si personne ne passe, je passe MOI-MÊME ! Ma voiture officielle, et le gyrophare !',
          m12t: 'MISSION 12 : PASSAGE GARANTI', m12: 'Mets les gaz et fais des tours ! 15 véhicules à soudoyer ; évite les gravats, bloque les factures au bouclier, accélère avec le GYROPHARE. Fonce dans le passage vert du PÉAGE GÉANT : son coffre s\'ouvre, frappe !' },
    nl: { muteahhit: 'AANNEMER', b12k: 'GARANTIEBRUG', b12g: 'AUTO\'S', b12f: 'FACTUUR',
          s12a: 'De Garantiebrug gaat open! Ballonnen, een lint, een podium... en HIRHIZ erachter.',
          s12b: 'Hier rijden elke dag ÉÉN MILJOEN auto\'s! Zo niet, dan betalen wij het verschil!',
          s12c: 'Een maand later... De brug is leeg. Iedereen neemt de gratis kustweg en de teller staat op nul.',
          s12d: 'De rekening voor 1.000.000 auto\'s die niet kwamen! Dat was vandaag. Tot morgen.',
          s12e: 'Als niemand rijdt, rijd IK wel! Haal mijn dienstauto en zet het zwaailicht aan!',
          m12t: 'MISSIE 12: GEGARANDEERDE OVERTOCHT', m12: 'Geef gas en rijd rondjes! Koop 15 voertuigen om; ontwijk puin, stop facturen met het schild, versnel met het ZWAAILICHT. Race door de groene poort van het REUZENTOLHUIS: de kluis gaat open, sla dan toe!' },
    de: { muteahhit: 'BAUUNTERNEHMER', b12k: 'GARANTIEBRÜCKE', b12g: 'FAHRZEUGE', b12f: 'RECHNUNG',
          s12a: 'Die Garantiebrücke wird eröffnet! Ballons, ein Band, ein Podium... und dahinter HIRHIZ.',
          s12b: 'Hier fahren täglich EINE MILLION Autos! Wenn nicht, zahlen wir die Differenz!',
          s12c: 'Einen Monat später... Die Brücke ist leer. Alle nehmen die kostenlose Küstenstraße, der Zähler steht auf null.',
          s12d: 'Die Rechnung für 1.000.000 Autos, die nicht kamen! Das war heute. Bis morgen.',
          s12e: 'Wenn keiner fährt, fahre ICH! Meinen Dienstwagen her, und Blaulicht an!',
          m12t: 'MISSION 12: GARANTIERTE ÜBERFAHRT', m12: 'Gib Gas und dreh Runden! Bestich 15 Fahrzeuge; weich dem Schutt aus, wehr Rechnungen mit dem Schild ab, das BLAULICHT macht schnell. Rase durchs grüne Tor der RIESENMAUT: Ihr Tresor geht auf, dann triff ihn!' },
    ru: { muteahhit: 'ПОДРЯДЧИК', b12k: 'МОСТ С ГАРАНТИЕЙ', b12g: 'ПРОЕХАЛО', b12f: 'СЧЁТ',
          s12a: 'Открывают мост с гарантией! Шары, лента, трибуна... а за ней HIRHIZ.',
          s12b: 'Здесь каждый день будет ездить МИЛЛИОН машин! А если нет, разницу заплатим мы!',
          s12c: 'Месяц спустя... Мост пуст. Все едут по бесплатной дороге у моря, а на счётчике ноль.',
          s12d: 'Счёт за 1 000 000 машин, которые не проехали! Это за сегодня. До завтра.',
          s12e: 'Раз никто не едет, поеду Я! Подать служебную машину и включить мигалку!',
          m12t: 'МИССИЯ 12: ПРОЕЗД С ГАРАНТИЕЙ', m12: 'Жми на газ и нарезай круги! Подкупи 15 машин; объезжай щебень, отбивай счета щитом, МИГАЛКА даёт скорость. Промчись через зелёные ворота ГИГАНТСКОЙ КАССЫ: сейф откроется, тогда и бей!' }
};
for (const L in KOPRU_STORY) if (STORY_TEXT[L]) Object.assign(STORY_TEXT[L], KOPRU_STORY[L]);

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
