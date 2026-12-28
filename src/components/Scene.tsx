import type { Scene } from "@/domain/model";

const SCENES: Record<Scene, React.ReactNode> = {
  zomin: <><rect width="300" height="170" fill="#FCE7C4"/><circle cx="226" cy="50" r="22" fill="#F4A93B"/><path d="M0 132L70 58L118 104L160 64L232 130L300 90V170H0Z" fill="#0B6E78"/><path d="M58 71L70 58L82 71L76 75L70 69L64 75Z" fill="#FBF5EA"/><path d="M149 75L160 64L171 75L165 78L160 73L155 78Z" fill="#FBF5EA"/><path d="M0 150C60 138 120 160 180 146C230 136 270 150 300 142V170H0Z" fill="#7CC6C2"/><path d="M28 122 L41 160 L15 160 Z" fill="#08555C"/><path d="M50 137.4 L59.1 164 L40.9 164 Z" fill="#08555C"/><path d="M262 125.8 L273.7 160 L250.3 160 Z" fill="#08555C"/><path d="M284 139.3 L292.45 164 L275.55 164 Z" fill="#08555C"/></>,
  yurt: <><rect width="300" height="170" fill="#D5EEEC"/><circle cx="62" cy="46" r="20" fill="#F4A93B"/><path d="M0 124C60 98 110 118 170 110C220 102 260 94 300 106V170H0Z" fill="#F4A93B"/><path d="M88 104C100 72 128 58 150 58C172 58 200 72 212 104Z" fill="#FBF5EA"/><rect x="136" y="51" width="28" height="11" rx="4" fill="#A8433A"/><path d="M118 104L143 62M182 104L157 62" stroke="#EADFCC" strokeWidth="4"/><rect x="94" y="104" width="112" height="46" fill="#FBF5EA"/><rect x="88" y="100" width="124" height="14" rx="3" fill="#0B6E78"/><path d="M100 107l5-4 5 4-5 4ZM118 107l5-4 5 4-5 4ZM172 107l5-4 5 4-5 4ZM190 107l5-4 5 4-5 4Z" fill="#F4A93B"/><rect x="136" y="112" width="28" height="40" rx="3" fill="#A8433A"/><path d="M0 150C80 142 200 158 300 146V170H0Z" fill="#FCE7C4"/></>,
  samarqand: <><rect width="300" height="170" fill="#D5EEEC"/><circle cx="58" cy="46" r="18" fill="#F4A93B"/><rect x="96" y="92" width="108" height="78" fill="#F4A93B"/><path d="M110 92C110 44 190 44 190 92Z" fill="#0B6E78"/><path d="M134 170V124C134 106 166 106 166 124V170Z" fill="#FBF5EA"/><rect x="70" y="70" width="18" height="100" fill="#0B6E78"/><rect x="212" y="70" width="18" height="100" fill="#0B6E78"/><path d="M68 70C68 56 90 56 90 70Z" fill="#F4A93B"/><path d="M210 70C210 56 232 56 232 70Z" fill="#F4A93B"/></>,
  buxoro: <><rect width="300" height="170" fill="#F6C9C0"/><circle cx="238" cy="50" r="20" fill="#F4A93B"/><path d="M70 170L76 42H100L106 170Z" fill="#F4A93B"/><rect x="72" y="32" width="32" height="12" rx="3" fill="#1D1B16"/><path d="M76 32C76 18 100 18 100 32Z" fill="#F4A93B"/><path d="M75 70H101M74 92H102M73 114H103" stroke="#FBF5EA" strokeWidth="4"/><rect x="136" y="110" width="130" height="60" fill="#FCE7C4"/><path d="M144 110C144 70 200 70 200 110Z" fill="#0B6E78"/><path d="M206 110C206 80 258 80 258 110Z" fill="#0B6E78"/><path d="M160 170V138C160 124 184 124 184 138V170ZM220 170V138C220 124 244 124 244 138V170Z" fill="#1D1B16"/></>,
  chorvoq: <><rect width="300" height="170" fill="#FCE7C4"/><circle cx="150" cy="74" r="28" fill="#F4A93B"/><path d="M0 106L56 62L104 100L150 84L210 104L262 66L300 98V170H0Z" fill="#0B6E78"/><path d="M0 112H300V170H0Z" fill="#7CC6C2"/><rect x="110" y="126" width="80" height="6" rx="3" fill="#FBF5EA"/><rect x="88" y="144" width="124" height="6" rx="3" fill="#FBF5EA"/></>,
  amirsoy: <><rect width="300" height="170" fill="#D5EEEC"/><path d="M0 170L96 52L150 110L204 40L300 150V170Z" fill="#0B6E78"/><path d="M72 82L96 52L122 80L108 92L96 80L84 92Z" fill="#FBF5EA"/><path d="M178 74L204 40L232 73L217 84L204 70L191 84Z" fill="#FBF5EA"/><path d="M0 34L300 84" stroke="#1D1B16" strokeWidth="3"/><path d="M134 56V70" stroke="#1D1B16" strokeWidth="3"/><rect x="116" y="70" width="36" height="26" rx="7" fill="#F4A93B"/><rect x="122" y="76" width="24" height="9" rx="2" fill="#FBF5EA"/><path d="M0 156C80 140 200 166 300 150V170H0Z" fill="#FBF5EA"/></>,
};

export function TripScene({ scene, className = "size-16" }: { scene: Scene; className?: string }) {
  return (
    <span className={`block flex-none overflow-hidden rounded-2xl ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" className="block size-full">
        {SCENES[scene]}
      </svg>
    </span>
  );
}

/** The woven pattern at the bottom of the side menu. */
export function Ikat() {
  return (
    <svg aria-hidden="true" width="208" height="96" viewBox="0 0 208 96" className="block"><rect width="208" height="96" fill="#0B6E78"/><path d="M24 4L44 24L24 44L4 24Z" fill="#14919B"/><path d="M24 16L32 24L24 32L16 24Z" fill="#F4A93B"/><path d="M72 4L92 24L72 44L52 24Z" fill="#14919B"/><path d="M72 16L80 24L72 32L64 24Z" fill="#F4A93B"/><path d="M120 4L140 24L120 44L100 24Z" fill="#14919B"/><path d="M120 16L128 24L120 32L112 24Z" fill="#F4A93B"/><path d="M168 4L188 24L168 44L148 24Z" fill="#14919B"/><path d="M168 16L176 24L168 32L160 24Z" fill="#F4A93B"/><path d="M216 4L236 24L216 44L196 24Z" fill="#14919B"/><path d="M216 16L224 24L216 32L208 24Z" fill="#F4A93B"/><path d="M24 52L44 72L24 92L4 72Z" fill="#14919B"/><path d="M24 64L32 72L24 80L16 72Z" fill="#F4A93B"/><path d="M72 52L92 72L72 92L52 72Z" fill="#14919B"/><path d="M72 64L80 72L72 80L64 72Z" fill="#F4A93B"/><path d="M120 52L140 72L120 92L100 72Z" fill="#14919B"/><path d="M120 64L128 72L120 80L112 72Z" fill="#F4A93B"/><path d="M168 52L188 72L168 92L148 72Z" fill="#14919B"/><path d="M168 64L176 72L168 80L160 72Z" fill="#F4A93B"/><path d="M216 52L236 72L216 92L196 72Z" fill="#14919B"/><path d="M216 64L224 72L216 80L208 72Z" fill="#F4A93B"/></svg>
  );
}
