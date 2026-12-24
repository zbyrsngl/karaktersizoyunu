// HIRHIZ 3D — 6. BÖLÜM: DARBE PLANINI ENİŞTEDEN ÖĞREN! (uçuş; bütün oyun flight.js'te)
import { makeFlightMode } from './flight.js?v=1.43';

const mode = makeFlightMode();
export const LEVEL6 = {
    id: 6, name: 'UÇUŞ: İSTANBUL\'A', menuTitle: '6 · UÇUŞ',
    desc: 'Uçakla İstanbul\'a uç! Darbeci jetlere rüşvet at, füzeleri kalkanla durdur, TANKER UÇAK\'ı düşür!',
    mission: 'DARBECİ JETLERİ RÜŞVETLE TESLİM AL!',
    music: '../intro_title.mp3',
    sky: ['#3f78d8', '#8fb8ee', '#c9d9ee'], fog: '#a9bfdf', hemi: ['#bcd4ff', '#a8673f', 1.1], sun: ['#fff0d8', 3.2], far: 1300,
    target: 12, ammo: 'bribe', ammoName: 'RÜŞVET',
    collect: { kind: 'bag', icon: '💰', name: 'Kul hakkı torbası', word: 'KUL HAKKI!' },
    mode, hint: mode.hint,
    outro: () => mode.outro(),
    wonTitle: 'BÖLÜM 6 TAMAM!', wonNote: 'Uçak İstanbul\'a indi! Sıra BYLOCK listelerinde.'
};
