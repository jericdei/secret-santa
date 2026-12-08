import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

const c = {
  pine: "#0c2a21",
  pine3: "#1c4a3a",
  cream: "#f7f0e1",
  paper: "#fbf6ea",
  cranberry: "#b3242b",
  cranberryDark: "#8a1a20",
  brass: "#c9a44c",
  ink: "#23201b",
};

const fontDir = path.join(process.cwd(), "assets", "fonts");
const fonts = Promise.all([
  readFile(path.join(fontDir, "Fraunces-SemiBoldItalic.ttf")),
  readFile(path.join(fontDir, "DMMono-Medium.ttf")),
]);

/** A row of snow dots, scattered deterministically so every render looks the same. */
function Snow() {
  const flakes = Array.from({ length: 46 }, (_, i) => ({
    x: (i * 263) % 1200,
    y: (i * 137) % 600,
    r: 2 + ((i * 7) % 4),
    o: 0.12 + ((i * 11) % 5) * 0.06,
  }));
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex" }}>
      {flakes.map((f, i) => (
        <div
          key={i}
          style={{ position: "absolute", left: f.x, top: f.y, width: f.r * 2, height: f.r * 2, borderRadius: 999, background: c.cream, opacity: f.o }}
        />
      ))}
    </div>
  );
}

export async function renderOgImage(props: {
  eyebrow: string;
  title: string;
  subtitle: string;
  stamps?: { top: string; middle: string; bottom: string }[];
  cta: string;
}) {
  const [fraunces, mono] = await fonts;
  const titleSize = props.title.length > 34 ? 64 : props.title.length > 20 ? 80 : 96;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: c.pine, fontFamily: "Fraunces" }}>
        <Snow />

        {/* knitted candy-cane band */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 34,
            display: "flex",
            backgroundImage: `repeating-linear-gradient(45deg, ${c.cranberry} 0px, ${c.cranberry} 16px, ${c.cream} 16px, ${c.cream} 32px)`,
            borderTop: `5px solid ${c.cranberryDark}`,
          }}
        />

        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px 90px", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 999,
                background: c.cranberry,
                border: `4px solid ${c.cranberryDark}`,
                color: c.cream,
                fontSize: 34,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              S
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 34, color: c.cream }}>Secret Santa</span>
              <span style={{ fontFamily: "DM Mono", fontSize: 15, letterSpacing: 4, color: c.brass, textTransform: "uppercase" }}>
                The Midnight Workshop
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <span style={{ fontFamily: "DM Mono", fontSize: 20, letterSpacing: 5, color: c.brass, textTransform: "uppercase" }}>
                {props.eyebrow}
              </span>
              <span style={{ marginTop: 14, fontSize: titleSize, lineHeight: 1, color: c.cream }}>{props.title}</span>
              <span style={{ marginTop: 22, fontSize: 30, color: "rgba(247,240,225,0.72)" }}>{props.subtitle}</span>
              <div
                style={{
                  marginTop: 34,
                  alignSelf: "flex-start",
                  display: "flex",
                  background: c.cranberry,
                  color: c.cream,
                  borderRadius: 999,
                  padding: "14px 30px",
                  fontFamily: "DM Mono",
                  fontSize: 20,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                }}
              >
                {props.cta}
              </div>
            </div>

            {props.stamps?.length ? (
              <div style={{ display: "flex", gap: 20, flexShrink: 0 }}>
                {props.stamps.map((s, i) => (
                  <div
                    key={i}
                    style={{
                      width: 170,
                      height: 190,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      background: c.cream,
                      color: i === 0 ? c.cranberry : c.pine3,
                      border: `3px dashed ${i === 0 ? c.cranberry : c.pine3}`,
                      borderRadius: 14,
                      transform: `rotate(${i === 0 ? -4 : 5}deg)`,
                      padding: 12,
                    }}
                  >
                    <span style={{ fontFamily: "DM Mono", fontSize: 15, letterSpacing: 3 }}>{s.top}</span>
                    <span style={{ fontSize: s.middle.length <= 2 ? 64 : s.middle.length <= 5 ? 44 : s.middle.length <= 8 ? 30 : 24, lineHeight: 1.1, textAlign: "center", maxWidth: 146 }}>{s.middle}</span>
                    <span style={{ fontFamily: "DM Mono", fontSize: 14, letterSpacing: 3 }}>{s.bottom}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Fraunces", data: fraunces, style: "normal", weight: 600 },
        { name: "DM Mono", data: mono, style: "normal", weight: 500 },
      ],
    },
  );
}
