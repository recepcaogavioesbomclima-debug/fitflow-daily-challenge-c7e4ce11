import pushup from "@/assets/pushup.jpg.asset.json";
import curl from "@/assets/curl.jpg.asset.json";
import squat from "@/assets/squat.jpg.asset.json";
import plank from "@/assets/plank.jpg.asset.json";

export type Exercise = { id: string; name: string; group: string; tags: string; level: string; sets: number; reps: number; image: string };

export const exercises: Exercise[] = [
  { id: "flexao", name: "Flexão de braço", group: "Peito", tags: "Peito • Ombros • Core", level: "Iniciante", sets: 3, reps: 12, image: pushup.url },
  { id: "rosca", name: "Rosca bíceps com halter", group: "Braços", tags: "Braços", level: "Iniciante", sets: 3, reps: 12, image: curl.url },
  { id: "agachamento", name: "Agachamento", group: "Pernas", tags: "Pernas", level: "Iniciante", sets: 3, reps: 12, image: squat.url },
  { id: "prancha", name: "Prancha", group: "Core", tags: "Core", level: "Iniciante", sets: 3, reps: 30, image: plank.url },
];

export const groups = ["Todos", "Peito", "Costas", "Pernas", "Braços", "Core"];
