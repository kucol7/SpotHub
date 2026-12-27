export type Skin = {
  id: string;
  name: string;
  headColor: string;
  bodyColor: string;
  bodyAccentColor: string;
  eyeColor: string;
  appleColor: string;
  appleStemColor: string;
  headSrc: string;
  foodSrc: string;
  defaultFacing: "left" | "right";
};

export const skins: Skin[] = [
  {
    id: "classic", name: "Kasia",
    headColor: "#edb6ff", bodyColor: "#cb6ce6", bodyAccentColor: "#b152cc", eyeColor: "#300938",
    appleColor: "#ff5678", appleStemColor: "#a3e635",
    headSrc: "/games/pytong/kasia_head.png", foodSrc: "/games/pytong/kasia_food.png", defaultFacing: "left",
  },
  {
    id: "emerald", name: "Olek",
    headColor: "#a7f3d0", bodyColor: "#34d399", bodyAccentColor: "#059669", eyeColor: "#022c22",
    appleColor: "#fbbf24", appleStemColor: "#bef264",
    headSrc: "/games/pytong/olek_head.png", foodSrc: "/games/pytong/olek_food.png", defaultFacing: "left",
  },
  {
    id: "amber", name: "Emomaja",
    headColor: "#fef08a", bodyColor: "#fbbf24", bodyAccentColor: "#f97316", eyeColor: "#451a03",
    appleColor: "#a78bfa", appleStemColor: "#6ee7b7",
    headSrc: "/games/pytong/maja_head.png", foodSrc: "/games/pytong/maja_food.png", defaultFacing: "left",
  },
  {
    id: "crimson", name: "Rysiu",
    headColor: "#fecdd3", bodyColor: "#fb5274", bodyAccentColor: "#e11d48", eyeColor: "#4c0519",
    appleColor: "#5eead4", appleStemColor: "#bef264",
    headSrc: "/games/pytong/rysiu_head.png", foodSrc: "/games/pytong/rysiu_food.png", defaultFacing: "left",
  },
];