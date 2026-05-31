"use client";

import { useRef, useState, useEffect } from "react";
import { 
  motion, 
  useScroll, 
  useTransform, 
  useMotionValueEvent 
} from "framer-motion";
import { 
  Activity, 
  Cpu, 
  Layers, 
  Zap, 
  ArrowDown, 
  Wrench, 
  Sparkles,
  Navigation
} from "lucide-react";

export default function ExplodingBikeScroll() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Preloading & asset state (React handles only mounting states)
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState(0);
  
  // High-performance DOM refs to completely bypass React state updates on scroll
  const activeFrameRef = useRef<HTMLSpanElement>(null);
  const liveSpeedRef = useRef<HTMLSpanElement>(null);
  const liveDisassemblyRef = useRef<HTMLSpanElement>(null);
  const liveDisassemblyStatusRef = useRef<HTMLDivElement>(null);
  const rpmLedsRef = useRef<HTMLDivElement>(null);
  const liveRPMRef = useRef<HTMLSpanElement>(null);
  
  // Refs for tracking loaded images in memory
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const currentFrameIndexRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);

  // 1. Framer Motion Scroll Progress (tracks full h-[450vh] scroll track)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // 2. Preload the 50 frames
  useEffect(() => {
    const totalFrames = 50;
    const loadedImages: HTMLImageElement[] = [];
    let loadedCount = 0;

    const preloadImages = async () => {
      for (let i = 1; i <= totalFrames; i++) {
        const img = new Image();
        const frameNum = String(i).padStart(3, "0");
        img.src = `/duke390animated/ezgif-frame-${frameNum}.jpg`;
        
        img.onload = () => {
          loadedCount++;
          const progress = Math.round((loadedCount / totalFrames) * 100);
          setPreloadProgress(progress);
          
          if (loadedCount === totalFrames) {
            // Give a slight cinematic delay before unlocking
            setTimeout(() => {
              setImagesLoaded(true);
            }, 800);
          }
        };
        
        img.onerror = () => {
          console.error(`Failed to load frame ${frameNum}`);
          loadedCount++; 
        };

        loadedImages.push(img);
      }
      imagesRef.current = loadedImages;
    };

    preloadImages();

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  // 3. Drawing function (Contain scale + centering + DPR alignment)
  const drawFrame = (index: number) => {
    const canvas = canvasRef.current;
    if (!canvas || imagesRef.current.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = imagesRef.current[index];
    if (!img) return;

    // Use current canvas dimensions (do NOT modify canvas.width or canvas.height inside the draw loop!)
    const physicalWidth = canvas.width;
    const physicalHeight = canvas.height;

    // If canvas dimensions are 0 (e.g. not initialized yet), defer a size calculation
    if (physicalWidth === 0 || physicalHeight === 0) {
      setTimeout(resizeCanvas, 0);
      return;
    }

    // Clear background (keeps it seamlessly pure black)
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, physicalWidth, physicalHeight);

    // Source dimensions
    const imgWidth = img.naturalWidth || img.width || 1920;
    const imgHeight = img.naturalHeight || img.height || 1080;

    // Contain aspect ratio calculations
    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = physicalWidth / physicalHeight;

    let drawWidth = 0;
    let drawHeight = 0;
    let drawX = 0;
    let drawY = 0;

    if (canvasRatio > imgRatio) {
      // Canvas is wider than image relative to height -> fit height
      drawHeight = physicalHeight;
      drawWidth = physicalHeight * imgRatio;
      drawX = (physicalWidth - drawWidth) / 2;
      drawY = 0;
    } else {
      // Canvas is taller than image relative to width -> fit width
      drawWidth = physicalWidth;
      drawHeight = physicalWidth / imgRatio;
      drawX = 0;
      drawY = (physicalHeight - drawHeight) / 2;
    }

    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
  };

  // 4. Resize handling (Resolution modifications are performed ONLY here)
  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const rect = canvas.getBoundingClientRect();

    const physicalWidth = (rect.width || window.innerWidth) * dpr;
    const physicalHeight = (rect.height || window.innerHeight) * dpr;

    // Set canvas dimensions once on resize
    canvas.width = physicalWidth;
    canvas.height = physicalHeight;

    drawFrame(currentFrameIndexRef.current);
  };

  useEffect(() => {
    if (!imagesLoaded) return;

    // Initial resize draw
    resizeCanvas();

    window.addEventListener("resize", resizeCanvas);
    return () => {
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [imagesLoaded]);

  // 5. Zero-Re-render Scroll Updates (Updates the canvas frame index directly in window animation loops)
  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (!imagesLoaded) return;

    // Map 0-1 to 0-49 frames
    const frameIndex = Math.min(
      Math.max(Math.floor(latest * 50), 0),
      49
    );

    // Update active frame label directly in DOM without React re-render
    if (activeFrameRef.current) {
      activeFrameRef.current.textContent = `FRM_0${String(frameIndex + 1).padStart(2, "0")} / 050`;
    }

    if (currentFrameIndexRef.current !== frameIndex) {
      currentFrameIndexRef.current = frameIndex;

      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = requestAnimationFrame(() => {
        drawFrame(frameIndex);
      });
    }
  });

  // 6. Text Overlay Transforms (Smooth GPU transitions mapped to scroll sections, zero extrapolation)
  const heroOpacity = useTransform(scrollYProgress, [0, 0.12, 0.18, 1], [1, 1, 0, 0]);
  const heroY = useTransform(scrollYProgress, [0, 0.12, 0.18, 1], [0, 0, -40, -40]);

  const f1Opacity = useTransform(scrollYProgress, [0, 0.18, 0.24, 0.38, 0.44, 1], [0, 0, 1, 1, 0, 0]);
  const f1X = useTransform(scrollYProgress, [0, 0.18, 0.24, 0.38, 0.44, 1], [-60, -60, 0, 0, -60, -60]);

  const f2Opacity = useTransform(scrollYProgress, [0, 0.48, 0.54, 0.68, 0.74, 1], [0, 0, 1, 1, 0, 0]);
  const f2X = useTransform(scrollYProgress, [0, 0.48, 0.54, 0.68, 0.74, 1], [60, 60, 0, 0, 60, 60]);

  const ctaOpacity = useTransform(scrollYProgress, [0, 0.80, 0.88, 1], [0, 0, 1, 1]);
  const ctaY = useTransform(scrollYProgress, [0, 0.80, 0.88, 1], [40, 40, 0, 0]);

  // HUD Dynamic Values (linked directly to scroll)
  const disassemblyPercent = useTransform(scrollYProgress, [0, 0.6, 1], [0, 100, 0]);
  const speedKMH = useTransform(scrollYProgress, [0, 0.15, 0.6, 0.85, 1], [0, 135, 299, 180, 0]);
  const rpmRatio = useTransform(scrollYProgress, [0, 0.3, 0.6, 0.9, 1], [1500, 7500, 12500, 8000, 1500]);
  
  // High-performance DOM value listeners (Directly updates values and style nodes)
  useMotionValueEvent(disassemblyPercent, "change", (val) => {
    const rounded = Math.round(val);
    if (liveDisassemblyRef.current) {
      liveDisassemblyRef.current.textContent = `${rounded}%`;
    }
    if (liveDisassemblyStatusRef.current) {
      if (rounded === 0) {
        liveDisassemblyStatusRef.current.textContent = "STATUS: SOLID ASSEMBLY";
      } else if (rounded === 100) {
        liveDisassemblyStatusRef.current.textContent = "STATUS: CRITICAL EXPLOSION LIMIT";
      } else {
        liveDisassemblyStatusRef.current.textContent = "STATUS: SEPARATING INTERNAL ASSEMBLY";
      }
    }
  });

  useMotionValueEvent(speedKMH, "change", (val) => {
    const rounded = Math.round(val);
    if (liveSpeedRef.current) {
      liveSpeedRef.current.textContent = String(rounded);
    }
  });

  useMotionValueEvent(rpmRatio, "change", (val) => {
    const rounded = Math.round(val);
    if (liveRPMRef.current) {
      liveRPMRef.current.textContent = `RPM: ${rounded}`;
    }
    if (rpmLedsRef.current) {
      const activeLeds = Math.round((rounded / 13000) * 15);
      const children = rpmLedsRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const child = children[i] as HTMLDivElement;
        const isRedline = i > 12;
        if (i < activeLeds) {
          if (isRedline) {
            child.className = "h-full flex-1 rounded-sm transition-all duration-100 bg-red-500";
          } else {
            child.className = "h-full flex-1 rounded-sm transition-all duration-100 bg-[#ff5500] shadow-[0_0_5px_rgba(255,85,0,0.8)]";
          }
        } else {
          child.className = "h-full flex-1 rounded-sm transition-all duration-100 bg-zinc-800";
        }
      }
    }
  });

  return (
    <div className="relative w-full bg-black select-none text-white overflow-visible">
      
      {/* -------------------- DYNAMIC LOADING preloader -------------------- */}
      {!imagesLoaded && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black font-sans">
          {/* Subtle Grid System */}
          <div className="absolute inset-0 hud-grid opacity-30 pointer-events-none" />
          <div className="absolute inset-0 hud-grid-fine opacity-20 pointer-events-none" />
          <div className="absolute inset-0 crt-overlay opacity-40 pointer-events-none" />
          
          {/* Scanline Laser */}
          <div className="hud-scanline opacity-70" />

          {/* Sci-Fi Loader UI */}
          <div className="relative flex flex-col items-center justify-center p-8 max-w-lg w-full text-center">
            {/* Spinning Rings */}
            <div className="relative w-48 h-48 mb-10 flex items-center justify-center">
              <motion.div 
                className="absolute inset-0 rounded-full border-2 border-t-ktm border-r-transparent border-b-transparent border-l-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
              <motion.div 
                className="absolute inset-2 rounded-full border border-b-ktm/60 border-t-transparent border-l-transparent border-r-transparent"
                animate={{ rotate: -360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              />
              <motion.div 
                className="absolute inset-6 rounded-full border border-dashed border-zinc-700/60"
                animate={{ rotate: 180 }}
                transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              />
              
              {/* Circular Numerical indicator */}
              <div className="flex flex-col items-center justify-center">
                <span className="text-4xl font-mono font-bold tracking-tight text-white orange-glow">
                  {preloadProgress}%
                </span>
                <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-500 mt-1">
                  SYS.INIT
                </span>
              </div>
            </div>

            {/* Core Specs / Diagnostic Panel */}
            <div className="w-full bg-zinc-950/80 border border-zinc-800/80 rounded-lg p-5 font-mono text-left mb-6 relative overflow-hidden backdrop-blur-md">
              <div className="absolute top-0 right-0 w-2 h-2 bg-ktm rounded-bl-sm" />
              <div className="flex items-center gap-2 text-zinc-500 text-xs mb-3 font-semibold">
                <span className="w-1.5 h-1.5 bg-ktm rounded-full animate-ping" />
                <span>DIAGNOSTIC STATUS // PRE-INITIALIZING</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">SYSTEM CORE:</span>
                  <span className="text-zinc-300">DUKE-390-DOHC.SYS</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">ASSET LOADER:</span>
                  <span className="text-zinc-300">CANVAS_RENDER_v4.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">COMPONENTS SYNC:</span>
                  <span className="text-zinc-300">
                    {preloadProgress === 100 ? (
                      <span className="text-emerald-400 font-bold uppercase">READY</span>
                    ) : (
                      `STREAMING [${Math.floor(preloadProgress / 2)}/50]`
                    )}
                  </span>
                </div>
                <div className="w-full bg-zinc-900 h-1 mt-3 rounded-full overflow-hidden">
                  <motion.div 
                    className="bg-ktm h-full rounded-full"
                    style={{ width: `${preloadProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <p className="text-sm font-sans tracking-wide text-zinc-400 font-medium">
              Loading high-performance exploded assembly sequence...
            </p>
          </div>
        </div>
      )}

      {/* -------------------- FLOATING GLASSMORPHIC HEADER -------------------- */}
      {imagesLoaded && (
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="fixed top-0 left-0 w-full z-45 border-b border-white/[0.04] bg-black/40 backdrop-blur-md px-6 py-4 flex items-center justify-between pointer-events-auto animate-fadeIn"
        >
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              <span className="font-mono text-sm font-black tracking-widest text-white leading-none">
                KTM <span className="text-[#ff5500] font-extrabold">//</span> DUKE 390
              </span>
              <span className="font-mono text-[8px] text-zinc-500 tracking-[0.25em] uppercase mt-1 leading-none font-medium">
                DECONSTRUCTED SERIES
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 font-mono text-[10px] tracking-wider text-zinc-400">
            <span className="cursor-pointer hover:text-[#ff5500] transition-colors duration-200">
              01_CHASSIS
            </span>
            <span className="cursor-pointer hover:text-[#ff5500] transition-colors duration-200">
              02_ENGINE
            </span>
            <span className="cursor-pointer hover:text-[#ff5500] transition-colors duration-200">
              03_TELEMETRY
            </span>
            <span className="cursor-pointer hover:text-[#ff5500] transition-colors duration-200">
              04_SHOWROOM
            </span>
          </nav>

          <div className="flex items-center gap-6 font-mono">
            <div className="hidden lg:flex items-center gap-2 text-[10px] text-zinc-500 border border-zinc-900 px-3 py-1 rounded-sm bg-zinc-950/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>SECURE STREAM</span>
            </div>
            
            <button 
              className="flex items-center gap-1.5 text-[9px] tracking-widest text-white bg-[#ff5500] border border-[#ff5500] hover:bg-[#ff5500]/95 hover:shadow-[0_0_15px_rgba(255,85,0,0.5)] px-4 py-1.5 rounded font-bold uppercase transition-all duration-300 cursor-pointer animate-pulse"
              onClick={() => alert("Connecting to system showroom interface...")}
            >
              <Navigation className="w-3 h-3 rotate-45" />
              <span>TEST RIDE</span>
            </button>
          </div>
        </motion.header>
      )}

      {/* -------------------- MAIN SCROLL TRACK -------------------- */}
      <div ref={containerRef} className="relative w-full h-[450vh]">
        
        {/* Sticky Canvas & HUD Frame */}
        <div className="sticky top-0 left-0 w-full h-screen overflow-hidden bg-black flex items-center justify-center">
          
          {/* 1. Tactical Grid Background Layer (Placed BEHIND the canvas to keep bike crisp) */}
          <div className="absolute inset-0 hud-grid opacity-25 pointer-events-none z-0" />
          <div className="absolute inset-0 hud-grid-fine opacity-15 pointer-events-none z-0" />
          
          {/* 2. Razor-Sharp Photographic Canvas Layer (Sits on top of the grids) */}
          <div className="absolute inset-0 w-full h-full flex items-center justify-center z-10">
            <canvas 
              ref={canvasRef} 
              className="w-full h-full object-contain pointer-events-none"
            />
          </div>

          {/* -------------------- HIGH-END HUD ACCENTS -------------------- */}
          {/* Bottom HUD: Speedometer / RPM widget */}
          <div className="absolute bottom-10 left-10 z-20 flex flex-col font-mono text-zinc-400 bg-zinc-950/70 border border-zinc-800/80 p-4 rounded backdrop-blur-md">
            <div className="text-[10px] text-zinc-500 uppercase tracking-widest flex items-center gap-1.5 mb-2 font-bold">
              <Activity className="w-3.5 h-3.5 text-ktm" />
              <span>LIVE TELEMETRY</span>
            </div>
            
            {/* Speed display */}
            <div className="flex items-baseline gap-1">
              <span ref={liveSpeedRef} className="text-4xl font-extrabold tracking-tighter text-white orange-glow">
                0
              </span>
              <span className="text-xs text-zinc-500 font-bold">KM/H</span>
            </div>

            {/* RPM gauge simulated */}
            <div className="mt-3">
              <div className="flex justify-between text-[9px] text-zinc-500 mb-1 font-bold">
                <span ref={liveRPMRef}>RPM: 1500</span>
                <span>MAX 13K</span>
              </div>
              <div ref={rpmLedsRef} className="w-36 bg-zinc-900 h-1.5 rounded-full overflow-hidden flex gap-[2px]">
                {Array.from({ length: 15 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-full flex-1 rounded-sm transition-all duration-100 bg-zinc-800"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Bottom-Right HUD: Exploded State Metric */}
          <div className="absolute bottom-10 right-10 z-20 flex flex-col items-end font-mono text-zinc-400 bg-zinc-950/70 border border-zinc-800/80 p-4 rounded backdrop-blur-md">
            <div className="text-[10px] text-zinc-500 uppercase tracking-widest flex items-center gap-1.5 mb-2 font-bold">
              <span>EXPLODED SEQUENCE // STATE</span>
              <Wrench className="w-3.5 h-3.5 text-ktm" />
            </div>
            <div className="flex items-baseline gap-1">
              <span ref={liveDisassemblyRef} className="text-3xl font-extrabold text-white orange-glow">
                0%
              </span>
              <span className="text-xs text-zinc-500 font-bold">EXP.RATIO</span>
            </div>
            <div ref={liveDisassemblyStatusRef} className="text-[10px] text-zinc-500 mt-2 text-right">
              STATUS: SOLID ASSEMBLY
            </div>
          </div>

          {/* Top-Right HUD: General telemetry header */}
          <div className="absolute top-8 right-10 z-20 hidden md:flex items-center gap-6 font-mono text-[10px] text-zinc-500">
            <div className="flex flex-col items-end">
              <span className="text-zinc-600 font-bold uppercase">SYS_CLK</span>
              <span className="text-zinc-300 font-medium">SYS.299_ACTIVE</span>
            </div>
            <div className="flex flex-col items-end border-l border-zinc-800 pl-6">
              <span className="text-zinc-600 font-bold uppercase">ACTIVE FRAME</span>
              <span ref={activeFrameRef} className="text-zinc-300 font-medium">FRM_001 / 050</span>
            </div>
            <div className="flex flex-col items-end border-l border-zinc-800 pl-6">
              <span className="text-zinc-600 font-bold uppercase">RECON_RATIO</span>
              <span className="text-zinc-300 font-medium">1.0000_TRUE</span>
            </div>
          </div>

          {/* Left Vertical HUD text */}
          <div className="absolute top-1/4 left-8 z-20 hidden lg:flex flex-col items-center gap-16 pointer-events-none select-none">
            <div className="w-[1px] h-20 bg-zinc-800" />
            <div className="rotate-90 text-[9px] font-mono tracking-widest text-zinc-600 font-bold whitespace-nowrap">
              KTM MOTORS TECHNOLOGY LABS // 2026
            </div>
            <div className="w-[1px] h-20 bg-zinc-800" />
          </div>

          {/* -------------------- IMMERSIVE SCROLLED STORY CARDS -------------------- */}
          
          {/* Card 0: HERO (0% - 15% Scroll) */}
          <motion.div 
            style={{ opacity: heroOpacity, y: heroY }}
            className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 z-10 pointer-events-none"
          >
            <div className="max-w-3xl flex flex-col items-center px-4">
              {/* Sci-Fi Bracket Accent */}
              <div className="flex items-center gap-2 mb-3 text-[10px] font-mono text-ktm tracking-widest uppercase bg-ktm/10 px-3 py-1 border border-ktm/20 rounded-full font-bold">
                <Sparkles className="w-3.5 h-3.5 text-ktm" />
                <span>THE BEAST DECONSTRUCTED</span>
              </div>
              
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white uppercase orange-glow leading-none select-none">
                DUKE 390
              </h1>
              
              <p className="mt-6 text-base md:text-lg max-w-xl text-zinc-400 font-medium leading-relaxed font-sans">
                A masterclass in raw aggression, completely stripped down to reveal the surgical precision beneath the orange armor.
              </p>
              
              <div className="mt-8 flex flex-col items-center gap-2 font-mono text-xs text-zinc-500 animate-pulse">
                <span>SCROLL TO DISASSEMBLE</span>
                <ArrowDown className="w-4 h-4 text-ktm" />
              </div>
            </div>
          </motion.div>

          {/* Card 1: Feature 1 (20% - 45% Scroll) - Left Aligned */}
          <motion.div 
            style={{ opacity: f1Opacity, x: f1X }}
            className="absolute left-6 md:left-20 lg:left-32 top-1/2 -translate-y-1/2 z-10 max-w-md p-6 bg-zinc-950/75 border border-zinc-800/80 backdrop-blur-lg rounded-lg relative pointer-events-none select-none"
          >
            {/* Visual technical corner highlights */}
            <div className="absolute -top-[1px] -left-[1px] w-4 h-4 border-t-2 border-l-2 border-ktm rounded-tl-sm" />
            <div className="absolute -bottom-[1px] -right-[1px] w-4 h-4 border-b-2 border-r-2 border-ktm rounded-br-sm" />
            
            <div className="flex items-center gap-2 text-ktm font-mono text-xs tracking-widest uppercase mb-3 font-semibold">
              <Layers className="w-4 h-4 text-ktm" />
              <span>CHASSIS SYSTEM // FEATURE 01</span>
            </div>
            
            <h2 className="text-3xl font-extrabold tracking-tight text-white uppercase font-sans">
              TRELLIS FRAME
            </h2>
            
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 font-sans font-medium">
              Ultra-lightweight steel trellis chassis engineered for razor-sharp handling and ultimate torsional stiffness. By strategically separating structural walls, feedback is amplified directly to the rider.
            </p>

            <div className="mt-5 border-t border-zinc-800/80 pt-4 flex gap-4 font-mono text-[10px] text-zinc-500">
              <div>
                <span className="block text-zinc-400 font-bold uppercase">WEIGHT</span>
                <span>OPTIMIZED</span>
              </div>
              <div className="border-l border-zinc-800 pl-4">
                <span className="block text-zinc-400 font-bold uppercase">GEOMETRY</span>
                <span>RACE-BRED</span>
              </div>
              <div className="border-l border-zinc-800 pl-4">
                <span className="block text-zinc-400 font-bold uppercase">STIFFNESS</span>
                <span>ULTIMATE</span>
              </div>
            </div>
          </motion.div>

          {/* Card 2: Feature 2 (50% - 75% Scroll) - Right Aligned */}
          <motion.div 
            style={{ opacity: f2Opacity, x: f2X }}
            className="absolute right-6 md:right-20 lg:right-32 top-1/2 -translate-y-1/2 z-10 max-w-md p-6 bg-zinc-950/75 border border-zinc-800/80 backdrop-blur-lg rounded-lg relative pointer-events-none select-none"
          >
            {/* Visual technical corner highlights */}
            <div className="absolute -top-[1px] -right-[1px] w-4 h-4 border-t-2 border-r-2 border-ktm rounded-tr-sm" />
            <div className="absolute -bottom-[1px] -left-[1px] w-4 h-4 border-b-2 border-l-2 border-ktm rounded-bl-sm" />

            <div className="flex items-center gap-2 text-ktm font-mono text-xs tracking-widest uppercase mb-3 font-semibold">
              <Cpu className="w-4 h-4 text-ktm" />
              <span>PROPULSION // FEATURE 02</span>
            </div>
            
            <h2 className="text-3xl font-extrabold tracking-tight text-white uppercase font-sans">
              DOHC ENGINE
            </h2>
            
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 font-sans font-medium">
              A 399cc state-of-the-art single-cylinder powerhouse, unleashing 44 HP of pure torque. Witness the internal combustion chamber floating in isolated suspension, revealing forged piston mechanisms and titanium valves.
            </p>

            <div className="mt-5 border-t border-zinc-800/80 pt-4 flex gap-4 font-mono text-[10px] text-zinc-500">
              <div>
                <span className="block text-zinc-400 font-bold uppercase">POWER</span>
                <span>44 HORSEPOWER</span>
              </div>
              <div className="border-l border-zinc-800 pl-4">
                <span className="block text-zinc-400 font-bold uppercase">VALVES</span>
                <span>DOHC QUAD</span>
              </div>
              <div className="border-l border-zinc-800 pl-4">
                <span className="block text-zinc-400 font-bold uppercase">COOLING</span>
                <span>LIQUID SYNC</span>
              </div>
            </div>
          </motion.div>

          {/* Card 3: CTA / Final Assembly (82% - 100% Scroll) - Centered */}
          <motion.div 
            style={{ opacity: ctaOpacity, y: ctaY }}
            className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 z-10 pointer-events-auto"
          >
            <div className="max-w-2xl flex flex-col items-center bg-zinc-950/60 border border-zinc-900/80 backdrop-blur-md rounded-xl p-8 md:p-12 relative">
              {/* Corner highlights */}
              <div className="absolute top-0 left-0 w-6 h-6 border-t border-l border-zinc-700" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t border-r border-zinc-700" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b border-l border-zinc-700" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b border-r border-zinc-700" />

              <div className="flex items-center gap-2 text-ktm font-mono text-xs tracking-widest uppercase mb-4 font-semibold">
                <Zap className="w-4 h-4 text-ktm" />
                <span>INTEGRATION COMPLETE</span>
              </div>
              
              <h2 className="text-4xl md:text-5xl font-black tracking-tight text-white uppercase leading-none">
                RECONSTRUCTED.
              </h2>
              
              <p className="mt-4 text-sm md:text-base max-w-md text-zinc-400 font-medium leading-relaxed">
                The components fuse back into place, reassembling the beast for immediate asphalt conquest. It is not just assembled—it is awakened.
              </p>
              
              {/* Premium glowing CTA Button */}
              <div className="mt-8">
                <button 
                  onClick={() => alert("Redirecting to KTM virtual showroom booking portal...")}
                  className="orange-glow-btn px-8 py-3.5 bg-zinc-900 border border-zinc-700 hover:border-ktm hover:bg-ktm font-mono text-xs uppercase tracking-widest font-bold text-white rounded cursor-pointer relative overflow-hidden transition-all duration-300"
                >
                  <span className="relative z-10 flex items-center gap-2 justify-center">
                    <span>BOOK YOUR RIDE // APPOINTMENT</span>
                    <Wrench className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>

              {/* Decorative Tech specs footer */}
              <div className="mt-8 flex gap-6 font-mono text-[9px] text-zinc-600">
                <span>SYS_SECURED: OK</span>
                <span>•</span>
                <span>MODEL: 2026 // GEN_3</span>
                <span>•</span>
                <span>EMISSIONS: EURO_5B</span>
              </div>
            </div>
          </motion.div>

        </div>
      </div>

      {/* -------------------- STATIC PREMIUM FOOTER -------------------- */}
      {imagesLoaded && (
        <motion.footer 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.5 }}
          className="w-full bg-black border-t border-zinc-900 py-8 px-6 relative z-30 pointer-events-auto"
        >
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 font-mono text-[10px] text-zinc-500">
            <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
              <span>© 2026 KTM SPORTMOTORCYCLE GMBH. ALL RIGHTS RESERVED.</span>
              <span className="text-zinc-700">EXPERIENCED CREATIVE DIRECTION & PERFORMANCE ENGINEERING</span>
            </div>
            
            <div className="flex gap-6">
              <a href="#" className="hover:text-white transition-colors">PRIVACY_POLICY</a>
              <a href="#" className="hover:text-white transition-colors">LEGAL_NOTICE</a>
              <a href="#" className="hover:text-white transition-colors">SYS_CONFIG</a>
            </div>
          </div>
        </motion.footer>
      )}
      
    </div>
  );
}
