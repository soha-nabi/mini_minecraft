interface SohaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtext?: boolean;
  className?: string;
}

export function SohaLogo({ size = 'md', showSubtext = false, className = '' }: SohaLogoProps) {
  const dimensions = {
    sm: { box: 'h-8 w-8', text: 'text-xs', sub: 'text-[8px]', svgSize: 32 },
    md: { box: 'h-10 w-10', text: 'text-sm', sub: 'text-[9px]', svgSize: 40 },
    lg: { box: 'h-14 w-14', text: 'text-lg', sub: 'text-[10px]', svgSize: 56 },
  }[size];

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* 3D Isometric Voxel Cube Logo with 'SOHA' */}
      <div className={`relative ${dimensions.box} flex items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-emerald-500 to-teal-600 p-0.5 shadow-lg shadow-emerald-500/20`}>
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-slate-950/90 backdrop-blur-sm">
          <svg
            viewBox="0 0 48 48"
            className="h-full w-full p-1"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Minecraft voxel cube silhouette */}
            <path
              d="M24 4L42 14V34L24 44L6 34V14L24 4Z"
              fill="url(#soha_cube_grad)"
              stroke="#10b981"
              strokeWidth="2"
            />
            {/* Top facet */}
            <path
              d="M24 4L42 14L24 24L6 14L24 4Z"
              fill="#34d399"
              fillOpacity="0.35"
            />
            {/* Left facet */}
            <path
              d="M6 14L24 24V44L6 34V14Z"
              fill="#059669"
              fillOpacity="0.45"
            />
            {/* Right facet */}
            <path
              d="M24 24L42 14V34L24 44V24Z"
              fill="#047857"
              fillOpacity="0.55"
            />
            {/* Bold Stylized 'S' inside */}
            <text
              x="24"
              y="30"
              textAnchor="middle"
              fontFamily="monospace"
              fontWeight="900"
              fontSize="20"
              fill="#fbbf24"
              stroke="#0f172a"
              strokeWidth="1"
              filter="drop-shadow(0px 2px 4px rgba(0,0,0,0.8))"
            >
              S
            </text>
            <defs>
              <linearGradient id="soha_cube_grad" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f59e0b" />
                <stop offset="0.5" stopColor="#10b981" />
                <stop offset="1" stopColor="#0284c7" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {showSubtext && (
        <div className="flex flex-col">
          <span className={`font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-300 uppercase ${dimensions.text}`}>
            SOHA
          </span>
          <span className={`font-bold tracking-wider text-slate-400 uppercase ${dimensions.sub}`}>
            MINI MINECRAFT
          </span>
        </div>
      )}
    </div>
  );
}
