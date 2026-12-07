import { pageMetadata } from "@/lib/seo";
import PortfolioView from "./PortfolioView";

export function generateMetadata() {
  return pageMetadata("portfolio", "/portfolio", {
    title: "Портфолио",
    description: "Портфолио на Metodi Ivanov – пейзажна, портретна, пътешественическа и автомобилна фотография.",
  });
}

export default function PortfolioPage() {
  return <PortfolioView />;
}
