import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Spotle",
  description: "Odgadnij pięcioliterowe słowo w grze Spotle na SpotHub.",
};

export default function Page() {
  redirect("/games/spotle");
}