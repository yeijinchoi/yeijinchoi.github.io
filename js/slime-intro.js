/**
 * slime-intro.js
 * 로딩(인트로) 화면에서 이어지는 슬라임 연출.
 *
 * - js/loading.js 가 떠나기 직전 슬라임의 위치·크기를 sessionStorage('slimeIntro')에 저장해 둡니다.
 * - 메인이 열리면 같은 자리에 슬라임을 띄우고, 히어로 슬라임 자리로 포물선을 그리며 날아가 통통 착지합니다.
 *   (그동안 본문은 서서히 나타나고, 진짜 히어로 슬라임은 착지하는 순간 바톤을 이어받아 나타남)
 * - 로딩 화면을 거치지 않았거나(직접 접속·새로고침), 동작 줄이기 설정이면 아무것도 하지 않습니다.
 * - 메인 <head> 맨 위의 작은 인라인 스크립트가 html.intro-pending 을 먼저 켜서 첫 화면이 깜빡이지 않게 합니다
 *   (이 스크립트가 못 돌아도 4초 뒤 자동으로 풀림).
 *
 * ▶ 연출 시간은 FLIGHT_MS, 착지 통통은 BOUNCE_MS.
 */
(function () {
	'use strict';

	var KEY = 'slimeIntro';
	var FLIGHT_MS = 950;
	var BOUNCE_MS = 420;
	var html = document.documentElement;

	function cleanup() { html.classList.remove('intro-pending', 'intro-hold', 'intro-active'); }

	function init() {
		var raw = null;
		try { raw = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {}   // 한 번만 사용
		var data = null;
		try { data = raw ? JSON.parse(raw) : null; } catch (e) {}

		var heroSvg = document.getElementById('blobCore');
		var fresh = data && typeof data.cx === 'number' && Date.now() - data.t < 15000;
		if (!html.classList.contains('intro-pending') || !fresh || !heroSvg) { cleanup(); return; }

		// ---- 날아갈 슬라임 (히어로 슬라임과 같은 얼굴) ----
		var fly = document.createElement('div');
		fly.className = 'slime_intro';
		fly.setAttribute('aria-hidden', 'true');
		fly.innerHTML =
			'<svg width="400" height="340" viewBox="0 0 400 340" fill="none" xmlns="http://www.w3.org/2000/svg">' +
			'<defs>' +
			'<radialGradient id="siBodyGrad" cx="36%" cy="30%" r="72%"><stop offset="0%" stop-color="#79A9FB"/><stop offset="26%" stop-color="#477AEF"/><stop offset="68%" stop-color="#3B6FE8"/><stop offset="86%" stop-color="#2554D7"/><stop offset="100%" stop-color="#1C40B2"/></radialGradient>' +
			'<radialGradient id="siHiGrad" cx="36%" cy="26%" r="38%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="50%" stop-color="#93C5FD" stop-opacity="0.2"/><stop offset="100%" stop-color="#477AEF" stop-opacity="0"/></radialGradient>' +
			'<clipPath id="siClip"><path d="M 200 48 C 260 48, 320 96, 334 168 C 344 218, 328 276, 272 292 C 238 300, 162 300, 128 292 C 72 276, 56 218, 66 168 C 80 96, 140 48, 200 48 Z"/></clipPath>' +
			'</defs>' +
			'<path d="M 200 48 C 260 48, 320 96, 334 168 C 344 218, 328 276, 272 292 C 238 300, 162 300, 128 292 C 72 276, 56 218, 66 168 C 80 96, 140 48, 200 48 Z" fill="url(#siBodyGrad)"/>' +
			'<g clip-path="url(#siClip)"><ellipse cx="155" cy="100" rx="68" ry="34" transform="rotate(-28 155 100)" fill="url(#siHiGrad)"/></g>' +
			'<g transform="translate(166,172)"><path d="M 0 -21 C -6.6 -21, -12 -11.6, -12 0 C -12 11.6, -6.6 21, 0 21 C 6.6 21, 12 11.6, 12 0 C 12 -4, 11 -6.5, 9.5 -8 C 7 -6.5, 5 -7.5, 4.2 -10.2 C 3.5 -13, 5 -16, 7.5 -17.5 C 5.5 -19.8, 3 -21, 0 -21 Z" fill="#FFFFFF"/></g>' +
			'<g transform="translate(234,172)"><path d="M 0 -21 C -6.6 -21, -12 -11.6, -12 0 C -12 11.6, -6.6 21, 0 21 C 6.6 21, 12 11.6, 12 0 C 12 -4, 11 -6.5, 9.5 -8 C 7 -6.5, 5 -7.5, 4.2 -10.2 C 3.5 -13, 5 -16, 7.5 -17.5 C 5.5 -19.8, 3 -21, 0 -21 Z" fill="#FFFFFF"/></g>' +
			'</svg>';
		document.body.appendChild(fly);

		var start = { x: data.cx, y: data.cy, s: data.s };

		// 히어로 슬라임의 현재 위치(레이아웃이 바뀌어도 따라가도록 매 프레임 다시 읽음)
		function target() {
			var r = heroSvg.getBoundingClientRect();
			var cssW = parseFloat(window.getComputedStyle(heroSvg).width) || r.width;
			return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: cssW / 400 };
		}
		function place(x, y, s, sx, sy) {
			fly.style.transform = 'translate3d(' + (x - 200).toFixed(1) + 'px,' + (y - 170).toFixed(1) + 'px,0) scale(' + (s * sx).toFixed(4) + ',' + (s * sy).toFixed(4) + ')';
		}
		function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

		place(start.x, start.y, start.s, 1, 1);   // 로딩 화면에서 멈춘 자리 그대로
		html.classList.add('intro-active');       // 본문 페이드 전환 켜기
		var t0 = 0, landedAt = 0, done = false;

		function finish() {
			if (done) return; done = true;
			html.classList.remove('intro-hold');   // 진짜 히어로 슬라임이 서서히 나타남
			fly.classList.add('is-gone');          // 날아온 슬라임은 서서히 사라짐
			setTimeout(function () { if (fly.parentNode) fly.parentNode.removeChild(fly); html.classList.remove('intro-active'); }, 320);
		}

		function frame(now) {
			if (done) return;
			if (!t0) t0 = now;
			var tg = target();
			var t = Math.min(1, (now - t0) / FLIGHT_MS);
			if (t < 1) {
				var e = easeInOut(t);
				var x = start.x + (tg.x - start.x) * e;
				var y = start.y + (tg.y - start.y) * e - Math.sin(Math.PI * t) * 46;   // 포물선
				var s = start.s + (tg.s - start.s) * e;
				var st = 1 + 0.10 * Math.sin(Math.PI * t);                            // 날아갈 땐 위아래로 길쭉
				place(x, y, s, 1 / st, st);
				requestAnimationFrame(frame);
				return;
			}
			// 착지: 납작했다가 되돌아오는 통통
			if (!landedAt) landedAt = now;
			var b = (now - landedAt) / BOUNCE_MS;
			if (b >= 1) { place(tg.x, tg.y, tg.s, 1, 1); finish(); return; }
			var sq = Math.sin(b * Math.PI * 2) * Math.pow(1 - b, 1.2) * 0.12;   // + 납작 → - 길쭉 으로 줄어들며 진동
			place(tg.x, tg.y, tg.s, 1 + sq, 1 - sq);
			if (b > 0.35) finish();   // 통통이 끝나가는 즈음에 진짜 슬라임으로 교대(서서히)
			else requestAnimationFrame(frame);
		}

		// 본문 페이드인과 함께 출발
		requestAnimationFrame(function () {
			html.classList.remove('intro-pending');   // 본문 서서히 나타남 (히어로 슬라임·안내는 intro-hold 로 계속 숨김)
			html.classList.add('intro-hold');
			setTimeout(function () { requestAnimationFrame(frame); }, 160);
		});

		// 어떤 이유로든 멈추면 4초 뒤 강제 정리
		setTimeout(function () { if (!done) { done = true; cleanup(); if (fly.parentNode) fly.parentNode.removeChild(fly); } }, 4000);
	}

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
