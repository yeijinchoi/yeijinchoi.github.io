/**
 * loading.js
 * 인트로(대기) 화면: 진행률을 보여 주면서 메인 페이지의 CSS·JS 를 미리 받아 두고, 끝나면 부드럽게 메인으로 이동합니다.
 *
 * - 진행률 = 실제로 미리 받은 파일 비율과 "최소 표시 시간(MIN_MS)" 중 느린 쪽에 맞춰 차오름
 *   (너무 빨리 끝나 깜빡 지나가지 않게 하고, 느린 네트워크에서는 실제 속도를 따라감)
 * - 다 차면 슬라임은 남고 나머지가 서서히 사라진 뒤 main.html 로 이동 (location.replace → 뒤로가기 때 이 화면이 다시 뜨지 않음)
 * - 이동 직전 슬라임의 위치·크기를 sessionStorage('slimeIntro')에 저장 → 메인에서 js/slime-intro.js 가 같은 자리에서 히어로 자리로 이어 줌
 * - "바로 들어가기"로 언제든 건너뛸 수 있음
 * - 동작 줄이기 설정에서는 최소 표시 시간을 줄이고 전환 연출을 생략
 *
 * ▶ 이동할 페이지는 NEXT, 최소 표시 시간은 MIN_MS, 최대 대기는 MAX_MS, 단계별 문구는 MESSAGES.
 */
(function () {
	'use strict';

	var NEXT = 'main.html';
	var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var MIN_MS = reduce ? 1200 : 2600;   // 이만큼은 보여 줌
	var MAX_MS = 7000;                   // 이 시간이 지나면 다 못 받았어도 이동
	var OUT_MS = reduce ? 0 : 520;       // 사라지는 전환 시간

	var MESSAGES = [
		[0,   '포트폴리오를 불러오는 중이에요'],
		[35,  '디자인을 하나씩 정리하고 있어요'],
		[70,  '거의 다 됐어요'],
		[100, '준비됐어요! 들어갈게요']
	];

	var page = document.getElementById('loadPage');
	var bar = document.getElementById('loadBar');
	var fill = document.getElementById('loadFill');
	var pctEl = document.getElementById('loadPct');
	var msgEl = document.getElementById('loadMsg');
	var skip = document.getElementById('loadSkip');
	if (!page || !fill) { setTimeout(function () { location.replace(NEXT); }, 3000); return; }

	var start = performance.now();
	var disp = 0, finished = false;
	var total = 1, loaded = 0, ready = false;   // ready: 미리 받기 목록 확정 여부

	// 슬라임을 메인 히어로로 이어 주기 위해, 떠나는 순간의 위치·크기를 저장 (js/slime-intro.js 가 읽음)
	function saveHandoff() {
		try {
			var svg = document.querySelector('.load_slime_body svg');
			if (!svg || reduce) return;
			var r = svg.getBoundingClientRect();
			sessionStorage.setItem('slimeIntro', JSON.stringify({
				t: Date.now(),
				cx: r.left + r.width / 2,
				cy: r.top + r.height * ((170 - 36) / 280),   // 슬라임 SVG(viewBox 40 36 320 280) 안의 y=170 지점 = 메인 슬라임 SVG 의 중심
				s: r.width / 320                              // SVG 좌표 1 단위가 화면에서 차지하는 px
			}));
		} catch (e) { /* 저장 못 해도 이동은 그대로 */ }
	}

	function go() {
		if (finished) return;
		finished = true;
		page.classList.add('is-leaving');
		setTimeout(function () { saveHandoff(); location.replace(NEXT); }, OUT_MS);
	}

	// ---- 메인 페이지 미리 받기: main.html 을 받아 거기 적힌 같은 사이트의 CSS·JS 를 캐시에 넣어 둠 ----
	function preload() {
		var noop = function () {};
		fetch(NEXT, { cache: 'force-cache' })
			.then(function (r) { return r.text(); })
			.then(function (html) {
				var urls = [], seen = {}, re = /(?:href|src)=["']([^"']+\.(?:css|js)(?:\?[^"']*)?)["']/g, m;
				while ((m = re.exec(html))) {
					var u = m[1];
					if (/^(?:https?:)?\/\//i.test(u) || seen[u]) continue;   // 다른 사이트(GTM 등)는 제외
					seen[u] = 1; urls.push(u);
				}
				// 맨 처음 화면에 바로 보이는 이미지
				['images/profile-img.png'].forEach(function (u) { urls.push(u); });
				total = 1 + urls.length; loaded = 1; ready = true;
				urls.forEach(function (u) {
					fetch(u, { cache: 'force-cache' }).catch(noop).then(function () { loaded++; });
				});
			})
			.catch(function () { total = 1; loaded = 1; ready = true; });   // 받기 실패해도 그냥 이동은 가능
	}
	preload();

	function messageFor(p) {
		var t = MESSAGES[0][1];
		for (var i = 0; i < MESSAGES.length; i++) if (p >= MESSAGES[i][0]) t = MESSAGES[i][1];
		return t;
	}

	var lastMsg = '';
	function frame(now) {
		if (finished) return;
		var elapsed = now - start;
		var real = ready ? Math.min(1, loaded / total) : 0;
		var timeP = Math.min(1, elapsed / MIN_MS);
		var target = Math.min(real, timeP);
		// 진행률은 줄어들지 않고 부드럽게 따라감
		disp = Math.max(disp, disp + (target - disp) * 0.12);
		var pct = Math.min(100, Math.round(disp * 100));

		fill.style.transform = 'scaleX(' + disp.toFixed(4) + ')';
		pctEl.textContent = pct + '%';
		bar.setAttribute('aria-valuenow', String(pct));
		var msg = messageFor(pct);
		if (msg !== lastMsg) { msgEl.textContent = msg; lastMsg = msg; }

		if ((disp > 0.995 && real >= 1 && elapsed >= MIN_MS) || elapsed >= MAX_MS) {
			fill.style.transform = 'scaleX(1)';
			pctEl.textContent = '100%';
			bar.setAttribute('aria-valuenow', '100');
			msgEl.textContent = messageFor(100);
			go();
			return;
		}
		requestAnimationFrame(frame);
	}
	requestAnimationFrame(frame);

	// 바로 들어가기
	skip.addEventListener('click', function (e) {
		e.preventDefault();
		go();
	});
})();
