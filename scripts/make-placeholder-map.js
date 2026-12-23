import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const out = process.argv[2] ?? fileURLToPath(new URL('../public/images/garden-map.svg', import.meta.url))
const W = 1150, H = 1040

const smooth = (pts) => {
  let d = `M${pts[0].join(' ')}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1.map(Math.round).join(' ')} ${c2.map(Math.round).join(' ')} ${p2.join(' ')}`
  }
  return d
}

const boundary = [[180,232],[1130,2],[1148,385],[1016,975],[228,1000],[225,959],[0,966],[0,720],[62,487],[100,325]]

const loopNorth = [[134,452],[112,378],[128,344],[162,341],[219,344],[225,313],[247,294],[262,258],[300,253],[375,256],[437,256],[487,240],[525,231],[562,200],[590,180],[650,162],[687,181],[750,176],[812,166],[850,169],[912,144],[956,134],[1012,100],[1050,84],[1072,90],[1062,130],[1044,187],[1012,269],[987,312],[956,350],[925,412],[912,450],[919,519],[903,575],[887,594]]
const stairs = [[887,594],[862,602],[868,628],[842,634],[846,660],[822,668],[815,705],[800,781],[787,815]]
const loopSouth = [[787,815],[780,835],[762,850],[737,860],[700,875],[650,872],[587,862],[540,830],[450,762],[350,675],[312,642],[275,622],[262,600],[266,560],[252,510],[232,470],[226,455]]
const eastSpur = [[784,830],[812,825],[875,822],[905,830],[970,850]]
const teaSpur = [[700,875],[731,912],[756,956],[787,962],[822,948]]
const accessible = [[165,473],[219,494],[250,530],[266,575],[262,605],[290,630],[312,642],[350,675],[450,762],[540,830],[587,862],[650,872],[700,875],[731,912],[756,956],[787,962],[822,948]]
const accessibleEast = [[700,875],[737,860],[762,850],[784,832],[812,825],[875,822],[905,830],[970,850]]
const stream = [[481,150],[466,215],[459,262],[437,325],[431,400],[444,475],[494,562],[550,625],[587,706],[644,800],[694,850],[697,937],[700,1040]]
const road = [[0,505],[62,494],[160,462],[250,432],[340,390],[430,335],[470,312],[492,316],[500,350]]
const privateArea = [[512,306],[781,409],[687,647],[569,600],[469,444]]

const band = (x1, y1, x2, y2, w) => {
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, len = Math.hypot(x2 - x1, y2 - y1)
  return `<rect x="${x1}" y="${y1 - w / 2}" width="${len}" height="${w}" rx="${w / 2}" transform="rotate(${a.toFixed(1)} ${x1} ${y1})"/>`
}
const tree = ([x, y], r = 22) => `<g><rect x="${x - 3}" y="${y}" width="6" height="${r * 1.2}" fill="#6B4A2B"/><circle cx="${x}" cy="${y}" r="${r}" fill="#4F8A3C"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 2.2}" fill="#6FA84F"/></g>`
const stump = ([x, y]) => `<g><path d="M${x - 11} ${y + 14}h22l-3-22h-16z" fill="#8A5A34"/><ellipse cx="${x}" cy="${y - 8}" rx="8" ry="3.5" fill="#D9A877"/></g>`
const house = ([x, y], w, h, roof) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#F1E4D0"/><path d="M${x - 6} ${y + 2}L${x + w / 2} ${y - h * 0.7}L${x + w + 6} ${y + 2}Z" fill="${roof}"/><rect x="${x + w * 0.4}" y="${y + h * 0.45}" width="${w * 0.2}" height="${h * 0.55}" fill="#8A5A34"/></g>`
const label = (text, x, y, rot, size, fill) => `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" font-size="${size}" fill="${fill}" class="lbl">${text}</text>`

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <pattern id="canopy" width="90" height="90" patternUnits="userSpaceOnUse">
      <rect width="90" height="90" fill="#1F2E24"/>
      <circle cx="18" cy="20" r="16" fill="#25372B"/><circle cx="62" cy="14" r="12" fill="#1A2820"/>
      <circle cx="44" cy="52" r="18" fill="#243629"/><circle cx="80" cy="66" r="14" fill="#1B2A21"/>
      <circle cx="14" cy="74" r="12" fill="#26392C"/>
    </pattern>
    <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
      <line x1="0" y1="0" x2="0" y2="14" stroke="#FFFFFF" stroke-width="2" opacity="0.7"/>
    </pattern>
    <radialGradient id="wetland"><stop offset="0.55" stop-color="#4E8A3A" stop-opacity="0.75"/><stop offset="1" stop-color="#4E8A3A" stop-opacity="0"/></radialGradient>
    <style>.lbl{font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-weight:700;paint-order:stroke;stroke:#14201A;stroke-width:5px;stroke-linejoin:round}</style>
  </defs>

  <rect width="${W}" height="${H}" fill="#4A4744"/>
  <polygon points="${boundary.map((p) => p.join(',')).join(' ')}" fill="url(#canopy)"/>

  <g fill="#B08A63" opacity="0.4">
    ${band(270, 645, 545, 845, 70)}
    ${band(405, 640, 595, 770, 60)}
    ${band(440, 935, 700, 935, 50)}
    ${band(515, 205, 690, 135, 45)}
  </g>

  <ellipse cx="900" cy="670" rx="140" ry="110" fill="url(#wetland)"/>
  <polygon points="${privateArea.map((p) => p.join(',')).join(' ')}" fill="url(#hatch)" stroke="#FFFFFF" stroke-width="3"/>

  <path d="${smooth(road)}" fill="none" stroke="#6E7271" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${smooth(stream)}" fill="none" stroke="#2BA6E0" stroke-width="9" stroke-linecap="round"/>

  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${smooth(accessible)}" stroke="#E8622C" stroke-width="20"/>
    <path d="${smooth(accessibleEast)}" stroke="#E8622C" stroke-width="20"/>
    <path d="${smooth(loopNorth)}" stroke="#D7E04B" stroke-width="7"/>
    <path d="${smooth(loopSouth)}" stroke="#D7E04B" stroke-width="7"/>
    <path d="${smooth(eastSpur)}" stroke="#D7E04B" stroke-width="7"/>
    <path d="${smooth(teaSpur)}" stroke="#D7E04B" stroke-width="7"/>
    <path d="${smooth(stairs)}" stroke="#8A5A34" stroke-width="16"/>
    <path d="${smooth(stairs)}" stroke="#C99A6B" stroke-width="16" stroke-dasharray="4 6" stroke-linecap="butt"/>
  </g>

  <g>
    <rect x="418" y="238" width="86" height="24" rx="4" fill="#A86E3E"/>
    <path d="M418 250h86" stroke="#7A4E2A" stroke-width="3"/>
    <rect x="648" y="862" width="70" height="26" fill="#8A5A34" transform="rotate(4 683 875)"/>
    <path d="M652 858v-16M672 860v-16M692 861v-16M712 863v-16M650 846l66 5" stroke="#C99A6B" stroke-width="4" fill="none"/>
    <rect x="792" y="720" width="44" height="44" fill="#8A5A34"/>
    <path d="M792 731h44M792 742h44M792 753h44" stroke="#C99A6B" stroke-width="3"/>
  </g>

  <g>
    ${[[160,262,26],[300,205,30],[825,320,24],[1010,200,20],[960,560,18],[1080,620,18],[380,560,20],[120,620,22]].map(([x, y, r]) => tree([x, y], r)).join('')}
    ${[[205,300],[322,278],[578,140],[545,185],[548,258],[612,262],[408,662],[432,670],[1000,858],[475,925],[500,930]].map(stump).join('')}
    <g fill="#5C9A44"><circle cx="160" cy="590" r="16"/><circle cx="195" cy="580" r="16"/><circle cx="230" cy="600" r="16"/><circle cx="175" cy="625" r="16"/><circle cx="215" cy="635" r="16"/></g>
    <g fill="#D8453A"><circle cx="155" cy="585" r="3"/><circle cx="200" cy="575" r="3"/><circle cx="228" cy="605" r="3"/><circle cx="170" cy="628" r="3"/><circle cx="218" cy="632" r="3"/></g>
    <rect x="110" y="480" width="85" height="66" rx="3" fill="#BFD7DB" fill-opacity="0.55" stroke="#E6F0F2" stroke-width="3" transform="rotate(-8 152 513)"/>
    ${house([222, 388], 44, 36, '#D8453A')}
    <path d="M305 462L338 408L371 462Z" fill="#D8453A"/><rect x="318" y="440" width="40" height="24" fill="#F1E4D0"/>
    ${house([745, 905], 64, 40, '#4A3A46')}${house([812, 912], 62, 34, '#4A3A46')}
    <circle cx="757" cy="975" r="20" fill="#FFFFFF" stroke="#7DB548" stroke-width="4"/>
    <text x="757" y="982" font-size="17" text-anchor="middle" font-weight="700" fill="#1F2E24" font-family="sans-serif">WC</text>
    <rect x="74" y="392" width="20" height="34" fill="#6B4A2B"/><rect x="70" y="386" width="28" height="20" fill="#C8A96E"/>
    <text x="237" y="474" font-size="26" font-weight="800" fill="#D8453A" text-anchor="middle" font-family="sans-serif">E</text>
  </g>

  <g transform="translate(205 108)">
    <circle r="44" fill="none" stroke="#FFFFFF" stroke-width="5"/>
    <path d="M0-38L8-8L38 0L8 8L0 38L-8 8L-38 0L-8-8Z" fill="#FFFFFF"/>
    <path d="M8-8L38 0L8 8Z" fill="#E8622C"/>
    <text y="-54" class="lbl" font-size="24" fill="#FFFFFF" text-anchor="middle">O</text>
    <text y="76" class="lbl" font-size="24" fill="#FFFFFF" text-anchor="middle">E</text>
    <text x="-66" y="9" class="lbl" font-size="24" fill="#FFFFFF" text-anchor="middle">S</text>
    <text x="66" y="10" class="lbl" font-size="28" fill="#E8622C" text-anchor="middle">N</text>
  </g>

  ${label('Área privada', 560, 520, -35, 28, '#FFFFFF')}
  ${label('Arroyo', 615, 760, 45, 28, '#2BA6E0')}
  ${label('Humedal', 870, 730, -30, 26, '#FFFFFF')}
  ${label('Senda accesible', 318, 716, 37, 28, '#E8622C')}
  ${label('Invernadero', 105, 590, -25, 24, '#FFFFFF')}
  ${label('Frutales', 185, 680, -25, 24, '#FFFFFF')}
  ${label('Galpón', 275, 395, -25, 22, '#FFFFFF')}
  ${label('Casa del cuidador', 372, 450, -35, 22, '#FFFFFF')}
  ${label('Casa de té', 805, 1000, -18, 24, '#FFFFFF')}
  ${label('Evidencia histórica', 240, 805, 37, 20, '#D9B48A')}
  <text x="760" y="48" font-size="34" font-weight="800" fill="#FFFFFF" fill-opacity="0.35" text-anchor="middle" letter-spacing="8" font-family="sans-serif">PLACEHOLDER</text>
</svg>
`
writeFileSync(out, svg)
console.log(`✓ placeholder map written to ${out}`)
