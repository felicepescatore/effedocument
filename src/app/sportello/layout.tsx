import { SiteBar } from "@/components/SiteBar";
import { Piede } from "@/components/Piede";

export default function LayoutSportello({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteBar />
      <main className="fo-main">{children}</main>
      <Piede />
    </>
  );
}
