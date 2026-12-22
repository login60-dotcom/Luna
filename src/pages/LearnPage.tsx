import { useMemo, useState } from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { PHASE_META } from '@/src/data/catalog';
import {
  ARTICLE_CATEGORIES,
  KNOWLEDGE_ARTICLES,
  type ArticleCategory,
  type KnowledgeArticle,
} from '@/src/data/knowledgeBase';
import { ArticleModal } from '@/src/components/learn/ArticleModal';

export function LearnPage() {
  const { prediction } = useLuna();
  const [category, setCategory] = useState<'all' | ArticleCategory>('all');
  const [openArticle, setOpenArticle] = useState<KnowledgeArticle | null>(null);

  const recommendedArticle = useMemo(() => {
    if (!prediction.currentPhase) return null;
    return (
      KNOWLEDGE_ARTICLES.find(
        (article) => article.relatedPhase === prediction.currentPhase
      ) ?? null
    );
  }, [prediction.currentPhase]);

  const filtered = useMemo(() => {
    if (category === 'all') return KNOWLEDGE_ARTICLES;
    return KNOWLEDGE_ARTICLES.filter((item) => item.category === category);
  }, [category]);

  return (
    <div className="luna-fade-in space-y-6 lg:space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-luna-text leading-tight">
          Полезная информация
        </h1>
        <p className="text-sm text-luna-text-muted max-w-2xl">
          Спокойные и медицински корректные материалы о менструальном цикле, настроении, сне и бережной заботе о себе.
        </p>
      </header>

      {/* Рекомендованная статья по текущей фазе */}
      {recommendedArticle && prediction.currentPhase && (
        <section className="luna-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium text-luna-accent">
              Сейчас у вас: {PHASE_META[prediction.currentPhase].label}
            </p>
            <h2 className="font-display text-2xl font-semibold text-luna-text leading-tight">
              {recommendedArticle.title}
            </h2>
            <p className="text-sm text-luna-text-muted leading-relaxed">
              {recommendedArticle.summary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpenArticle(recommendedArticle)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-luna-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors whitespace-nowrap"
          >
            <span>Читать</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Фильтр по темам */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-luna-surface-muted w-fit max-w-full"
        role="group"
        aria-label="Категории статей"
      >
        {ARTICLE_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              aria-pressed={active}
              className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-luna-surface text-luna-text shadow-sm'
                  : 'text-luna-text-muted hover:text-luna-text'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Сетка всех 9 статей */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((article) => (
          <button
            key={article.id}
            type="button"
            onClick={() => setOpenArticle(article)}
            className="luna-card rounded-3xl p-5 flex flex-col justify-between gap-4 text-left hover:bg-luna-surface-muted/50 transition-colors"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-luna-text-muted">
                <span>
                  {ARTICLE_CATEGORIES.find((c) => c.id === article.category)?.label}
                  {' · '}
                  {article.readMinutes} мин
                </span>
                <BookOpen
                  className="h-4 w-4 shrink-0 text-luna-accent"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-2xl font-semibold text-luna-text leading-snug">
                {article.title}
              </h3>
              <p className="text-xs sm:text-sm text-luna-text-muted leading-relaxed">
                {article.summary}
              </p>
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-medium text-luna-accent">
              <span>Открыть статью</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>

      <p className="text-xs text-luna-text-muted leading-relaxed">
        Все материалы доступны без интернета после первой загрузки и не предназначены для самостоятельной постановки диагноза.
      </p>

      <ArticleModal
        article={openArticle}
        onClose={() => setOpenArticle(null)}
      />
    </div>
  );
}
