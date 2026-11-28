import { H, W, focused, scene } from './svg'
import type { Preset } from './types'

const TILE = 30

// A sunset over the sea in big flat shapes, for the shader to cut into tiles. Drawn 1344 by 752, laid a little larger to fill the scene.
const ART =
  "<title>Tropical sunset over the sea</title><desc>A large golden setting sun, violet and pink sky, turquoise waves, a broad golden reflection, two deep teal palm silhouettes, and a small sailboat.</desc><g id=\"sky\"><rect width=\"1344\" height=\"475\" fill=\"#8970ed\"/><path d=\"M0 108C160 100 233 159 390 148C589 142 679 54 889 54C1095 49 1191 143 1344 113V475H0Z\" fill=\"#f75891\"/><path d=\"M0 325C168 391 291 339 440 321C651 293 814 251 1002 277C1151 294 1224 346 1344 335V475H0Z\" fill=\"#ff735f\"/></g><g id=\"sun\" fill=\"#ffbf08\"><path d=\"M361 475C373 322 498 200 655 200C811 200 936 321 947 475Z\"/></g><g id=\"sea\"><path d=\"M0 475H1344V752H0Z\" fill=\"#009692\"/><path d=\"M0 587C133 564 215 520 367 525C523 527 580 586 737 576C874 570 943 529 1045 547C1150 558 1215 598 1344 586V660C1193 644 1123 705 974 682C810 657 743 639 595 665C432 697 334 627 204 645C117 652 60 680 0 689Z\" fill=\"#08bfbd\"/><path d=\"M0 689C92 672 151 644 242 642C380 639 469 695 606 667C759 635 832 664 973 675C1130 688 1190 626 1344 632V752H0Z\" fill=\"#04a5a1\"/></g><path id=\"golden-reflection\" d=\"M573 477C528 478 488 480 486 486C480 498 570 498 568 512C565 526 477 530 439 542C397 555 405 566 444 577C480 587 521 591 515 605C507 622 434 630 380 644C290 667 228 696 201 752H1104C1073 702 1015 665 938 637C868 612 767 600 752 582C737 565 820 556 858 546C914 530 875 518 815 509C736 497 801 496 830 490C874 479 707 476 665 477Z\" fill=\"#ffbf08\"/><g id=\"sailboat\" fill=\"#075859\"><path d=\"M1038 455H1159L1144 475H1055Z\"/><path d=\"M1098 356V450H1054Z\"/><path d=\"M1107 379L1145 450H1107Z\"/><path d=\"M1096 443H1107V458H1096Z\"/></g><g id=\"left-palm\" fill=\"#075859\"><path d=\"M0 0H45C54 13 60 29 65 44C70 28 78 12 87 0H213L151 30C263 8 365 62 408 215C321 140 226 103 125 105C236 144 300 251 254 389C226 293 190 273 147 231C121 205 105 181 93 159C100 230 53 299 0 341V246L21 169L0 196Z\"/></g><g id=\"right-palm\" fill=\"#075859\"><path d=\"M1344 0H1274L1294 60C1228 -9 1148 -10 1074 32C1021 62 987 107 969 163C1051 100 1169 63 1230 87C1093 101 1017 203 1047 343C1081 258 1161 220 1210 184C1230 168 1249 152 1264 146C1196 219 1181 306 1226 396C1242 304 1295 260 1317 199C1323 237 1332 263 1344 289Z\"/></g>"

export const pixelMosaics: Preset = {
  id: 'pixel-mosaics',
  name: 'Pixel mosaics',
  kind: 'shader',
  roles: { accent: '#1f8a84', danger: '#c2413a', success: '#3f8a4a', warning: '#b5771a', pro: '#7a5cc0' },
  light: {
    'surface-0': '#e3ecec',
    'surface-1': '#ebf2f2',
    'surface-2': '#f5f9f9',
    'text-primary': '#172728',
    'text-secondary': '#3b4f50',
    'text-muted': '#536768',
  },
  dark: {
    'surface-0': '#101c1e',
    'surface-1': '#152426',
    'surface-2': '#1b2d2f',
    'surface-3': '#213638',
    'text-primary': '#e7f3f3',
    'text-secondary': '#bdd3d3',
    'text-muted': '#97b2b2',
  },
  minOpacity: 0.6,
  svg: (motion, _wash, focus) =>
    scene({
      motion,
      defs: motion === 'still' ? `<pattern id="tiles" width="${TILE * 2}" height="${TILE * 2}" patternUnits="userSpaceOnUse">` +
            `<rect width="${TILE}" height="${TILE}" fill="#ffffff" opacity="0.1"/><rect x="${TILE}" y="${TILE}" width="${TILE}" height="${TILE}" fill="#000000" opacity="0.07"/>` +
            `<path d="M0 0H${TILE * 2}M0 ${TILE}H${TILE * 2}M0 0V${TILE * 2}M${TILE} 0V${TILE * 2}" stroke="#000000" stroke-opacity="0.12" stroke-width="1.5"/></pattern>` : '',
      style:
        '.night{fill:#56608c;opacity:0;mix-blend-mode:multiply}' +
        '@media (prefers-color-scheme: dark){.night{opacity:1}}',
      body:
        `${focused(focus, `<g transform="translate(-94 0) scale(1.33)">${ART}</g>`)}<rect class="night" width="${W}" height="${H}"/>` +
        (motion === 'still' ? `<rect width="${W}" height="${H}" fill="url(#tiles)"/>` : ''),
    }),
}
