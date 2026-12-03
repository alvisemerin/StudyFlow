type Season = 'spring' | 'summer' | 'monsoon' | 'autumn' | 'winter';

const LEAF: Record<Season, [string, string]> = {
  spring: ['#6CC45A', '#4FA845'],
  summer: ['#4CAF50', '#36903D'],
  monsoon: ['#3E9E5A', '#2C7E47'],
  autumn: ['#E58E3A', '#C9652A'],
  winter: ['#9DB8A8', '#7F9C8C'],
};

const shadow = <ellipse cx="32" cy="58" rx="18" ry="4" fill="rgba(0,0,0,.16)" />;

export default function Sprite({ type, stage = 2, season = 'spring' }: { type: string; stage?: number; season?: Season }) {
  const [l1, l2] = LEAF[season];
  const snow = season === 'winter';
  switch (type) {
    case 'path':
      return (
        <svg viewBox="0 0 64 64">
          <ellipse cx="20" cy="22" rx="11" ry="8" fill="#B9B2A6" /><ellipse cx="20" cy="20" rx="11" ry="7.5" fill="#D6D0C4" />
          <ellipse cx="43" cy="40" rx="12" ry="8.5" fill="#B9B2A6" /><ellipse cx="43" cy="38" rx="12" ry="8" fill="#D9D3C8" />
          <ellipse cx="18" cy="48" rx="8" ry="6" fill="#B9B2A6" /><ellipse cx="18" cy="46.5" rx="8" ry="5.5" fill="#D6D0C4" />
        </svg>
      );
    case 'plank':
      return (
        <svg viewBox="0 0 64 64">
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="1" y={1 + i * 15.5} width="62" height="14.5" rx="2" fill={i % 2 ? '#B47B48' : '#C58B55'} />
              <rect x="1" y={12 + i * 15.5} width="62" height="3" rx="1" fill="#8F5E34" opacity=".5" />
              <circle cx={i % 2 ? 50 : 14} cy={8 + i * 15.5} r="1.2" fill="#7A4E2A" />
            </g>
          ))}
        </svg>
      );
    case 'fence':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          <rect x="0" y="30" width="64" height="5" rx="2" fill="#A8743F" /><rect x="0" y="43" width="64" height="5" rx="2" fill="#A8743F" />
          {[6, 32, 58].map((x) => (<g key={x}><rect x={x - 4} y="20" width="8" height="38" rx="2" fill="#C68E55" /><path d={`M${x - 4} 22 L${x} 16 L${x + 4} 22Z`} fill="#C68E55" /></g>))}
          {snow && <rect x="0" y="28" width="64" height="2.5" rx="1" fill="#fff" />}
        </svg>
      );
    case 'flower': {
      const cols = ['#F06C8C', '#F7C948', '#B57BEE', '#FF9466', '#ffffff'];
      const pts = [[16, 22], [40, 16], [48, 40], [22, 46], [32, 32]];
      return (
        <svg viewBox="0 0 64 64">
          {pts.map(([x, y], i) => (
            <g key={i}>
              <path d={`M${x} ${y + 4} q -1 6 0 10`} stroke={l2} strokeWidth="1.8" fill="none" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 3.6} cy={y + Math.sin((a * Math.PI) / 180) * 3.6} r="3" fill={snow ? '#e8eef5' : cols[i]} />
              ))}
              <circle cx={x} cy={y} r="2.2" fill="#F7B733" />
            </g>
          ))}
        </svg>
      );
    }
    case 'tulip':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          {[[18, '#E5534B'], [32, '#F7C948'], [46, '#D2559A']].map(([x, c], i) => (
            <g key={i}>
              <path d={`M${x} 56 L${x} ${30 + i * 2}`} stroke={l2} strokeWidth="2.5" />
              <path d={`M${x} 50 q -8 -6 -7 -14 q 6 4 7 10`} fill={l1} />
              <path d={`M${(x as number) - 6} ${24 + i * 2} q 0 10 6 10 q 6 0 6 -10 l -3 3 l -3 -5 l -3 5Z`} fill={snow ? '#e8eef5' : (c as string)} />
            </g>
          ))}
        </svg>
      );
    case 'bush':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          {shadow}
          <circle cx="20" cy="42" r="14" fill={l2} /><circle cx="44" cy="42" r="14" fill={l2} /><circle cx="32" cy="32" r="16" fill={l1} />
          <circle cx="26" cy="27" r="4" fill="#fff" opacity=".15" />
          {season === 'spring' && <><circle cx="22" cy="38" r="2.4" fill="#F06C8C" /><circle cx="40" cy="30" r="2.4" fill="#fff" /><circle cx="44" cy="44" r="2.4" fill="#F7C948" /></>}
          {snow && <path d="M17 24 q 15 -12 30 0 q -15 -4 -30 0Z" fill="#fff" />}
        </svg>
      );
    case 'tree':
    case 'cherry': {
      const c1 = type === 'cherry' ? (snow ? '#E9D4DE' : '#F5A3C0') : l1;
      const c2 = type === 'cherry' ? (snow ? '#D7BCC8' : '#E77FA5') : l2;
      if (stage === 0)
        return (
          <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
            <ellipse cx="32" cy="57" rx="10" ry="3" fill="rgba(0,0,0,.15)" /><ellipse cx="32" cy="55" rx="9" ry="3.5" fill="#8B5E3C" />
            <path d="M32 55 L32 38" stroke="#5E8C3A" strokeWidth="2.5" /><path d="M32 42 q -10 -2 -11 -10 q 9 0 11 10Z" fill={l1} /><path d="M32 40 q 9 -3 11 -11 q -9 1 -11 11Z" fill={l1} />
          </svg>
        );
      if (stage === 1)
        return (
          <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
            {shadow}
            <rect x="29" y="30" width="6" height="28" rx="2" fill="#8B5E3C" />
            <circle cx="32" cy="24" r="16" fill={c2} /><circle cx="28" cy="20" r="12" fill={c1} />
            {snow && <path d="M18 16 q 14 -14 28 0 q -14 -5 -28 0Z" fill="#fff" />}
          </svg>
        );
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          {shadow}
          <path d="M28 58 L29 26 L35 26 L36 58Z" fill="#7B5234" /><path d="M32 36 L22 26 M32 32 L42 22" stroke="#7B5234" strokeWidth="3" strokeLinecap="round" />
          <circle cx="18" cy="14" r="15" fill={c2} /><circle cx="46" cy="14" r="15" fill={c2} /><circle cx="32" cy="2" r="18" fill={c2} />
          <circle cx="22" cy="8" r="13" fill={c1} /><circle cx="40" cy="4" r="14" fill={c1} /><circle cx="31" cy="16" r="13" fill={c1} />
          <circle cx="26" cy="0" r="5" fill="#fff" opacity=".14" />
          {type === 'tree' && season === 'autumn' && <><circle cx="14" cy="20" r="2.5" fill="#C9652A" /><circle cx="48" cy="22" r="2.5" fill="#E58E3A" /></>}
          {type === 'cherry' && !snow && [[16, 10], [44, 8], [30, -6], [36, 18], [22, 20]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill="#fff" opacity=".8" />)}
          {snow && <path d="M10 2 q 22 -26 44 0 q -22 -8 -44 0Z" fill="#fff" />}
        </svg>
      );
    }
    case 'pine': {
      const s = stage === 0 ? 0.45 : stage === 1 ? 0.75 : 1;
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          {shadow}
          <g transform={`translate(32 58) scale(${s}) translate(-32 -58)`}>
            <rect x="29" y="46" width="6" height="12" fill="#6E4A30" />
            <path d="M32 -6 L54 22 L10 22Z" fill={season === 'autumn' ? '#3F8A55' : l2} />
            <path d="M32 6 L58 38 L6 38Z" fill={season === 'autumn' ? '#4A9A5F' : l1} />
            <path d="M32 20 L60 50 L4 50Z" fill={season === 'autumn' ? '#3F8A55' : l2} />
            {snow && <><path d="M32 -6 L40 5 L24 5Z" fill="#fff" /><path d="M20 22 L44 22 L40 18 L24 18Z" fill="#fff" opacity=".9" /><path d="M14 38 L50 38 L46 34 L18 34Z" fill="#fff" opacity=".9" /></>}
          </g>
        </svg>
      );
    }
    case 'lantern':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          <ellipse cx="32" cy="58" rx="9" ry="2.5" fill="rgba(0,0,0,.18)" />
          <circle cx="32" cy="12" r="16" fill="#FFD66B" opacity=".25" className="animate-breathe" />
          <rect x="30" y="20" width="4" height="38" fill="#3D3F45" /><rect x="25" y="56" width="14" height="3" rx="1" fill="#3D3F45" />
          <path d="M23 6 L41 6 L38 0 L26 0Z" fill="#3D3F45" /><rect x="24" y="6" width="16" height="15" rx="2" fill="#FFE29A" stroke="#3D3F45" strokeWidth="2.5" />
          <circle cx="32" cy="13.5" r="3" fill="#FFB938" />
        </svg>
      );
    case 'bench':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          <ellipse cx="32" cy="57" rx="26" ry="3" fill="rgba(0,0,0,.15)" />
          <rect x="6" y="18" width="52" height="6" rx="2" fill="#B57C46" /><rect x="6" y="27" width="52" height="6" rx="2" fill="#B57C46" />
          <rect x="4" y="38" width="56" height="7" rx="2" fill="#C98E55" />
          <rect x="9" y="44" width="5" height="13" fill="#4A4C52" /><rect x="50" y="44" width="5" height="13" fill="#4A4C52" />
          <rect x="9" y="16" width="4" height="24" fill="#4A4C52" /><rect x="51" y="16" width="4" height="24" fill="#4A4C52" />
          {snow && <rect x="4" y="36" width="56" height="3" rx="1.5" fill="#fff" />}
        </svg>
      );
    case 'pond':
      return (
        <svg viewBox="0 0 64 64">
          <ellipse cx="32" cy="34" rx="30" ry="24" fill="#8A7F6A" opacity=".5" />
          <ellipse cx="32" cy="33" rx="27" ry="21" fill={snow ? '#CFE6F2' : '#4FA3D9'} />
          <ellipse cx="26" cy="26" rx="12" ry="5" fill="#fff" opacity=".22" />
          {!snow && <><ellipse cx="42" cy="40" rx="6" ry="4" fill="#4FAE5A" /><circle cx="43" cy="38" r="2" fill="#F5A3C0" /><ellipse cx="20" cy="40" rx="4" ry="2.6" fill="#4FAE5A" /></>}
        </svg>
      );
    case 'fountain':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          <ellipse cx="32" cy="54" rx="30" ry="9" fill="#9E9A92" /><ellipse cx="32" cy="50" rx="30" ry="9" fill="#C9C4BA" />
          <ellipse cx="32" cy="50" rx="25" ry="6.5" fill={snow ? '#D8ECF5' : '#5BB3E6'} />
          <rect x="28" y="22" width="8" height="28" fill="#BDB7AC" /><ellipse cx="32" cy="22" rx="14" ry="4" fill="#C9C4BA" /><ellipse cx="32" cy="21" rx="11" ry="2.6" fill="#7CC5EE" />
          {!snow && <g className="animate-breathe"><path d="M32 18 q -10 -14 -16 2" stroke="#9AD6F7" strokeWidth="2.4" fill="none" /><path d="M32 18 q 10 -14 16 2" stroke="#9AD6F7" strokeWidth="2.4" fill="none" /><path d="M32 18 L32 4" stroke="#BFE6FB" strokeWidth="3" strokeLinecap="round" /></g>}
        </svg>
      );
    case 'house':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          <ellipse cx="32" cy="59" rx="30" ry="4" fill="rgba(0,0,0,.16)" />
          <rect x="6" y="22" width="52" height="36" fill="#F3E3C3" /><rect x="6" y="22" width="52" height="4" fill="#E2CDA5" />
          <path d="M0 26 L32 -6 L64 26Z" fill={snow ? '#F4F7FA' : '#D9534F'} /><path d="M0 26 L32 -6 L34 -4 L4 26Z" fill="#fff" opacity=".15" />
          <rect x="44" y="-2" width="7" height="14" fill="#8D6E63" />
          <rect x="26" y="36" width="12" height="22" rx="1.5" fill="#8D5B3C" /><circle cx="35" cy="48" r="1.2" fill="#F7C948" />
          <rect x="11" y="32" width="11" height="10" rx="1" fill="#9ED3F0" stroke="#8D5B3C" strokeWidth="2" /><rect x="42" y="32" width="11" height="10" rx="1" fill="#FFE29A" stroke="#8D5B3C" strokeWidth="2" />
        </svg>
      );
    case 'tower':
      return (
        <svg viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
          <ellipse cx="32" cy="59" rx="22" ry="4" fill="rgba(0,0,0,.18)" />
          <rect x="14" y="0" width="36" height="58" fill="#B7B1A7" />
          {[6, 18, 30, 42].map((y) => <rect key={y} x="14" y={y} width="36" height="1.5" fill="#9C968C" />)}
          <path d="M10 2 L10 -8 L16 -8 L16 -3 L22 -3 L22 -8 L28 -8 L28 -3 L36 -3 L36 -8 L42 -8 L42 -3 L48 -3 L48 -8 L54 -8 L54 2Z" fill="#A59F95" />
          <path d="M8 -8 L32 -34 L56 -8Z" fill={snow ? '#F4F7FA' : '#5B6CE8'} />
          <path d="M32 -34 L32 -46" stroke="#4A4C52" strokeWidth="2" /><path d="M32 -46 L44 -42 L32 -38Z" fill="#E5534B" />
          <rect x="26" y="40" width="12" height="18" rx="6" fill="#6E4A30" />
          <rect x="27" y="12" width="10" height="13" rx="5" fill="#FFE29A" stroke="#6E6A62" strokeWidth="2" />
        </svg>
      );
    default:
      return null;
  }
}
