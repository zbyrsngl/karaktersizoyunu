// 3D açılış denetimi (klasik betik, modüllerden önce çalışır): oyun açılamıyorsa oyuncu boş menüde kalmasın.
// Üç durum: tarayıcı 3D çizemiyor (WebGL yok), tarayıcı çok eski (modül yok / kod hatası), internet koptu.
(function () {
    var TEXT = {
        tr: { gl: 'Bu cihaz ya da tarayıcı 3D çizemiyor (WebGL kapalı).', old: 'Tarayıcın bu oyun için eski. Güncelleyip yeniden dene.', net: 'Oyun yüklenemedi. İnternet bağlantını kontrol et.', again: '↻ YENİDEN DENE', d2: '2D OYUNU OYNA' },
        en: { gl: 'This device or browser cannot draw 3D (WebGL is off).', old: 'Your browser is too old for this game. Update it and try again.', net: 'The game could not load. Check your internet connection.', again: '↻ TRY AGAIN', d2: 'PLAY THE 2D GAME' },
        fr: { gl: "Cet appareil ou ce navigateur ne peut pas afficher la 3D (WebGL désactivé).", old: 'Ton navigateur est trop ancien pour ce jeu. Mets-le à jour et réessaie.', net: "Le jeu n'a pas pu se charger. Vérifie ta connexion.", again: '↻ RÉESSAYER', d2: 'JOUER EN 2D' },
        nl: { gl: 'Dit apparaat of deze browser kan geen 3D tonen (WebGL staat uit).', old: 'Je browser is te oud voor dit spel. Werk hem bij en probeer opnieuw.', net: 'Het spel kon niet laden. Controleer je internetverbinding.', again: '↻ OPNIEUW PROBEREN', d2: 'SPEEL HET 2D-SPEL' },
        de: { gl: 'Dieses Gerät oder dieser Browser kann kein 3D darstellen (WebGL ist aus).', old: 'Dein Browser ist zu alt für dieses Spiel. Aktualisiere ihn und versuche es erneut.', net: 'Das Spiel konnte nicht geladen werden. Prüfe deine Internetverbindung.', again: '↻ NOCHMAL VERSUCHEN', d2: '2D-SPIEL SPIELEN' },
        ru: { gl: 'Это устройство или браузер не поддерживает 3D (WebGL выключен).', old: 'Браузер слишком старый для этой игры. Обнови его и попробуй снова.', net: 'Не удалось загрузить игру. Проверь интернет.', again: '↻ ЕЩЁ РАЗ', d2: 'ИГРАТЬ В 2D' }
    };
    var l = 'en';
    try { l = localStorage.getItem('lang') || ''; } catch (e) {}
    if (!TEXT[l]) l = (navigator.language || 'tr').slice(0, 2).toLowerCase();
    var T = TEXT[l] || TEXT.en, failed = false;
    window.bootReady = false;   // main.js bitince true yapar
    window.bootFail = function (why) {
        if (failed || window.bootReady) return;
        failed = true;
        var d = document.createElement('div');
        d.id = 'boot-fail'; d.className = 'panel'; d.style.zIndex = 3000; d.style.background = '#020617';
        d.innerHTML = '<div class="card"><h2 class="red">HIRHIZ 3D</h2><p class="desc">' + T[why] + '</p>' +
            (why === 'gl' ? '' : '<button class="big" type="button" onclick="location.reload()">' + T.again + '</button>') +
            '<a class="chip" style="display:inline-block;margin-top:10px" href="../index.html">' + T.d2 + '</a></div>';
        document.body.appendChild(d);
    };
    var gl = null;
    try { var c = document.createElement('canvas'); gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) {}
    if (!gl) { window.bootFail('gl'); return; }
    var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();   // deneme bağlamı boşuna yer tutmasın
    if (!('noModule' in document.createElement('script'))) { window.bootFail('old'); return; }
    // Açılış sırasında kod hatası: eski tarayıcı (sözdizimi) ya da eksik gelen dosya
    addEventListener('error', function (e) { if (!window.bootReady && e.message) window.bootFail(navigator.onLine === false ? 'net' : 'old'); });
})();
