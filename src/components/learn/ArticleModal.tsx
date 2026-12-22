import { Clock } from 'lucide-react';
import { BottomSheet } from '@/src/components/common/BottomSheet';
import type { KnowledgeArticle } from '@/src/data/knowledgeBase';

interface ArticleModalProps {
  article: KnowledgeArticle | null;
  onClose: () => void;
}

export function ArticleModal({ article, onClose }: ArticleModalProps) {
  return (
    <BottomSheet
      isOpen={Boolean(article)}
      onClose={onClose}
      title={article?.title ?? ''}
      subtitle={
        article
          ? `Время чтения: около ${article.readMinutes} мин · информационный материал`
          : undefined
      }
      maxWidthClass="sm:max-w-2xl"
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-luna-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors"
          >
            Понятно
          </button>
        </div>
      }
    >
      {article && (
        <article className="space-y-6 text-sm text-luna-text leading-relaxed">
          <p className="inline-flex items-center gap-1.5 text-xs text-luna-text-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{article.summary}</span>
          </p>

          {article.sections.map((section) => (
            <section key={section.heading} className="space-y-2.5">
              <h3 className="text-base font-semibold text-luna-text">
                {section.heading}
              </h3>
              {section.paragraphs.map((paragraph, idx) => (
                <p key={idx} className="text-luna-text-muted">
                  {paragraph}
                </p>
              ))}
              {section.bullets && (
                <ul className="space-y-2 pt-1 text-luna-text-muted">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-luna-accent"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section className="rounded-2xl bg-luna-surface-muted p-4 space-y-1.5">
            <h3 className="text-xs font-semibold text-luna-text">
              Когда стоит обратиться к врачу
            </h3>
            <p className="text-xs text-luna-text-muted leading-relaxed">
              {article.whenToSeeDoctor}
            </p>
          </section>

          <p className="text-[11px] text-luna-text-muted border-t border-luna-border pt-3">
            Материал носит справочный характер, не содержит диагнозов и не заменяет очную консультацию специалиста.
          </p>
        </article>
      )}
    </BottomSheet>
  );
}
