import StickerMaker from "./StickerMaker";
import { enhanceEnabled } from "@/lib/features";

// Server Component: reads the server-only switch and passes the result down,
// so the browser never sees the env var, only whether to show the button.
export default function Page() {
  return <StickerMaker enhanceEnabled={enhanceEnabled()} />;
}
