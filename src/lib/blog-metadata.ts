export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: Date;
  author: string;
  ogImage?: string;
  keywords?: string[];
  // Reachable by URL but hidden from the index, post nav and search engines
  draft?: boolean;
}

export const blogPosts: BlogPost[] = [
  {
    slug: "induction",
    title: "Induction Circuits",
    description:
      "Ever wonder how LLMs discover context? Well they use induction.",
    date: new Date("2025-03-01"),
    author: "Kyle Smith",
    ogImage: "/blog/induction/gpt2.png",
    keywords: [
      "induction",
      "circuits",
      "transformers",
      "attention",
      "GPT-2",
      "LLM",
      "machine learning",
    ],
  },
  {
    slug: "lsm-db/day1",
    title: "LSM DB Build Day 1",
    description:
      "Journal for building a Log-Structured-Merge Tree Storage Engine in Rust",
    date: new Date("2026-02-01"),
    author: "Kyle Smith",
    ogImage: "/blog/lsm-db/day1.png",
    keywords: ["lsm", "db", "database"],
  },
  {
    slug: "lsm-db/day2",
    title: "LSM DB Build Day 2",
    description:
      "Journal for building a Log-Structured-Merge Tree Storage Engine in Rust",
    date: new Date("2026-02-05"),
    author: "Kyle Smith",
    ogImage: "/blog/lsm-db/day1.png",
    keywords: ["lsm", "db", "database"],
  },
  {
    slug: "fs",
    title: "Distributed Filesystem",
    description:
      "Ideas behind distributed filesystems",
    date: new Date("2026-04-02"),
    author: "Kyle Smith",
    ogImage: "/blog/fs/cap.png",
    keywords: ["files", "filesystem", "gfs"],
  },
  {
    slug: "serverless",
    title: "How to build a serverless runtime (without Kubernetes)",
    description:
      "I built a cheap serverless runtime without Kubernetes.",
    date: new Date("2026-04-28"),
    author: "Kyle Smith",
    ogImage: "/blog/serverless/serverless.png",
    keywords: ["serverless", "wasm", "wasi", "rust"],
  },
  {
    slug: "dino",
    title: "What makes good image features?",
    description:
      "How ViT backbones like DINOv3 learn dense, semantic image features.",
    date: new Date("2026-08-08"),
    author: "Kyle Smith",
    ogImage: "/blog/dino/vit-architecture.png",
    keywords: [
      "computer vision",
      "DINOv3",
      "vision transformer",
      "ViT",
      "patch embeddings",
      "features",
      "representation learning",
    ],
  },
  {
    slug: "greenThreads",
    title: "Green Threads from scratch in Zig",
    description:
      "Implementing green threads (coroutines + a scheduler) from scratch in Zig.",
    date: new Date("2026-06-21"),
    author: "Kyle Smith",
    ogImage: "/blog/greenThreads/greenThreads.png",
    keywords: ["green threads", "coroutines", "zig", "scheduler", "concurrency"],
  },
  {
    slug: "leansql/leansql",
    title: "Lean SQL: Formally Verifying Runtime Cost",
    description:
      "Looking at how to leverage formal specifications to speed up database reads.",
    date: new Date("2026-11-21"),
    author: "Kyle Smith",
    ogImage: "/blog/leansql/leansql.png",
    keywords: ["b-tree", "database", "storage engine", "c"],
  },
  {
    slug: "modern-cryptography",
    title: "Modern Cryptography Explored",
    description:
      "Three strangers plan a heist over a network the police can tap. This post builds the cryptography they need, one step at a time: XOR, AES, nonces, X25519 and Ed25519.",
    date: new Date("2026-12-14"),
    author: "Kyle Smith",
    ogImage: "/blog/modern-cryptography/thumbnail.png",
    keywords: ["cryptography", "AES", "S-box", "nonce", "X25519", "Ed25519", "elliptic curves"],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

export function getAllBlogPosts(): BlogPost[] {
  return blogPosts.filter((post) => !post.draft).sort((a, b) => b.date.getTime() - a.date.getTime());
}

// Neighbours in publish order: `previous` is the next older post, `next` the next newer one
export function getAdjacentPosts(slug: string): {
  previous?: BlogPost;
  next?: BlogPost;
} {
  const posts = getAllBlogPosts();
  const index = posts.findIndex((post) => post.slug === slug);
  if (index === -1) {
    return {};
  }
  return { previous: posts[index + 1], next: posts[index - 1] };
}
