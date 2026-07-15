import React, { useRef, useEffect, useState } from "react";

interface SpinWheelProps {
  items: string[];
  onSpinEnd: (itemName: string) => void;
  isSpinning: boolean;
  setIsSpinning: (state: boolean) => void;
}

const PASTEL_COLORS = [
  "#FCA5A5", // red
  "#FDBA74", // orange
  "#FDE047", // yellow
  "#86EFAC", // green
  "#93C5FD", // blue
  "#C084FC", // purple
  "#F472B6", // pink
  "#2DD4BF", // teal
  "#FB923C", // dark orange
  "#38BDF8", // sky blue
];

export default function SpinWheel({
  items,
  onSpinEnd,
  isSpinning,
  setIsSpinning,
}: SpinWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [transitionStyle, setTransitionStyle] = useState("");

  const activeItems = items.length > 0 ? items : ["Add meals to spin!", "Healthy Salad", "Taco Fiesta", "Pasta Night"];

  // Redraw canvas wheel segments whenever items update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radius = center - 10;
    
    ctx.clearRect(0, 0, size, size);

    const segmentAngle = (2 * Math.PI) / activeItems.length;

    activeItems.forEach((item, index) => {
      const startAngle = index * segmentAngle;
      const endAngle = startAngle + segmentAngle;

      // Draw wedge
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, startAngle, endAngle);
      ctx.closePath();

      // Wedge background color
      ctx.fillStyle = PASTEL_COLORS[index % PASTEL_COLORS.length];
      ctx.fill();

      // Outer border stroke
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Draw Item text along the segment wedge
      ctx.save();
      ctx.translate(center, center);
      // Move pointer exactly into the middle of the segment arc
      ctx.rotate(startAngle + segmentAngle / 2);
      
      // Style wedge text
      ctx.fillStyle = "#1E293B"; // slate 800
      ctx.font = "bold 13px Inter, sans-serif";
      ctx.textAlign = "right";
      
      // Limit text length to prevent breaking boundaries
      const truncatedText = item.length > 18 ? item.substring(0, 16) + "..." : item;
      ctx.fillText(truncatedText, radius - 20, 5);
      ctx.restore();
    });

    // Draw inner white center ring
    ctx.beginPath();
    ctx.arc(center, center, 24, 0, 2 * Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#475569"; // slate 600
    ctx.stroke();

    // Draw secondary gold core
    ctx.beginPath();
    ctx.arc(center, center, 12, 0, 2 * Math.PI);
    ctx.fillStyle = "#F59E0B"; // amber 500
    ctx.fill();
  }, [activeItems]);

  const spin = () => {
    if (isSpinning || activeItems.length === 0) return;

    setIsSpinning(true);

    // Generate random extra spins (at least 5 and up to 10 full circles) plus a randomized final segment target
    const spiCount = 5 + Math.floor(Math.random() * 5);
    const segmentAngleDeg = 360 / activeItems.length;
    
    // Choose the raw winning partition index
    const winnerIndex = Math.floor(Math.random() * activeItems.length);
    
    // In canvas rotation, we align against a static top indicator (which points at 270 degrees / -90 degrees)
    // To land on index I at the top: the final target angle of rotation must offset to point index I at the top.
    // Specifically: Target rotation = (360 * spins) + (270 - (winningIndex * segmentAngle) - (segmentAngle/2))
    const offsetAngle = 270 - (winnerIndex * segmentAngleDeg) - (segmentAngleDeg / 2);
    const finalRotation = (360 * spiCount) + offsetAngle;

    // Apply high-quality CSS timing function
    setTransitionStyle("transform 5000ms cubic-bezier(0.1, 0.8, 0.25, 1)");
    setRotation(finalRotation);

    // Resolve the spin result after the animation ends
    setTimeout(() => {
      setTransitionStyle("none");
      // Keep rotation bound within 0 - 360 to prevent flickering resets
      const normalizedRotation = finalRotation % 360;
      setRotation(normalizedRotation);
      setIsSpinning(false);
      onSpinEnd(activeItems[winnerIndex]);
    }, 5000);
  };

  return (
    <div id="wheel_container" className="relative flex flex-col items-center">
      {/* Top pointer marker */}
      <div className="absolute top-[-16px] z-20 flex flex-col items-center">
        <div className="w-0 h-0 border-l-[16px] border-l-transparent border-r-[16px] border-r-transparent border-t-[24px] border-t-rose-600 drop-shadow-md filter" />
        <div className="w-2 h-2 rounded-full bg-rose-600 mt-0.5" />
      </div>

      {/* Styled outer container */}
      <div 
        id="wheel_frame"
        className="rounded-full border-[8px] border-slate-800 bg-slate-900 p-1.5 shadow-2xl relative"
        style={{
          boxShadow: "0 20px 40px -15px rgba(15, 23, 42, 0.5)"
        }}
      >
        {/* Animated rotatable core */}
        <div
          id="wheel_rotating_element"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: transitionStyle,
          }}
          className="flex items-center justify-center"
        >
          <canvas
            ref={canvasRef}
            width={340}
            height={340}
            className="rounded-full shadow-inner bg-slate-50"
          />
        </div>

        {/* Center button */}
        <button
          id="wheel_central_spin_btn"
          onClick={spin}
          disabled={isSpinning || items.length === 0}
          className="absolute inset-[154px] z-10 w-[48px] h-[48px] rounded-full flex items-center justify-center bg-white text-slate-800 hover:text-rose-600 font-extrabold text-[11px] uppercase tracking-wide cursor-pointer select-none transition-all duration-200 border-2 border-slate-700 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 disabled:scale-100"
          style={{
            boxShadow: "0 4px 10px rgba(0, 0, 0, 0.2)"
          }}
        >
          {isSpinning ? "🌀" : "สุดริด"}
        </button>
      </div>

      <p className="mt-5 text-xs font-mono text-slate-400">
        {items.length === 0 
          ? "⚠️ No items to spin. Add custom options below!" 
          : `🎯 Wheel containing ${items.length} choices`}
      </p>
    </div>
  );
}
