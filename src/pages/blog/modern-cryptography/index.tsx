import MdxLayout from "@/components/mdx";
import { MuseumHero } from "@/components/crypto/museum/museum-hero";
import { getBlogPost } from "@/lib/blog-metadata";
import { chapterId, chapters } from "@/components/crypto/chapters/registry";

const post = getBlogPost("modern-cryptography");

const meta = {
    title: post?.title ?? "Modern Cryptography Explored",
    description: post?.description ?? "",
    keywords: post?.keywords,
    ogImage: post?.ogImage,
    date: post?.date.toISOString(),
};

// Each chapter is a headed section (#file-nn); every step's visual sits inline after its text
export default function ModernCryptography() {
    return (
        <MdxLayout meta={meta} header={<MuseumHero title={meta.title} date={post?.date} author={post?.author} />}>
            {chapters.map(({ file, title, Component }) => (
                <section key={file} id={chapterId(file)} className="scroll-mt-24">
                    <h2>{title}</h2>
                    <Component />
                </section>
            ))}
        </MdxLayout>
    );
}
