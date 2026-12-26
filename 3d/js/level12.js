// HIRHIZ 3D — 12. BÖLÜM: GARANTİLİ GEÇİŞ (araba sürme; oyun surus.js, düşmanlar surus_dusman.js, canavar boss_gise.js, yol yol.js, araçlar araclar.js)
import { makeDriveMode } from './surus.js?v=1.49';

const mode = makeDriveMode();
export const LEVEL12 = {
    id: 12, name: 'GARANTİLİ GEÇİŞ', menuTitle: '12 · GARANTİLİ GEÇİŞ',
    desc: 'Köprüden günde bir milyon araç geçecekti, geçen yok! Makam arabasına bin, sayacı kendin doldur, DEV GİŞE\'yi yen!',
    mission: 'SAYACI KENDİN DOLDUR!',
    music: '../makam_arabasi.mp3',
    sky: ['#3f8fe0', '#9cc8f0', '#dfeef8'], fog: '#c3d8e8', hemi: ['#cfe4ff', '#8a8a5a', 0.95], sun: ['#fff1da', 3.4], far: 2600,
    target: 15, ammo: 'bribe', ammoName: 'RÜŞVET',
    collect: { kind: 'etiket', icon: '🎫', name: 'Geçiş etiketi', word: 'ETİKET!' },
    mode, hint: mode.hint,
    outro: () => mode.outro(),
    wonTitle: 'BÖLÜM 12 TAMAM!', wonNote: 'Sayaç doldu ama fatura HIRHIZ\'a çıktı! Bedava yol hâlâ tıklım tıklım.'
};
