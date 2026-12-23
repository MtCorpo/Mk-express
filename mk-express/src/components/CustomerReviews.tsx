import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, MessageSquarePlus, Star } from 'lucide-react';
import type { CustomerReview } from '../types/maps';

export const REVIEWS_STORAGE_KEY = 'mk_express_reviews_v1';

export const INITIAL_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    author: 'Karolina M.',
    city: 'Warszawa',
    rating: 5,
    category: 'MK Express',
    comment:
      'Pakiet Śniadaniowy Pro dotarł gorący w 12 minut do biura. Chrupiące bułki i świetna kawa z termicznego kubka.',
    dateLabel: 'Dzisiaj',
    verified: true,
  },
  {
    id: 'rev-2',
    author: 'Tomasz K.',
    city: 'Kraków',
    rating: 5,
    category: 'MK Sport',
    comment:
      'Zamówiłem Zestaw Treningowy prosto pod wejście do parku po bieganiu. Kurier trafił idealnie na czas, porcja bardzo sycąca.',
    dateLabel: 'Wczoraj',
    verified: true,
  },
  {
    id: 'rev-3',
    author: 'Marta W.',
    city: 'Gdańsk',
    rating: 5,
    category: 'Woda',
    comment:
      'Abonament wody w szkle zwrotnym do ręki to ogromna wygoda. Kurier regularnie odbiera puste skrzynki bez przypominania.',
    dateLabel: '2 dni temu',
    verified: true,
  },
  {
    id: 'rev-4',
    author: 'Piotr Z.',
    city: 'Wrocław',
    rating: 5,
    category: 'MK Fit',
    comment:
      'Bułka z łososiem i Matcha Latte na najwyższym poziomie. Wszystko świeże i czytelnie rozpisane kalorycznie.',
    dateLabel: '3 dni temu',
    verified: true,
  },
  {
    id: 'rev-5',
    author: 'Anna S.',
    city: 'Poznań',
    rating: 4,
    category: 'Dostawa',
    comment:
      'Bardzo niska opłata kurierska 4,99 zł i szybki podgląd trasy na mapie Google. Zamawiamy całą ekipą co poranek.',
    dateLabel: '4 dni temu',
    verified: true,
  },
  {
    id: 'rev-6',
    author: 'Michał D.',
    city: 'Katowice',
    rating: 5,
    category: 'MK Express',
    comment:
      'Zestaw świeżych bułek z lokalnej piekarni pachnie jak z dzieciństwa. Super pomysł na szybki odbiór w drodze do pracy.',
    dateLabel: '5 dni temu',
    verified: true,
  },
];

export function loadReviews(): CustomerReview[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return INITIAL_REVIEWS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_REVIEWS;
  } catch {
    return INITIAL_REVIEWS;
  }
}

const CATEGORIES: Array<'Wszystkie' | CustomerReview['category']> = [
  'Wszystkie',
  'MK Express',
  'MK Sport',
  'MK Fit',
  'Woda',
  'Dostawa',
];

function StarRow({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Ocena ${rating} na 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${cls} ${
            star <= rating
              ? 'fill-[#C89A4B] text-[#C89A4B]'
              : 'text-[#DED0BC] dark:text-[#443427]'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

interface CustomerReviewsSectionProps {
  reviews: CustomerReview[];
  onAddReview: (payload: Omit<CustomerReview, 'id' | 'dateLabel' | 'verified'>) => void;
  mode: 'home' | 'panel';
  onOpenFullPanel?: () => void;
}

export function CustomerReviewsSection({
  reviews,
  onAddReview,
  mode,
  onOpenFullPanel,
}: CustomerReviewsSectionProps) {
  const [filter, setFilter] = useState<'Wszystkie' | CustomerReview['category']>('Wszystkie');
  const [formOpen, setFormOpen] = useState(mode === 'panel');
  const [author, setAuthor] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState<CustomerReview['category']>('MK Express');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const average = useMemo(() => {
    if (reviews.length === 0) return '5,0';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1).replace('.', ',');
  }, [reviews]);

  const visible = useMemo(() => {
    const filtered =
      filter === 'Wszystkie' ? reviews : reviews.filter((r) => r.category === filter);
    return mode === 'home' ? filtered.slice(0, 3) : filtered;
  }, [filter, mode, reviews]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !comment.trim()) return;
    onAddReview({
      author: author.trim(),
      city: city.trim() || 'Polska',
      rating,
      category,
      comment: comment.trim(),
    });
    setAuthor('');
    setCity('');
    setComment('');
    setRating(5);
    if (mode === 'home') setFormOpen(false);
  };

  return (
    <section
      aria-label="Opinie klientów"
      className={mode === 'home' ? 'space-y-4' : 'p-4 sm:p-5 space-y-4 overflow-y-auto karto-scroll h-full'}
    >
      {/* Header summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-[21px] font-bold text-[#261A11] dark:text-[#F6ECDC] tracking-tight leading-tight">
            Opinie klientów
          </h2>
          <div className="flex items-center gap-2 mt-1 text-xs text-[#6E5640] dark:text-[#C5B097]">
            <StarRow rating={5} />
            <span className="font-mono tabular-nums font-bold text-[#261A11] dark:text-[#F6ECDC]">
              {average} / 5,0
            </span>
            <span>·</span>
            <span className="tabular-nums">{reviews.length} zweryfikowanych opinii</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setFormOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold mk-bronze-btn transition-all cursor-pointer whitespace-nowrap"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
            <span>{formOpen ? 'Ukryj formularz' : 'Dodaj opinię'}</span>
          </button>
          {mode === 'home' && onOpenFullPanel && (
            <button
              type="button"
              onClick={onOpenFullPanel}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>Wszystkie opinie</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Rating breakdown bar (in dedicated panel) */}
      {mode === 'panel' && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === cat
                  ? 'mk-bronze-btn'
                  : 'bg-[#FFFDFA] dark:bg-[#231912] text-[#6A513B] dark:text-[#CBB69C] border-[#E4D5BF] dark:border-[#3D2E22] hover:border-[#C89D5C]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Add review form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mk-card rounded-[20px] p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#261A11] dark:text-[#F6ECDC]">
              Podziel się opinią o zamówieniu
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  aria-label={`Oceń na ${s}`}
                  className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-5 h-5 ${
                      s <= rating
                        ? 'fill-[#C89A4B] text-[#C89A4B]'
                        : 'text-[#DED0BC] dark:text-[#473629]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Twoje imię"
              required
              className="h-10 px-3 rounded-xl bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E2D3BC] dark:border-[#3E2F23] text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none focus:border-[#B8873D]"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Miasto (np. Warszawa)"
              className="h-10 px-3 rounded-xl bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E2D3BC] dark:border-[#3E2F23] text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none focus:border-[#B8873D]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CustomerReview['category'])}
              aria-label="Kategoria opinii"
              className="h-10 px-3 rounded-xl bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E2D3BC] dark:border-[#3E2F23] text-xs text-[#261A11] dark:text-[#F6ECDC] focus:outline-none focus:border-[#B8873D]"
            >
              <option value="MK Express">MK Express</option>
              <option value="MK Sport">MK Sport</option>
              <option value="MK Fit">MK Fit</option>
              <option value="Woda">Woda w abonamencie</option>
              <option value="Dostawa">Dostawa kurierska</option>
            </select>
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            required
            placeholder="Napisz krótko, jak oceniasz jakość i szybkość dostawy..."
            className="w-full p-3 rounded-xl bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E2D3BC] dark:border-[#3E2F23] text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none focus:border-[#B8873D] resize-none"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-xl mk-gold-btn text-xs font-bold cursor-pointer transition-all"
            >
              Opublikuj opinię
            </button>
          </div>
        </form>
      )}

      {/* Review cards grid */}
      <div
        className={`grid gap-3.5 ${
          mode === 'home'
            ? 'grid-cols-1 md:grid-cols-3'
            : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        {visible.map((rev) => (
          <article
            key={rev.id}
            className="mk-card rounded-[20px] p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <StarRow rating={rev.rating} />
                <span className="text-[11px] font-semibold text-[#9A6E2A] dark:text-[#E2C17A]">
                  {rev.category}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#3B2B1E] dark:text-[#E5D7C4] leading-relaxed">
                „{rev.comment}”
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#EFE5D7] dark:border-[#33251B] text-[11px] text-[#7D644B] dark:text-[#B49D83]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#261A11] dark:text-[#F6ECDC]">
                {rev.author} · {rev.city}
                {rev.verified && (
                  <CheckCircle2
                    className="w-3 h-3 text-[#B8873D] dark:text-[#E2C17A]"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span>{rev.dateLabel}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
