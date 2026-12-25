import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
function Tree({
  x,
  y,
  h,
  dark = false,
}: {
  x: number;
  y: number;
  h: number;
  dark?: boolean;
}) {
  return (
    <G transform={"translate(" + x + " " + y + ") scale(" + h / 100 + ")"}>
      <Path
        d="M0 -100 Q-21 -100 -25 -43 Q-26 -20 0 -16 Q28 -19 24 -47 Q17 -100 0 -100Z"
        fill={dark ? "#13576c" : "#3e9a8d"}
      />
      <Path
        d="M0 -100 Q17 -98 24 -47 Q28 -19 0 -16Z"
        fill={dark ? "#153e61" : "#247779"}
      />
      <Path
        d="M0 0V-78 M0 -38L13 -54 M0 -51L-11 -68"
        stroke="#142f56"
        strokeWidth="3"
        fill="none"
      />
    </G>
  );
}
export default function Campus() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 680 650"
      preserveAspectRatio="xMidYMax slice"
    >
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#b9dcff" />
          <Stop offset=".68" stopColor="#eaf5ff" />
          <Stop offset="1" stopColor="#ffe9b8" />
        </LinearGradient>
      </Defs>
      <Rect width="680" height="650" fill="url(#sky)" />
      <Circle cx="503" cy="251" r="96" fill="#fff6dd" opacity=".6" />
      <Circle cx="503" cy="251" r="74" fill="#ffda82" />
      {[
        [78, 209],
        [385, 152],
        [567, 282],
        [224, 317],
      ].map(([x, y]) => (
        <Path
          key={x}
          transform={"translate(" + x + " " + y + ")"}
          d="M-32 0 Q-30 -11 -11 -11 Q0 -43 38 -29 Q52 -24 56 -11 Q86 -13 89 0Z"
          fill="white"
          opacity=".83"
        />
      ))}
      {[
        [202, 241],
        [243, 218],
        [268, 252],
        [556, 128],
      ].map(([x, y]) => (
        <Path
          key={x}
          transform={"translate(" + x + " " + y + ")"}
          d="M0 0 Q8 -1 13 6Q18 -2 27 -3"
          stroke="#345b89"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <Path d="M0 329 Q125 286 257 394 T680 310V620H0Z" fill="#b0cee7" />
      <Path d="M0 389Q125 327 258 436T680 354V620H0Z" fill="#80b2cb" />
      {range(18).map((i) => (
        <Tree key={i} x={i * 42} h={92 + 37 * Math.sin(i * 8)} y={480} />
      ))}
      <Rect y="490" width="680" height="160" fill="#66b99e" />
      <Rect x="76" y="390" width="528" height="137" fill="#ffefcf" />
      <Rect x="76" y="389" width="528" height="12" fill="#e4c69e" />
      <Path d="M58 391L96 355H584L622 391Z" fill="#325899" />
      <Path d="M58 391H622" stroke="#172f5a" strokeWidth="9" />
      {[0, 1].map((side) => (
        <G key={side} x={side * 342 + 92}>
          {range(5).map((i) => (
            <G key={i} x={i * 31}>
              {[408, 461].map((y) => (
                <G key={y} y={y}>
                  <Rect width="20" height="37" fill="#224378" />
                  <Rect width="15" y="5" height="32" fill="#709dd0" />
                  <Path d="M10 0V37M0 14H20" stroke="#26406c" strokeWidth="2" />
                  <Rect x="-3" y="37" width="26" height="4" fill="white" />
                </G>
              ))}
            </G>
          ))}
        </G>
      ))}
      <Rect x="75" y="451" width="529" height="6" fill="white" />
      <Rect x="75" y="514" width="529" height="13" fill="#a88f7b" />
      <Path d="M340 283V216" stroke="#153c6b" strokeWidth="4" />
      <Path
        d="M342 216C365 207 371 230 403 216L403 247C373 261 365 238 342 247Z"
        fill="#ff805f"
      />
      <Rect x="298" y="291" width="84" height="92" fill="#fff7e7" />
      <Path d="M287 294L340 255L393 294Z" fill="#244985" />
      <Circle cx="340" cy="324" r="24" fill="#325483" />
      <Circle cx="340" cy="324" r="19" fill="white" />
      <Path
        d="M340 311V324L349 331"
        fill="none"
        stroke="#173362"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Rect x="242" y="389" width="196" height="141" fill="#dfbc90" />
      <Rect x="258" y="400" width="164" height="130" fill="#f9dfb4" />
      <Path d="M217 400L340 335L463 400Z" fill="#203e79" />
      <Path d="M228 402L340 344L452 402Z" fill="#fff9ec" />
      <Path d="M259 395L340 353L421 395Z" fill="#f2cf9a" />
      <Circle cx="340" cy="378" r="9" fill="#f9a94f" />
      <Path d="M304 530V455A36 36 0 0 1 376 455V530" fill="#15365c" />
      <Path d="M312 530V457A28 28 0 0 1 368 457V530" fill="#4478b3" />
      <Path d="M340 429V530M311 458H369" stroke="#173662" strokeWidth="6" />
      {[245, 277, 389, 421].map((x) => (
        <G key={x} x={x}>
          <Rect width="15" y="409" height="119" fill="#fff8e8" />
          <Rect x="-3" width="21" y="409" height="9" fill="#fff" />
          <Rect x="-3" width="21" y="520" height="9" fill="#fff" />
        </G>
      ))}
      <Rect x="228" y="400" width="224" height="10" fill="#fff" />
      <Path d="M238 529H442L614 650H66Z" fill="#f9e5c7" />
      {range(4).map((i) => (
        <Rect
          key={i}
          x={228 - i * 8}
          y={528 + i * 8}
          width={224 + i * 16}
          height="6"
          fill="#b3a69d"
        />
      ))}
      {[16, 66, 137, 552, 632, 678].map((x, i) => (
        <Tree
          key={x}
          x={x}
          y={562 + (i % 2) * 20}
          h={[283, 211, 148, 165, 261, 205][i]}
          dark={i % 2 === 0}
        />
      ))}
      <Path
        d="M0 586 Q35 507 85 548Q123 503 158 558Q190 543 207 575L0 650ZM680 565Q630 512 594 551Q546 513 517 554Q491 532 475 578L680 650Z"
        fill="#217d78"
      />
      <Path
        d="M0 570L280 568L122 650H0ZM680 570L400 568L558 650H680Z"
        fill="#479e88"
      />
      <Path
        d="M0 584Q17 545 56 577Q97 554 145 609Q166 593 210 650H0ZM680 578Q661 540 607 590Q556 556 519 615Q490 601 475 650H680Z"
        fill="#14395a"
      />
      {range(32).map((i) => (
        <Circle
          key={i}
          cx={(i % 2 ? 516 : 5) + i * 5}
          cy={628 + 13 * Math.sin(i * 4)}
          r={(i % 3) + 1}
          fill="#ffe5a1"
        />
      ))}
    </Svg>
  );
}
