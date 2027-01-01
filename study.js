// 매매 연습: 사기 전에 '왜 사나 · 어디서 파나 · 몇 주 사나'를 먼저 답한다. 답은 이 폰에만 저장한다.
(() => {
const ST = { q: null, mem: null, it: null, a: null };
const WHY = {
  buy: '산다: 오늘 처음으로 직전 20일 최고가를 넘었다',
  below: '안 산다: 종가가 직전 20일 최고가를 못 넘었다',
  old: '안 산다: 넘긴 했지만 오늘이 처음은 아니다',
  skip: '안 산다: 처음 넘었지만 직전 신호가 수익으로 끝났다',
};
const STEP = { why: '살까, 말까?', stop: '어디까지 떨어지면 팔까?', qty: '몇 주를 살까?' };
const isUS = it => it.mk == 'US';
const cash = v => Math.round(v).toLocaleString('ko-KR') + '원';
const stock = v => v.toLocaleString('ko-KR', { maximumFractionDigits: 4 }) + '주';
const rows = t => esc(t).replace(/\n/g, '<br>');
const near = (v, t, r) => Math.abs(v - t) <= Math.abs(t) * r + 1e-9;
const number = s => { const v = parseFloat(String(s).replace(/[,\s원$주]/g, '')); return isFinite(v) ? v : null; };

const norm = m => ({ rec: [], rev: {}, mode: 'help', ...m });
const warn = () => { el('m').textContent = '이 폰의 연습 기록을 읽거나 저장하지 못했어요. 저장 공간이 남았는지 보고 앱을 다시 열어 주세요.'; };
// 다른 창에서 푼 기록을 잃지 않게, 저장할 때마다 저장된 것을 다시 읽어 바뀐 것만 더한다
const change = fn => { fn(ST.mem); return db('readwrite', s => { const g = s.get('study'); g.onsuccess = () => { const m = norm(g.result); fn(m); s.put(m, 'study'); ST.mem = m; }; return g; }).catch(warn); };
async function reread() {
  try { ST.mem = norm(await db('readonly', s => s.get('study'))); } catch (e) { ST.mem = ST.mem || norm(); warn(); }
  if (!ST.it) home(); else badge();
}
async function study(Q) { ST.q = Q || null; await reread(); }
const done = id => ST.mem.rec.some(r => r.id == id);
const open = it => !done(it.id) && (!it.expire || Date.parse(it.expire) > Date.now());
const todo = live => (ST.q ? ST.q.items : []).filter(i => !!i.live == live && open(i));
const toReview = () => (ST.q ? ST.q.review : []).filter(r => !ST.mem.rev[r.id]);

function badge() {
  const n = todo(true).length + toReview().length;
  el('left').hidden = !n; el('left').textContent = n;
}

function home() {
  ST.it = null;
  const S = el('st'), M = ST.mem;
  if (!ST.q) { S.innerHTML = '<div class=card><h3>아직 문제가 없어요</h3><p>다음 저녁 결산이 끝나면 연습할 차트가 올라와요.</p></div>'; return; }
  const solo = M.rec.filter(r => r.mode == 'solo').slice(-10), good = solo.filter(r => r.ok).length, pass = solo.length == 10 && good >= 8;
  const helped = M.rec.filter(r => r.mode == 'help').slice(-10), hg = helped.filter(r => r.ok).length;
  const live = todo(true), past = todo(false), rev = toReview();
  S.innerHTML = `<div class=card><h3>${pass ? '목표를 이뤘어요' : '목표: 혼자 풀어 10종목 중 8종목'}</h3>
<div class=dots role=img aria-label="혼자 푼 최근 ${solo.length}종목 중 ${good}종목 성공">${Array.from({ length: 10 }, (_, i) => `<i class="${solo[i] ? (solo[i].ok ? 'y' : 'w') : ''}"></i>`).join('')}</div>
<p>${solo.length ? `혼자 푼 최근 ${solo.length}종목 중 ${good}종목에서 이유, 손절선, 수량을 모두 맞혔어요.` : '아직 혼자 푼 종목이 없어요. 이유, 손절선, 수량을 모두 맞혀야 성공이에요.'}</p></div>
<div class=seg><button type=button data-act=mode data-v=help aria-pressed=${M.mode == 'help'}>강의 보며 풀기</button><button type=button data-act=mode data-v=solo aria-pressed=${M.mode == 'solo'}>혼자 풀기</button></div>
<p>${M.mode == 'help' ? `강의 내용을 보면서 보기 중에 골라요.${helped.length ? ` 최근 ${helped.length}종목 중 ${hg}종목 성공.` : ''}${helped.length == 10 && hg >= 8 ? ' 이제 혼자 풀기를 해 보세요.' : ''}` : '강의 내용을 안 보고 이유를 직접 적어요. 손절선과 수량도 스스로 계산해요. 목표에는 이 기록만 들어가요.'}</p>
<h2>오늘 살 수 있는 종목</h2>${live.length ? `<div class=list>${live.map(i => `<button type=button data-act=open data-id="${esc(i.id)}"><span>${esc(i.name)}<small>${isUS(i) ? '미국' : '한국'} 1번 터틀 단기 · ${esc(i.day)} 종가</small></span><b>풀기</b></button>`).join('')}</div>` : '<p>지금 승인을 기다리는 1번 신호가 없거나 이미 다 풀었어요.</p>'}
<h2>과거 차트로 연습</h2>${past.length ? `<p>실제로 있었던 차트예요. 종목 이름과 날짜는 답하고 나면 나와요.</p><button type=button class=go data-act=next>문제 풀기 · ${past.length}개 남음</button>` : '<p>준비된 문제를 다 풀었어요. 다음 저녁 결산 뒤에 새 문제가 올라와요.</p>'}
<h2>판 종목 복기</h2>${rev.length ? `<div class=list>${rev.map(r => `<button type=button data-act=review data-id="${esc(r.id)}"><span>${esc(r.name)}<small>${esc(r.in)} → ${esc(r.out)} · ${esc(r.why)}</small></span><b class=${cl(r.pct)}>${pc(r.pct)}</b></button>`).join('')}</div>` : '<p>아직 복기할 종목이 없어요. 1번으로 산 종목이 팔리면 여기에 나와요.</p>'}
${notes()}${lectures()}`;
  badge();
}

function notes() {
  const R = Object.values(ST.mem.rev).filter(v => v.name).sort((a, b) => a.out < b.out ? 1 : -1);
  return R.length ? `<details class=card><summary>지난 복기 ${R.length}개</summary>${R.map(v => `<p><b>${esc(v.name)}</b> ${esc(v.out)} ${pc(v.pct)}<br>신호 보고 샀나: ${v.buy ? '예' : '아니요'} · 규칙대로 팔았나: ${v.sell ? '예' : '아니요'}${v.memo ? '<br>' + esc(v.memo) : ''}</p>`).join('')}</details>` : '';
}
const lectures = () => `<details class=card><summary>강의 내용 다시 보기</summary>${Object.keys(STEP).map(k => lesson(k)).join('')}</details>`;
function lesson(k) {
  const L = ST.q.lessons[k];
  return L ? `<div class=say><b>${esc(L.title)}</b><ol>${L.lines.map(x => `<li>${esc(x)}</li>`).join('')}</ol><small>${esc(L.src)}${L.url ? ` · <a href="${esc(L.url)}" target=_blank rel=noopener>영상 보기</a>` : ''}</small></div>` : '<p>자료 없음</p>';
}

// ---------- 차트 ----------
const W = 360, AX = 58;                                      // 그림 폭, 오른쪽 가격 칸
function chart(it, show) {
  const B = it.b, n = it.n, end = show.future ? B.c.length : n, s0 = show.future ? Math.max(0, n - 40) : 0, T = 18, PH = 220, VT = 248, VH = 40, w = (W - AX) / (end - s0);
  const u = isUS(it), lines = [show.hh && it.hh, show.ll && it.ll, show.s2 && it.s2].filter(Boolean);
  let lo = Math.min(...B.l.slice(s0, end), ...lines), hi = Math.max(...B.h.slice(s0, end), ...lines); const pad = (hi - lo) * .04; lo -= pad; hi += pad;
  const y = v => T + (hi - v) / (hi - lo) * PH, l = i => Math.max(0, (i - s0) * w), x = i => (i - s0 + .5) * w, f = v => v.toFixed(1), mv = Math.max(...B.v.slice(s0, end), 1);
  const lab = v => u ? v.toFixed(v < 100 ? 2 : 1) : Math.round(v).toLocaleString('ko-KR');
  let s = `<rect class=win x=${f(l(n - 21))} y=${T} width=${f(l(n - 1) - l(n - 21))} height=${PH} />`;      // 직전 20일 (오늘은 뺀다)
  for (let i = 0; i < 4; i++) { const v = lo + (hi - lo) * (i + .5) / 4; s += `<line class=gl x1=0 x2=${W - AX} y1=${f(y(v))} y2=${f(y(v))} /><text x=${W - AX + 4} y=${f(y(v) + 4)}>${lab(v)}</text>`; }
  for (let i = s0; i < end; i++) {
    const c = B.c[i] >= B.o[i] ? 'cu' : 'cd', a = y(Math.max(B.o[i], B.c[i])), b = y(Math.min(B.o[i], B.c[i])), vh = B.v[i] / mv * VH;
    s += `<g class=${c}><line x1=${f(x(i))} x2=${f(x(i))} y1=${f(y(B.h[i]))} y2=${f(y(B.l[i]))} /><rect x=${f(x(i) - w * .38)} y=${f(a)} width=${f(w * .76)} height=${f(Math.max(b - a, 1))} stroke=none /><rect class=vol x=${f(x(i) - w * .38)} y=${f(VT + VH - vh)} width=${f(w * .76)} height=${f(vh)} stroke=none /></g>`;
  }
  s += `<text x=${f(Math.max(x(n - 1), 14))} y=12 text-anchor=${end > n ? 'middle' : 'end'}>오늘</text>`;
  if (end > n) s += `<line class=now x1=${f(l(n))} x2=${f(l(n))} y1=${T} y2=${VT + VH} />`;
  const line = (i, v, c) => s += `<line class=${c} x1=${f(l(i))} x2=${W - AX} y1=${f(y(v))} y2=${f(y(v))} />`;
  if (show.hh) line(n - 21, it.hh, 'hi');
  if (show.ll) line(n - 10, it.ll, 'lo');
  if (show.s2) line(n - 10, it.s2, 's2');
  const span = (a, b, r, t) => { const p = l(a), q = l(b), h = VT + VH + 14 + r * 18; s += `<path class=br d="M${f(p)} ${h - 8}V${h}H${f(q)}V${h - 8}" /><text x=${f(p - 5)} y=${h} text-anchor=end>${t}</text>`; };
  span(n - 21, n - 1, 0, '직전 20일'); span(n - 10, n, 1, '오늘까지 10일');
  const key = [show.hh && ['hi', '직전 20일 최고가', it.hh], show.ll && ['lo', '오늘까지 10일 최저가', it.ll], show.s2 && ['s2', '종가 - 2N', it.s2]].filter(Boolean);
  return `<svg viewBox="0 0 ${W} ${VT + VH + 38}" data-end=${end} data-s0=${s0} role=img aria-label="일봉 차트. 마지막 종가 ${amt(u, it.c)}">${s}<line class=pick id=pick y1=${T} y2=${VT + VH} x1=-9 x2=-9 /></svg><div class=read id=read>차트를 누르면 그날 가격이 나와요</div>${key.length ? `<div class=key>${key.map(([c, t, v]) => `<span><i class=${c}></i>${t}<b>${amt(u, v)}</b></span>`).join('')}</div>` : ''}`;
}
function readBar(e) {
  const g = e.target.closest('svg'), it = ST.it; if (!g || !it || !it.b) return;
  const r = g.getBoundingClientRect(), end = +g.dataset.end, s0 = +g.dataset.s0, w = (W - AX) / (end - s0), i = s0 + Math.floor((e.clientX - r.left) / r.width * W / w);
  if (i < s0 || i >= end) return;
  const B = it.b, u = isUS(it), ago = it.n - 1 - i, x = (i - s0 + .5) * w;
  el('pick').setAttribute('x1', x); el('pick').setAttribute('x2', x);
  el('read').textContent = `${ago > 0 ? ago + '일 전' : ago ? -ago + '일 뒤' : '오늘'} · 고 ${amt(u, B.h[i])} · 저 ${amt(u, B.l[i])} · 종 ${amt(u, B.c[i])}`;
}

// ---------- 문제 ----------
// 정답을 보여 주기 전에 먼저 '틀림'으로 적고, 끝까지 맞히면 고친다 (정답을 보고 다시 푸는 일을 막는다)
function log(ok) {
  const it = ST.it, a = ST.a, r = { id: it.id, mode: a.mode, ok, at: a.at, name: it.name, day: it.day, text: a.text || '' };
  change(m => { const i = m.rec.findIndex(x => x.id == r.id); if (i < 0) m.rec.push(r); else if (m.rec[i].at == r.at) m.rec[i] = r; m.rec = m.rec.slice(-500); }); badge();
}
function begin(it) { ST.it = it; ST.a = { mode: ST.mem.mode, step: 'why', r: {}, at: new Date().toISOString() }; ask(); scrollTo(0, 0); }

function facts(it) {
  const u = isUS(it), F = [['오늘 종가', amt(u, it.c)], ['N (하루 평균 변동폭)', amt(u, it.N)], ['직전 신호', it.prev ? '수익 남' : '수익 아님'], ['계좌', cash(it.eq)], ['쓸 수 있는 현금', cash(it.cash)], ['한 번에 잃어도 되는 돈', `${cash(it.eq * it.risk)} (${+(it.risk * 100).toFixed(1)}%)`]];
  if (u) F.push(['환율', cash(it.fx)]);
  return `<div class=facts>${F.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
}
const head = it => `<div class=top><b>${it.live ? esc(it.name) : `과거 차트 · ${isUS(it) ? '미국' : '한국'}`}</b><button type=button data-act=home>그만하기</button></div>`;

function ask() {
  const it = ST.it, a = ST.a, k = a.step, u = isUS(it);
  let h = head(it);
  if (a.mode == 'help') {
    h += chart(it, { hh: true, ll: k != 'why', s2: k != 'why' }) + facts(it) + lesson(k) + `<h2>${STEP[k]}</h2>`;
    const O = k == 'why' ? Object.entries(WHY) : it.opt[k].map(v => [String(v), k == 'stop' ? amt(u, v) : `${stock(v)} (약 ${cash(v * it.c * it.fx)})`]);
    const pick = a.r[k], right = k == 'why' ? it.ans : String(k == 'stop' ? it.stop : it.q);
    h += `<div class=opt>${O.map(([v, t]) => `<button type=button data-act=pick data-v="${esc(v)}"${pick ? ' disabled' : ''} class="${pick ? (v == right ? 'y' : v == pick ? 'w' : '') : ''}">${t}</button>`).join('')}</div>`;
    if (pick) h += `<div class=say role=status id=ex><b>${pick == right ? '맞았어요' : '아쉬워요'}</b><p>${rows(it.ex[k])}</p></div><button type=button class=go data-act=step>${k == 'qty' || it.ans != 'buy' ? '결과 보기' : '다음 질문'}</button>`;
  } else {
    h += chart(it, {}) + facts(it) + `<h2>${STEP.why}</h2><div class=seg><button type=button data-act=side data-v=buy aria-pressed=${a.side == 'buy'}>산다</button><button type=button data-act=side data-v=no aria-pressed=${a.side == 'no'}>안 산다</button></div>
<label for=rw>이유를 한 줄로 적어 주세요</label><textarea id=rw maxlength=300>${esc(a.text || '')}</textarea>${a.side == 'buy' ? `<label for=rs>손절선 (둘 중 먼저 닿는 쪽, ${u ? '달러' : '원'})</label><input id=rs inputmode=decimal autocomplete=off value="${esc(a.stop || '')}"><label for=rq>수량 (주)</label><input id=rq inputmode=decimal autocomplete=off value="${esc(a.qty || '')}">` : ''}
<p id=need role=alert></p><button type=button class=go data-act=submit>답 확인하기</button>`;
  }
  el('st').innerHTML = h;
}
const typed = () => { for (const [i, k] of [['rw', 'text'], ['rs', 'stop'], ['rq', 'qty']]) if (el(i)) ST.a[k] = el(i).value; };

function submit() {
  typed(); const a = ST.a, it = ST.it, s = number(a.stop), q = number(a.qty);
  const need = !a.side ? '산다, 안 산다 중에 골라 주세요.' : !(a.text || '').trim() ? '이유를 한 줄 적어 주세요.' : a.side == 'buy' && (s === null || q === null) ? '손절선과 수량을 숫자로 적어 주세요.' : '';
  if (need) { el('need').textContent = need; return; }
  a.r.side = (a.side == 'buy') == (it.ans == 'buy');
  if (it.ans == 'buy' && a.side == 'buy') { a.r.stop = near(s, it.stop, .01); a.r.qty = Math.abs(q - it.q) <= Math.max(isUS(it) || it.q < 5 ? 0 : 1, it.q * .05) + 1e-9; }
  log(false); result();
}

function result() {
  const it = ST.it, a = ST.a, u = isUS(it), buy = it.ans == 'buy', o = it.out, v = x => x ? '맞음' : '틀림';
  let h = `<div class=top><b>${esc(it.name)}</b><small>${esc(it.day)} 종가</small></div>` + chart(it, { hh: true, ll: buy, s2: buy, future: !it.live });
  if (a.mode == 'solo') {
    h += `<div class=say><b>답 비교</b><p>판단: ${a.side == 'buy' ? '산다' : '안 산다'} (${v(a.r.side)})${'stop' in a.r ? `<br>손절선: ${amt(u, number(a.stop))} (${v(a.r.stop)}) · 정답 ${amt(u, it.stop)}<br>수량: ${stock(number(a.qty))} (${v(a.r.qty)}) · 정답 ${stock(it.q)}` : ''}</p><p>내가 적은 이유: ${esc(a.text)}</p></div>`;
  }
  h += `<div class=say><b>${esc(WHY[it.ans])}</b><p>${rows(it.ex.why)}</p>${buy ? `<p>${rows(it.ex.stop)}</p><p>${rows(it.ex.qty)}</p>` : ''}</div>`;
  if (o) h += `<div class=say><b>그 뒤에는</b><p>${esc(o)}</p><small>한 번의 결과에는 운도 섞여 있어요. 규칙대로 판단했는지가 더 중요해요.</small></div>`;
  if (a.mode == 'solo' && a.r.side && !('why' in a.r)) h += `<h2>내가 적은 이유에 위 내용이 들어 있나요?</h2><div class=seg><button type=button data-act=self data-v=1>들어 있다</button><button type=button data-act=self data-v=0>빠졌다</button></div>`;
  else h += finish();
  el('st').innerHTML = h;
}

function finish() {
  const it = ST.it, a = ST.a;
  a.ok = a.mode == 'solo' ? (it.ans == 'buy' ? ['side', 'why', 'stop', 'qty'] : ['side', 'why']).every(k => a.r[k] === true)
    : a.r.why == it.ans && (it.ans != 'buy' || a.r.stop == String(it.stop) && a.r.qty == String(it.q));
  log(a.ok);
  const more = todo(false).length, link = /^\w{5,32}$/.test(ST.q.bot || '') ? `<a class=go href="https://t.me/${ST.q.bot}" target=_blank rel=noopener>텔레그램 열기</a>` : '';
  return `<div class=say role=status><b>${a.ok ? '이 종목은 성공이에요' : '이번에는 틀린 데가 있어요'}</b>${it.live ? '<p>이제 텔레그램에서 [사기]나 [안 사기]를 누르세요. 살지 말지는 직접 정하시면 돼요.</p>' : ''}</div>${it.live ? link : more ? `<button type=button class=go data-act=next>다음 문제 · ${more}개 남음</button>` : ''}<button type=button class=sub data-act=home>연습 첫 화면으로</button>`;
}

// ---------- 복기 ----------
function review(r) {
  const u = r.mk == 'US', v = ST.a.v;
  const two = (k, t) => `<label>${t}</label><div class=seg><button type=button data-act=rev data-k=${k} data-v=1 aria-pressed=${v[k] === true}>예</button><button type=button data-act=rev data-k=${k} data-v=0 aria-pressed=${v[k] === false}>아니요</button></div>`;
  el('st').innerHTML = `<div class=top><b>${esc(r.name)} 복기</b><button type=button data-act=home>그만하기</button></div>
<div class=facts><div><span>산 날 · 가격</span><b>${esc(r.in)}<br>${amt(u, r.buy)}</b></div><div><span>판 날 · 가격</span><b>${esc(r.out)}<br>${amt(u, r.sell)}</b></div><div><span>손익</span><b class=${cl(r.pnl)}>${pc(r.pct)} (${r.pnl > 0 ? '+' : ''}${cash(r.pnl)})</b></div><div><span>판 이유</span><b>${esc(r.why)}</b></div></div>
${two('buy', '20일 최고가를 처음 넘은 걸 확인하고 샀나요?')}${two('sell', '정해 둔 손절선이나 매도선에서 팔았나요?')}
<label for=rm>잘한 점이나 고칠 점 한 줄</label><textarea id=rm maxlength=300>${esc(v.memo || '')}</textarea><p id=need role=alert></p><button type=button class=go data-act=saverev>복기 저장</button>`;
}

document.getElementById('st').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = ST.a, v = b.dataset.v;
  const go = {
    home: () => { home(); scrollTo(0, 0); },
    mode: () => { change(m => { m.mode = v; }); home(); },
    open: () => { const it = ST.q.items.find(i => i.id == b.dataset.id); it && open(it) ? begin(it) : home(); },
    next: () => { const it = todo(false)[0]; it ? begin(it) : home(); },
    pick: () => { if (a.step == 'why') log(false); a.r[a.step] = v; ask(); el('ex').scrollIntoView({ block: 'nearest' }); },
    step: () => { if (a.step == 'qty' || ST.it.ans != 'buy') result(); else { a.step = a.step == 'why' ? 'stop' : 'qty'; ask(); } scrollTo(0, 0); },
    side: () => { typed(); a.side = v; ask(); el('rw').focus({ preventScroll: true }); },
    submit: () => { submit(); if (!el('need')) scrollTo(0, 0); },
    self: () => { a.r.why = v == '1'; result(); },
    review: () => { const r = ST.q.review.find(x => x.id == b.dataset.id); if (r) { ST.it = { rev: r }; ST.a = { v: {} }; review(r); scrollTo(0, 0); } },
    rev: () => { a.v.memo = el('rm').value; a.v[b.dataset.k] = v == '1'; review(ST.it.rev); },
    saverev: () => { a.v.memo = el('rm').value.trim(); if (!('buy' in a.v && 'sell' in a.v)) { el('need').textContent = '두 질문 모두 예나 아니요를 골라 주세요.'; return; } const r = ST.it.rev, x = { ...a.v, name: r.name, pct: r.pct, out: r.out }; change(m => { m.rev[r.id] = x; }); home(); scrollTo(0, 0); },
  }[b.dataset.act];
  if (go) go();
});
document.getElementById('st').addEventListener('pointerdown', readBar);
document.getElementById('st').addEventListener('pointermove', e => { if (e.buttons || e.pointerType == 'mouse') readBar(e); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ST.q) reread(); });
window.study = study;
})();
