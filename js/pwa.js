// Telefon uygulaması: 2D ve 3D sayfalarının ortak dosyası (iki index.html de yükler).
//  • sw.js'i kaydeder: oyun bir kez açılınca internetsiz de çalışır, sonraki açılışlar hızlı olur
//  • "UYGULAMAYI KUR" düğmesi: Android/bilgisayarda tarayıcının kurma penceresi, iPhone'da Ana Ekrana Ekle tarifi
//  • iPhone'da iki parmakla yakınlaştırmayı ve uzun basınca çıkan menüyü engeller (oyun düğmelerine basılı tutuluyor)
(() => {
    const src = document.currentScript.src, ROOT = src.slice(0, src.lastIndexOf('js/pwa.js'));
    const TEXT = {
        tr: { btn: "📲 UYGULAMAYI KUR", ok: "TAMAM", ios: "iPhone / iPad'e kurmak için:", s1: "Tarayıcının Paylaş düğmesine bas", s2: "“Ana Ekrana Ekle”yi seç", s3: "Oyunu ana ekrandaki simgeden aç: tam ekran açılır" },
        en: { btn: "📲 INSTALL APP", ok: "OK", ios: "To install on iPhone / iPad:", s1: "Tap the browser's Share button", s2: "Choose “Add to Home Screen”", s3: "Open the game from its icon: it runs full screen" },
        fr: { btn: "📲 INSTALLER L'APPLI", ok: "OK", ios: "Pour installer sur iPhone / iPad :", s1: "Touche le bouton Partager du navigateur", s2: "Choisis « Sur l'écran d'accueil »", s3: "Ouvre le jeu depuis son icône : il s'affiche en plein écran" },
        nl: { btn: "📲 APP INSTALLEREN", ok: "OK", ios: "Installeren op iPhone / iPad:", s1: "Tik op de deelknop van de browser", s2: "Kies ‘Zet op beginscherm’", s3: "Open het spel via het pictogram: het draait schermvullend" },
        de: { btn: "📲 APP INSTALLIEREN", ok: "OK", ios: "Auf iPhone / iPad installieren:", s1: "Tippe im Browser auf Teilen", s2: "Wähle „Zum Home-Bildschirm“", s3: "Öffne das Spiel über das Symbol: Es läuft im Vollbild" },
        ru: { btn: "📲 УСТАНОВИТЬ", ok: "ОК", ios: "Установка на iPhone / iPad:", s1: "Нажми «Поделиться» в браузере", s2: "Выбери «На экран „Домой“»", s3: "Открой игру с её значка: она запустится на весь экран" }
    };
    const T = k => (TEXT[document.documentElement.lang] || TEXT.en)[k];
    const standalone = navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    // --- SERVICE WORKER --- (yerel denemede kapalı: eski dosya görünmesin; denemek için ?sw=1)
    const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
    if ('serviceWorker' in navigator && location.protocol !== 'file:' && (!local || /[?&]sw=1/.test(location.search))) {
        addEventListener('load', () => {
            navigator.serviceWorker.register(ROOT + 'sw.js').then(() => navigator.serviceWorker.ready).then(reg => {
                // Müzikler büyük: oyun açıldıktan sonra arkadan indirilir; veri tasarrufu açıksa yalnızca çalındıkça
                if (navigator.connection && navigator.connection.saveData) return;
                setTimeout(() => reg.active && reg.active.postMessage('media'), 8000);
            }).catch(() => {});
        });
    }

    // --- KURMA DÜĞMESİ ---
    const btn = document.getElementById('install-btn');
    let ask = null;
    const render = () => { if (btn) btn.textContent = T('btn'); };
    if (btn) {
        render();
        new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
        if (ios && !standalone) btn.hidden = false;
        btn.addEventListener('click', () => {
            if (ask) { const a = ask; ask = null; btn.hidden = true; a.prompt(); return; }
            iosHelp();
        });
    }
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (btn) btn.hidden = false; });
    addEventListener('appinstalled', () => { ask = null; if (btn) btn.hidden = true; });
    function iosHelp() {
        const d = document.createElement('div');
        d.id = 'ios-help';
        d.style.cssText = 'position:fixed;inset:0;z-index:4000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.8);padding:16px;font-family:Arial,sans-serif';
        d.innerHTML = `<div style="background:#111827;color:#f3f4f6;border:2px solid #fbbf24;border-radius:16px;padding:16px 22px;max-width:440px;font-size:16px;line-height:1.5">
            <b style="color:#fbbf24">${T('ios')}</b><ol style="margin:8px 0 14px;padding-left:22px"><li>${T('s1')}</li><li>${T('s2')}</li><li>${T('s3')}</li></ol>
            <button type="button" style="display:block;margin:0 auto;padding:10px 40px;font-size:18px;font-weight:bold;border:0;border-radius:10px;background:#fbbf24;color:#000">${T('ok')}</button></div>`;
        d.addEventListener('click', e => { if (e.target === d || e.target.tagName === 'BUTTON') d.remove(); });
        document.body.appendChild(d);
    }

    // --- DOKUNMATİK ---
    document.addEventListener('gesturestart', e => e.preventDefault());   // iPhone user-scalable=no'yu dinlemez
    if (matchMedia('(pointer: coarse)').matches) document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
})();
