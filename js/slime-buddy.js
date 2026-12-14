/**
 * slime-buddy.js
 * 스크롤을 따라다니는 슬라임 마스코트.
 *
 * - 히어로에서 스크롤을 조금 내리면 히어로 슬라임이 그 자리에서 고정 마스코트로 바뀌어 떨어져 나옵니다.
 * - 이후 화면 가운데에 걸린 섹션(SLOTS)에 따라 좌우 여백의 정해진 자리로 스프링처럼 따라다닙니다.
 * - 움직이는 속도에 따라 찌그러지고(스쿼시&스트레치), 섹션마다 몸 모양(SHAPES)이 부드럽게 변합니다.
 * - 맨 위로 돌아오면 다시 히어로 슬라임으로 자연스럽게 돌아갑니다.
 * - 동작 줄이기 설정에서는 동작하지 않고 히어로 슬라임만 그대로 둡니다.
 *
 * ▶ 섹션별 자리·크기·모양은 아래 SLOTS 배열만 고치면 됩니다. (side: 'l'|'r' 여백 위치, y: 화면 높이 비율, w: 몸통 폭 px)
 * ▶ 몸 모양을 늘리려면 SHAPES 에 항목을 추가하세요.
 */
(function () {
	'use strict';

	if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	// ---- 몸 모양 (SVG 400×340 안의 좌표). 값끼리 보간되어 모양이 부드럽게 바뀝니다 ----
	// top: 정수리 y / my: 가장 넓은 곳 y / bot: 바닥 y / w: 가장 넓은 곳 반폭 / bw: 바닥 반폭 / a: 정수리 둥근 정도 / lean: 정수리 기울임
	var SHAPES = {
		blob:    { top: 48, my: 168, bot: 292, w: 134, bw: 72,  a: 0.45, lean: 0 },   // 기본 슬라임
		drop:    { top: 26, my: 190, bot: 296, w: 108, bw: 60,  a: 0.26, lean: 0 },   // 물방울(위가 뾰족)
		pudding: { top: 98, my: 208, bot: 294, w: 162, bw: 112, a: 0.62, lean: 0 },   // 납작한 푸딩
		ball:    { top: 58, my: 176, bot: 290, w: 122, bw: 66,  a: 0.55, lean: 0 },   // 동글동글
		lean:    { top: 44, my: 172, bot: 292, w: 128, bw: 70,  a: 0.4,  lean: 24 }   // 살짝 기울어진 모양
	};

	// ---- 섹션별 자리 ----
	var SLOTS = [
		{ sel: '#profile',               side: 'r', y: 0.42, w: 128, shape: 'blob',    look: [-8, 0] },
		{ sel: '.skill_wrapper',         side: 'l', y: 0.50, w: 116, shape: 'pudding', look: [8, 2] },
		{ sel: '.Career_section',        side: 'r', y: 0.46, w: 120, shape: 'drop',    look: [-8, 0] },
		{ sel: '.chat_section',          side: 'l', y: 0.55, w: 124, shape: 'lean',    look: [8, 0] },
		{ sel: '.Webdesign_section',     side: 'r', y: 0.50, w: 112, shape: 'pudding', look: [-8, 2] },
		{ sel: '.Mobile_section',        side: 'l', y: 0.50, w: 112, shape: 'blob',    look: [8, 0] },
		{ sel: '.Ai_section',            side: 'r', y: 0.50, w: 112, shape: 'drop',    look: [-8, 2] },
		{ sel: '.GraphicDesign_section', side: 'l', y: 0.50, w: 120, shape: 'ball',    look: [8, 0] },
		{ sel: '.Last_section',          side: 'r', y: 0.40, w: 150, shape: 'blob',    look: [-6, 0], smile: true }
	];

	var HERO_LEAVE = 60;   // 이 이상 내려오면 마스코트가 히어로에서 떨어져 나옴(px)
	var HERO_RETURN = 8;   // 이 이하로 올라오면 히어로 슬라임으로 복귀(px)
	var BODY_W = 268;      // 기본 몸통 폭(SVG 좌표). 마스코트 크기(w)를 배율로 바꿀 때 기준

	function lerp(a, b, t) { return a + (b - a) * t; }
	function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

	// 모양 값 -> SVG path (SHAPES.blob 값이면 히어로 슬라임 몸체와 같은 모양)
	function pathOf(s) {
		var Tx = 200 + s.lean, Ty = s.top;
		var Rx = 200 + s.w, Ry = s.my, Lx = 200 - s.w;
		var BRx = 200 + s.bw, BLx = 200 - s.bw, By = s.bot;
		var hb = By - s.my, bk = s.bw / 72;
		var n = function (v) { return v.toFixed(1); };
		return 'M ' + n(Tx) + ' ' + n(Ty) +
			' C ' + n(Tx + s.a * s.w) + ' ' + n(Ty) + ', ' + n(Rx - 0.10 * s.w) + ' ' + n(Ry - (Ry - Ty) * 0.6) + ', ' + n(Rx) + ' ' + n(Ry) +
			' C ' + n(Rx + 0.075 * s.w) + ' ' + n(Ry + hb * 0.4) + ', ' + n(BRx + 0.78 * s.bw) + ' ' + n(By - 0.13 * hb) + ', ' + n(BRx) + ' ' + n(By) +
			' C ' + n(BRx - 34 * bk) + ' ' + n(By + 8) + ', ' + n(BLx + 34 * bk) + ' ' + n(By + 8) + ', ' + n(BLx) + ' ' + n(By) +
			' C ' + n(BLx - 0.78 * s.bw) + ' ' + n(By - 0.13 * hb) + ', ' + n(Lx - 0.075 * s.w) + ' ' + n(Ry + hb * 0.4) + ', ' + n(Lx) + ' ' + n(Ry) +
			' C ' + n(Lx + 0.10 * s.w) + ' ' + n(Ry - (Ry - Ty) * 0.6) + ', ' + n(Tx - s.a * s.w) + ' ' + n(Ty) + ', ' + n(Tx) + ' ' + n(Ty) + ' Z';
	}

	function init() {
		var stage = document.getElementById('blobStage');
		var heroSvg = document.getElementById('blobCore');
		var anchor = document.querySelector('.profile_wrapper');
		if (!stage || !heroSvg || !anchor) return;

		var slots = SLOTS.map(function (s) {
			var o = {}; for (var k in s) o[k] = s[k];
			o.el = document.querySelector(s.sel);
			return o;
		}).filter(function (s) { return !!s.el; });
		if (!slots.length) return;

		// ---- 마스코트 DOM (히어로 슬라임과 같은 얼굴, 가벼운 그림자/발광은 CSS 로) ----
		var buddy = document.createElement('div');
		buddy.className = 'slime_buddy';
		buddy.setAttribute('aria-hidden', 'true');
		buddy.innerHTML =
			'<svg width="400" height="340" viewBox="0 0 400 340" fill="none" xmlns="http://www.w3.org/2000/svg">' +
			'<defs>' +
			'<radialGradient id="sbBodyGrad" cx="36%" cy="30%" r="72%"><stop offset="0%" stop-color="#79A9FB"/><stop offset="26%" stop-color="#477AEF"/><stop offset="68%" stop-color="#3B6FE8"/><stop offset="86%" stop-color="#2554D7"/><stop offset="100%" stop-color="#1C40B2"/></radialGradient>' +
			'<radialGradient id="sbHiGrad" cx="36%" cy="26%" r="38%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="50%" stop-color="#93C5FD" stop-opacity="0.2"/><stop offset="100%" stop-color="#477AEF" stop-opacity="0"/></radialGradient>' +
			'<clipPath id="sbClip"><path id="sbClipPath" d=""/></clipPath>' +
			'</defs>' +
			'<path id="sbBody" d="" fill="url(#sbBodyGrad)"/>' +
			'<g clip-path="url(#sbClip)"><ellipse id="sbHi" cx="155" cy="100" rx="68" ry="34" fill="url(#sbHiGrad)"/></g>' +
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

		var $ = function (id) { return buddy.querySelector('#' + id); };
		var elBody = $('sbBody'), elClip = $('sbClipPath'), elHi = $('sbHi'), elFace = $('sbFace');
		var elNormal = $('sbNormal'), elSmile = $('sbSmile');
		var elLE = $('sbLE'), elRE = $('sbRE'), elLS = $('sbLS'), elRS = $('sbRS');

		// ---- 상태 ----
		var mode = 'hero';                 // 'hero'(히어로 슬라임이 진짜) | 'follow'(마스코트가 진짜)
		var rafId = 0, lastT = 0, time = 0;
		var st = { x: 0, y: 0, s: 1, vx: 0, vy: 0, shape: copy(SHAPES.blob) };
		var activeIdx = 0, snap = false;
		var scrollY = window.pageYOffset, lastScrollY = scrollY, scrollVel = 0;
		var mouse = { x: 0, y: 0, seen: false };
		var gazeX = 0, gazeY = 0;
		var smileProg = 0, smileUntil = 0, hoverSmile = false;
		var blink = 1, nextBlink = 2000 + Math.random() * 2500, blinkStart = -1;
		var bounds = { left: 0, right: 0 };

		function copy(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }

		function measure() {
			var r = anchor.getBoundingClientRect();
			bounds.left = Math.max(0, r.left);
			bounds.right = Math.max(0, window.innerWidth - r.right);
		}
		measure();
		window.addEventListener('resize', measure);
		window.addEventListener('load', measure);

		window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; }, { passive: true });
		window.addEventListener('touchstart', function () { mouse.seen = false; }, { passive: true });

		function heroRect() {
			var r = heroSvg.getBoundingClientRect();
			var cssW = parseFloat(window.getComputedStyle(heroSvg).width) || r.width;   // SVG 는 offsetWidth 가 없어서 CSS 폭을 읽음
			return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: cssW / 400, top: r.top, bottom: r.bottom };
		}

		// 지금 화면 가운데에 걸린 섹션 찾기
		function pickSlot() {
			var mid = window.innerHeight * 0.5;
			for (var i = 0; i < slots.length; i++) {
				var r = slots[i].el.getBoundingClientRect();
				if (r.height > 0 && r.top <= mid && r.bottom > mid) return i;
			}
			return activeIdx;
		}

		function slotTarget(slot) {
			var W = window.innerWidth, H = window.innerHeight;
			var gut = slot.side === 'l' ? bounds.left : bounds.right;
			var w = Math.min(slot.w, gut - 28);
			var peek = w < 56;                       // 여백이 좁으면(태블릿·모바일) 가장자리에 작게 걸쳐 있기
			if (peek) w = 40;
			var tx = peek ? (slot.side === 'l' ? 2 : W - 2) : (slot.side === 'l' ? gut / 2 : W - gut / 2);
			var ty = clamp(slot.y * H, 100, H - 130);
			return { x: tx, y: ty, s: w / BODY_W, peek: peek };
		}

		function enterFollow() {
			var r = heroRect();
			var H = window.innerHeight;
			st.x = r.x; st.y = r.y; st.s = r.s; st.vx = 0; st.vy = 0;
			st.shape = copy(SHAPES.blob);
			// 새로고침 등으로 히어로가 화면 밖이면 바로 목표 자리에서 시작
			snap = (r.bottom < 0 || r.top > H);
			activeIdx = pickSlot();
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
			if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
		}

		function onScroll() {
			scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
			if (mode === 'hero' && scrollY > HERO_LEAVE) enterFollow();
		}
		window.addEventListener('scroll', onScroll, { passive: true });

		// 깜빡임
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

			// 스크롤 속도(부드럽게)
			var d = scrollY - lastScrollY;
			lastScrollY = scrollY;
			scrollVel += (d - scrollVel) * 0.2;

			// ---- 목표 정하기 ----
			var tgt, shapeTgt, slot = slots[activeIdx], returning = scrollY < HERO_LEAVE;
			if (returning) {
				var hr = heroRect();
				tgt = { x: hr.x, y: hr.y, s: hr.s, peek: false };
				shapeTgt = SHAPES.blob;
			} else {
				var idx = pickSlot();
				if (idx !== activeIdx) {
					activeIdx = idx; slot = slots[idx];
					smileUntil = performance.now() + 1100;   // 자리를 옮길 때 방긋
					st.vy -= 6;                                        // 살짝 통통 튀기
				}
				tgt = slotTarget(slot);
				tgt.y -= clamp(scrollVel * 5, -60, 60);        // 빠르게 스크롤하면 뒤처지듯 따라옴
				shapeTgt = SHAPES[slot.shape] || SHAPES.blob;
			}

			if (snap) { st.x = tgt.x; st.y = tgt.y; st.s = tgt.s; st.shape = copy(shapeTgt); snap = false; }

			// ---- 스프링 이동 ----
			var k = 0.075 * m, damp = Math.pow(0.80, m);
			st.vx = (st.vx + (tgt.x - st.x) * k) * damp;
			st.vy = (st.vy + (tgt.y - st.y) * k) * damp;
			st.x += st.vx * m; st.y += st.vy * m;
			st.s += (tgt.s - st.s) * Math.min(1, 0.08 * m);

			// 맨 위로 돌아왔고 거의 겹쳤으면 히어로 슬라임으로 교대
			if (returning && scrollY < HERO_RETURN && Math.abs(tgt.x - st.x) < 40 && Math.abs(tgt.y - st.y) < 40) { leaveFollow(); return; }
			if (returning && scrollY <= 0) { leaveFollow(); return; }

			// ---- 모양 보간 ----
			var f = Math.min(1, 0.07 * m);
			for (var key in st.shape) st.shape[key] = lerp(st.shape[key], shapeTgt[key], f);
			var pd = pathOf(st.shape);
			elBody.setAttribute('d', pd);
			elClip.setAttribute('d', pd);
			var sh = st.shape;
			elHi.setAttribute('cx', (200 + sh.lean * 0.6 - sh.w * 0.42).toFixed(1));
			elHi.setAttribute('cy', (sh.top + (sh.my - sh.top) * 0.43).toFixed(1));
			elHi.setAttribute('rx', (sh.w * 0.5).toFixed(1));
			elHi.setAttribute('ry', ((sh.my - sh.top) * 0.28).toFixed(1));
			elHi.setAttribute('transform', 'rotate(-28 ' + elHi.getAttribute('cx') + ' ' + elHi.getAttribute('cy') + ')');

			// ---- 스쿼시 & 스트레치 / 기울기 ----
			var stretchY = 1 + Math.min(Math.abs(st.vy) * 0.011, 0.26);
			var stretchX = 1 + Math.min(Math.abs(st.vx) * 0.008, 0.18);
			var sy = stretchY / stretchX, sx = stretchX / stretchY;
			var rot = clamp(st.vx * 0.35, -14, 14);
			var bob = Math.sin(time * 1.7) * 4;
			var breathe = 1 + Math.sin(time * 1.3) * 0.012;
			var drawX = st.x, drawY = st.y + bob;
			var px = st.s * BODY_W;
			buddy.style.transform = 'translate3d(' + (drawX - 200).toFixed(1) + 'px,' + (drawY - 170).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + (st.s * sx * breathe).toFixed(4) + ',' + (st.s * sy * breathe).toFixed(4) + ')';
			buddy.style.opacity = tgt.peek && !returning ? '0.95' : '';

			// ---- 표정 ----
			hoverSmile = false;
			if (mouse.seen) {
				var hx = mouse.x - drawX, hy = mouse.y - drawY;
				hoverSmile = Math.sqrt(hx * hx + hy * hy) < px * 0.6;
			}
			var wantSmile = hoverSmile || (!returning && slot.smile) || performance.now() < smileUntil;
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

			// 시선: 마우스가 있으면 마우스를, 없으면(모바일) 섹션 쪽과 스크롤 방향을 봄
			var gx, gy;
			if (mouse.seen) {
				gx = clamp((mouse.x - drawX) / (window.innerWidth / 2), -1.2, 1.2) * 14;
				gy = clamp((mouse.y - drawY) / (window.innerHeight / 2), -1.2, 1.2) * 10;
			} else {
				gx = returning ? 0 : slot.look[0];
				gy = (returning ? 0 : slot.look[1]) + clamp(scrollVel * 0.8, -6, 6);
			}
			gazeX += (gx - gazeX) * Math.min(1, 0.12 * m);
			gazeY += (gy - gazeY) * Math.min(1, 0.12 * m);
			// 얼굴은 몸 모양에 맞춰 위치·크기가 따라감
			var fs = clamp(sh.w / 134, 0.88, 1.18);
			var fx = sh.lean * 0.5 + gazeX, fy = (sh.my + 4 - 172) + gazeY;
			elFace.setAttribute('transform', 'translate(' + fx.toFixed(2) + ',' + fy.toFixed(2) + ') translate(200,172) scale(' + fs.toFixed(3) + ') translate(-200,-172)');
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
