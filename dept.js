(function () {
  var url = (window.APP_CONFIG || {}).APPS_SCRIPT_URL;
  var form = document.getElementById('form');
  var done = document.getElementById('done');
  var summary = document.getElementById('summary');
  var submitBtn = document.getElementById('submit');
  var formErr = document.getElementById('formErr');
  function val(k) { return (form.elements[k].value || '').trim(); }
  function setErr(k, m) { var el = form.querySelector('.err[data-for="' + k + '"]'); if (el) el.textContent = m || ''; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelectorAll('.err').forEach(function (x) { x.textContent = ''; });
    var d = { type: 'dept', name: val('name'), studentId: val('studentId'), college: val('college'),
      dept: val('dept'), agree: form.elements.agree.checked, website: val('website') };
    var ok = true;
    function bad(k, m) { setErr(k, m); ok = false; }
    if (d.name.length < 2 || d.name.length > 20) bad('name', '이름을 2~20자로 입력해 주세요.');
    if (!/^\d{10}$/.test(d.studentId)) bad('studentId', '학번 10자리를 숫자로 입력해 주세요.');
    if (!d.college) bad('college', '단과대학명을 입력해 주세요.');
    if (!d.dept) bad('dept', '학과를 입력해 주세요. 없으면 "없음"이라고 적어 주세요.');
    if (!d.agree) bad('agree', '개인정보 수집·이용에 동의해 주세요.');
    if (!ok) {
      formErr.textContent = '입력 내용을 확인해 주세요.';
      var first = form.querySelector('.err[data-for]:not(:empty)');
      if (first) first.scrollIntoView({ block: 'center' });
      return;
    }
    if (!url) { formErr.textContent = '아직 연결되지 않았습니다. 담당자에게 문의해 주세요.'; return; }

    submitBtn.disabled = true; submitBtn.textContent = '제출 중…';
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!(res && res.ok)) throw new Error('failed');
        summary.textContent = '';
        [['이름', d.name], ['학번', d.studentId], ['단과대학', d.college], ['학과', d.dept]].forEach(function (r) {
          var dt = document.createElement('dt'); dt.textContent = r[0];
          var dd = document.createElement('dd'); dd.textContent = r[1];
          summary.appendChild(dt); summary.appendChild(dd);
        });
        form.hidden = true; done.hidden = false; window.scrollTo(0, 0);
      })
      .catch(function () {
        formErr.textContent = '제출하지 못했습니다. 잠시 후 다시 시도하거나 담당자에게 문의해 주세요.';
      })
      .then(function () { submitBtn.disabled = false; submitBtn.textContent = '제출하기'; });
  });
})();
