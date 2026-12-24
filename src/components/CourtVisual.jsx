// Quarter beats of the five-second ball path. Each receiver returns to
// the pass endpoint as the ball arrives, then moves back into space.
const basketball = [
  [[68,72], [83,89], [94,66], [83,89]],
  [[98,168], [115,183], [110,155], [110,155]],
  [[147,67], [162,52], [182,41], [147,67]],
  [[219,115], [197,119], [207,136], [219,115]],
  [[266,78], [276,55], [249,87], [266,78]],
  [[138,126], [155,114], [146,144], [138,126]],
  [[198,72], [192,56], [216,70], [198,72]],
  [[236,164], [220,178], [242,147], [236,164]],
  [[281,113], [293,90], [277,131], [281,113]],
  [[326,79], [316,54], [325,102], [326,79]],
];
const singles = [
  [[16,159], [32,128], [22,106], [32,128]],
  [[354,111], [346,84], [365,56], [346,84]],
];

const position = ([x, y]) => `translate(${x}px, ${y}px)`;

function HalfCourt() {
  return (
    <g>
      <path d="M0 76H76V144H0M0 12H45A107 107 0 0 1 45 208H0" />
      <circle cx="76" cy="110" r="24" />
      <path d="M17 97V123M24 94A16 16 0 0 1 24 126" />
      <circle cx="24" cy="110" r="5" strokeWidth="2.5" />
    </g>
  );
}

export default function CourtVisual({ tennis }) {
  const route = tennis ? 'M16 159Q166 36 365 56Q236 184 16 159' : 'M68 72Q114 38 162 52Q206 105 207 136Q151 166 110 155Q54 124 68 72';
  return (
    <svg className="sport-court" viewBox="-18 -18 416 256" aria-hidden="true">
      <defs>
        <linearGradient id={tennis ? 'hardcourt' : 'hardwood'} x2="1" y2="1">
          <stop stopColor={tennis ? '#126761' : '#92452b'} />
          <stop offset="1" stopColor={tennis ? '#103b4a' : '#492235'} />
        </linearGradient>
      </defs>
      <rect x="-16" y="-16" width="412" height="252" rx="12" fill={tennis ? 'url(#hardcourt)' : 'url(#hardwood)'} />
      <g fill="none" stroke="#fff4d9" strokeWidth="1.6" strokeOpacity=".65">
        <rect width="380" height="220" />
        {tennis ? <>
          <path d="M0 27H380M0 193H380M88 27V193M292 27V193M88 110H292" />
          <path d="M190 -8V228" strokeWidth="4" strokeDasharray="2 1" />
        </> : <>
          <HalfCourt />
          <g transform="translate(380 220) rotate(180)"><HalfCourt /></g>
          <circle cx="190" cy="110" r="25" />
          <path d="M190 0V220" />
        </>}
      </g>
      <path d={route} fill="none" stroke="#fff8de" strokeWidth="2" strokeDasharray="4 5" opacity=".75" />
      {(tennis ? singles : basketball).map(([start, first, second, third], i) => (
        <g key={i} className="court-player" style={{
          '--start': position(start),
          '--first': position(first),
          '--second': position(second),
          '--third': position(third),
        }}>
          <circle r="13" fill="#101924" opacity=".24" />
          <circle r="8.5" stroke="#fffbf4" strokeWidth="2" fill={i < (tennis ? 1 : 5) ? '#f4f1e9' : '#3476dc'} />
        </g>
      ))}
      <g className="court-ball" style={{offsetPath: `path("${route}")`}}>
        <circle r="16" fill={tennis ? '#dfff55' : '#ff963e'} opacity=".28" />
        <circle r="6.5" stroke="#fff" strokeWidth="1.6" fill={tennis ? '#ddff48' : '#ff8524'} />
      </g>
    </svg>
  );
}
