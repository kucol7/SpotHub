export type Skin = {
  id: string;
  name: string;
  headColor: string;
  bodyColor: string;
  bodyAccentColor: string;
  eyeColor: string;
  appleColor: string;
  appleStemColor: string;
  headImage: string | null;
  bodyImage: string | null;
  appleImage: string | null;
  rotateHead: boolean;
  headScale: number;
  appleScale: number;
};

export const skins: Skin[] = [
  {
    id: "classic", name: "Klasyk",
    headColor: "#edb6ff", bodyColor: "#cb6ce6", bodyAccentColor: "#b152cc", eyeColor: "#300938",
    appleColor: "#ff5678", appleStemColor: "#a3e635",
    headImage: null, bodyImage: null, appleImage: null, rotateHead: true, headScale: 1.2, appleScale: 1.2,
  },
  {
    id: "emerald", name: "Szmaragd",
    headColor: "#a7f3d0", bodyColor: "#34d399", bodyAccentColor: "#059669", eyeColor: "#022c22",
    appleColor: "#fbbf24", appleStemColor: "#bef264",
    headImage: null, bodyImage: null, appleImage: null, rotateHead: true, headScale: 1.2, appleScale: 1.2,
  },
  {
    id: "amber", name: "Bursztyn",
    headColor: "#fef08a", bodyColor: "#fbbf24", bodyAccentColor: "#f97316", eyeColor: "#451a03",
    appleColor: "#a78bfa", appleStemColor: "#6ee7b7",
    headImage: null, bodyImage: null, appleImage: null, rotateHead: true, headScale: 1.2, appleScale: 1.2,
  },
  {
    id: "crimson", name: "Karmazyn",
    headColor: "#fecdd3", bodyColor: "#fb5274", bodyAccentColor: "#e11d48", eyeColor: "#4c0519",
    appleColor: "#5eead4", appleStemColor: "#bef264",
    headImage: null, bodyImage: null, appleImage: null, rotateHead: true, headScale: 1.2, appleScale: 1.2,
  },
];