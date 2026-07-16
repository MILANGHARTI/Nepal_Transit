import { ImageResponse } from "next/og";

export const alt = "MGM — Know before you board";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "#f5f1e8",
        color: "#10233f",
        display: "flex",
        height: "100%",
        justifyContent: "center",
        padding: "72px",
        width: "100%",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
        <div
          style={{
            color: "#b4233b",
            display: "flex",
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: 4,
            textTransform: "uppercase",
          }}
        >
          Community-verified transit · Nepal
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 94,
            fontWeight: 900,
            letterSpacing: -4,
            lineHeight: 1,
            marginTop: 36,
          }}
        >
          Know before you board.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 32,
            lineHeight: 1.4,
            marginTop: 40,
            maxWidth: 880,
          }}
        >
          Browse demonstration routes freely. Verify public updates with a
          browser wallet on Solana Devnet.
        </div>
        <div
          style={{
            borderTop: "3px solid #d7d0c2",
            display: "flex",
            fontSize: 24,
            fontWeight: 700,
            justifyContent: "space-between",
            marginTop: 54,
            paddingTop: 24,
          }}
        >
          <span>MGM</span>
          <span>Demo data · Not an official authority</span>
        </div>
      </div>
    </div>,
    size,
  );
}
