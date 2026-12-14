import type { Metadata } from "next";
import { Studio } from "./studio";
import "./atelier.css";

export const metadata: Metadata = {
  title: "Atelier de composition · Argumentaire civique",
  description: "Relier des scènes, des valeurs, des données et des objections pour construire et relire un argument.",
};

export default function AtelierPage() {
  return <Studio />;
}
