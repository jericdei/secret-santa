import { io } from "next/cache";
import { getCelebration, listParticipants } from "@/lib/data";
import { ogSize, renderOgImage } from "@/lib/og";

export const alt = "You're invited to a Secret Santa gift exchange";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await io(); // SQLite read at request time
  const celebration = getCelebration(id);

  if (!celebration) {
    return renderOgImage({
      eyebrow: "Secret Santa",
      title: "This celebration melted away.",
      subtitle: "Double-check the link from your host.",
      cta: "Start a celebration",
    });
  }

  const host = listParticipants(id).find((p) => p.is_host);
  const d = new Date(`${celebration.date}T00:00:00Z`);
  const stamps = [
    {
      top: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase(),
      middle: String(d.getUTCDate()),
      bottom: "PARTY",
    },
  ];
  if (celebration.gift_amount) stamps.push({ top: "BUDGET", middle: celebration.gift_amount, bottom: "PER GIFT" });

  return renderOgImage({
    eyebrow: host ? `You're invited by ${host.name}` : "You're invited",
    title: celebration.name,
    subtitle: d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }),
    stamps,
    cta: celebration.drawn_at ? "The drawing is open" : "Join the exchange",
  });
}
