import React, { useId } from 'react';
import './art.css';

/* One illustration set: soft gradients, no outlines, the site's own colours. Every root fits a 280 x 330 viewBox.
   Usage: <ArtDefs /> once per page, then <svg viewBox="0 0 280 330"><RobotArt /></svg>. Labels belong in HTML. */

const g = (name) => `url(#pvg-${name})`;
/* name: [from, to, x1, y1, x2, y2] */
const GRADIENTS = {
  paper: ['#ffffff', '#ded4bb', .2, 0, .7, 1],
  wall: ['#fffdf8', '#efe6d3', 0, 0, 0, 1],
  shade: ['#dccfb4', '#c3b28f', 0, 0, 0, 1],
  accent: ['#8cc3a3', '#3f8564', .1, 0, .8, 1],
  accentDeep: ['#3f8564', '#255844', .1, 0, .7, 1],
  roofLit: ['#d98058', '#c0603a', 0, 0, .6, 1],
  roofDim: ['#a84d2b', '#934122', 0, 0, .6, 1],
  roofIris: ['#cdc5ea', '#a99fd3', 0, 0, .6, 1],
  roofIrisDim: ['#8f84bf', '#7a6fac', 0, 0, .6, 1],
  roofSun: ['#fbdc8f', '#e9b84c', 0, 0, .6, 1],
  roofSunDim: ['#c9962f', '#b08023', 0, 0, .6, 1],
  ink: ['#3c5a4c', '#24392f', .1, 0, .6, 1],
  sun: ['#fde6a8', '#e9b444', .15, 0, .8, 1],
  sunDim: ['#d09a30', '#ab7c1c', 0, 0, 1, 0],
  iris: ['#ece8f8', '#b9b0de', .15, 0, .8, 1],
  irisDeep: ['#8f84bf', '#5d4f96', .1, 0, .8, 1],
  coral: ['#f3a482', '#d2633d', .15, 0, .8, 1],
  moss: ['#bfe3bf', '#5ba070', .2, 0, .7, 1],
  land: ['#c5dca4', '#8db878', 0, 0, 1, 1],
  water: ['#c4e8de', '#5fae9f', 0, 0, .3, 1],
  cloud: ['#f7f9f3', '#b9c9bf', 0, 0, 0, 1],
  limb: ['#f3ead6', '#c9b991', .2, 0, .7, 1],
  soil: ['#c79f6b', '#8d683c', 0, 0, 1, 0],
};

export function ArtDefs() {
  return <svg className="pv-art-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    {Object.entries(GRADIENTS).map(([name, [from, to, x1, y1, x2, y2]]) => <linearGradient key={name} id={`pvg-${name}`} x1={x1} y1={y1} x2={x2} y2={y2}><stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>)}
    <linearGradient id="pvg-edge"><stop offset=".62" stopColor="#8a7a55" stopOpacity="0" /><stop offset="1" stopColor="#8a7a55" stopOpacity=".5" /></linearGradient>
    <radialGradient id="pvg-ground"><stop offset="0" stopColor="#6b5222" stopOpacity=".26" /><stop offset="1" stopColor="#6b5222" stopOpacity="0" /></radialGradient>
    <radialGradient id="pvg-glow"><stop offset="0" stopColor="#d8f3e2" stopOpacity=".34" /><stop offset="1" stopColor="#d8f3e2" stopOpacity="0" /></radialGradient>
    <radialGradient id="pvg-spark"><stop offset="0" stopColor="#ffe9b0" stopOpacity=".75" /><stop offset="1" stopColor="#f7d67f" stopOpacity="0" /></radialGradient>
  </defs></svg>;
}

const Ground = ({ cx = 140, cy = 300, rx = 118, ry = 24 }) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={g('ground')} />;
const Line = ({ d, c = '#2b342d', w = 3, ...props }) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" {...props} />;
const PersonMark = ({ c = '#1f3b2e' }) => <g fill={c}><circle cy="-5" r="6" /><path d="M-11 12a11 9.5 0 0 1 22 0Z" /></g>;

/* ---------- isometric helpers: draw on the ground (x, y) or on a wall (along, up) and let the matrix do the perspective ---------- */
const C30 = .866, r2 = (n) => Math.round(n * 100) / 100;
const pt = (x, y, z = 0) => [r2((x - y) * C30), r2((x + y) / 2 - z)];
const poly = (...points) => `M${points.map((p) => pt(...p).join(' ')).join('L')}Z`;
const ground = (z = 0) => `matrix(${C30} .5 ${-C30} .5 0 ${-z})`;
const leftWall = (y) => `matrix(${C30} .5 0 -1 ${r2(-C30 * y)} ${r2(y / 2)})`;    /* the wall facing front-left: (x, up) */
const rightWall = (x) => `matrix(${-C30} .5 0 -1 ${r2(C30 * x)} ${r2(x / 2)})`;   /* the wall facing front-right: (y, up) */
const Face = ({ points, fill }) => <path d={poly(...points)} fill={fill} stroke={fill} strokeWidth="2" strokeLinejoin="round" />;

/* a slab with rounded corners, its top at z = 0 */
function Slab({ size, r, depth, top, side }) {
  const half = size / 2, mid = half - r * .293, [lx, ly] = pt(-mid, mid), [rx, ry] = pt(mid, -mid);
  return <g>
    <rect x={-half} y={-half} width={size} height={size} rx={r} transform={ground(-depth)} fill={side} />
    <path d={`M${lx} ${ly}V${ly + depth}H${rx}V${ry}Z`} fill={side} />
    <rect x={-half} y={-half} width={size} height={size} rx={r} transform={ground()} fill={top} />
  </g>;
}

function Pane({ x, y, w, h, lit }) {
  return <g>
    <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * .16} fill={lit ? g('sun') : g('ink')} />
    <path d={`M${x + w / 2} ${y + 1}V${y + h - 1}M${x + 1} ${y + h * .5}H${x + w - 1}`} stroke={lit ? '#b98320' : '#a9d3c3'} strokeOpacity=".75" strokeWidth={w * .07} />
  </g>;
}

const Tree = ({ x, y, s = 1 }) => { const [tx, ty] = pt(x, y); return <g transform={`translate(${tx} ${ty}) scale(${s})`}>
  <ellipse cx="0" cy="1" rx="12" ry="5" fill="#4a3a1a" opacity=".28" />
  <rect x="-2" y="-12" width="4" height="13" rx="2" fill="#8a6a45" />
  <circle cy="-22" r="13" fill={g('moss')} /><circle cx="-4" cy="-27" r="4.5" fill="#fff" opacity=".28" />
</g>; };

/* a house with a pitched roof; x, y = the back corner of its footprint. roof: roofLit | roofIris | roofSun */
function IsoHouse({ x = 0, y = 0, w = 62, d = 54, h = 40, rise = 20, roof = 'roofLit', detail = false }) {
  const o = 5, k = o * rise / (d / 2), top = h + rise, dim = g(roof === 'roofLit' ? 'roofDim' : `${roof}Dim`), [tx, ty] = pt(x, y);
  return <g transform={`translate(${tx} ${ty})`}>
    <path d={poly([-6, -4], [w + 8, -4], [w + 8, d + 8], [-6, d + 8])} fill="#4a3a1a" opacity=".24" />
    <Face points={[[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]]} fill={g('wall')} />
    <Face points={[[w, d, 0], [w, 0, 0], [w, 0, h], [w, d / 2, top], [w, d, h]]} fill={g('shade')} />
    <g transform={leftWall(d)}>
      <rect x={w * .58} y="0" width={w * .24} height={h * .62} rx="3" fill={g('accentDeep')} />
      <circle cx={w * .76} cy={h * .29} r="1.5" fill="#f7d67f" />
      <Pane x={w * .14} y={h * .3} w={w * .29} h={h * .4} lit />
    </g>
    <g transform={rightWall(w)}>
      <Pane x={d * .32} y={h * .3} w={d * .36} h={h * .42} />
      {detail ? <circle cx={d / 2} cy={h + rise * .32} r="5" fill={g('ink')} /> : null}
    </g>
    <Face points={[[-o, d / 2, top], [w + o, d / 2, top], [w + o, -o, h - k], [-o, -o, h - k]]} fill={dim} />
    {detail ? <g>
      <Face points={[[w * .22, d * .3, h + rise * .3], [w * .22 + 9, d * .3, h + rise * .3], [w * .22 + 9, d * .3, top + 13], [w * .22, d * .3, top + 13]]} fill={g('coral')} />
      <Face points={[[w * .22 + 9, d * .3, h + rise * .3], [w * .22 + 9, d * .3 - 8, h + rise * .3], [w * .22 + 9, d * .3 - 8, top + 13], [w * .22 + 9, d * .3, top + 13]]} fill="#b9583e" />
      <Face points={[[w * .22 - 1, d * .3 + 1, top + 14], [w * .22 + 10, d * .3 + 1, top + 14], [w * .22 + 10, d * .3 - 9, top + 14], [w * .22 - 1, d * .3 - 9, top + 14]]} fill="#ffd9c9" />
    </g> : null}
    <Face points={[[-o, d + o, h - k], [w + o, d + o, h - k], [w + o, d / 2, top], [-o, d / 2, top]]} fill={g(roof)} />
    {[.33, .66].map((t) => <path key={t} d={`M${pt(-o + 2, d + o - t * (d / 2 + o), h - k + t * (rise + k)).join(' ')}L${pt(w + o - 2, d + o - t * (d / 2 + o), h - k + t * (rise + k)).join(' ')}`} stroke="#1f3b2e" strokeOpacity=".13" strokeWidth="1.6" strokeLinecap="round" />)}
    <path d={`M${pt(-o, d / 2, top).join(' ')}L${pt(w + o, d / 2, top).join(' ')}`} stroke="#fff" strokeOpacity=".65" strokeWidth="2.4" strokeLinecap="round" />
  </g>;
}

/* a small round badge that floats next to a scene */
const Badge = ({ x, y, fill, children }) => <g transform={`translate(${x} ${y})`}><circle r="25" fill="var(--paper)" /><circle r="21" fill={g(fill)} />{children}</g>;

/* ---------- the agent ---------- */
export function RobotArt() {
  return <g className="pv-art pv-robot" aria-hidden="true">
    <Ground cy={306} />
    {/* the evidence it was given */}
    <g transform="translate(13 58) rotate(-9)">
      <rect x="9" y="-7" width="35" height="46" rx="7" fill={g('irisDeep')} />
      <rect width="35" height="46" rx="7" fill={g('iris')} />
      <Line d="M8 13h19M8 22h19M8 31h11" c="#5d4f96" w={3} />
    </g>
    {/* legs */}
    <rect x="103" y="252" width="25" height="42" rx="11" fill={g('accentDeep')} /><rect x="152" y="252" width="25" height="42" rx="11" fill={g('accentDeep')} />
    <path d="M91 303v-6a16 16 0 0 1 16-16h12a15 15 0 0 1 15 15v7a3 3 0 0 1-3 3H94a3 3 0 0 1-3-3Z" fill={g('limb')} /><path d="M146 303v-7a15 15 0 0 1 15-15h12a16 16 0 0 1 16 16v6a3 3 0 0 1-3 3h-37a3 3 0 0 1-3-3Z" fill={g('limb')} />
    {/* the arm at its side */}
    <Line d="M90 201C70 207 61 222 64 243" c="#357556" w={19} /><circle cx="65" cy="249" r="13" fill={g('accent')} />
    {/* the proposal it wrote */}
    <g transform="translate(196 186) rotate(8)">
      <rect x="4" y="5" width="68" height="92" rx="13" fill={g('irisDeep')} />
      <rect width="68" height="92" rx="13" fill={g('iris')} />
      <rect x="8" y="12" width="52" height="71" rx="7" fill={g('paper')} />
      <rect x="21" y="-6" width="26" height="16" rx="7" fill={g('accentDeep')} />
      <path d="M34 23 48 35h-4v12H24V35h-4Z" fill="#6f69c4" /><rect x="31" y="39" width="6" height="8" rx="1.5" fill="#fff" />
      <Line d="M17 57h34M17 66h34M17 75h21" c="#a29cec" w={3.5} />
    </g>
    <Line d="M186 202C205 206 214 220 209 236" c="#357556" w={19} /><circle cx="207" cy="243" r="13" fill={g('accent')} />
    {/* body */}
    <rect x="121" y="158" width="38" height="26" rx="9" fill={g('accentDeep')} />
    <path d="M118 174h44c24 0 38 15 38 38v18c0 24-14 38-38 38h-44c-24 0-38-14-38-38v-18c0-23 14-38 38-38Z" fill={g('paper')} />
    <path d="M118 174h44c24 0 38 15 38 38v18c0 24-14 38-38 38h-44c-24 0-38-14-38-38v-18c0-23 14-38 38-38Z" fill={g('edge')} />
    <rect x="102" y="196" width="76" height="46" rx="17" fill={g('ink')} />
    <Line d="m115 211 6 17 7-13 7 13 6-17M165 213a9.5 9.5 0 1 0 0 13" c="#bfe3bf" w={4} />
    {/* head */}
    <Line d="M140 50V31" c="#5ba070" w={6} />
    <circle cx="140" cy="22" r="19" fill={g('spark')} /><circle cx="140" cy="22" r="8.5" fill={g('sun')} />
    <rect x="43" y="89" width="24" height="42" rx="12" fill={g('accent')} /><rect x="213" y="89" width="24" height="42" rx="12" fill={g('accentDeep')} />
    <rect x="56" y="48" width="168" height="120" rx="50" fill={g('paper')} />
    <rect x="56" y="48" width="168" height="120" rx="50" fill={g('edge')} />
    <path d="M84 60q-14 7-19 23" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".9" />
    <rect x="74" y="72" width="132" height="76" rx="34" fill={g('ink')} />
    <path d="M93 80h58l-32 60h-9c-17 0-29-12-29-29 0-14 2-24 12-31Z" fill="#fff" opacity=".055" />
    <circle cx="112" cy="106" r="25" fill={g('glow')} /><circle cx="168" cy="106" r="25" fill={g('glow')} />
    <g className="pv-blink pv-motion" fill="#d8f3e2"><rect x="104" y="92" width="16" height="27" rx="8" /><rect x="160" y="92" width="16" height="27" rx="8" /></g>
    <Line d="M130 125q10 8 20 0" c="#d8f3e2" w={4.5} />
    <ellipse cx="95" cy="127" rx="8" ry="4.5" fill="#ee9a76" opacity=".7" /><ellipse cx="185" cy="127" rx="8" ry="4.5" fill="#ee9a76" opacity=".7" />
  </g>;
}

/* small companions for the overview row */
export const ShieldBadge = () => <g>
  <path d="M0-37c13 9 25 13 37 14v23c0 20-14 31-37 41-23-10-37-21-37-41v-23c12-1 24-5 37-14Z" fill="var(--paper)" />
  <path d="M0-30c11 7 21 11 31 12V0c0 16-11 25-31 34-20-9-31-18-31-34v-18c10-1 20-5 31-12Z" fill={g('sun')} />
  <path d="M0-30c11 7 21 11 31 12V0c0 16-11 25-31 34Z" fill="#a97718" opacity=".28" />
  <Line d="m-13 1 9 9 17-19" c="#4a3508" w={6} />
</g>;
export const AuditBadge = () => <g>
  <rect x="-5" y="-5" width="76" height="98" rx="17" fill="var(--paper)" />
  <rect width="66" height="88" rx="13" fill={g('ink')} /><rect x="1.5" y="1.5" width="63" height="85" rx="11.5" fill="none" stroke="#bfe3bf" strokeOpacity=".4" strokeWidth="2" />
  {[20, 44, 68].map((y) => <g key={y} transform={`translate(17 ${y})`}><circle r="8" fill={g('moss')} /><Line d="m-3.5 0 2.5 3 4.5-5.5" c="#0c2a1a" w={2.6} /><Line d="M16 0h18" c="#a9bfae" w={4} /></g>)}
</g>;

/* ---------- the survey: answered questions, and who answered them ---------- */
export function EvidenceArt() {
  const rows = [[92, 3, 'accentDeep'], [128, 1, 'accentDeep'], [164, 4, 'accentDeep']];
  return <g className="pv-art" aria-hidden="true">
    <Ground cy={302} />
    <rect x="66" y="36" width="160" height="236" rx="22" fill={g('irisDeep')} transform="rotate(8 146 154)" />
    <rect x="58" y="36" width="160" height="236" rx="22" fill={g('iris')} transform="rotate(3 138 154)" />
    <rect x="46" y="38" width="166" height="244" rx="22" fill={g('paper')} />
    <rect x="98" y="24" width="62" height="28" rx="13" fill={g('accentDeep')} /><circle cx="129" cy="36" r="5" fill="#fffaf0" />
    <Line d="M66 72h70" c="#357556" w={7} /><Line d="M150 72h26" c="#cbbf9f" w={7} />
    {rows.map(([y, on, tone]) => <g key={y}>
      <Line d={`M66 ${y}h${on === 1 ? 74 : 98}`} c="#cbbf9f" w={4.5} />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={73 + i * 27} cy={y + 16} r="7.5" fill={i === on ? g(tone) : 'none'} stroke={i === on ? 'none' : '#cbbf9f'} strokeWidth="2.6" />)}
    </g>)}
    <rect x="54" y="80" width="150" height="7" rx="3.5" fill="#5ba070" className="pv-scan pv-motion" opacity="0" />
    <g transform="translate(66 266)">{[[0, 22], [19, 38], [38, 52], [57, 33], [76, 17]].map(([x, h], i) => <rect key={x} x={x} y={-h} width="13" height={h} rx="4.5" fill={g(i === 2 ? 'sun' : 'accent')} />)}</g>
    <Badge x={64} y={300} fill="accent"><g transform="translate(0 2)"><PersonMark /></g></Badge>
    <Badge x={108} y={304} fill="sun"><g transform="translate(0 2)"><PersonMark c="#4a3508" /></g></Badge>
  </g>;
}

/* ---------- the household ---------- */
export function HomeArt({ tenure = 'owner' } = {}) {
  const floors = [0, 1, 2], W = 74, D = 66, F = 42, H = F * 3 + 8;
  return <g className="pv-art" aria-hidden="true">
    <Ground cy={286} />
    <g transform="translate(140 212)">
      <Slab size={164} r={34} depth={18} top={g('land')} side={g('soil')} />
      {tenure === 'renter' ? <g>
        <Tree x={-54} y={34} s={.95} />
        <g transform={`translate(${pt(-36, -34).join(' ')})`}>
          <path d={poly([-6, -4], [W + 9, -4], [W + 9, D + 9], [-6, D + 9])} fill="#4a3a1a" opacity=".24" />
          <Face points={[[0, D, 0], [W, D, 0], [W, D, H], [0, D, H]]} fill={g('wall')} />
          <Face points={[[W, D, 0], [W, 0, 0], [W, 0, H], [W, D, H]]} fill={g('shade')} />
          <g transform={leftWall(D)}>
            {floors.map((f) => <g key={f}>
              {f ? <path d={`M2 ${f * F + 2}H${W - 2}`} stroke="#cbbf9f" strokeWidth="2.5" /> : null}
              <Pane x={10} y={f * F + 13} w={21} h={21} lit={f === 1} />
              {f ? <Pane x={43} y={f * F + 13} w={21} h={21} /> : <g><rect x="42" y="0" width="23" height="32" rx="3" fill={g('accentDeep')} /><circle cx="60" cy="15" r="1.8" fill="#f7d67f" /></g>}
            </g>)}
            {/* the rented flat */}
            <rect x="4" y={F + 5} width="34" height="35" rx="6" fill="none" stroke="#eab444" strokeWidth="3" />
          </g>
          <g transform={rightWall(W)}>{floors.map((f) => <g key={f}>{f ? <path d={`M2 ${f * F + 2}H${D - 2}`} stroke="#ab9a76" strokeWidth="2.5" /> : null}<Pane x={9} y={f * F + 13} w={18} h={21} /><Pane x={38} y={f * F + 13} w={18} h={21} /></g>)}</g>
          <Face points={[[-3, D + 3, H], [W + 3, D + 3, H], [W + 3, D + 3, H + 8], [-3, D + 3, H + 8]]} fill={g('roofIris')} />
          <Face points={[[W + 3, D + 3, H], [W + 3, -3, H], [W + 3, -3, H + 8], [W + 3, D + 3, H + 8]]} fill={g('roofIrisDim')} />
          <Face points={[[-3, -3, H + 8], [W + 3, -3, H + 8], [W + 3, D + 3, H + 8], [-3, D + 3, H + 8]]} fill="#cfcbfb" />
          <Face points={[[5, 5, H + 8], [W - 5, 5, H + 8], [W - 5, D - 5, H + 8], [5, D - 5, H + 8]]} fill="#8d87d4" />
        </g>
        <Tree x={66} y={18} s={.8} />
      </g> : <g>
        <Tree x={-52} y={-18} s={1.15} />
        <g transform={ground()}><path d="M22 34v44" stroke="#f3ead6" strokeWidth="15" strokeLinecap="round" opacity=".9" /></g>
        <IsoHouse x={-46} y={-46} w={96} d={82} h={62} rise={31} detail />
        <Tree x={-44} y={62} s={.8} />
      </g>}
    </g>
    {tenure === 'renter'
      ? <Badge x={226} y={250} fill="iris"><rect x="-10" y="-13" width="20" height="26" rx="4" fill="#fff" /><Line d="M-5-6H5M-5 0H5M-5 6h5" c="#6f69c4" w={2.4} /></Badge>
      : <Badge x={226} y={250} fill="sun"><g transform="rotate(-38)"><circle cx="-6" r="6" fill="none" stroke="#4a3508" strokeWidth="4" /><Line d="M0 0h14M9 0v5M14 0v6" c="#4a3508" w={4} /></g></Badge>}
  </g>;
}

/* ---------- the river basin ---------- */
export function RiverArt({ uid } = {}) {
  const fallback = useId(), prefix = uid ?? fallback, land = `${prefix}-land`, sky = `${prefix}-sky`;
  const S = 178, river = 'M-26-89C-20-50 28-52 26-18S-30 12-22 44-6 74-6 92';
  return <g className="pv-art" aria-hidden="true">
    <defs>
      <clipPath id={land}><rect x={-S / 2} y={-S / 2} width={S} height={S} rx="30" /></clipPath>
      <clipPath id={sky}><path d="M78 62h132v60H78Z" /></clipPath>
    </defs>
    <Ground cy={300} />
    <g transform="translate(140 194)">
      <Slab size={S} r={30} depth={40} top={g('land')} side={g('soil')} />
      <path d="M-141 32q70 44 141 66 71-22 141-66" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="3" transform="translate(0 7) scale(.93 .93)" />
      {/* where the river leaves the block */}
      <path d={`M${pt(-18, S / 2).join(' ')}L${pt(8, S / 2).join(' ')}v31q-6 7-11 1t-11-6z`} fill={g('water')} />
      <g transform={ground()}><g clipPath={`url(#${land})`}>
        <path d="M-89-89H-42C-36-44-6-34-10-10S-52 20-46 92H-89Z" fill="#fff" opacity=".1" />
        <path d={river} fill="none" stroke="#f3ead6" strokeWidth="38" opacity=".85" />
        <path d={river} fill="none" stroke="#5fae9f" strokeWidth="27" />
        <path d={river} fill="none" stroke="#9ad6c9" strokeWidth="17" />
        <g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
          <path d={river} transform="translate(-6 0)" strokeDasharray="13 27" opacity=".85" className="pv-water pv-motion" /><path d={river} transform="translate(5 0)" strokeDasharray="7 33" opacity=".7" className="pv-water pv-water-late pv-motion" />
        </g>
      </g></g>
      <Tree x={-62} y={-66} s={.9} /><Tree x={-74} y={-30} s={.7} />
      <IsoHouse x={36} y={-70} w={40} d={34} h={25} rise={13} />
      <Tree x={76} y={-10} s={.7} />
      <IsoHouse x={-76} y={2} w={36} d={31} h={23} rise={12} roof="roofSun" />
      <IsoHouse x={26} y={28} w={40} d={34} h={25} rise={13} roof="roofIris" />
      <Tree x={-60} y={66} s={.75} />
      {/* water gauge on the bank */}
      <g transform={`translate(${pt(-9, -40).join(' ')})`}><rect x="-5" y="-47" width="10" height="50" rx="4" fill={g('paper')} />
        <path d="M-5-8H5v7a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4Z" fill="#e47c5d" /><Line d="M-1-38h5M1-30h3M-1-22h5M1-14h3" c="#3c5a4c" w={2} /></g>
    </g>
    {/* rain */}
    <g clipPath={`url(#${sky})`}>
      <Line d="m102 66-4 11m28-11-4 11m28-11-4 11m28-11-4 11" c="#5a9d92" w={4} className="pv-rain pv-motion" />
      <Line d="m114 62-3 9m28-9-3 9m28-9-3 9" c="#a5cfc4" w={3} className="pv-rain pv-rain-back pv-motion" />
    </g>
    <path d="M97 68a21 21 0 0 1-2-42 33 33 0 0 1 61-9 25 25 0 0 1 33 18 17 17 0 0 1-3 33Z" fill={g('cloud')} />
    <path d="M97 68a21 21 0 0 1-19-13c22 7 84 8 120-6a17 17 0 0 1-12 19Z" fill="#a9bfae" opacity=".4" />
  </g>;
}

/* ---------- the validator: three checks before anything changes ---------- */
export function ValidatorArt({ accepted = false, checks = [accepted, accepted, accepted] } = {}) {
  const marks = [
    <path key="format" d="m-3-7-7 7 7 7M3-7l7 7-7 7" />,
    <g key="permission"><path d="M-5-1v-4a5 5 0 0 1 10 0v4" /><rect x="-8" y="-1" width="16" height="11" rx="3" /></g>,
    <path key="budget" d="M-8 8V2M0 8V-3M8 8V-8" />,
  ];
  return <g className="pv-art pv-validator" data-accepted={accepted ? 'true' : 'false'} aria-hidden="true">
    <Ground cy={308} />
    {/* the printed record */}
    <path d="M92 250h96v56l-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6Z" fill={g('paper')} />
    <Line d="M106 272h50M106 284h32" c="#cbbf9f" w={4.5} /><circle cx="172" cy="276" r="7" className="pv-status-light" />
    <rect x="52" y="60" width="186" height="204" rx="34" fill="#1d4536" />
    <rect x="44" y="54" width="186" height="204" rx="34" fill={g('accentDeep')} />
    <path d="M66 62q-13 6-14 22" fill="none" stroke="#d8f3e2" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    <rect x="58" y="92" width="158" height="150" rx="22" fill={g('ink')} />
    {[118, 167, 216].map((y, index) => <g key={y} data-check={checks[index]} transform={`translate(0 ${y})`}>
      <rect x="69" y="-19" width="136" height="38" rx="14" fill="#bfe3bf" opacity=".09" />
      <g transform="translate(91 0) scale(.95)" fill="none" stroke="#bfe3bf" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{marks[index]}</g>
      <Line d="M114-5h40M114 6h25" c="#a9bfae" w={4} />
      <g className="pv-validation-check" transform="translate(183 0)"><circle r="13" fill={g('moss')} /><Line d="m-5.5 0 4 4.5 7.5-9" c="#0c2a1a" w={3.6} /></g>
      <g className="pv-validation-cross" transform="translate(183 0)"><circle r="13" fill={g('coral')} /><Line d="m-4.5-4.5 9 9m0-9-9 9" c="#4a1608" w={3.6} /></g>
    </g>)}
    {/* the shield on top */}
    <g transform="translate(137 52)"><ShieldBadge /></g>
  </g>;
}

/* ---------- the resource kit: six slots, one block for each token that is left (tokens are not money) ---------- */
export function ResourceArt({ resources = 6 } = {}) {
  const S = 168, c = 40, slots = [-26, 26].flatMap((y) => [-50, 0, 50].map((x) => [x, y]));
  const Block = ({ x, y }) => { const [tx, ty] = pt(x, y); return <g transform={`translate(${tx} ${ty})`}>
    <g transform="translate(0 -26)"><Slab size={c} r={11} depth={24} top={g('sun')} side={g('sunDim')} />
      <g transform={ground()}><path d="M0-10 9-6V1C9 7 5 10 0 12-5 10-9 7-9 1V-6Z" transform="rotate(-45)" fill="#8a5f10" opacity=".55" /></g></g>
  </g>; };
  return <g className="pv-art" aria-hidden="true">
    <Ground cy={302} />
    <g transform="translate(138 210) scale(.95)">
      {/* the open lid */}
      <g transform={leftWall(-S / 2)}>
        <rect x={-S / 2 + 12} y="-6" width={S - 14} height="98" rx="20" fill="#1d4536" transform="translate(5 4)" />
        <rect x={-S / 2 + 10} y="-6" width={S - 20} height="98" rx="20" fill={g('accent')} />
        <rect x={-S / 2 + 21} y="4" width={S - 42} height="77" rx="13" fill={g('accentDeep')} />
        <g transform="translate(0 43) scale(.86 -.86)"><path d="M0-30c11 7 21 11 31 12V0c0 16-11 25-31 34-20-9-31-18-31-34v-18c10-1 20-5 31-12Z" fill={g('paper')} /><Line d="m-13 1 9 9 17-19" c="#357556" w={7.5} /></g>
      </g>
      <Slab size={S} r={28} depth={38} top={g('accent')} side={g('soil')} />
      <g transform={ground()}><rect x="-75" y="-59" width="150" height="118" rx="17" fill={g('ink')} />
        {slots.map(([x, y]) => <rect key={`${x}${y}`} x={x - c / 2} y={y - c / 2} width={c} height={c} rx="11" fill="#bfe3bf" fillOpacity=".08" stroke="#bfe3bf" strokeOpacity=".45" strokeWidth="1.8" strokeDasharray="5 4" />)}
      </g>
      <g transform={leftWall(S / 2)}><rect x="-17" y="-27" width="34" height="15" rx="6" fill={g('paper')} /></g>
      {slots.map(([x, y], i) => i < resources ? <Block key={i} x={x} y={y} /> : null)}
    </g>
  </g>;
}
