/**
 * slime-buddy.js
 * 메인 페이지 TOP 버튼 대신 앉아 있는 슬라임 마스코트.
 *
 * - 스크롤을 조금 내리면 히어로 슬라임이 그 자리에서 작은 마스코트로 바뀌어 TOP 버튼 자리(오른쪽 아래)로 내려와 앉습니다.
 * - 누르면(또는 Enter/Space) 방긋 웃으며 통통 튀고 맨 위로 올라갑니다. = 메인의 TOP 버튼 역할.
 * - 머리 위에서 위쪽 화살표가 살짝 오르내려 '맨 위로 가는 버튼'임을 알려 줍니다.
 * - 마우스를 올리면(또는 키보드 포커스) 웃고, 왼쪽에 유리 질감 말풍선 "맨 위로 올라가시겠어요?"가 뜹니다.
 * - 눈은 마우스를 따라가며, 스크롤하면 몸이 살짝 출렁입니다.
 * - 맨 위로 돌아오면 히어로 슬라임이 다시 나타납니다(서서히 교대).
 * - 동작 줄이기 설정에서는 동작하지 않으며, 이때는 기존 TOP 버튼(#topBtn)이 그대로 쓰입니다.
 *
 * ▶ 크기·위치는 아래 SIZE / MARGIN 값만 고치세요.
 */
(function () {
	'use strict';

	if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	var HERO_LEAVE = 70;    // 이 이상 내려오면 히어로 슬라임이 마스코트로 바뀜(px)
	var HERO_RETURN = 30;   // 이 이하로 올라오면 히어로 슬라임으로 복귀(px)  (두 값을 다르게 둬서 경계에서 깜빡이지 않게)
	var BODY_W = 268;       // 슬라임 몸통 기본 폭(SVG 좌표)
	var BODY_H = 244;       // 슬라임 몸통 기본 높이(SVG 좌표)

	// 데스크톱 / 모바일(≤767px): 몸통 폭 px, 화면 오른쪽·아래 가장자리에서 떨어진 거리 px (기존 TOP 버튼보다 살짝 안쪽)
	var SIZE = { desktop: 60, mobile: 52 };
	var MARGIN = { desktop: 48, mobile: 26 };

	var TIP_TEXT = '맨 위로 올라가시겠어요?';
	var TIP_GAP = 6;        // 말풍선과 슬라임 사이 간격(px)

	var BODY_PATH = 'M 200 48 C 260 48, 320 96, 334 168 C 344 218, 328 276, 272 292 C 238 300, 162 300, 128 292 C 72 276, 56 218, 66 168 C 80 96, 140 48, 200 48 Z';

	function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

	function init() {
		var stage = document.getElementById('blobStage');
		var heroSvg = document.getElementById('blobCore');
		if (!stage || !heroSvg) return;

		// 이 스크립트가 동작하는 동안은 기존 TOP 버튼을 숨김(동작 줄이기·스크립트 실패 시엔 그대로 보임)
		document.documentElement.classList.add('buddy-ready');

		// ---- 마스코트 DOM ----
		var buddy = document.createElement('div');
		buddy.className = 'slime_buddy';
		buddy.setAttribute('role', 'button');
		buddy.setAttribute('tabindex', '0');
		buddy.setAttribute('aria-label', '맨 위로 이동');
		buddy.innerHTML =
			'<svg width="400" height="340" viewBox="0 0 400 340" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
			'<defs>' +
			'<radialGradient id="sbBodyGrad" cx="36%" cy="30%" r="72%"><stop offset="0%" stop-color="#79A9FB"/><stop offset="26%" stop-color="#477AEF"/><stop offset="68%" stop-color="#3B6FE8"/><stop offset="86%" stop-color="#2554D7"/><stop offset="100%" stop-color="#1C40B2"/></radialGradient>' +
			'<radialGradient id="sbHiGrad" cx="36%" cy="26%" r="38%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="50%" stop-color="#93C5FD" stop-opacity="0.2"/><stop offset="100%" stop-color="#477AEF" stop-opacity="0"/></radialGradient>' +
			'<clipPath id="sbClip"><path d="' + BODY_PATH + '"/></clipPath>' +
			'</defs>' +
			'<circle id="sbHit" cx="200" cy="170" r="175" fill="transparent"/>' +
			'<path id="sbBody" d="' + BODY_PATH + '" fill="url(#sbBodyGrad)"/>' +
			'<g class="sb-arrow"><path d="M 160 24 L 200 -12 L 240 24" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
			'<path d="M 160 24 L 200 -12 L 240 24" stroke="#93C5FD" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>' +
			'<g clip-path="url(#sbClip)"><ellipse cx="155" cy="100" rx="68" ry="34" transform="rotate(-28 155 100)" fill="url(#sbHiGrad)"/></g>' +
			'<g id="sbFace">' +
			'<g id="sbNormal">' +
			'<g transform="translate(166,172)"><path id="sbLE" d="M 0 -21 C -6.6 -21, -12 -11.6, -12 0 C -12 11.6, -6.6 21, 0 21 C 6.6 21, 12 11.6, 12 0 C 12 -4, 11 -6.5, 9.5 -8 C 7 -6.5, 5 -7.5, 4.2 -10.2 C 3.5 -13, 5 -16, 7.5 -17.5 C 5.5 -19.8, 3 -21, 0 -21 Z" fill="#FFFFFF"/></g>' +
			'<g transform="translate(234,172)"><path id="sbRE" d="M 0 -21 C -6.6 -21, -12 -11.6, -12 0 C -12 11.6, -6.6 21, 0 21 C 6.6 21, 12 11.6, 12 0 C 12 -4, 11 -6.5, 9.5 -8 C 7 -6.5, 5 -7.5, 4.2 -10.2 C 3.5 -13, 5 -16, 7.5 -17.5 C 5.5 -19.8, 3 -21, 0 -21 Z" fill="#FFFFFF"/></g>' +
			'</g>' +
			'<g id="sbSmile" opacity="0">' +
			'<g transform="translate(166,172)"><path id="sbLS" d="M -13 4 C -7 -7, 7 -7, 13 4" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/></g>' +
			'<g transform="translate(234,172)"><path id="sbRS" d="M -13 4 C -7 -7, 7 -7, 13 4" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/></g>' +
			'</g>' +
			'</g>' +
			'</svg>';
		document.body.appendChild(buddy);

		// 호버 말풍선(유리 질감, 꼬리는 js/glass-bubble.js 가 말칸과 하나의 윤곽선으로 그림)
		var tip = document.createElement('div');
		tip.className = 'slime_buddy_tip';
		tip.setAttribute('aria-hidden', 'true');
		tip.textContent = TIP_TEXT;
		document.body.appendChild(tip);
		if (window.GlassBubble) window.GlassBubble.attach(tip, 'br');
		var canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;   // 터치 화면에서는 말풍선을 띄우지 않음

		var $ = function (id) { return buddy.querySelector('#' + id); };
		var elFace = $('sbFace'), elNormal = $('sbNormal'), elSmile = $('sbSmile');
		var elLE = $('sbLE'), elRE = $('sbRE'), elLS = $('sbLS'), elRS = $('sbRS');

		// ---- 상태 ----
		var mode = 'hero';                 // 'hero'(히어로 슬라임이 진짜) | 'follow'(마스코트가 진짜)
		var rafId = 0, lastT = 0, time = 0;
		var st = { x: 0, y: 0, s: 1, vx: 0, vy: 0 };
		var snap = false;
		var scrollY = window.pageYOffset, lastScrollY = scrollY, scrollVel = 0;
		var mouse = { x: 0, y: 0, seen: false };
		var gazeX = 0, gazeY = 0;
		var smileProg = 0, smileUntil = 0, hovered = false, hopT = -1;
		var blink = 1, nextBlink = 2000 + Math.random() * 2500, blinkStart = -1;

		window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; }, { passive: true });
		window.addEventListener('touchstart', function () { mouse.seen = false; }, { passive: true });

		function isMobile() { return window.innerWidth <= 767; }

		// 앉을 자리 = 기존 TOP 버튼 자리 (오른쪽 아래)
		function corner() {
			var m = isMobile(), w = m ? SIZE.mobile : SIZE.desktop, mg = m ? MARGIN.mobile : MARGIN.desktop;
			var s = w / BODY_W, h = BODY_H * s;
			return { x: window.innerWidth - mg - w / 2, y: window.innerHeight - mg - h / 2, s: s };
		}

		function heroRect() {
			var r = heroSvg.getBoundingClientRect();
			var cssW = parseFloat(window.getComputedStyle(heroSvg).width) || r.width;   // SVG 는 offsetWidth 가 없어서 CSS 폭을 읽음
			return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: cssW / 400, top: r.top, bottom: r.bottom };
		}

		function enterFollow() {
			var r = heroRect();
			st.x = r.x; st.y = r.y; st.s = r.s; st.vx = 0; st.vy = 0;
			snap = (r.bottom < 0 || r.top > window.innerHeight);   // 새로고침 등으로 히어로가 화면 밖이면 바로 자리에서 시작
			mode = 'follow';
			document.documentElement.classList.add('buddy-on');
			buddy.classList.add('on');
			lastT = 0;
			if (!rafId) rafId = requestAnimationFrame(frame);
		}

		function leaveFollow() {
			mode = 'hero';
			document.documentElement.classList.remove('buddy-on');
			buddy.classList.remove('on');
			tip.classList.remove('on');
			hovered = false;
			if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
		}

		function onScroll() {
			scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
			if (mode === 'hero' && scrollY > HERO_LEAVE) enterFollow();
			else if (mode === 'follow' && scrollY < HERO_RETURN) leaveFollow();
		}
		window.addEventListener('scroll', onScroll, { passive: true });

		// ---- 누르면: 방긋 + 통통 + 맨 위로 ----
		function goTop() {
			smileUntil = performance.now() + 1200;
			hopT = 0;
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
		buddy.addEventListener('click', goTop);
		buddy.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTop(); }
		});
		buddy.addEventListener('mouseenter', function () { if (canHover) hovered = true; });
		buddy.addEventListener('mouseleave', function () { hovered = false; });
		buddy.addEventListener('focus', function () { hovered = true; });
		buddy.addEventListener('blur', function () { hovered = false; });

		function updateBlink(dt) {
			nextBlink -= dt;
			if (blinkStart < 0 && nextBlink <= 0 && smileProg < 0.1) blinkStart = 0;
			if (blinkStart >= 0) {
				blinkStart += dt;
				var p = blinkStart / 150;
				if (p >= 1) { blink = 1; blinkStart = -1; nextBlink = 2600 + Math.random() * 3200; }
				else blink = p < 0.5 ? 1 - p * 2 * 0.92 : 0.08 + (p - 0.5) * 2 * 0.92;
			}
		}

		function frame(now) {
			rafId = requestAnimationFrame(frame);
			var dt = lastT ? Math.min(50, now - lastT) : 16.7;
			lastT = now;
			var m = dt / 16.7;
			time += dt / 1000;

			// 스크롤 속도(부드럽게): 몸이 살짝 출렁이는 데만 씀
			var d = scrollY - lastScrollY;
			lastScrollY = scrollY;
			scrollVel += (d - scrollVel) * 0.2;

			// ---- 목표: 오른쪽 아래 자리 ----
			var c = corner();
			var tx = c.x, ty = c.y - clamp(scrollVel * 0.6, -8, 8);
			var ts = c.s * (hovered ? 1.1 : 1);
			if (snap) { st.x = tx; st.y = ty; st.s = ts; snap = false; }

			// 눌렀을 때 통통: 위로 뛰었다 내려옴
			var hopY = 0;
			if (hopT >= 0) {
				hopT += dt;
				var p = hopT / 520;
				if (p >= 1) hopT = -1; else hopY = -Math.sin(p * Math.PI) * 22;
			}

			// ---- 스프링(부드럽게 앉기) ----
			var k = 0.018 * m, damp = Math.pow(0.78, m);          // 거의 튕기지 않고 1초쯤에 부드럽게 앉음
			st.vx = (st.vx + (tx - st.x) * k) * damp;
			st.vy = (st.vy + (ty - st.y) * k) * damp;
			st.x += st.vx * m; st.y += st.vy * m;
			st.s += (ts - st.s) * Math.min(1, 0.1 * m);

			// 움직일 때만 살짝 늘어나고 찌그러짐
			var stretchY = 1 + Math.min(Math.abs(st.vy) * 0.011, 0.2);
			var stretchX = 1 + Math.min(Math.abs(st.vx) * 0.008, 0.14);
			var sy = stretchY / stretchX, sx = stretchX / stretchY;
			var rot = clamp(st.vx * 0.3, -10, 10);
			var bob = Math.sin(time * 1.8) * 2.5;
			var breathe = 1 + Math.sin(time * 1.3) * 0.012;
			var drawX = st.x, drawY = st.y + bob + hopY;
			buddy.style.transform = 'translate3d(' + (drawX - 200).toFixed(1) + 'px,' + (drawY - 170).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + (st.s * sx * breathe).toFixed(4) + ',' + (st.s * sy * breathe).toFixed(4) + ')';

			// ---- 호버 말풍선: 슬라임 왼쪽, 꼬리가 슬라임을 향함 ----
			buddy.classList.toggle('is-hover', hovered);
			tip.classList.toggle('on', hovered);
			if (hovered) {
				var tw = tip.offsetWidth, th = tip.offsetHeight;
				var bodyLeft = drawX - (BODY_W / 2) * st.s;
				tip.style.transform = 'translate3d(' + Math.round(bodyLeft - TIP_GAP - tw) + 'px,' + Math.round(drawY + 8 - th) + 'px,0)';
			}

			// ---- 표정 ----
			var wantSmile = hovered || performance.now() < smileUntil;
			smileProg += ((wantSmile ? 1 : 0) - smileProg) * Math.min(1, 0.14 * m);
			updateBlink(dt);

			var normScaleY, normOpacity, smileScaleY, smileOpacity, sp = smileProg;
			if (sp <= 0.45) { normScaleY = 1 - (sp / 0.45) * 0.92; normOpacity = 1; smileScaleY = 0.25; smileOpacity = 0; }
			else if (sp <= 0.55) { var mid = (sp - 0.45) / 0.10; normScaleY = 0.08; normOpacity = Math.max(0, 1 - mid); smileScaleY = 0.25 + mid * 0.25; smileOpacity = Math.min(1, mid); }
			else { var rest = (sp - 0.55) / 0.45; normScaleY = 0.08; normOpacity = 0; smileScaleY = 0.5 + rest * 0.5; smileOpacity = 1; }
			if (sp < 0.1) normScaleY *= blink;
			elLE.setAttribute('transform', 'scale(1,' + normScaleY.toFixed(3) + ')');
			elRE.setAttribute('transform', 'scale(1,' + normScaleY.toFixed(3) + ')');
			elNormal.setAttribute('opacity', normOpacity.toFixed(2));
			elLS.setAttribute('transform', 'scale(1,' + smileScaleY.toFixed(3) + ')');
			elRS.setAttribute('transform', 'scale(1,' + smileScaleY.toFixed(3) + ')');
			elSmile.setAttribute('opacity', smileOpacity.toFixed(2));

			// 시선: 마우스가 있으면 마우스를, 없으면 가운데(터치 화면)
			var gx = 0, gy = 0;
			if (mouse.seen) {
				gx = clamp((mouse.x - drawX) / (window.innerWidth / 2), -1.2, 1.2) * 14;
				gy = clamp((mouse.y - drawY) / (window.innerHeight / 2), -1.2, 1.2) * 10;
			}
			gazeX += (gx - gazeX) * Math.min(1, 0.12 * m);
			gazeY += (gy - gazeY) * Math.min(1, 0.12 * m);
			elFace.setAttribute('transform', 'translate(' + gazeX.toFixed(2) + ',' + gazeY.toFixed(2) + ')');
		}

		// 페이지가 이미 중간쯤에서 열렸다면(새로고침 등) 바로 마스코트 모드로
		onScroll();
		// 탭이 가려지면 멈추고 돌아오면 다시 시작(배터리 절약)
		document.addEventListener('visibilitychange', function () {
			if (document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
			else if (mode === 'follow' && !rafId) { lastT = 0; rafId = requestAnimationFrame(frame); }
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
