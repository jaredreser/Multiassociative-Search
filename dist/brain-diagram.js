// Lateral schematic inspired by the silhouette and assembly notation in
// AIThought.com figure 25. Anterior is left; posterior is right.
// The locations below illustrate distributed representations, not a brain atlas.
export const CEREBRUM = `M100 383
 C98 359 111 337 110 314 C112 285 124 262 141 248
 C144 229 158 209 174 201 C185 180 205 165 226 156
 C244 140 264 133 284 131 C310 116 337 111 360 109
 C387 99 416 96 441 100 C465 96 485 104 504 113
 C528 111 551 119 565 130 C589 128 609 141 625 150
 C652 152 672 168 688 187 C706 198 717 218 727 235
 C746 252 754 274 763 293 C781 310 784 332 781 351
 C793 371 795 393 787 409 C792 432 786 451 774 467
 C754 473 730 477 708 475 C697 484 681 483 670 478
 C658 489 642 488 632 482 C618 501 599 501 585 492
 C571 510 553 516 533 521 C512 535 489 531 469 540
 C452 546 437 555 419 555 C403 554 392 550 382 544
 C365 553 347 553 331 548 C306 552 286 548 273 534
 C254 526 246 509 240 495 C227 486 224 469 226 451
 C203 451 180 447 164 434 C144 436 127 419 117 406
 C107 402 103 393 100 383Z`;

const CEREBELLUM = `M532 503 C570 490 611 474 654 470
 C683 466 711 479 723 500 C736 520 732 548 719 568
 C705 593 681 612 653 621 C622 632 588 625 565 607
 C544 592 528 570 525 546 C520 529 522 514 532 503Z`;

const STEM = `M486 510 C495 522 507 532 526 538
 C526 556 532 568 543 582 C556 600 561 618 568 639
 L529 647 C524 629 514 614 503 599 C492 585 489 573 491 559
 C473 553 459 545 455 533Z`;

const SULCI = [
  // Lateral fissure and temporal contour are the strongest interior landmarks.
  'M226 451C228 427 242 411 260 397C280 382 287 366 313 358',
  'M242 468C240 494 252 513 273 527',
  'M310 514C307 533 320 539 333 541M318 529L341 528',
  'M370 484C377 501 370 512 357 517M372 505C399 498 411 512 432 506C449 500 462 511 476 500',
  'M479 515C493 517 507 523 519 517',
  // Sparse branching sulci leave room for the assemblies, as in the source.
  'M122 356C126 370 129 378 140 379M153 350C140 360 139 373 140 389C138 405 142 417 150 426',
  'M133 294C136 279 148 268 158 258C169 246 179 248 178 267',
  'M173 215C188 205 198 194 208 182C219 172 230 171 239 167M186 203C207 199 221 209 235 201',
  'M269 157C290 150 305 153 319 148C330 146 340 137 347 130M302 150L284 144',
  'M414 124C435 129 445 135 451 144C462 139 471 135 477 126',
  'M586 185C590 198 594 208 587 222M591 201C609 202 623 192 631 180M615 197C629 199 637 214 651 215L665 215',
  'M753 322C762 337 764 351 759 367',
  'M771 390C777 403 770 411 764 416L775 432',
  'M758 449C765 435 764 427 770 421',
  'M175 425C189 431 196 434 207 434M211 438L219 447',
  'M557 472C555 486 561 492 573 494',
];

// Six assemblies for each of the four concepts, interleaved across cortex.
export const ASSEMBLY_POSITIONS = [
  [[175,308],[329,190],[585,219],[701,379],[352,515],[472,382]],
  [[232,236],[481,170],[656,296],[556,410],[291,471],[183,383]],
  [[305,309],[541,276],[714,433],[428,431],[283,400],[410,260]],
  [[372,357],[532,481],[626,365],[239,340],[387,145],[492,245]],
];

export const ENSEMBLE_POSITIONS = [[206,288],[355,220],[626,279],[552,438]];
export const LABEL_POSITIONS = [[207,269],[355,223],[621,269],[443,487]];
export const CONVERGENCE_POSITION = [452,321];

export function diagramAnatomy() {
  const folia = Array.from({length:13},(_,i)=>{
    const y=489+i*9;
    return `<path d="M516 ${y+38}C557 ${y+37} 575 ${y+11} 618 ${y-6}S689 ${y-6} 728 ${y+14}"/>`;
  }).join('');
  return `<defs>
    <linearGradient id="cortex-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#666"/><stop offset="1" stop-color="#272727"/></linearGradient>
    <linearGradient id="hindbrain-fill" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#444"/><stop offset="1" stop-color="#222"/></linearGradient>
    <clipPath id="cortex-clip"><path d="${CEREBRUM}"/></clipPath>
    <clipPath id="cerebellum-clip"><path d="${CEREBELLUM}"/></clipPath>
  </defs>
  <g class="fallback-cortex" stroke-linecap="round" stroke-linejoin="round">
    <path d="${STEM}" fill="url(#hindbrain-fill)" stroke="#aaa" stroke-width="2"/>
    <path d="M493 558C508 562 518 560 526 553M517 585C531 581 534 578 535 574" fill="none" stroke="#777" stroke-width="1.7"/>
    <path d="${CEREBELLUM}" fill="url(#hindbrain-fill)" stroke="#c8c8c8" stroke-width="2.2"/>
    <g clip-path="url(#cerebellum-clip)" fill="none" stroke="#9b9b9b" stroke-width="1.5">${folia}</g>
    <path d="${CEREBRUM}" fill="url(#cortex-fill)" stroke="#e2e2e2" stroke-width="2.4"/>
    <g fill="none" stroke="#b3b3b3" stroke-width="2">${SULCI.map(d=>`<path d="${d}"/>`).join('')}</g>
  </g>`;
}
