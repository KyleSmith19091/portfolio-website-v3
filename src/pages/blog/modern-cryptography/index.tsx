import MdxLayout from "@/components/mdx";
import { MuseumHero } from "@/components/crypto/museum/museum-hero";
import { getBlogPost } from "@/lib/blog-metadata";
import { ChapterPlaceholder } from "@/components/crypto/chapters/placeholder";
import { Chapter, chapterId, chapters } from "@/components/crypto/chapters/registry";

const meta = {
    title: "Modern Cryptography Explored",
    description:
        "Three strangers, one painting and an inspector who sees every packet: building secure communication from XOR to X25519, Ed25519 and lattices.",
    keywords: ["cryptography", "AES", "X25519", "Ed25519", "elliptic curves", "post-quantum", "ML-KEM"],
};

// Chapters have no visible boundary: a section only exists as an anchor (#file-nn) for linking.
// Continuity between chapters is carried by the writing (DESIGN.md §6).
const ChapterSection = ({ chapter }: { chapter: Chapter }) => {
    const Body = chapter.Component;
    return (
        <section id={chapterId(chapter.file)} data-file={chapter.file} className="scroll-mt-24">
            {Body ? <Body /> : <ChapterPlaceholder chapter={chapter} />}
        </section>
    );
};

const post = getBlogPost("modern-cryptography");

export default function ModernCryptography() {
    return (
        <MdxLayout meta={meta} header={<MuseumHero title={meta.title} date={post?.date} author={post?.author} />}>
            {chapters.map((c) => <ChapterSection key={c.file} chapter={c} />)}
        </MdxLayout>
    );
}
