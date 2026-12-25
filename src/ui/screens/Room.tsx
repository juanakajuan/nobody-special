import type { ComponentChildren } from 'preact';
import type { ShopId } from '../../meta/shop';

/**
 * The flat, drawn as an estate agent would photograph it. Bought things are solid, the rest are chalk outlines.
 * Wall and floor run on past the frame, so any shape of photo is filled without cutting the furniture.
 */
export function Room({ owned, at, onPick }: { owned: Partial<Record<ShopId, number>>; at: ShopId; onPick: (id: ShopId) => void }) {
  const thing = (id: ShopId, art: ComponentChildren) => (
    <g class={`thing ${(owned[id] ?? 0) > 0 ? 'have' : 'want'} ${id === at ? 'at' : ''}`} onClick={() => onPick(id)}><g>{art}</g></g>
  );
  return (
    <svg class="room" viewBox="0 0 960 560" role="img" aria-label="Your flat" preserveAspectRatio="xMidYMid meet">
      <rect x="-900" y="-900" width="2760" height="1200" fill="#2b7677" />
      <rect x="-900" y="300" width="2760" height="112" fill="#236364" />
      <rect x="-900" y="296" width="2760" height="7" fill="#1c1a33" />
      <rect x="-900" y="400" width="2760" height="900" fill="#d39a5e" />
      <rect x="-900" y="396" width="2760" height="12" fill="#f7efe0" />
      <path d="M-900 436H1860M-900 474H1860M-900 516H1860M90 408V436M330 408V436M600 408V436M210 436V474M470 436V474M760 436V474M60 474V516M390 474V516M650 474V516M880 474V516M240 516V560M540 516V560M800 516V560M-900 560H1860M-900 606H1860M-900 654H1860M130 560V606M420 560V606M720 560V606M300 606V654M610 606V654" stroke="#b97f45" stroke-width="3" fill="none" />

      {/* window: always there, always somebody else's lights */}
      <rect x="372" y="78" width="176" height="180" fill="#f7efe0" />
      <rect x="384" y="90" width="152" height="156" fill="#1c1a33" />
      <path d="M384 246V176H416V150H452V190H478V136H510V200H536V246Z" fill="#35325a" />
      <path d="M392 188h8v9h-8zM424 164h8v9h-8zM438 180h8v9h-8zM484 150h8v9h-8zM498 168h8v9h-8zM484 206h8v9h-8zM424 212h8v9h-8zM516 214h8v9h-8z" fill="#ffc83d" />
      <circle cx="506" cy="112" r="10" fill="#f7efe0" />
      <path d="M460 90V246M384 164H536" stroke="#f7efe0" stroke-width="8" />
      <rect x="360" y="254" width="200" height="14" fill="#d9ccb4" />
      {/* door */}
      <rect x="826" y="126" width="108" height="276" fill="#1c1a33" />
      <rect x="834" y="134" width="92" height="268" fill="#a5553a" />
      <path d="M846 150h68v84h-68zM846 252h68v130h-68z" fill="#8c4430" />
      <circle cx="846" cy="272" r="6" fill="#ffc83d" />
      {/* bare bulb */}
      <path d="M250 -900V44" stroke="#1c1a33" stroke-width="4" /><path d="M240 44h20v12h-20z" fill="#1c1a33" /><circle cx="250" cy="68" r="14" fill="#ffe7a0" />

      {thing('curtains', <>
        <path d="M352 66h54c2 60-14 120-30 206h-28z" fill="#f2542d" /><path d="M568 66h-54c-2 60 14 120 30 206h28z" fill="#f2542d" />
        <path d="M368 72c-2 70-6 130-10 194M388 72c-2 60-10 120-20 180M552 72c2 70 6 130 10 194M532 72c2 60 10 120 20 180" stroke="#a5310f" stroke-width="4" fill="none" />
        <path d="M338 58H582" stroke="#1c1a33" stroke-width="8" stroke-linecap="round" />
      </>)}
      {thing('radiator', <>
        <path d="M388 306h144a8 8 0 0 1 8 8v72a8 8 0 0 1-8 8H388a8 8 0 0 1-8-8v-72a8 8 0 0 1 8-8z" fill="#f7efe0" />
        <path d="M402 314V386M422 314V386M442 314V386M462 314V386M482 314V386M502 314V386M520 314V386" stroke="#b9ad98" stroke-width="6" />
        <path d="M376 384v18M532 394v8" stroke="#8f93a8" stroke-width="6" />
      </>)}
      {thing('mattress', <>
        <path d="M28 268h26v164H28zM300 330h18v102h-18z" fill="#7c4a2d" />
        <path d="M44 344h264a10 10 0 0 1 10 10v44H44z" fill="#fffbf2" />
        <path d="M150 336h158a12 12 0 0 1 12 12v52H150z" fill="#ffc83d" /><path d="M150 336h22v64h-22z" fill="#f7efe0" />
        <path d="M58 318h70a14 14 0 0 1 14 14v14H54v-20a8 8 0 0 1 4-8z" fill="#cfe2d4" />
        <path d="M44 400h268v12H44z" fill="#5b341e" />
      </>)}
      {thing('desk', <>
        <path d="M328 338h46v64h-46z" fill="#7c4a2d" /><path d="M334 348h34v18h-34z" fill="#94603d" />
        <path d="M344 338h16v-6h-16zM350 332v-26h4v26z" fill="#1c1a33" /><path d="M338 306l8-24h14l8 24z" fill="#f2542d" />
      </>)}
      {thing('plasters', <>
        <path d="M64 196h84v44H64z" fill="#fffbf2" /><path d="M64 196h84v10H64z" fill="#f2542d" /><path d="M100 212h12v8h8v12h-8v8h-12v-8h-8v-12h8z" fill="#f2542d" />
      </>)}
      {thing('jar', <>
        <path d="M172 194h36v8h-36z" fill="#8f93a8" /><path d="M168 202h44v38h-44z" fill="#cfe2d4" /><path d="M168 220h44v20h-44z" fill="#ffc83d" /><path d="M176 210h28v14h-28z" fill="#fffbf2" />
      </>)}
      <path d="M46 240h186v10H46zM62 250h10v16H62zM206 250h10v16h-10z" fill="#7c4a2d" />
      {thing('calendar', <>
        <path d="M272 122h64v84h-64z" fill="#fffbf2" /><path d="M272 122h64v24h-64z" fill="#f2542d" />
        <path d="M280 156h9v8h-9zM294 156h9v8h-9zM308 156h9v8h-9zM322 156h9v8h-9zM280 171h9v8h-9zM294 171h9v8h-9zM308 171h9v8h-9zM322 171h9v8h-9zM280 186h9v8h-9zM294 186h9v8h-9z" fill="#35325a" />
        <path d="M304 110v12" stroke="#1c1a33" stroke-width="4" />
      </>)}
      {thing('mirror', <>
        <ellipse cx="634" cy="182" rx="42" ry="64" fill="#7c4a2d" /><ellipse cx="634" cy="182" rx="33" ry="55" fill="#cfe2d4" /><path d="M614 196l30-50 10 4-32 56z" fill="#fffbf2" />
      </>)}
      <path d="M572 310h134v12H572z" fill="#5b341e" /><path d="M580 322h118v80H580z" fill="#7c4a2d" /><path d="M588 332h48v60h-48zM642 332h48v60h-48z" fill="#94603d" />
      {thing('kettle', <>
        <path d="M590 270h40l6 40h-52z" fill="#8f93a8" /><path d="M632 280l18-10 4 6-20 18z" fill="#8f93a8" /><path d="M588 270c0-22 42-22 42 0" fill="none" stroke="#1c1a33" stroke-width="7" /><path d="M582 304h56v7h-56z" fill="#1c1a33" />
      </>)}
      {thing('answerphone', <>
        <path d="M656 288h44v22h-44z" fill="#35325a" /><path d="M652 278h26v12h-26z" fill="#1c1a33" /><circle cx="690" cy="298" r="5" fill="#f2542d" /><path d="M660 296h18v7h-18z" fill="#cfe2d4" />
      </>)}
      {thing('wardrobe', <>
        <path d="M718 126h96v272h-96z" fill="#94603d" /><path d="M712 116h108v14H712z" fill="#5b341e" /><path d="M726 140h36v196h-36zM770 140h36v196h-36z" fill="#7c4a2d" /><path d="M726 346h80v40h-80z" fill="#7c4a2d" />
        <path d="M755 236h6v22h-6zM771 236h6v22h-6z" fill="#ffc83d" /><path d="M722 398h12v10h-12zM798 398h12v10h-12z" fill="#5b341e" />
      </>)}
      {thing('horseshoe', <path d="M862 104c-12-46 48-46 36 0h-10c8-32-24-32-16 0z" fill="#ffc83d" stroke="#1c1a33" stroke-width="3" />)}
      {thing('doormat', <>
        <path d="M822 420h118l12 30H808z" fill="#6f7f3c" /><path d="M836 427h92l5 16H829z" fill="none" stroke="#f7efe0" stroke-width="4" />
      </>)}
      {thing('trainers', <>
        <path d="M838 494c10 2 14-6 20-6 8 8 18 8 28 12 6 2 6 12 4 14h-52z" fill="#f2542d" /><path d="M836 512h56v7h-56z" fill="#fffbf2" /><path d="M862 498l8 6M870 496l8 6" stroke="#fffbf2" stroke-width="3" />
        <path d="M884 474c10 2 14-6 20-6 8 8 18 8 28 12 6 2 6 12 4 14h-52z" fill="#f2542d" /><path d="M882 492h56v7h-56z" fill="#fffbf2" />
      </>)}
      {thing('hoover', <>
        <path d="M560 520c-26 0-40-10-40-28s18-30 44-30 44 12 44 32-20 26-48 26z" fill="#1f8a8a" /><circle cx="552" cy="516" r="12" fill="#1c1a33" /><circle cx="596" cy="512" r="9" fill="#1c1a33" /><path d="M546 474h38v10h-38z" fill="#ffc83d" />
        <path d="M526 484c-46-46-60 10-74 34" fill="none" stroke="#1c1a33" stroke-width="8" /><path d="M430 516h44v12h-44z" fill="#1c1a33" />
      </>)}
      {thing('shredder', <>
        <path d="M668 452h74l-6 70h-62z" fill="#35325a" /><path d="M660 438h90v18h-90z" fill="#1c1a33" /><path d="M682 410h46v30h-46z" fill="#fffbf2" /><path d="M688 418h32M688 426h24" stroke="#8f93a8" stroke-width="3" />
        <path d="M684 474v34M694 474v40M704 474v30M714 474v40M724 474v32" stroke="#f7efe0" stroke-width="4" />
      </>)}
      {thing('dumbbells', <>
        <path d="M96 500h96v10H96z" fill="#8f93a8" /><path d="M84 480h18v50H84zM186 480h18v50h-18z" fill="#1c1a33" /><path d="M74 488h12v34H74zM202 488h12v34h-12z" fill="#35325a" />
        <path d="M236 470h70v8h-70z" fill="#8f93a8" /><path d="M228 456h14v36h-14zM300 456h14v36h-14z" fill="#1c1a33" />
      </>)}
      {thing('spareroom', <>
        <circle cx="766" cy="62" r="30" fill="#fffbf2" /><circle cx="766" cy="62" r="19" fill="#e6dcc8" /><path d="M754 56h24M754 62h24M754 68h24" stroke="#8f93a8" stroke-width="3" /><circle cx="786" cy="44" r="4.5" fill="#f2542d" />
      </>)}
    </svg>
  );
}
