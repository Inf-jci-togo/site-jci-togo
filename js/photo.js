/* JCI TOGO : préparation et envoi des photos du site (dépôt « site ») */
(function (global) {
  'use strict';
  var BUCKET = 'site';
  function c() { return JCIAuth.client(); }
  /* Réduit la photo dans le navigateur (JPEG, largeur maximale) puis l'envoie. Renvoie son adresse publique. */
  function envoyer(fichier, dossier, max) {
    return new Promise(function (ok, non) {
      if (!/^image\/(jpeg|png|webp)$/.test(fichier.type)) return non(new Error('Choisissez une photo JPEG, PNG ou WebP.'));
      var u = URL.createObjectURL(fichier), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); non(new Error('Cette photo ne peut pas être lue.')); };
      im.onload = function () {
        var k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(u);
        cv.toBlob(function (b) { b ? ok(b) : non(new Error('La photo n\'a pas pu être préparée.')); }, 'image/jpeg', 0.85);
      };
      im.src = u;
    }).then(function (blob) {
      var chemin = dossier + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
      return c().storage.from(BUCKET).upload(chemin, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }).then(function (r) {
        if (r.error) throw r.error;
        return c().storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl;
      });
    });
  }
  global.JCIPhoto = { envoyer: envoyer };
})(window);
