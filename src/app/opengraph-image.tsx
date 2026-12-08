import { ogSize, renderOgImage } from "@/lib/og";

export const alt = "Secret Santa: draw names, share wish lists, keep the secret.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    eyebrow: "Est. North Pole · Night shift",
    title: "Draw names, not straws.",
    subtitle: "Share one link. Everyone adds a wish list and draws their own name.",
    cta: "Start a celebration",
  });
}
