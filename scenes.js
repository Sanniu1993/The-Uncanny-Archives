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

  return {
    render(name, v) {
      v = v || {};
      if (PHOTO.has(name)) return photo(name, v);
      const fn = S[name] || S.black;
      return fn(v);
    },
  };
})();
