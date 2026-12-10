import Image from "next/image";
import Tag from "@/components/Tag";
import TrackedLink from "@/components/TrackedLink";
import { dsFonts } from "@/lib/designSystem";

/**
 * Compact project card for the More Work horizontal row.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string[]} [props.tags]
 * @param {string} props.description
 * @param {string} props.imageSrc
 * @param {string} props.imageAlt
 * @param {string} [props.imageClassName]
 * @param {string} [props.mediaClassName] - Gradient / fill behind the thumbnail
 * @param {string} [props.href] - If set, entire card is wrapped in a link
 * @param {string} [props.surfaceClassName] - Card fill
 * @param {string} [props.widthClassName] - Card width
 * @param {string} [props.mediaHeightClassName] - Thumbnail height
 * @param {string} [props.bodyClassName] - Spacing of the text block
 * @param {"md"|"sm"} [props.tagSize] - sm keeps the tags small and on one line
 * @param {string} [props.className] - Extra classes on the card
 * @param {string} [props.titleClassName] - Title size and leading
 * @param {string} [props.descriptionClassName] - Description size and leading
 */
export default function MoreWorkCard({
  title,
  tags = [],
  description,
  imageSrc,
  imageAlt,
  imageClassName = "object-contain",
  mediaClassName = "bg-zinc-800",
  href,
  surfaceClassName = "bg-white/10",
  widthClassName = "w-[20.8125rem]",
  mediaHeightClassName = "h-[16.8125rem]",
  bodyClassName = "gap-4 px-4 py-6",
  tagSize = "md",
  className = "",
  titleClassName = "text-[2.25rem] leading-none",
  descriptionClassName = "text-sm leading-normal",
}) {
  const card = (
    <article
      className={`glass-edge flex ${widthClassName} ${className} shrink-0 flex-col overflow-hidden rounded-[20px] ${surfaceClassName} shadow-[inset_0_1px_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md`}
    >
      <div
        className={`relative mx-3.5 mt-[15px] ${mediaHeightClassName} overflow-hidden rounded-[15px] ${mediaClassName}`}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          draggable={false}
          className={imageClassName}
          sizes="333px"
        />
      </div>

      <div className={`flex flex-col ${bodyClassName}`}>
        <div className="flex flex-col gap-1">
          <h3
            className={`${dsFonts.display.className} ${titleClassName} font-bold text-white`}
          >
            {title}
          </h3>
          {tags.length > 0 && (
            <div className={`flex items-center ${tagSize === "sm" ? "flex-nowrap gap-1.5" : "flex-wrap gap-2"}`}>
              {tags.map((tag) => (
                <Tag key={tag} size={tagSize}>
                  {tag}
                </Tag>
              ))}
            </div>
          )}
        </div>
        <p
          className={`${dsFonts.body.className} ${descriptionClassName} font-normal text-white`}
        >
          {description}
        </p>
      </div>
    </article>
  );

  if (href) {
    return (
      <TrackedLink
        href={href}
        title={title}
        className="block shrink-0 rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        {card}
      </TrackedLink>
    );
  }

  return card;
}
