import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllNews, resolveNewsImage } from '../data/newsData';
import { fetchStories } from '../services/dataService';
import NewsCard from './NewsCard';

export default function NewsSection() {
  const [newsItems, setNewsItems] = useState(() => getAllNews());
  const [activeSpotlightIndex, setActiveSpotlightIndex] = useState(0);

  useEffect(() => {
    fetchStories()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const staticAll = getAllNews();
          const mapped = data.map((story) => {
            const staticMatch = staticAll.find(
              (item) =>
                item.title.trim().toLowerCase() === story.title.trim().toLowerCase() ||
                item.id === story.id ||
                item.slug === story.id
            );

            const resolvedImage =
              resolveNewsImage(story.image_url) ||
              staticMatch?.coverImage ||
              story.image_url;

            if (staticMatch) {
              return {
                ...staticMatch,
                id: story.id,
                title: story.title || staticMatch.title,
                category: story.category || staticMatch.category,
                dateDisplay: story.published_date || staticMatch.dateDisplay,
                cardLabel: `${story.published_date || staticMatch.dateDisplay} · ${story.category || staticMatch.category}`,
                coverImage: resolvedImage,
                excerpt: story.excerpt || staticMatch.excerpt,
                content:
                  typeof story.content === 'string'
                    ? story.content.split('\n\n')
                    : story.content || staticMatch.content,
                isFeatured:
                  story.is_featured !== undefined ? Boolean(story.is_featured) : staticMatch.isFeatured,
                source: story.source || staticMatch.source,
                updatedAt: story.updated_at || story.created_at || '2026-01-01',
              };
            }

            return {
              id: story.id,
              slug: story.id,
              title: story.title,
              category: story.category || 'Spotlight',
              dateDisplay: story.published_date || 'Recent',
              cardLabel: `${story.published_date || 'Recent'} · ${story.category || 'Association'}`,
              coverImage: resolvedImage,
              excerpt: story.excerpt,
              content:
                typeof story.content === 'string' ? story.content.split('\n\n') : story.content || [],
              isFeatured: Boolean(story.is_featured),
              source: story.source,
              updatedAt: story.updated_at || story.created_at || '2026-01-01',
            };
          });

          // Sort mapped items: featured first, then by most recently updated
          mapped.sort((a, b) => {
            if (b.isFeatured !== a.isFeatured) {
              return b.isFeatured ? 1 : -1;
            }
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
          });

          const dbTitles = new Set(mapped.map((m) => m.title.trim().toLowerCase()));
          const staticRemain = staticAll.filter(
            (item) => !dbTitles.has(item.title.trim().toLowerCase())
          );
          setNewsItems([...mapped, ...staticRemain]);
        }
      })
      .catch((err) => {
        console.warn('Using offline news data:', err.message);
      });
  }, []);

  // Collect all stories marked as spotlighted / featured
  const spotlightStories = newsItems.filter((item) => item.isFeatured);
  const currentSpotlight = spotlightStories[activeSpotlightIndex] || spotlightStories[0];

  // Grid cards (exclude whichever story is currently in the active spotlight hero)
  const gridStories = currentSpotlight
    ? newsItems.filter((item) => item.id !== currentSpotlight.id).slice(0, 4)
    : newsItems.slice(0, 4);

  return (
    <section className="max-w-[90rem] mx-auto px-5 py-16 md:py-24">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
        <div>
          <p className="eyebrow mb-4">01 &mdash; News &amp; Spotlight</p>
          <h2 className="display-lg text-3xl sm:text-4xl md:text-[2.75rem]">Latest News &amp; Stories</h2>
          <p className="text-stone text-base sm:text-lg mt-4 max-w-2xl">
            Recent activities, major milestones, and highlighted stories from the Association of MSAP Alumni, Manipur.
          </p>
        </div>
        <Link to="/news" className="text-link link-underline shrink-0 mb-1">
          View all archives
          <span className="arrow" aria-hidden="true">→</span>
        </Link>
      </div>

      {/* ─── Editorial Spotlight Showcase ─── */}
      {currentSpotlight && (
        <div className="mb-16 rounded-sm bg-card border border-main p-6 sm:p-10 lg:p-12 transition-colors">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Editorial Details */}
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center px-3 py-1 rounded-xs bg-section-alt border border-main text-lavender text-[11px] font-bold uppercase tracking-[0.18em] mb-5">
                  <span>Official Spotlight</span>
                </div>

                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted mb-3">
                  {currentSpotlight.cardLabel}
                </p>

                <h3 className="font-display text-2xl sm:text-3xl lg:text-[2.4rem] text-ink font-bold leading-[1.18] mb-5 tracking-tight">
                  <Link to={`/news/${currentSpotlight.slug}`} className="hover:text-lavender transition-colors">
                    {currentSpotlight.title}
                  </Link>
                </h3>

                <p className="text-stone text-base sm:text-lg leading-relaxed mb-8 max-w-xl font-normal line-clamp-4">
                  {currentSpotlight.excerpt}
                </p>
              </div>

              {/* Call to Action Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={`/news/${currentSpotlight.slug}`}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-sm bg-lavender hover:bg-lavender-dark text-white font-semibold text-xs uppercase tracking-[0.14em] transition-colors"
                >
                  <span>Read Spotlight Story</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  to="/news"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-sm border border-main hover:border-ink text-ink text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <span>Browse Archive</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Hero Cover Photo */}
            <div className="lg:col-span-6">
              <div className="relative group">
                <Link to={`/news/${currentSpotlight.slug}`} className="block overflow-hidden rounded-xs border border-main bg-section-alt relative">
                  <div className="aspect-[16/10] overflow-hidden">
                    <img
                      src={currentSpotlight.coverImage || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200'}
                      alt={currentSpotlight.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white font-medium">
                    <span className="bg-ink/85 text-parchment px-2.5 py-1 rounded-xs uppercase tracking-wider font-semibold text-[11px] border border-white/15">
                      {currentSpotlight.category || 'Spotlight'}
                    </span>
                    <span className="text-white/90 font-semibold">
                      {currentSpotlight.dateDisplay}
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* ─── Multi-Spotlight Reel Bar ─── */}
          {spotlightStories.length > 1 && (
            <div className="mt-10 pt-6 border-t border-main flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-muted font-medium">
                <span className="uppercase tracking-widest text-[10px] font-bold text-lavender">Spotlight Reel:</span>
                <span>Story {activeSpotlightIndex + 1} of {spotlightStories.length}</span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
                {spotlightStories.map((story, idx) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => setActiveSpotlightIndex(idx)}
                    className={`px-3.5 py-1.5 rounded-xs text-xs font-semibold transition-colors cursor-pointer truncate max-w-[220px] text-left shrink-0 ${
                      activeSpotlightIndex === idx
                        ? 'bg-ink text-parchment'
                        : 'bg-section-alt text-stone hover:text-ink border border-main'
                    }`}
                  >
                    {story.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grid of Latest Stories */}
      <div className="grid sm:grid-cols-2 gap-x-12 gap-y-10">
        {gridStories.map((item) => (
          <NewsCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}