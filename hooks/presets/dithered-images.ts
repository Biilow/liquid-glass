import { H, W, scene } from './svg'
import type { Preset } from './types'

// A lake under a dusk sky, for the shader to break into a few flat tones. Drawn 1344 by 752, laid a little larger to fill the scene.
const ART =
  "<defs><linearGradient id=\"sky-grad\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"560\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#a87ad2\"/><stop offset=\".43\" stop-color=\"#d78acf\"/><stop offset=\".75\" stop-color=\"#f99fb8\"/><stop offset=\"1\" stop-color=\"#ffc49e\"/></linearGradient><linearGradient id=\"moon-grad\" x1=\"924\" y1=\"330\" x2=\"975\" y2=\"538\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#ffeedc\"/><stop offset=\"1\" stop-color=\"#ffe8b5\"/></linearGradient><linearGradient id=\"far-grad\" x1=\"0\" y1=\"393\" x2=\"0\" y2=\"552\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#bb8bdb\"/><stop offset=\"1\" stop-color=\"#c38bd4\"/></linearGradient><linearGradient id=\"middle-grad\" x1=\"565\" y1=\"380\" x2=\"630\" y2=\"555\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#9062be\"/><stop offset=\"1\" stop-color=\"#a16bc1\"/></linearGradient><linearGradient id=\"near-grad\" x1=\"0\" y1=\"473\" x2=\"0\" y2=\"558\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#72469f\"/><stop offset=\"1\" stop-color=\"#674098\"/></linearGradient><linearGradient id=\"water-grad\" x1=\"0\" y1=\"557\" x2=\"0\" y2=\"752\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#9a62b3\"/><stop offset=\".27\" stop-color=\"#cd85b7\"/><stop offset=\".56\" stop-color=\"#c27bb6\"/><stop offset=\"1\" stop-color=\"#9160b3\"/></linearGradient><radialGradient id=\"water-warmth\" cx=\".701\" cy=\".12\" r=\".66\" gradientTransform=\"translate(0 .052) scale(1 .57)\"><stop stop-color=\"#ffb5a3\"/><stop offset=\".42\" stop-color=\"#f39aae\" stop-opacity=\".8\"/><stop offset=\"1\" stop-color=\"#ed9ab8\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"reflection-grad\" cx=\".5\" cy=\"0\" r=\"1\" gradientTransform=\"translate(0 0) scale(1 1)\"><stop stop-color=\"#ffe9b1\"/><stop offset=\".28\" stop-color=\"#ffdda8\"/><stop offset=\".58\" stop-color=\"#ffb19d\" stop-opacity=\".92\"/><stop offset=\"1\" stop-color=\"#ffb09f\" stop-opacity=\"0\"/></radialGradient><linearGradient id=\"pine-grad\" x1=\"0\" y1=\"172\" x2=\"245\" y2=\"752\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#432568\"/><stop offset=\"1\" stop-color=\"#3c2368\"/></linearGradient></defs><g id=\"sky\"><rect width=\"1344\" height=\"752\" fill=\"url(#sky-grad)\"/><circle cx=\"950.5\" cy=\"437.5\" r=\"107.5\" fill=\"url(#moon-grad)\"/></g><g id=\"mountains\"><path d=\"M0 409 C39 390 72 423 109 436 C140 446 167 445 203 436 C239 428 269 410 286 412 C303 413 323 429 350 435 C414 451 473 452 523 446 C561 443 581 427 602 429 C625 432 671 460 689 464 C705 463 718 455 732 461 C763 474 794 490 816 493 C838 492 863 507 892 510 L946 529 C977 517 1007 495 1025 488 C1040 482 1063 495 1079 493 C1100 488 1105 480 1126 479 C1154 471 1186 454 1210 447 C1234 439 1253 455 1283 459 C1300 458 1325 450 1344 444 L1344 571 L0 571Z\" fill=\"url(#far-grad)\"/><path d=\"M0 473 C46 458 72 463 107 467 C144 478 189 465 219 455 C273 444 321 423 361 400 C379 390 393 380 401 382 C411 381 427 396 448 407 C501 438 557 458 598 469 C623 474 641 475 668 485 C695 494 715 501 735 504 C767 508 789 495 816 496 C825 507 836 511 853 516 C884 522 915 531 940 531 C981 529 1015 516 1047 509 C1080 501 1104 510 1143 515 L1344 519 L1344 564 L0 564Z\" fill=\"url(#middle-grad)\"/><path d=\"M401 382 C407 400 418 416 439 431 C422 423 409 416 400 408 C397 397 396 390 401 382Z\" fill=\"#a478cb\" opacity=\".33\"/><path d=\"M0 498 C51 480 85 473 115 479 C159 483 185 489 218 496 C261 505 296 484 329 478 C355 473 388 483 411 486 C446 493 472 509 501 506 C527 503 543 498 566 504 C603 512 628 526 662 525 C703 525 727 512 763 514 C803 514 841 528 881 535 C916 542 939 547 965 548 C1014 544 1058 534 1097 526 C1140 517 1172 500 1215 495 C1259 488 1281 493 1314 483 L1344 474 L1344 565 L0 565Z\" fill=\"url(#near-grad)\"/></g><g id=\"lake\"><rect y=\"557\" width=\"1344\" height=\"195\" fill=\"url(#water-grad)\"/><rect y=\"557\" width=\"1344\" height=\"195\" fill=\"url(#water-warmth)\"/><ellipse cx=\"949\" cy=\"560\" rx=\"183\" ry=\"245\" fill=\"url(#reflection-grad)\"/></g><g id=\"foreground\" fill=\"url(#pine-grad)\"><path id=\"left-pine\" d=\"M70 169 C66 200 61 218 42 233 C49 233 56 230 61 225 C53 244 43 257 28 264 C38 270 49 264 56 259 C43 285 26 303 7 311 C20 319 39 310 51 303 C38 329 20 346 0 354 L0 361 C14 366 33 359 44 352 C32 375 16 390 0 397 L0 408 L20 396 C14 409 5 416 0 419 L0 427 C14 431 28 423 40 415 C28 439 15 456 0 466 L0 591 L56 607 L59 563 C46 575 33 579 20 582 C42 595 63 593 73 580 C85 595 104 603 124 601 C112 591 104 582 98 572 C116 587 132 591 151 587 C129 573 116 557 106 541 C122 552 135 554 149 551 C127 535 116 521 110 506 C126 519 139 522 151 517 C131 501 117 484 111 468 C126 479 140 480 154 474 C127 459 111 438 99 415 C122 428 143 432 164 424 C130 411 111 380 96 355 C115 368 136 371 149 362 C121 352 99 325 88 304 C102 315 120 320 133 312 C112 305 92 278 83 259 C94 267 103 270 112 265 C96 256 85 242 78 225 C85 231 90 233 97 234 C80 218 74 197 70 169Z\"/><path d=\"M58 550 L78 551 L82 620 L56 612Z\"/><path id=\"middle-pine\" d=\"M181 368 C178 390 174 401 165 408 C170 409 174 407 177 404 C172 416 166 422 157 427 C164 431 173 429 177 425 C169 439 159 451 145 456 C154 461 164 457 171 453 C164 470 153 481 140 487 C150 492 160 489 167 484 C158 503 148 514 134 522 C143 527 154 524 165 517 C155 534 143 549 131 554 C140 560 149 557 158 553 C147 571 135 584 119 591 C134 597 148 592 159 586 C148 600 140 607 129 611 C147 615 164 608 175 599 L174 636 L188 641 L184 599 C199 609 216 614 235 610 C218 601 209 592 201 580 C215 588 228 588 241 583 C224 573 213 561 205 548 C217 555 228 555 241 551 C221 540 211 528 204 515 C214 522 225 525 235 520 C217 510 204 496 196 481 C208 491 219 491 227 487 C213 480 202 467 195 453 C203 459 209 460 216 456 C203 450 197 439 191 426 C198 431 203 431 207 428 C196 422 191 414 187 404 C190 407 193 409 197 409 C188 400 183 386 181 368Z\"/><path id=\"small-pine\" d=\"M266 506 C263 518 261 526 255 530 L262 528 C259 535 254 539 248 542 C254 544 259 542 262 540 C258 549 252 554 245 558 C251 561 257 558 261 556 C255 568 248 574 239 578 C247 582 254 579 260 575 C253 587 245 593 234 597 C244 602 253 598 260 594 C255 606 247 615 237 620 C245 624 253 622 260 617 C252 630 242 639 229 645 C238 649 252 646 263 640 L263 670 L271 672 L270 646 C283 653 295 657 309 654 C293 645 284 635 278 624 C287 630 296 632 305 627 C291 621 284 610 277 597 C284 602 294 602 300 598 C288 592 282 582 276 571 C282 577 288 579 295 575 C284 570 278 563 274 554 C279 559 284 559 289 557 C280 552 274 546 272 539 L280 541 C272 534 270 528 270 526 L276 530 C269 523 268 514 266 506Z\"/><path id=\"shore\" d=\"M0 578 C46 589 86 606 127 618 C184 634 219 649 263 663 C307 677 333 679 378 691 C425 702 444 718 480 727 C521 739 560 737 602 744 C620 746 636 749 650 752 L0 752Z\"/></g>"

export const ditheredImages: Preset = {
  id: 'dithered-images',
  name: 'Dithered images',
  kind: 'shader',
  roles: { accent: '#6a5fd0', danger: '#c2413a', success: '#3f8a6a', warning: '#b5771a', pro: '#a04fb0' },
  light: {
    'surface-0': '#e6e3f1',
    'surface-1': '#edebf6',
    'surface-2': '#f6f5fb',
    'text-primary': '#201d33',
    'text-secondary': '#474361',
    'text-muted': '#5f5b7a',
  },
  dark: {
    'surface-0': '#12101f',
    'surface-1': '#181628',
    'surface-2': '#1f1c32',
    'surface-3': '#26223c',
    'text-primary': '#edebf9',
    'text-secondary': '#c6c2de',
    'text-muted': '#a09cbd',
  },
  minOpacity: 0.6,
  svg: motion =>
    scene({
      motion,
      defs: motion === 'still' ? '<pattern id="check" width="6" height="6" patternUnits="userSpaceOnUse"><rect class="ink" width="3" height="3"/><rect class="ink" x="3" y="3" width="3" height="3"/></pattern>' : '',
      style:
        '.night{fill:#4b3f8c;opacity:0;mix-blend-mode:multiply}.ink{fill:#2a2350;opacity:0.14}' +
        '@media (prefers-color-scheme: dark){.night{opacity:1}.ink{fill:#ffffff;opacity:0.08}}',
      body:
        `<g transform="translate(-94 0) scale(1.33)">${ART}</g><rect class="night" width="${W}" height="${H}"/>` +
        (motion === 'still' ? `<rect width="${W}" height="${H}" fill="url(#check)"/>` : ''),
    }),
}
