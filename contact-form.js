/* WaiTech Solution — contact form logic.
   Paste this (wrapped in <script>...</script>) into
   Theme > Edit HTML, right before </body>.
   Blogger keeps <script> tags there — it only strips them
   from Page/Post content, which is why this lives separately.

   Setup needed before this works:
   1. Go to https://web3forms.com, enter softwarestanzania@gmail.com,
      get a free Access Key (sent instantly, no account required).
   2. In the contact-page.html, replace
      data-wcf-access-key="YOUR_WEB3FORMS_ACCESS_KEY"
      with the real key you received.
   That's it — email messages will then land directly in that inbox. */
(function(){
  var LIMITS = { whatsapp: 300, email: 1000 };

  function initForm(root){
    var whatsappNumber = root.getAttribute('data-wcf-whatsapp');
    var emailAddress   = root.getAttribute('data-wcf-email');
    var accessKey      = root.getAttribute('data-wcf-access-key');

    var modeRadios = root.querySelectorAll('input[name="wcfMode"]');
    var form       = root.querySelector('[data-wcf-fields]');
    var nameEl     = root.querySelector('#wcf-name');
    var emailEl    = root.querySelector('#wcf-email');
    var emailReq   = root.querySelector('[data-wcf-email-req]');
    var emailErr   = root.querySelector('[data-wcf-email-err]');
    var subjectEl  = root.querySelector('#wcf-subject');
    var messageEl  = root.querySelector('#wcf-message');
    var messageErr = root.querySelector('[data-wcf-message-err]');
    var counterEl  = root.querySelector('[data-wcf-counter]');
    var honeypot   = root.querySelector('#wcf-company');
    var btn        = root.querySelector('[data-wcf-submit]');
    var btnIcon    = root.querySelector('[data-wcf-btn-icon]');
    var btnText    = root.querySelector('[data-wcf-btn-text]');
    var statusEl   = root.querySelector('[data-wcf-status]');

    if(!form || !btn) return;

    function currentMode(){
      var checked = root.querySelector('input[name="wcfMode"]:checked');
      return checked ? checked.value : 'whatsapp';
    }

    function currentLimit(){
      return LIMITS[currentMode()] || 300;
    }

    function updateCounter(){
      var limit = currentLimit();
      var len = messageEl.value.length;
      counterEl.textContent = len + '/' + limit;
      counterEl.classList.remove('near','max');
      if(len >= limit) counterEl.classList.add('max');
      else if(len >= limit * 0.9) counterEl.classList.add('near');
    }

    function updateModeUI(){
      var mode = currentMode();
      var limit = LIMITS[mode];
      messageEl.setAttribute('maxlength', limit);
      if(messageEl.value.length > limit){
        messageEl.value = messageEl.value.slice(0, limit);
      }
      if(mode === 'email'){
        btnIcon.textContent = '📧';
        btnText.textContent = 'Send message';
        if(emailReq) emailReq.hidden = false;
      } else {
        btnIcon.textContent = '📱';
        btnText.textContent = 'Send via WhatsApp';
        if(emailReq) emailReq.hidden = true;
      }
      updateCounter();
      statusEl.textContent = '';
      statusEl.className = 'wcf-status';
    }

    modeRadios.forEach(function(r){ r.addEventListener('change', updateModeUI); });
    messageEl.addEventListener('input', updateCounter);
    updateModeUI();

    function setError(fieldEl, hasError){
      var wrap = fieldEl.closest('.wcf-field');
      if(wrap) wrap.classList.toggle('has-error', hasError);
    }

    function isValidEmail(v){
      // must contain exactly the shape name@domain.tld
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    }

    // Lightweight nonsense/keyboard-mash detector.
    // Not perfect, but catches things like "kljvk.jdlsbgjdsvbjdbjdbjdlbdlbnklndlb".
    function looksLikeGibberish(text){
      var trimmed = text.trim();
      if(trimmed.length < 6) return false; // let short real messages through

      var words = trimmed.split(/\s+/).filter(Boolean);

      // a single unbroken "word" longer than 22 chars with no vowels/spaces
      // is almost always mashed keys, not language
      for(var i=0;i<words.length;i++){
        var w = words[i];
        if(w.length > 22 && !/@/.test(w) && !/^https?:\/\//i.test(w)){
          var letters = w.replace(/[^a-zA-Z]/g,'');
          var vowels  = (letters.match(/[aeiouAEIOU]/g) || []).length;
          if(letters.length > 15 && vowels / letters.length < 0.15) return true;
        }
      }

      // 7+ consecutive consonants anywhere = keyboard mashing
      if(/[b-df-hj-np-tv-z]{7,}/i.test(trimmed.replace(/\s/g,''))) return true;

      // overall vowel ratio across the whole message
      var allLetters = trimmed.replace(/[^a-zA-Z]/g,'');
      if(allLetters.length > 20){
        var vowelCount = (allLetters.match(/[aeiouAEIOU]/g) || []).length;
        if(vowelCount / allLetters.length < 0.18) return true;
      }

      // require at least 2 real words for a message longer than 15 chars
      if(trimmed.length > 15 && words.length < 2) return true;

      return false;
    }

    function validate(mode){
      var ok = true;

      var nameVal = nameEl.value.trim();
      setError(nameEl, !nameVal);
      if(!nameVal) ok = false;

      var msgVal = messageEl.value.trim();
      var msgBad = !msgVal || looksLikeGibberish(msgVal);
      setError(messageEl, msgBad);
      if(messageErr) messageErr.textContent = !msgVal
        ? 'Please write a message.'
        : 'Please write a clear, readable message.';
      if(msgBad) ok = false;

      if(mode === 'email'){
        var emailVal = emailEl.value.trim();
        var emailOk = emailVal && isValidEmail(emailVal);
        setError(emailEl, !emailOk);
        if(!emailOk) ok = false;
      } else {
        setError(emailEl, false);
      }

      return ok;
    }

    function setBusy(busy){
      btn.disabled = busy;
    }

    form.addEventListener('submit', function(e){
      e.preventDefault();

      // honeypot: real visitors never fill this field
      if(honeypot && honeypot.value.trim() !== ''){
        statusEl.textContent = '';
        return;
      }

      var mode = currentMode();
      if(!validate(mode)){
        statusEl.textContent = 'Please check the highlighted fields.';
        statusEl.className = 'wcf-status bad';
        return;
      }

      var name    = nameEl.value.trim();
      var email   = emailEl.value.trim();
      var subject = subjectEl.value || 'General';
      var message = messageEl.value.trim();

      if(mode === 'whatsapp'){
        var text =
          '📩 New message from WaiTech contact form\n\n' +
          '👤 Name: ' + name + '\n' +
          (email ? ('📧 Email: ' + email + '\n') : '') +
          '📌 Subject: ' + subject + '\n' +
          '💬 Message: ' + message;
        var waUrl = 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(text);
        window.open(waUrl, '_blank', 'noopener');
        statusEl.textContent = 'Opening WhatsApp — send the message to finish.';
        statusEl.className = 'wcf-status ok';
        return;
      }

      // email mode: send directly via Web3Forms, no app needs to open
      if(!accessKey || accessKey === 'YOUR_WEB3FORMS_ACCESS_KEY'){
        statusEl.textContent = 'Email sending isn\u2019t set up yet — opening Gmail instead.';
        statusEl.className = 'wcf-status bad';
        var body = 'Name: ' + name + '\nEmail: ' + email + '\nSubject: ' + subject + '\n\n' + message;
        var gmailUrl = 'https://mail.google.com/mail/?view=cm&fs=1' +
          '&to=' + encodeURIComponent(emailAddress) +
          '&su=' + encodeURIComponent('[WaiTech Contact] ' + subject) +
          '&body=' + encodeURIComponent(body);
        window.open(gmailUrl, '_blank', 'noopener');
        return;
      }

      setBusy(true);
      statusEl.textContent = 'Sending…';
      statusEl.className = 'wcf-status';

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          name: name,
          email: email,
          subject: '[WaiTech Contact] ' + subject,
          message: message,
          to: emailAddress
        })
      })
      .then(function(res){ return res.json(); })
      .then(function(data){
        setBusy(false);
        if(data && data.success){
          statusEl.textContent = '✓ Sent — it\u2019s in our inbox now. We\u2019ll reply soon.';
          statusEl.className = 'wcf-status ok';
          form.reset();
          updateModeUI();
        } else {
          statusEl.textContent = 'Something went wrong — please try WhatsApp instead.';
          statusEl.className = 'wcf-status bad';
        }
      })
      .catch(function(){
        setBusy(false);
        statusEl.textContent = 'Network error — please try WhatsApp instead.';
        statusEl.className = 'wcf-status bad';
      });
    });
  }

  function init(){
    document.querySelectorAll('[data-wcf-form]').forEach(initForm);
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
