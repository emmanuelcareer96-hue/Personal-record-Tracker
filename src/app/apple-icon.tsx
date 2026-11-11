import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 90,
          background: "linear-gradient(135deg, #0f172a 0%, #020617 100%)",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontWeight: 900,
          borderRadius: 36,
          border: "5px solid #6366f1",
          position: "relative",
          letterSpacing: "-2px",
        }}
      >
        PR
        <div
          style={{
            position: "absolute",
            top: 18,
            right: 18,
            width: 24,
            height: 24,
            borderRadius: "50%",
            background: "#10b981",
            boxShadow: "0 0 16px rgba(16, 185, 129, 0.8)",
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}
