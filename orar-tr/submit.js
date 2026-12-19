(function () {
  var PROJECT_ID = "gen-lang-client-0829755853";
  var DATABASE_ID = "ai-studio-android-ahmat-0994fbfe-ca6d-4865-ac79-17c9ca4b345a";
  var FORM_SLUG = "orar-tr";

  function makeId() {
    var chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    var out = "sub_";
    var arr = new Uint8Array(18);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (var i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    for (var j = 0; j < arr.length; j++) out += chars[arr[j] % chars.length];
    return out;
  }

  function showBanner(form, text, isError) {
    var id = "orar-tr-form-banner";
    var old = document.getElementById(id);
    if (old) old.remove();
    var el = document.createElement("div");
    el.id = id;
    el.setAttribute("role", "status");
    el.style.cssText = [
      "margin-top:16px",
      "padding:14px 18px",
      "border-radius:12px",
      "font-size:14px",
      "font-weight:600",
      "line-height:1.4",
      "text-align:center",
      isError
        ? "background:#fef2f2;color:#991b1b;border:1px solid #fecaca"
        : "background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0"
    ].join(";");
    el.textContent = text;
    form.appendChild(el);
  }

  function resolveLabel(form, el, fallbackName) {
    if (el && el.id) {
      var lbl = form.querySelector('label[for="' + el.id.replace(/"/g, '') + '"]');
      if (lbl && lbl.textContent) {
        return lbl.textContent.replace(/\*/g, "").trim();
      }
    }
    if (el && el.closest) {
      var wrapLbl = el.closest("label");
      if (wrapLbl && wrapLbl.textContent) {
        return wrapLbl.textContent.replace(/\*/g, "").trim().slice(0, 60);
      }
    }
    return (fallbackName || "Alan").replace(/_/g, " ");
  }

  var uploadedImages = {};
  var MAX_IMAGES_PER_SUBMIT = 2;
  var MAX_IMG_BASE64_LEN = 155000;

  function compressImageFile(file, done) {
    var reader = new FileReader();
    reader.onerror = function () { done(null, "Resim okunamadı."); };
    reader.onload = function (ev) {
      var img = new Image();
      img.onerror = function () { done(null, "Geçersiz resim dosyası."); };
      img.onload = function () {
        var maxDim = 900;
        var w = img.width;
        var h = img.height;
        if (w > maxDim || h > maxDim) {
          var ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        var canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        var quality = 0.78;
        var dataUrl = canvas.toDataURL("image/jpeg", quality);
        while (dataUrl.length > MAX_IMG_BASE64_LEN && quality > 0.34) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        if (dataUrl.length > MAX_IMG_BASE64_LEN) {
          var c2 = document.createElement("canvas");
          c2.width = Math.max(240, Math.round(w * 0.65));
          c2.height = Math.max(240, Math.round(h * 0.65));
          var ctx2 = c2.getContext("2d");
          ctx2.fillStyle = "#ffffff";
          ctx2.fillRect(0, 0, c2.width, c2.height);
          ctx2.drawImage(canvas, 0, 0, c2.width, c2.height);
          dataUrl = c2.toDataURL("image/jpeg", 0.52);
        }
        done(dataUrl, null);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function renderFilePreview(input, dataUrl, fileName, errorMsg) {
    var boxId = "orar-preview-" + (input.id || input.name || "file").replace(/[^a-zA-Z0-9_-]/g, "");
    var old = document.getElementById(boxId);
    if (old) old.remove();
    if (!dataUrl && !errorMsg) return;
    var box = document.createElement("div");
    box.id = boxId;
    box.className = "orar-tr-upload-preview";
    if (errorMsg) {
      box.style.color = "#b91c1c";
      box.textContent = errorMsg;
    } else {
      var thumb = document.createElement("img");
      thumb.src = dataUrl;
      thumb.alt = fileName || "Seçilen resim";
      var txt = document.createElement("span");
      txt.textContent = (fileName || "Resim") + " hazır (" + Math.round(dataUrl.length / 1024) + " KB)";
      box.appendChild(thumb);
      box.appendChild(txt);
    }
    input.parentNode.insertBefore(box, input.nextSibling);
  }

  document.addEventListener("change", function (event) {
    var input = event.target;
    if (!input || input.tagName !== "INPUT" || input.type !== "file") return;
    var form = input.closest("form");
    if (!form) return;
    var key = input.name || input.id || "resim";
    var file = input.files && input.files[0];
    if (!file) {
      delete uploadedImages[key];
      renderFilePreview(input, null, "", null);
      return;
    }
    if (!file.type || file.type.indexOf("image/") !== 0) {
      delete uploadedImages[key];
      renderFilePreview(input, null, "", "Lütfen yalnızca resim dosyası seçin (JPG, PNG, WEBP).");
      return;
    }
    var currentCount = Object.keys(uploadedImages).length;
    if (!uploadedImages[key] && currentCount >= MAX_IMAGES_PER_SUBMIT) {
      renderFilePreview(input, null, "", "Tek gönderimde en fazla " + MAX_IMAGES_PER_SUBMIT + " resim eklenebilir.");
      input.value = "";
      return;
    }
    compressImageFile(file, function (dataUrl, err) {
      if (err || !dataUrl) {
        delete uploadedImages[key];
        renderFilePreview(input, null, "", err || "Resim hazırlanamadı.");
        return;
      }
      var label = resolveLabel(form, input, key);
      uploadedImages[key] = { label: label, dataUrl: dataUrl };
      renderFilePreview(input, dataUrl, file.name, null);
    });
  });

  function collectAnswers(form) {
    var map = {};
    var fd = new FormData(form);
    fd.forEach(function (value, key) {
      if (typeof value !== "string") return;
      var cleanVal = value.trim();
      if (!cleanVal) return;
      var el = form.querySelector('[name="' + key.replace(/"/g, '') + '"]');
      var label = resolveLabel(form, el, key);
      if (map[label]) {
        map[label] = map[label] + ", " + cleanVal;
      } else {
        map[label] = cleanVal;
      }
    });
    Object.keys(uploadedImages).forEach(function (k) {
      var item = uploadedImages[k];
      if (item && item.dataUrl) {
        map[item.label] = item.dataUrl;
      }
    });
    return map;
  }

  function pickRespondent(answers) {
    var keys = Object.keys(answers);
    for (var i = 0; i < keys.length; i++) {
      var lk = keys[i].toLowerCase();
      var val = String(answers[keys[i]]);
      if (val.indexOf("data:image/") === 0) continue;
      if (lk.indexOf("ad") !== -1 || lk.indexOf("isim") !== -1 || lk.indexOf("name") !== -1) {
        return val.slice(0, 120);
      }
    }
    for (var j = 0; j < keys.length; j++) {
      var v = String(answers[keys[j]]);
      if (v.indexOf("data:image/") !== 0) return v.slice(0, 120);
    }
    return "Anonim Yanıt";
  }

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || form.tagName !== "FORM") return;
    event.preventDefault();
    event.stopImmediatePropagation();

    if (typeof form.reportValidity === "function" && !form.reportValidity()) return;

    var answers = collectAnswers(form);
    var keys = Object.keys(answers);
    if (keys.length === 0) {
      showBanner(form, "Lütfen göndermeden önce en az bir alanı doldurun.", true);
      return;
    }

    var answersJsonStr = JSON.stringify(answers);
    if (answersJsonStr.length > 345000) {
      showBanner(form, "Eklenen resimler çok büyük. Lütfen daha küçük veya tek bir resim deneyin.", true);
      return;
    }

    var submitBtn = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
    var originalText = submitBtn ? (submitBtn.tagName === "INPUT" ? submitBtn.value : submitBtn.textContent) : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      if (submitBtn.tagName === "INPUT") submitBtn.value = "Gönderiliyor...";
      else submitBtn.textContent = "Gönderiliyor...";
    }

    var docId = makeId();
    var docName = "projects/" + PROJECT_ID + "/databases/" + DATABASE_ID + "/documents/published_forms/" + FORM_SLUG + "/submissions/" + docId;
    var payload = {
      writes: [
        {
          update: {
            name: docName,
            fields: {
              slug: { stringValue: FORM_SLUG },
              answersJson: { stringValue: answersJsonStr },
              respondentLabel: { stringValue: pickRespondent(answers) },
              userAgent: { stringValue: (navigator.userAgent || "").slice(0, 190) }
            }
          },
          updateTransforms: [
            { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }
          ]
        }
      ]
    };

    var endpoint = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(PROJECT_ID) + "/databases/" + encodeURIComponent(DATABASE_ID) + "/documents:commit";
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          uploadedImages = {};
          form.querySelectorAll(".orar-tr-upload-preview").forEach(function (el) { el.remove(); });
          showBanner(form, "Yanıtınız başarıyla kaydedildi! Teşekkür ederiz.", false);
        } else if (res.status === 403) {
          showBanner(form, "Bu form şu anda yeni yanıt kabul etmiyor.", true);
        } else {
          showBanner(form, "Yanıt gönderilemedi (HTTP " + res.status + "). Lütfen tekrar deneyin.", true);
        }
      })
      .catch(function () {
        showBanner(form, "İnternet bağlantısı hatası. Lütfen tekrar deneyin.", true);
      })
      .finally(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitBtn.tagName === "INPUT") submitBtn.value = originalText;
          else submitBtn.textContent = originalText;
        }
      });
  }, true);
})();