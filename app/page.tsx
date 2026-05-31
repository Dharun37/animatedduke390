import ExplodingBikeScroll from "./ExplodingBikeScroll";

export const metadata = {
  title: "KTM DUKE 390 // Dismantled & Reconstructed",
  description: "A high-performance interactive scrollytelling landing page showcasing the advanced trellis chassis and DOHC engine of the KTM Duke 390.",
};

export default function Home() {
  return (
    <main className="w-full bg-black text-white selection:bg-orange-600 selection:text-white font-sans relative">
      {/* Decorative Borders & Grid Lines */}
      <div className="absolute top-0 left-6 w-[1px] h-full bg-white/[0.02] z-30 pointer-events-none" />
      <div className="absolute top-0 right-6 w-[1px] h-full bg-white/[0.02] z-30 pointer-events-none" />

      {/* Main Core Scrollytelling Experience */}
      <ExplodingBikeScroll />
    </main>
  );
}
