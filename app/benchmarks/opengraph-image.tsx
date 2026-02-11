import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "qai88 benchmark leaderboard";
export const size = {
  width: 1200,
  height: 630
};

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background:
            "linear-gradient(135deg, rgba(15,118,110,1) 0%, rgba(20,83,45,1) 60%, rgba(6,44,32,1) 100%)",
          color: "white",
          fontFamily: "sans-serif"
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 2, textTransform: "uppercase", opacity: 0.85 }}>qai88</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>Benchmark Leaderboard</div>
          <div style={{ fontSize: 34, opacity: 0.9 }}>Community throughput for local and cloud LLM runs</div>
        </div>
        <div style={{ fontSize: 24, opacity: 0.85 }}>qai88.com/benchmarks</div>
      </div>
    ),
    size
  );
}
