import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useDesk } from '../../context/DeskContext';

export type FolderVariant = 'opportunity' | 'programme' | 'category' | 'topic';
export type FolderTone = 'forest' | 'sage' | 'amber' | 'charcoal';

export interface OpenPathFolderCardProps {
  to: string;
  title: string;
  category: string;
  subtitle?: string;
  supportingText?: string;
  revealNote?: string;
  actionLabel?: string;
  image?: string;
  imageAlt?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  metaLeft?: React.ReactNode;
  metaRight?: React.ReactNode;
  tags?: string[];
  variant?: FolderVariant;
  tone?: FolderTone;
  size?: 'sm' | 'md' | 'lg';
}

const TONE_CLASSES: Record<
  FolderTone,
  { back: string; tab: string; tabText: string; coverBg: string }
> = {
  forest: {
    back: 'bg-[#183D32]',
    tab: 'bg-[#183D32]',
    tabText: 'text-[#F7F6F0]',
    coverBg: 'bg-white',
  },
  sage: {
    back: 'bg-[#C9D8CA]',
    tab: 'bg-[#183D32]',
    tabText: 'text-[#F7F6F0]',
    coverBg: 'bg-white',
  },
  amber: {
    back: 'bg-[#C4934D]',
    tab: 'bg-[#C4934D]',
    tabText: 'text-white',
    coverBg: 'bg-white',
  },
  charcoal: {
    back: 'bg-[#202824]',
    tab: 'bg-[#202824]',
    tabText: 'text-[#F7F6F0]',
    coverBg: 'bg-white',
  },
};

export const OpenPathFolderCard: React.FC<OpenPathFolderCardProps> = ({
  to,
  title,
  category,
  subtitle,
  supportingText,
  revealNote,
  actionLabel = 'Open folder',
  image,
  imageAlt,
  icon,
  badge,
  metaLeft,
  metaRight,
  tags,
  variant = 'opportunity',
  tone = 'sage',
  size = 'md',
}) => {
  const { lowData } = useDesk();
  const palette = TONE_CLASSES[tone];
  const isRestrained = variant === 'topic';
  const showImage = Boolean(image && !lowData);

  const imageHeight =
    size === 'sm' ? 'h-32' : size === 'lg' ? 'h-48' : 'h-40';

  return (
    <Link
      to={to}
      className={`op-folder group relative block pt-5 focus-visible:rounded-xl ${
        isRestrained ? 'op-folder--restrained' : ''
      }`}
    >
      {/* Rear Folder Tab & Back Sleeve */}
      <div
        aria-hidden="true"
        className={`op-folder-back absolute inset-x-0 top-5 bottom-0 rounded-xl ${palette.back} shadow-xs`}
      >
        <div
          className={`absolute -top-5 left-3 h-6 max-w-[65%] rounded-t-lg px-3 flex items-center gap-1.5 ${palette.tab} ${palette.tabText}`}
        >
          <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] truncate">
            {category}
          </span>
        </div>
      </div>

      {/* Peeking Inner Document Sheet */}
      <div
        aria-hidden="true"
        className="op-folder-sheet absolute inset-x-2.5 top-5 bottom-2 rounded-xl border border-[#E5E8E3] bg-[#F7F6F0] px-3.5 py-1.5 flex items-start justify-between"
      >
        <span className="text-[10px] font-semibold text-[#4A5550] truncate">
          {revealNote || 'OpenPath Verified Folder'}
        </span>
      </div>

      {/* Front Folder Cover */}
      <div
        className={`op-folder-cover relative z-10 rounded-xl border border-[#E5E8E3] ${palette.coverBg} overflow-hidden flex flex-col justify-between h-full shadow-sm`}
      >
        {showImage && (
          <div className={`relative ${imageHeight} w-full overflow-hidden bg-[#E8EEE8]`}>
            <img
              src={image}
              alt={imageAlt || title}
              loading="lazy"
              className="op-img-zoom h-full w-full object-cover object-[center_25%] saturate-[1.1] contrast-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#202824]/35 via-transparent to-transparent" />
            {badge && <div className="absolute top-2.5 right-2.5">{badge}</div>}
          </div>
        )}

        <div className="p-5 flex-1 flex flex-col justify-between gap-3.5">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {icon && (
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8EEE8] text-[#183D32] group-hover:bg-[#183D32] group-hover:text-[#F7F6F0] transition-colors">
                    {icon}
                  </span>
                )}
                <div>
                  <h3 className="text-base font-bold text-[#202824] leading-snug group-hover:text-[#183D32] transition-colors">
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="text-xs font-semibold text-[#4A5550] mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              {!showImage && badge && <div className="shrink-0">{badge}</div>}
            </div>

            {supportingText && (
              <p className="text-sm text-[#4A5550] line-clamp-2 leading-relaxed">
                {supportingText}
              </p>
            )}

            {tags && tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[#F7F6F0] border border-[#E5E8E3] px-2 py-0.5 text-[11px] font-medium text-[#202824]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E5E8E3] flex items-center justify-between gap-2">
            <div className="text-xs text-[#4A5550]">{metaLeft}</div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#183D32]">
              {metaRight || <span>{actionLabel}</span>}
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};
