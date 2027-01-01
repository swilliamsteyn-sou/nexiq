/* Dijalankan sebelum tampilan digambar agar tidak berkedip. */
(function () {
  var t = ''; try { t = localStorage.getItem('nexiq.tema') || ''; } catch (e) { }
  window.terapkanTema = function (v) {
    var g = v === 'gelap' || (v !== 'terang' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.tema = g ? 'gelap' : 'terang';
  };
  terapkanTema(t);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { var s = ''; try { s = localStorage.getItem('nexiq.tema') || ''; } catch (e) { } terapkanTema(s); });
})();
