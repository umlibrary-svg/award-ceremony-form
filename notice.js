(function () {
  var url = (window.APP_CONFIG || {}).APPS_SCRIPT_URL;
  var DAYS = [['12/7(월)', '12월 · 월', '7'], ['12/8(화)', '12월 · 화', '8']];
  var TIMES = ['10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

  // 시상식 일정: 서버가 이름을 가린(한*찬) 상태로만 내려줍니다.
  var cal = document.getElementById('cal');
  var calMsg = document.getElementById('calMsg');
  function cell(cls, text) {
    var d = document.createElement('div'); if (cls) d.className = cls;
    if (text) d.textContent = text; cal.appendChild(d); return d;
  }
  function drawCalendar(schedule) {
    cal.textContent = '';
    var who = {};
    schedule.forEach(function (s) { (who[s.slot] = who[s.slot] || []).push(s.name); });
    cell('h');
    DAYS.forEach(function (d) {
      var h = cell('h', d[1]); var b = document.createElement('b'); b.textContent = d[2]; h.appendChild(b);
    });
    TIMES.forEach(function (t) {
      if (t === '13:00') cell('lunch', '12:00 ~ 13:00 점심시간');
      cell('t', t);
      DAYS.forEach(function (d) {
        var c = cell('');
        (who[d[0] + ' ' + t] || []).forEach(function (n) {
          var w = document.createElement('div'); w.className = 'who'; w.textContent = n; c.appendChild(w);
        });
      });
    });
    calMsg.textContent = '개인정보 보호를 위해 이름 가운데 글자는 가렸습니다.';
  }
  function loadSchedule() {
    calMsg.textContent = '일정을 불러오는 중입니다…';
    if (!url) { calMsg.textContent = '아직 연결되지 않았습니다. 담당자에게 문의해 주세요.'; return; }
    fetch(url + '?mode=schedule').then(function (r) { return r.json(); }).then(function (res) {
      if (!res || !res.ok) throw new Error('failed');
      drawCalendar(res.schedule || []);
    }).catch(function () {
      calMsg.textContent = '일정을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.';
    });
  }
  loadSchedule();

  // 상장 제작 정보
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
    var d = { type: 'award', name: val('name'), studentId: val('studentId'), college: val('college'),
      portal: form.elements.portal.checked, agree: form.elements.agree.checked, website: val('website') };
    var ok = true;
    function bad(k, m) { setErr(k, m); ok = false; }
    if (d.name.length < 2 || d.name.length > 20) bad('name', '이름을 2~20자로 입력해 주세요.');
    if (!/^\d{10}$/.test(d.studentId)) bad('studentId', '학번 10자리를 숫자로 입력해 주세요.');
    if (!d.college) bad('college', '소속 대학을 입력해 주세요.');
    if (!d.portal) bad('portal', '연세포털 계좌 등록 여부를 확인해 주세요.');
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
        [['이름', d.name], ['학번', d.studentId], ['소속 대학', d.college]].forEach(function (r) {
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
