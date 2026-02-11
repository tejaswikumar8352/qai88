export type DailyItem = {
  id: string;
  date: string;
  title: string;
  summary: string;
  bullets: string[];
};

export const dailyItems: DailyItem[] = [
  {
    id: "2026-02-11",
    date: "2026-02-11",
    title: "Small models keep winning on local hardware",
    summary:
      "Community submissions this week show strong throughput from 7B-12B q4 runs on 12-24 GB consumer GPUs.",
    bullets: [
      "Llama 3.1 8B q4 remains the best value baseline for 3060/4060 class cards.",
      "Mistral Nemo 12B q4 shows healthy quality-per-token without large speed drops on 4090.",
      "CPU-only entries remain viable for correctness checks, not for production chat latency."
    ]
  },
  {
    id: "2026-02-10",
    date: "2026-02-10",
    title: "KV cache pressure is now the first bottleneck",
    summary:
      "Most failed community runs came from aggressive context targets rather than raw parameter count alone.",
    bullets: [
      "Going from 8k to 32k context can shift a run from FIT to FIT-WITH-SWAP.",
      "q4 vs q8 continues to be the cleanest memory-speed tradeoff lever.",
      "Users with 64 GB RAM are recovering many NO-FIT cases via partial offload."
    ]
  },
  {
    id: "2026-02-09",
    date: "2026-02-09",
    title: "Cloud A100 entries define the large-model ceiling",
    summary:
      "70B+ leaderboard rows highlight where local-first workflows hand off to server GPUs.",
    bullets: [
      "A100 80 GB keeps 70B q4 in comfortable FIT territory.",
      "Single 4090 runs for 70B are possible but typically land in FIT-WITH-SWAP.",
      "For quick iteration, many teams prototype prompts on 8B and validate on 70B."
    ]
  }
];
