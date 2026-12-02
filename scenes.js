/* 场景插画：有实拍图(img/)的用图，其余用 SVG 现画，黑白灰 + 唯一的红（红头绳）。
   SCENES.render(name, variant) 返回 SVG 字符串。以后换成真实图片时，
   只要在故事数据里把 scene 换成 {img:'xxx.jpg'} 即可（见 engine.js 的 sceneHTML）。 */
window.SCENES = (function () {
  'use strict';
  const RED = '#a3221c';
  let uid = 0;

  function lg(stops) {
    const id = 'g' + ++uid;
    return {
      id,
      def: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
        .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
        .join('')}</linearGradient>`,
    };
  }
  function rg(stops, cx = 50, cy = 50, r = 60) {
    const id = 'r' + ++uid;
    return {
      id,
      def: `<radialGradient id="${id}" cx="${cx}%" cy="${cy}%" r="${r}%">${stops
        .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
        .join('')}</radialGradient>`,
    };
  }
  function wrap(inner, defs = '', label = '') {
    const vig = rg([[0.55, '#000', 0], [1, '#000', 0.88]], 50, 50, 72);
    const soft = 's' + ++uid, haze = 'h' + ++uid;
    inner = inner.replace(/__SOFT__/g, soft).replace(/__HAZE__/g, haze);
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><defs>${defs}${vig.def}<filter id="${soft}"><feGaussianBlur stdDeviation="0.9"/></filter><filter id="${haze}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>${inner}<rect width="400" height="300" fill="url(#${vig.id})"/></svg>`;
  }
  function stamp(t) {
    return t
      ? `<text x="388" y="290" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="10" fill="#e0c48a" opacity=".85">${t}</text>`
      : '';
  }

  /* 小女孩剪影。x=脚的中心，y=脚底，h=身高 */
  function girl(x, y, h, o = {}) {
    const s = h / 100, op = o.op ?? 0.93, f = o.fill || '#0b0a09';
    const hy = y - 86 * s;
    return `<g opacity="${op}" filter="url(#__SOFT__)" fill="${f}">
      <rect x="${x - 3.4 * s}" y="${y - 30 * s}" width="${2.6 * s}" height="${30 * s}"/>
      <rect x="${x + 0.8 * s}" y="${y - 30 * s}" width="${2.6 * s}" height="${30 * s}"/>
      <path d="M${x - 6 * s} ${y - 75 * s} L${x + 6 * s} ${y - 75 * s} L${x + 14 * s} ${y - 28 * s} L${x - 14 * s} ${y - 28 * s} Z"/>
      <rect x="${x - 9.5 * s}" y="${y - 73 * s}" width="${2.4 * s}" height="${31 * s}" transform="rotate(9 ${x - 9 * s} ${y - 73 * s})"/>
      <rect x="${x + 7 * s}" y="${y - 73 * s}" width="${2.4 * s}" height="${31 * s}" transform="rotate(-9 ${x + 9 * s} ${y - 73 * s})"/>
      <rect x="${x - 2 * s}" y="${y - 79 * s}" width="${4 * s}" height="${6 * s}"/>
      <circle cx="${x}" cy="${hy}" r="${9 * s}"/>
      <path d="M${x - 10.5 * s} ${hy + 3 * s} Q${x - 11 * s} ${hy - 12 * s} ${x} ${hy - 11.5 * s} Q${x + 11 * s} ${hy - 12 * s} ${x + 10.5 * s} ${hy + 3 * s} L${x + 10.5 * s} ${hy + 6 * s} L${x - 10.5 * s} ${hy + 6 * s} Z"/>
      <ellipse cx="${x + 12 * s}" cy="${hy - 1 * s}" rx="${3 * s}" ry="${5 * s}"/>
    </g><circle cx="${x + 10.5 * s}" cy="${hy - 5.5 * s}" r="${2.1 * s}" fill="${RED}" opacity="${op}"/>`;
  }

  const S = {};

  S.black = () => wrap('<rect width="400" height="300" fill="#000"/>');

  S.village = (v = {}) => {
    const sky = lg([[0, '#2a2d2b'], [0.65, '#6c6e67'], [1, '#8b8b83']]);
    const houses = [[40, 50], [112, 40], [198, 56]]
      .map(([x, w]) => `<rect x="${x}" y="206" width="${w}" height="30" fill="#23241f"/><path d="M${x - 6} 208 L${x + w / 2} 189 L${x + w + 6} 208 Z" fill="#141511"/>`)
      .join('');
    return wrap(
      `<rect width="400" height="300" fill="url(#${sky.id})"/>
       <path d="M0 170 L40 140 L90 160 L140 118 L190 150 L240 108 L300 150 L350 124 L400 150 V300 H0Z" fill="#4b4e49"/>
       <rect y="150" width="400" height="70" fill="#d8d6cc" opacity=".09" filter="url(#__HAZE__)"/>
       <path d="M0 202 L60 176 L120 196 L180 170 L250 190 L320 168 L400 190 V300 H0Z" fill="#33352f"/>
       ${houses}
       <rect y="232" width="400" height="68" fill="#121310"/>
       <path d="M305 240 L303 190 L290 166 M303 202 L318 176 L327 160 M304 186 L295 172 M318 176 L330 178" stroke="#0e0e0c" stroke-width="3" fill="none" stroke-linecap="round"/>
       ${v.girl ? girl(314, 241, 24) : ''}${stamp(v.stamp)}`,
      sky.def, '暮色里的山寨'
    );
  };

  S.oldhouse = (v = {}) => {
    const sky = lg([[0, '#3b3d39'], [1, '#62635d']]);
    return wrap(
      `<rect width="400" height="300" fill="url(#${sky.id})"/>
       <rect x="40" y="110" width="320" height="160" fill="#5a5247"/>
       <path d="M40 140 H360 M40 172 H360 M40 205 H360 M40 238 H360" stroke="#4a433a" stroke-width="1.5"/>
       <path d="M18 116 L200 58 L382 116 Z" fill="#1b1a17"/>
       <rect x="160" y="148" width="9" height="96" fill="#6b2a24" opacity=".45"/>
       <rect x="231" y="148" width="9" height="96" fill="#6b2a24" opacity=".45"/>
       <rect x="174" y="148" width="52" height="114" fill="#070707"/>
       <rect x="78" y="150" width="44" height="32" fill="#0d0d0c"/><path d="M89 150 V182 M100 150 V182 M111 150 V182" stroke="#3a352e" stroke-width="2"/>
       <rect x="280" y="150" width="44" height="32" fill="#0d0d0c"/><path d="M291 150 V182 M302 150 V182 M313 150 V182" stroke="#3a352e" stroke-width="2"/>
       <rect y="262" width="400" height="38" fill="#191815"/>
       ${v.girl ? girl(258, 264, 62) : ''}${stamp(v.stamp)}`,
      sky.def, '一座土墙老屋'
    );
  };

  S.cliff = (v = {}) => {
    const sky = lg([[0, '#9a9b95'], [1, '#6a6c66']]);
    return wrap(
      `<rect width="400" height="300" fill="url(#${sky.id})"/>
       <path d="M150 210 L210 150 L260 175 L320 130 L400 170 V300 H150Z" fill="#7b7d77"/>
       <path d="M180 250 L240 200 L300 225 L360 190 L400 205 V300 H180Z" fill="#5d5f59"/>
       <rect x="150" y="180" width="250" height="120" fill="#e5e3da" opacity=".16" filter="url(#__HAZE__)"/>
       <path d="M0 300 L0 150 L120 156 L152 164 L166 182 L172 300 Z" fill="#1b1c19"/>
       <path d="M20 150 L28 128 L34 150 M60 152 L66 136 L72 153" stroke="#1b1c19" stroke-width="3" fill="none"/>
       ${v.girl ? girl(140, 162, 72) : ''}${stamp(v.stamp)}`,
      sky.def, '寨子西边的山崖'
    );
  };

  S.selfie = (v = {}) => {
    const g = v.girl
      ? `<g transform="translate(-22 22)"><g filter="url(#__SOFT__)"><circle cx="214" cy="146" r="22" fill="#0b0a09"/>
         <path d="M190 150 Q189 120 214 121 Q239 120 238 150 L238 157 L190 157Z" fill="#0b0a09"/>
         <ellipse cx="241" cy="141" rx="6" ry="10" fill="#0b0a09"/>
         <circle cx="206" cy="147" r="1.7" fill="#d8d1c2" opacity=".8"/><circle cx="221" cy="147" r="1.7" fill="#d8d1c2" opacity=".8"/></g>
         <circle cx="238" cy="133" r="4.2" fill="${RED}"/></g>`
      : '';
    return wrap(
      `<rect width="400" height="300" fill="#2a2824"/>
       <rect x="160" y="50" width="170" height="130" fill="#8f8b80"/>
       <path d="M245 50 V180 M160 115 H330" stroke="#2a2824" stroke-width="7"/>
       <rect x="160" y="50" width="170" height="130" fill="none" stroke="#1d1b18" stroke-width="8"/>
       ${g}
       <circle cx="125" cy="172" r="56" fill="#0f0e0d"/>
       <path d="M10 300 Q24 228 125 230 Q226 228 244 300Z" fill="#0f0e0d"/>
       ${stamp(v.stamp)}`,
      '', '老屋窗前的自拍'
    );
  };

  S.room = () =>
    wrap(
      `<rect width="400" height="300" fill="#0b0b0a"/>
       <rect x="150" y="40" width="112" height="240" fill="#050505"/>
       <path d="M250 40 L262 40 L262 280 L250 280Z" fill="#cbc4b2" opacity=".55"/>
       <path d="M250 280 L262 280 L330 300 L200 300Z" fill="#cbc4b2" opacity=".12"/>
       <rect x="206" y="263" width="30" height="5" fill="#26241f"/>
       <path d="M209 268 L206 282 M233 268 L236 282" stroke="#26241f" stroke-width="3"/>`,
      '', '门缝里透出一线光'
    );

  S.road = () => {
    const rd = lg([[0, '#0d0d0c'], [1, '#4a4943']]);
    const dashes = [[198, 150, 4, 8], [197, 172, 6, 12], [196, 200, 8, 18], [194, 238, 12, 28]]
      .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bdb6a8" opacity=".5"/>`).join('');
    return wrap(
      `<rect width="400" height="300" fill="#050505"/>
       <path d="M170 140 L230 140 L400 300 L0 300Z" fill="url(#${rd.id})"/>
       <ellipse cx="200" cy="300" rx="230" ry="110" fill="#f2eedf" opacity=".1" filter="url(#__HAZE__)"/>
       ${dashes}
       <path d="M232 140 L400 250" stroke="#77736a" stroke-width="2"/>
       ${girl(200, 214, 52)}
       <text x="12" y="22" font-family="ui-monospace,Menlo,monospace" font-size="11" fill="#d9d2c3">REC <tspan fill="${RED}">●</tspan> 2026-09-03 23:51:07</text>`,
      rd.def, '行车记录仪的最后一帧'
    );
  };

  S.box = () =>
    wrap(
      `<rect width="400" height="300" fill="#16130f"/>
       <rect x="40" y="30" width="320" height="240" fill="#3b2a1d" stroke="#21170e" stroke-width="7"/>
       <rect x="52" y="42" width="296" height="216" fill="#251a11"/>
       <path d="M52 114 H348 M52 186 H348" stroke="#1b130c" stroke-width="2"/>
       <g transform="rotate(-6 125 97)"><rect x="70" y="60" width="110" height="74" fill="#cbc2ab"/>
         <path d="M80 76 H168 M80 88 H160 M80 100 H170 M80 112 H150" stroke="#6e6553" stroke-width="1.5"/></g>
       <g transform="rotate(4 270 95)"><rect x="215" y="56" width="110" height="80" fill="#8e8268"/>
         <rect x="245" y="70" width="50" height="22" fill="#c9bfa6"/><text x="270" y="86" text-anchor="middle" font-size="12" fill="#3b3326">算术</text></g>
       <g transform="rotate(3 125 195)"><rect x="70" y="156" width="110" height="80" fill="#d2c9b3"/>
         <path d="M82 172 H168 M82 184 H168 M82 196 H140" stroke="#6e6553" stroke-width="1.5"/>
         <circle cx="152" cy="214" r="13" fill="none" stroke="#8f2a22" stroke-width="2.2"/></g>
       <g transform="rotate(-4 272 195)"><rect x="226" y="162" width="94" height="66" rx="10" fill="#9b8355"/>
         <path d="M232 192 Q272 186 314 196 M272 164 Q268 196 276 226" stroke="#6a5733" stroke-width="2" fill="none"/></g>`,
      '', '爷爷的木箱'
    );

  S.phone = () =>
    wrap(
      `<rect width="400" height="300" fill="#0e0e0d"/>
       <rect x="110" y="8" width="180" height="290" rx="18" fill="#1b1b1a" stroke="#38372f" stroke-width="2"/>
       <text x="200" y="32" text-anchor="middle" font-size="11" fill="#d9d2c3">老坳的狗</text>
       <path d="M122 40 H278" stroke="#38372f"/>
       <rect x="122" y="48" width="120" height="24" rx="6" fill="#2c2c2a"/><text x="130" y="64" font-size="10" fill="#d9d2c3">你是陈家的后人？</text>
       <rect x="122" y="78" width="132" height="24" rx="6" fill="#2c2c2a"/><text x="130" y="94" font-size="10" fill="#d9d2c3">我劝你，别再查了。</text>
       <rect x="122" y="108" width="150" height="24" rx="6" fill="#2c2c2a"/><text x="130" y="124" font-size="10" fill="#d9d2c3">……东西发你。看完删了。</text>
       <rect x="122" y="142" width="156" height="56" rx="6" fill="#2c2c2a"/><rect x="130" y="150" width="40" height="40" fill="#8e8268"/>
       <text x="178" y="166" font-size="10" fill="#d9d2c3">[图片] 报告底稿</text><text x="178" y="182" font-size="8" fill="#8d8a82">一九六〇年 生产队</text>
       <rect x="122" y="208" width="156" height="44" rx="6" fill="#2c2c2a"/>
       <path d="M134 230 h3 M140 224 v12 M146 220 v20 M152 226 v8 M158 222 v16 M164 227 v6" stroke="#d9d2c3" stroke-width="2"/>
       <text x="176" y="234" font-size="10" fill="#d9d2c3">[语音] 3′42″</text>`,
      '', '手机上的私信'
    );

  S.altar = (v = {}) => {
    const lit = v.lit ?? 3;
    const glow = rg([[0, '#e9c77a', 0.35], [1, '#e9c77a', 0]], 50, 50, 50);
    const candles = [130, 200, 270]
      .map((x, i) => {
        const on = i < lit;
        return `<rect x="${x - 7}" y="150" width="14" height="54" fill="#c9bfa8"/><path d="M${x} 150 v-5" stroke="#222" stroke-width="1.5"/>
        ${on
          ? `<circle cx="${x}" cy="140" r="46" fill="url(#${glow.id})"/><ellipse class="flame" cx="${x}" cy="138" rx="4.5" ry="10" fill="#efd08a"/>`
          : `<path d="M${x} 144 q6 -10 -2 -20 q-8 -10 2 -22" stroke="#6a6862" stroke-width="1.5" fill="none" opacity=".6"/>`}`;
      })
      .join('');
    return wrap(
      `<rect width="400" height="300" fill="#080807"/>
       <path d="M30 202 L370 202 L400 300 L0 300Z" fill="#2a1f17"/><path d="M30 202 H370" stroke="#3d2e22" stroke-width="3"/>
       <ellipse cx="80" cy="226" rx="26" ry="8" fill="#d6cfbf" opacity=".7"/><path d="M74 226 L70 188 M86 226 L90 188" stroke="#4b3a28" stroke-width="2.5"/>
       ${candles}
       <path d="M180 240 q20 -14 40 0 q-20 12 -40 0 M220 240 q14 6 22 16 M180 240 q-10 8 -16 18" stroke="${RED}" stroke-width="2.6" fill="none"/>
       <rect width="400" height="300" fill="#000" opacity="${(3 - lit) * 0.22}"/>`,
      glow.def, '点着白蜡的供桌'
    );
  };

  S.kitchen = () => {
    const fire = rg([[0, '#c2561e', 0.6], [1, '#c2561e', 0]], 50, 50, 50);
    return wrap(
      `<rect width="400" height="300" fill="#0d0c0b"/>
       <rect x="330" y="0" width="34" height="175" fill="#1b1a17"/>
       <rect x="60" y="172" width="290" height="128" fill="#2b2822"/>
       <path d="M60 205 H350 M60 240 H350 M60 272 H350 M130 172 V205 M240 205 V240 M150 240 V272 M280 240 V272" stroke="#1d1b17" stroke-width="2"/>
       <circle cx="200" cy="262" r="60" fill="url(#${fire.id})"/>
       <rect x="180" y="246" width="40" height="28" fill="#7a3414"/>
       <ellipse cx="200" cy="172" rx="86" ry="19" fill="#121110"/><ellipse cx="200" cy="170" rx="74" ry="13" fill="#38332a"/>
       <path class="steam" d="M170 160 q-14 -30 4 -60 q16 -30 -2 -70 M205 158 q14 -34 -4 -64 q-16 -30 4 -74 M236 160 q-12 -26 6 -56" stroke="#bdb6a8" stroke-width="8" fill="none" opacity=".22" filter="url(#__HAZE__)"/>`,
      fire.def, '灶台上一口大锅'
    );
  };

  S.door = () =>
    wrap(
      `<rect width="400" height="300" fill="#11100e"/>
       <rect x="104" y="14" width="192" height="290" fill="#1c1813"/>
       <rect x="112" y="22" width="176" height="290" fill="#3b3127"/>
       <rect x="130" y="42" width="140" height="96" fill="none" stroke="#2c241c" stroke-width="3"/>
       <rect x="130" y="186" width="140" height="100" fill="none" stroke="#2c241c" stroke-width="3"/>
       <rect x="236" y="164" width="40" height="9" rx="4" fill="#8d8676"/><circle cx="270" cy="168" r="8" fill="#8d8676"/>
       <path d="M262 160 q8 -6 14 2 q4 10 -8 12 q-10 0 -6 -14 M266 176 q-4 22 -10 40 M272 176 q2 18 8 30" stroke="${RED}" stroke-width="2.4" fill="none"/>`,
      '', '门把手上系着一根红头绳'
    );

  S.mirror = () =>
    wrap(
      `<rect width="400" height="300" fill="#1a1a18"/>
       <path d="M0 60 H400 M0 120 H400 M0 180 H400 M0 240 H400 M80 0 V300 M160 0 V300 M240 0 V300 M320 0 V300" stroke="#232320" stroke-width="2"/>
       <rect x="86" y="26" width="228" height="208" fill="#777" />
       <svg x="90" y="30" width="220" height="200" viewBox="90 30 220 200">
         <rect x="90" y="30" width="220" height="200" fill="#3b3d3a"/>
         <rect x="100" y="40" width="200" height="80" fill="#55574f" opacity=".6"/>
         ${girl(262, 236, 104)}
         <circle cx="190" cy="168" r="44" fill="#0f0e0d"/>
         <path d="M90 240 Q100 212 190 212 Q280 212 292 240Z" fill="#0f0e0d"/>
       </svg>
       <rect x="70" y="240" width="260" height="20" fill="#bdb6a8" opacity=".5"/>`,
      '', '镜子里，你的身后'
    );

  S.call = () =>
    wrap(
      `<rect width="400" height="300" fill="#050505"/>
       <rect x="120" y="10" width="160" height="290" rx="20" fill="#121212" stroke="#2a2a28" stroke-width="2"/>
       <text x="200" y="54" text-anchor="middle" font-size="12" fill="#8d8a82">03:17</text>
       <circle cx="200" cy="110" r="28" fill="#2c2c2a"/>
       <text x="200" y="168" text-anchor="middle" font-size="18" fill="#d9d2c3">爸爸</text>
       <text x="200" y="188" text-anchor="middle" font-size="10" fill="#8d8a82">来电</text>
       <circle cx="160" cy="250" r="16" fill="${RED}"/><circle cx="240" cy="250" r="16" fill="#3f6b45"/>`,
      '', '凌晨三点十七分，父亲来电'
    );

  S.girlface = () => {
    const bg = rg([[0, '#4a4844'], [1, '#0a0a09']], 50, 45, 65);
    return wrap(
      `<rect width="400" height="300" fill="url(#${bg.id})"/>
       <g filter="url(#__SOFT__)" fill="#0b0a09">
         <rect x="160" y="230" width="80" height="80"/>
         <circle cx="200" cy="160" r="78"/>
         <path d="M112 170 Q108 70 200 72 Q292 70 288 170 L288 196 L112 196Z"/>
         <ellipse cx="300" cy="140" rx="20" ry="34"/>
       </g>
       <circle cx="172" cy="168" r="3.2" fill="#d8d1c2" opacity=".85"/><circle cx="228" cy="168" r="3.2" fill="#d8d1c2" opacity=".85"/>
       <circle cx="292" cy="112" r="11" fill="${RED}"/>`,
      bg.def, '一个扎着红头绳的小女孩'
    );
  };

  /* ================= 002《走错门》 ================= */
  /* 手印：灰色巴掌（x,y=掌心，r=旋转角，k=大小） */
  function palm(x, y, r = 0, k = 1) {
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})" fill="#6f6b64" opacity=".85">
      <ellipse cx="0" cy="0" rx="7" ry="8"/>
      <rect x="-7" y="-19" width="2.6" height="12" rx="1.3"/><rect x="-3" y="-22" width="2.6" height="15" rx="1.3"/>
      <rect x="1" y="-21" width="2.6" height="14" rx="1.3"/><rect x="4.6" y="-17" width="2.4" height="11" rx="1.2"/>
      <rect x="6" y="-4" width="2.4" height="9" rx="1.2" transform="rotate(-40 7 0)"/></g>`;
  }
  /* 站着的人影（男，脚中心 x，脚底 y，身高 h） */
  function man(x, y, h, op = 0.92) {
    const s = h / 100;
    return `<g opacity="${op}" filter="url(#__SOFT__)" fill="#070706">
      <rect x="${x - 7 * s}" y="${y - 46 * s}" width="${6 * s}" height="${46 * s}"/><rect x="${x + 1 * s}" y="${y - 46 * s}" width="${6 * s}" height="${46 * s}"/>
      <path d="M${x - 13 * s} ${y - 84 * s} Q${x} ${y - 90 * s} ${x + 13 * s} ${y - 84 * s} L${x + 11 * s} ${y - 44 * s} L${x - 11 * s} ${y - 44 * s} Z"/>
      <rect x="${x - 18 * s}" y="${y - 82 * s}" width="${5 * s}" height="${38 * s}" transform="rotate(6 ${x - 16 * s} ${y - 82 * s})"/>
      <rect x="${x + 13 * s}" y="${y - 82 * s}" width="${5 * s}" height="${38 * s}" transform="rotate(-6 ${x + 16 * s} ${y - 82 * s})"/>
      <circle cx="${x}" cy="${y - 94 * s}" r="${8.5 * s}"/></g>`;
  }
  const NIGHT = () => lg([[0, '#0d0f12'], [1, '#1c1e21']]);

  S.gamer = (v = {}) => {
    const glow = rg([[0, '#8fb3d6', 0.55], [1, '#8fb3d6', 0]], 50, 50, 50);
    return wrap(
      `<rect width="400" height="300" fill="#0a0a0b"/>
       <ellipse cx="200" cy="150" rx="190" ry="130" fill="url(#${glow.id})"/>
       <rect x="40" y="210" width="320" height="12" fill="#2a2724"/><rect x="60" y="222" width="10" height="78" fill="#1a1816"/><rect x="330" y="222" width="10" height="78" fill="#1a1816"/>
       <rect x="120" y="92" width="160" height="100" rx="4" fill="#151617"/><rect x="128" y="100" width="144" height="84" fill="#9cbad6"/>
       <path d="M128 160 L170 128 L200 150 L240 118 L272 140 V184 H128Z" fill="#6c8aa6"/><circle cx="246" cy="122" r="5" fill="#c94b3f"/>
       <rect x="192" y="192" width="16" height="18" fill="#151617"/>
       <path d="M300 180 q14 -26 30 0" stroke="#111" stroke-width="7" fill="none"/><rect x="294" y="180" width="12" height="18" rx="5" fill="#111"/><rect x="324" y="180" width="12" height="18" rx="5" fill="#111"/>
       <rect x="80" y="196" width="22" height="13" rx="2" fill="#222"/><rect x="82" y="198" width="18" height="9" fill="#d9e6f2" opacity=".7"/>
       <rect x="120" y="246" width="140" height="30" rx="3" fill="#1b1c1e"/>${[0, 1, 2].map((r) => `<path d="M128 ${254 + r * 8} H252" stroke="#2c2e31" stroke-width="5" stroke-dasharray="7 2"/>`).join('')}
       <path d="M118 300 Q112 268 140 258 Q160 254 168 264 L176 300Z" fill="#5a4636"/><path d="M140 258 q4 -8 12 -6 M152 256 q4 -8 12 -6" stroke="#4a382b" stroke-width="5" fill="none" stroke-linecap="round"/>
       <ellipse cx="300" cy="268" rx="16" ry="11" fill="#1b1c1e"/><path d="M296 300 Q286 280 300 270 Q316 266 322 280 L320 300Z" fill="#5a4636"/>
       <rect x="78" y="226" width="20" height="26" rx="2" fill="#c9c3b6" opacity=".75"/><ellipse cx="88" cy="226" rx="10" ry="3" fill="#e8e2d6" opacity=".8"/>
       <rect x="340" y="224" width="10" height="24" rx="2" fill="#3c6a4a"/><rect x="354" y="226" width="10" height="22" rx="2" fill="#3c6a4a"/>`,
      glow.def, '深夜，低头看见自己搭在键盘上的手'
    );
  };

  S.nightroad = (v = {}) => {
    const sky = NIGHT();
    const fire = rg([[0, '#f2b45a', 0.9], [0.4, '#c94b3f', 0.5], [1, '#c94b3f', 0]], 50, 50, 50);
    return wrap(
      `<rect width="400" height="300" fill="url(#${sky.id})"/>
       <path d="M0 40 L140 70 L180 150 L170 300 H0Z" fill="#171816"/>
       <path d="M0 140 L150 150 L170 300 H0Z" fill="#1f201d"/>
       <path d="M150 150 L400 160 V300 H170Z" fill="#2b2c2a"/>
       <path d="M220 300 L290 158" stroke="#8a8a82" stroke-width="2" stroke-dasharray="10 12" opacity=".5"/>
       <rect x="86" y="40" width="6" height="112" fill="#3a3a36"/><rect x="66" y="50" width="46" height="4" fill="#3a3a36"/>
       <path d="M69 52 Q200 70 400 60 M109 52 Q250 76 400 74" stroke="#2a2a27" stroke-width="1" fill="none"/>
       <path d="M92 150 L150 151" stroke="#5a5a54" stroke-width="1" stroke-dasharray="2 3"/>
       ${v.burn ? `<ellipse cx="90" cy="148" rx="60" ry="40" fill="url(#${fire.id})"/><path d="M70 152 q10 -30 18 -8 q6 -26 14 2 q6 -14 10 6 Z" fill="#f2b45a" opacity=".9"/><path d="M80 120 q-6 -40 14 -80" stroke="#55534e" stroke-width="10" fill="none" opacity=".35" filter="url(#__HAZE__)"/>` : ''}
       <ellipse cx="330" cy="250" rx="50" ry="16" fill="#e8e1c9" opacity=".05"/>`,
      sky.def + fire.def, '夜里的山路，坎上的电杆'
    );
  };

  /* 楼顶：铁皮水箱 + 通往楼梯的木门。v.open 门开着，v.hands 手印，v.figure 水箱上站着人 */
  S.roof = (v = {}) => {
    const sky = NIGHT();
    const moon = rg([[0, '#dcdcd2', 0.5], [1, '#dcdcd2', 0]], 50, 50, 50);
    return wrap(
      `<rect y="-120" width="400" height="420" fill="url(#${sky.id})"/>
       <circle cx="330" cy="50" r="40" fill="url(#${moon.id})"/><circle cx="330" cy="50" r="9" fill="#d8d6cc" opacity=".8"/>
       <path d="M0 150 L60 130 L120 142 L190 118 L260 136 L330 120 L400 134 V200 H0Z" fill="#141513"/>
       <rect x="0" y="196" width="400" height="104" fill="#2a2a28"/><rect x="0" y="190" width="400" height="8" fill="#383835"/>
       <rect x="20" y="96" width="70" height="104" fill="#22211f"/><rect x="28" y="108" width="54" height="92" fill="${v.open ? '#050505' : '#4a3a2b'}"/>
       ${v.open ? '<path d="M28 108 L12 114 L12 204 L28 200Z" fill="#4a3a2b"/>' : '<circle cx="74" cy="156" r="2.5" fill="#9a8f80"/>'}
       <rect x="150" y="186" width="10" height="16" fill="#1d1d1b"/><rect x="250" y="186" width="10" height="16" fill="#1d1d1b"/>
       <rect x="128" y="104" width="150" height="84" fill="#7d7f7d"/><path d="M128 104 L150 86 L300 86 L278 104Z" fill="#9a9c99"/><path d="M278 104 L300 86 V170 L278 188Z" fill="#5f615f"/>
       <path d="M140 130 H270 M140 160 H270" stroke="#6c6e6c" stroke-width="2"/>
       <ellipse cx="208" cy="94" rx="20" ry="5" fill="#6e706d"/><ellipse cx="208" cy="92" rx="16" ry="3.5" fill="#868885"/>
       ${v.hands ? palm(170, 140, -12) + palm(198, 130, 6, 1.1) + palm(226, 146, 14) + palm(184, 166, -4, .9) + palm(244, 124, 20, .85) + palm(212, 162, 0, 1) : ''}
       ${v.figure ? man(214, 90, 74, 0.96) : ''}
       ${stamp(v.stamp)}`,
      sky.def + moon.def, '楼顶的铁皮水箱和天台门'
    );
  };
  S.ritual = () => S.roof({ open: true }); // 头顶米碗的你：等实拍图，先用空楼顶
  S.tankman = () => S.roof({ figure: true, hands: true, open: true });
  /* 封面裁成宽条，镜头往上抬一点，免得人影的头被切掉 */
  S.tankcover = () => S.tankman().replace('viewBox="0 0 400 300"', 'viewBox="0 -36 400 300"');

  /* 楼梯：不锈钢扶手，转角处一个圆球。v.dent 圆球凹陷 */
  S.stairs = (v = {}) => {
    const ball = rg([[0, '#f4f4f0'], [0.35, '#a9aba8'], [1, '#3e403e']], 35, 30, 70);
    return wrap(
      `<rect width="400" height="300" fill="#151514"/>
       <rect x="0" y="0" width="400" height="300" fill="#1f1f1d"/>
       ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${60 + i * 40}" y="${250 - i * 26}" width="${340 - i * 40}" height="26" fill="${i % 2 ? '#2c2c29' : '#33332f'}"/>`).join('')}
       <path d="M40 220 L300 70" stroke="#b9bbb7" stroke-width="5"/><path d="M40 222 L300 72" stroke="#ecece6" stroke-width="1.2" opacity=".6"/>
       ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${70 + i * 40}" y="${203 - i * 23}" width="3" height="${70}" fill="#8f918d"/>`).join('')}
       <rect x="296" y="72" width="6" height="140" fill="#9d9f9b"/>
       <circle cx="299" cy="62" r="14" fill="url(#${ball.id})"/>
       ${v.dent ? '<path d="M288 54 Q298 66 310 56 Q304 74 290 68 Z" fill="#2b2c2b"/><path d="M290 55 Q298 64 308 57" stroke="#e8e8e2" stroke-width="1" fill="none" opacity=".7"/>' : ''}
       <rect x="0" y="0" width="400" height="300" fill="#000" opacity=".25"/>
       ${stamp(v.stamp)}`,
      ball.def, '楼梯和转角的不锈钢圆球'
    );
  };

  /* 立筷：灶台上一碗水，一根筷子立在中间，旁边摆着牌位 */
  S.chopstick = (v = {}) => {
    const lamp = rg([[0, '#e8d5a6', 0.45], [1, '#e8d5a6', 0]], 50, 40, 55);
    return wrap(
      `<rect width="400" height="300" fill="#0d0c0b"/>
       <ellipse cx="200" cy="130" rx="200" ry="150" fill="url(#${lamp.id})"/>
       <rect x="0" y="196" width="400" height="104" fill="#3a3632"/><rect x="0" y="190" width="400" height="8" fill="#4a4540"/>
       <ellipse cx="200" cy="200" rx="58" ry="12" fill="#cfcabd"/><path d="M142 200 Q146 238 200 240 Q254 238 258 200Z" fill="#e2ddd0"/>
       <ellipse cx="200" cy="200" rx="50" ry="9" fill="#8d9a9e"/><path d="M142 212 Q200 222 258 212" stroke="#3e6d8a" stroke-width="2" fill="none" opacity=".6"/>
       <rect x="197" y="70" width="6" height="134" fill="#c9a66b"/><rect x="197" y="70" width="6" height="16" fill="${RED}"/>
       <ellipse cx="200" cy="203" rx="9" ry="2" fill="#5d6a6e"/>
       <rect x="292" y="104" width="54" height="92" fill="#2a1d14"/><rect x="298" y="112" width="42" height="72" fill="${RED}" opacity=".85"/>
       <path d="M310 124 H328 M310 136 H328 M310 148 H328 M310 160 H328 M310 172 H328" stroke="#e5c26a" stroke-width="2" opacity=".8"/>
       ${stamp(v.stamp)}`,
      lamp.def, '一碗水里立着的一根筷子'
    );
  };

  /* 堂屋：太公太婆的牌位，地上铺着凉席 */
  S.hall = (v = {}) => {
    const lamp = rg([[0, '#e6c98a', 0.35], [1, '#e6c98a', 0]], 50, 30, 60);
    return wrap(
      `<rect width="400" height="300" fill="#100e0c"/>
       <ellipse cx="200" cy="90" rx="200" ry="150" fill="url(#${lamp.id})"/>
       <rect x="120" y="40" width="160" height="110" fill="${RED}" opacity=".8"/><rect x="132" y="52" width="136" height="86" fill="#7a1a15"/>
       <rect x="185" y="64" width="30" height="64" fill="#2a1d14"/><path d="M193 74 H207 M193 86 H207 M193 98 H207 M193 110 H207" stroke="#e5c26a" stroke-width="2"/>
       <rect x="90" y="150" width="220" height="14" fill="#2f2119"/><rect x="104" y="164" width="10" height="60" fill="#22180f"/><rect x="286" y="164" width="10" height="60" fill="#22180f"/>
       <rect x="160" y="130" width="10" height="20" fill="#c9bfa8"/><rect x="230" y="130" width="10" height="20" fill="#c9bfa8"/>
       <rect x="0" y="230" width="400" height="70" fill="#2a2622"/>
       <path d="M70 250 L330 246 L350 290 L50 294Z" fill="#b8a77d" opacity=".55"/><path d="M80 256 L336 252 M74 266 L340 262 M66 278 L346 274" stroke="#7d6f4e" stroke-width="1" opacity=".6"/>
       <path d="M180 252 Q260 240 330 252 L344 284 Q250 270 196 286Z" fill="#5a5f6a" opacity=".9"/>`,
      lamp.def, '堂屋里的牌位'
    );
  };

  /* 问灵：楼顶小桌上三炷香，后面是水箱。v.lit 还燃着几炷 */
  S.roofaltar = (v = {}) => {
    const lit = v.lit ?? 3;
    const sky = NIGHT();
    const glow = rg([[0, '#f0a55a', 0.5], [1, '#f0a55a', 0]], 50, 50, 50);
    const sticks = [170, 200, 230].map((x, i) => {
      const on = i < lit;
      return `<rect x="${x - 1.2}" y="${on ? 150 : 172}" width="2.4" height="${on ? 44 : 22}" fill="#b5864f"/>
        ${on ? `<circle cx="${x}" cy="150" r="14" fill="url(#${glow.id})"/><circle cx="${x}" cy="150" r="2.4" fill="#ff8a3d"/><path d="M${x} 146 q6 -14 -2 -28 q-8 -14 4 -30" stroke="#9a968c" stroke-width="1.2" fill="none" opacity=".5"/>`
              : `<circle cx="${x}" cy="172" r="1.6" fill="#3a3a36"/>`}`;
    }).join('');
    return wrap(
      `<rect width="400" height="300" fill="url(#${sky.id})"/>
       <rect x="110" y="70" width="180" height="90" fill="#4b4d4b"/><path d="M110 70 L132 54 L312 54 L290 70Z" fill="#5d5f5c"/>
       ${palm(160, 110, -10) + palm(240, 100, 12) + palm(200, 128, 0, 1.1)}
       <rect x="0" y="200" width="400" height="100" fill="#222220"/>
       <rect x="120" y="190" width="160" height="12" fill="#3b2a1d"/><rect x="132" y="202" width="8" height="70" fill="#2a1d14"/><rect x="260" y="202" width="8" height="70" fill="#2a1d14"/>
       <path d="M160 190 h80 v4 h-80z" fill="#6a5a46"/><path d="M188 194 q-2 -8 12 -8 q14 0 12 8" fill="#7a6c58"/>
       ${sticks}
       <path d="M300 196 q30 -10 40 20 q6 20 -8 40" stroke="#6b5b44" stroke-width="3" fill="none"/>
       <rect x="150" y="186" width="14" height="8" fill="${RED}"/>
       <rect width="400" height="300" fill="#000" opacity="${(3 - lit) * 0.15}"/>`,
      sky.def + glow.def, '楼顶上点着三炷香的小桌'
    );
  };

  /* 大门：对开木门，门楣上贴着“韦”。v.scissors 门上挂着剪刀 */
  S.gate = (v = {}) => {
    const lamp = rg([[0, '#efe0b0', 0.4], [1, '#efe0b0', 0]], 50, 20, 50);
    return wrap(
      `<rect width="400" height="300" fill="#121110"/>
       <rect x="0" y="0" width="400" height="300" fill="#2a2926"/>
       <ellipse cx="200" cy="40" rx="140" ry="90" fill="url(#${lamp.id})"/>
       <rect x="110" y="60" width="180" height="240" fill="#1b1714"/>
       <rect x="120" y="70" width="78" height="230" fill="#4a3628"/><rect x="202" y="70" width="78" height="230" fill="#4a3628"/>
       <rect x="96" y="70" width="14" height="210" fill="${RED}" opacity=".75"/><rect x="290" y="70" width="14" height="210" fill="${RED}" opacity=".75"/>
       <rect x="170" y="30" width="60" height="30" fill="${RED}"/><text x="200" y="53" text-anchor="middle" font-family="STKaiti,KaiTi,serif" font-size="22" fill="#1b1714">韦</text>
       <circle cx="190" cy="180" r="5" fill="#8f7a5a"/><circle cx="210" cy="180" r="5" fill="#8f7a5a"/>
       <rect x="160" y="190" width="80" height="6" fill="#6a5440"/>
       ${v.scissors ? '<path d="M200 70 V100" stroke="#999" stroke-width="1"/><g transform="translate(200 120) rotate(180)"><circle cx="-6" cy="-14" r="5" fill="none" stroke="#c8c8c2" stroke-width="2.4"/><circle cx="6" cy="-14" r="5" fill="none" stroke="#c8c8c2" stroke-width="2.4"/><path d="M-4 -9 L3 18 M4 -9 L-3 18" stroke="#d8d8d2" stroke-width="2.6"/></g>' : ''}
       <rect x="0" y="280" width="400" height="20" fill="#1d1c1a"/>`,
      lamp.def, '贴着韦字的大门'
    );
  };

  /* 实拍图：img/ 下有图的场景用图，没有的继续用上面的 SVG。
     图片放进同一个 SVG 画布里，暗角、时间戳、熄烛这些效果照样叠在上面。 */
  const PHOTO = new Set(['village', 'oldhouse', 'room', 'cliff', 'selfie', 'road', 'box', 'altar', 'girlface', 'kitchen', 'call', 'mirror', 'door']);
  const PHOTO_GIRL = new Set(['village', 'oldhouse', 'selfie']); // 有“有她”版本的
  const img = (f) => `<image href="img/${f}.jpg" width="400" height="300" preserveAspectRatio="xMidYMid slice"/>`;
  function photo(name, v) {
    let inner;
    if (v.girl && PHOTO_GIRL.has(name)) inner = img(name + '_girl');
    else if (v.girl && name === 'cliff') inner = img(name) + girl(150, 214, 46, { op: 0.55 }); // 没有出图，暂用剪影
    else inner = img(name);
    if (name === 'altar') {
      const lit = v.lit ?? 3;
      const dark = rg([[0, '#050403', 0.97], [0.6, '#050403', 0.85], [1, '#050403', 0]], 50, 50, 50);
      inner += [140, 201, 262].map((x, i) => i < lit ? ''
        : `<ellipse cx="${x}" cy="166" rx="30" ry="24" fill="url(#${dark.id})"/><path d="M${x} 172 q5 -9 -2 -18 q-7 -9 2 -20" stroke="#8a867d" stroke-width="1.3" fill="none" opacity=".55"/>`).join('');
      inner += `<rect width="400" height="300" fill="#000" opacity="${(3 - lit) * 0.18}"/>`;
      return wrap(inner + stamp(v.stamp), dark.def, name);
    }
    return wrap(inner + stamp(v.stamp), '', name);
  }

  /* 002《走错门》实拍图：img/zoucuomen/，按剧情状态（v）挑变体 */
  const Z = (f) => 'zoucuomen/' + f;
  const PHOTO002 = {
    gamer: () => Z('gamer'),
    chopstick: () => Z('chopstick'),
    hall: () => Z('hall'),
    ritual: () => Z('ritual'),
    tankman: () => Z('tankman'),
    tankcover: () => Z('tankman'),
    roofaltar: () => Z('roofaltar'),
    nightroad: (v) => Z(v.burn ? 'nightroad_burn' : 'nightroad'),
    stairs: (v) => Z(v.dent ? 'stairs_dent' : 'stairs'),
    gate: (v) => Z(v.scissors ? 'gate_scissors' : 'gate'),
    roof: (v) => Z(v.hands ? 'roof_hands' : v.open ? 'roof_open' : 'roof'),
  };
  function photo002(name, v) {
    let inner = img(PHOTO002[name](v)), defs = '';
    if (name === 'roofaltar') {
      /* 三炷香的香头在图上 (189,195) (209,195) (228,196)：断掉的那炷，香头的火光盖掉，只剩一点黑灰和一缕余烟 */
      const lit = v.lit ?? 3;
      const out = rg([[0, '#4f5254', 0.95], [0.6, '#575a5c', 0.6], [1, '#575a5c', 0]], 50, 50, 50);
      defs = out.def;
      inner += [189, 209, 228].map((x, i) => i < lit ? ''
        : `<circle cx="${x}" cy="195" r="5.5" fill="url(#${out.id})"/>
           <rect x="${x - 0.9}" y="195" width="1.8" height="4" fill="#5a2620"/><circle cx="${x}" cy="195" r="1.1" fill="#2b2a28"/>
           <path d="M${x} 193 q3 -5 -1 -10 q-4 -5 1 -10" stroke="#a9a59b" stroke-width=".7" fill="none" opacity=".35"/>`).join('');
      inner += `<rect width="400" height="300" fill="#000" opacity="${(3 - lit) * 0.15}"/>`;
    }
    const out = wrap(inner + stamp(v.stamp), defs, name);
    return out;
  }

  return {
    render(name, v) {
      v = v || {};
      if (PHOTO.has(name)) return photo(name, v);
      if (PHOTO002[name]) return photo002(name, v);
      const fn = S[name] || S.black;
      return fn(v);
    },
  };
})();
