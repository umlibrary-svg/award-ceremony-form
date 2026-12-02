(function () {
  var form = document.getElementById('form');
  var done = document.getElementById('done');
  var summary = document.getElementById('summary');
  var slotsBox = document.getElementById('slots');
  var submitBtn = document.getElementById('submit');
  var formErr = document.getElementById('formErr');
  var url = (window.APP_CONFIG || {}).APPS_SCRIPT_URL;

  // 접수 마감: config.js 의 CLOSED 를 true 로 두면 양식 대신 마감 안내를 보여줌
  if ((window.APP_CONFIG || {}).CLOSED) {
    form.hidden = true;
    document.getElementById('closed').hidden = false;
    document.querySelector('.lead').hidden = true;
    return;
  }

  // 시간표를 바꾸면 apps-script/Code.gs 의 DAYS, TIMES 도 함께 고칩니다.
  var DAYS = [['12/7(월)', '12월 7일(월)'], ['12/8(화)', '12월 8일(화)']];
  var TIMES = ['10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

  DAYS.forEach(function (day) {
    var title = document.createElement('p'); title.className = 'day'; title.textContent = day[1];
    var grid = document.createElement('div'); grid.className = 'slots';
    TIMES.forEach(function (t) {
      var label = document.createElement('label'); label.className = 'slot';
      var input = document.createElement('input');
      input.type = 'radio'; input.name = 'slot'; input.value = day[0] + ' ' + t;
      input.setAttribute('aria-label', day[1] + ' ' + t);
      var text = document.createElement('span'); text.textContent = t;
      label.appendChild(input); label.appendChild(text); grid.appendChild(label);
    });
    slotsBox.appendChild(title); slotsBox.appendChild(grid);
  });

  // 불참은 시간을 차지하지 않아 여러 팀이 고를 수 있습니다.
  var ABSENT = '불참';
  (function () {
    var label = document.createElement('label'); label.className = 'slot absent';
    var input = document.createElement('input');
    input.type = 'radio'; input.name = 'slot'; input.value = ABSENT;
    var text = document.createElement('span'); text.textContent = '참석이 어려워요 (불참)';
    label.appendChild(input); label.appendChild(text); slotsBox.appendChild(label);
  })();

  // 이미 예약된 시간은 선택하지 못하게 표시. 조회에 실패해도 서버가 중복을 다시 확인합니다.
  function loadTaken() {
    if (!url) return;
    fetch(url).then(function (r) { return r.json(); }).then(function (res) {
      if (!res || !res.ok || !res.taken) return;
      form.querySelectorAll('input[name="slot"]').forEach(function (i) {
        if (i.value === ABSENT) return;
        var taken = res.taken.indexOf(i.value) >= 0;
        i.disabled = taken;
        if (taken) i.checked = false;
        i.nextSibling.textContent = taken ? '마감' : i.value.split(' ')[1];
      });
    }).catch(function () {});
  }

  function val(name) { return (form.elements[name].value || '').trim(); }
  function setErr(name, msg) {
    var el = form.querySelector('.err[data-for="' + name + '"]');
    if (el) el.textContent = msg || '';
  }
  function clearErrs() {
    form.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
  }

  function collect() {
    return {
      name: val('name'), studentId: val('studentId'),
      // 휴대폰 자동완성이 넣는 공백이나 +82 형식을 010 형식으로 맞춤
      phone: val('phone').replace(/[\s().]/g, '').replace(/^\+82-?0?/, '0'),
      email: val('email'),
      slot: (form.querySelector('input[name="slot"]:checked') || {}).value || '',
      note: val('note'), agree: form.elements.agree.checked, website: val('website')
    };
  }

  function validate(d) {
    var ok = true;
    function bad(k, m) { setErr(k, m); ok = false; }
    if (d.name.length < 2 || d.name.length > 20) bad('name', '이름을 2~20자로 입력해 주세요.');
    if (!/^\d{10}$/.test(d.studentId)) bad('studentId', '학번 10자리를 숫자로 입력해 주세요.');
    if (!/^01\d-?\d{3,4}-?\d{4}$/.test(d.phone)) bad('phone', '휴대폰 번호를 확인해 주세요.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) bad('email', '이메일 주소를 확인해 주세요.');
    if (!d.slot) bad('slot', '참석 시간 또는 불참을 선택해 주세요.');
    if (!d.agree) bad('agree', '개인정보 수집·이용에 동의해 주세요.');
    return ok;
  }

  function showSummary(d) {
    var parts = d.slot.split(' ');
    var day = DAYS.filter(function (x) { return x[0] === parts[0]; })[0];
    var absent = d.slot === ABSENT;
    // 참석 시간은 캡처해서 확인하기 쉽도록 크게 따로 표시
    document.getElementById('capture').hidden = absent;
    document.getElementById('whenLabel').textContent = absent ? '참석 여부' : '참석 시간';
    document.getElementById('when').textContent = absent ? ABSENT : day[1] + '\n' + parts[1];
    var rows = [['이름', d.name], ['학번', d.studentId], ['연락처', d.phone], ['이메일', d.email]];
    if (d.note) rows.push(['전달 사항', d.note]);
    summary.textContent = '';
    rows.forEach(function (r) {
      var dt = document.createElement('dt'); dt.textContent = r[0];
      var dd = document.createElement('dd'); dd.textContent = r[1];
      summary.appendChild(dt); summary.appendChild(dd);
    });
    form.hidden = true; done.hidden = false; window.scrollTo(0, 0);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErrs(); formErr.textContent = '';
    var d = collect();
    if (!validate(d)) {
      formErr.textContent = '입력 내용을 확인해 주세요.';
      // 휴대폰에서는 오류가 화면 밖에 있을 수 있어 첫 오류 위치로 이동
      var first = form.querySelector('.err[data-for]:not(:empty)');
      if (first) first.scrollIntoView({ block: 'center' });
      return;
    }
    if (!url) { formErr.textContent = '아직 연결되지 않았습니다. 담당자에게 문의해 주세요.'; return; }

    submitBtn.disabled = true; submitBtn.textContent = '제출 중…';
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(d)
    }).then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok) { showSummary(d); return; }
        throw new Error((res && res.error) || 'failed');
      })
      .catch(function (err) {
        if (err.message === 'closed') {
          formErr.textContent = '신청이 마감되었습니다. 문의는 아래 연락처로 부탁드립니다.';
          return;
        }
        if (err.message === 'taken') {
          setErr('slot', '방금 다른 팀이 예약한 시간입니다. 다른 시간을 선택해 주세요.');
          formErr.textContent = '참석 시간을 다시 선택해 주세요.';
          loadTaken();
          return;
        }
        formErr.textContent = '제출하지 못했습니다. 잠시 후 다시 시도하거나 담당자에게 문의해 주세요.';
      })
      .then(function () { submitBtn.disabled = false; submitBtn.textContent = '제출하기'; });
  });

  loadTaken();
})();
